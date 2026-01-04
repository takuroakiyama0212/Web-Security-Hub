import { useEffect, useState } from 'react';
import { Shield, Loader2, LogIn, LogOut, Star } from 'lucide-react';
import type { User } from 'firebase/auth';
import { signInWithPopup, signOut as firebaseSignOut, onAuthStateChanged } from 'firebase/auth';
import { collection, deleteDoc, doc, getDocs, query, setDoc, where } from 'firebase/firestore';
import { auth, db, googleProvider } from './lib/firebase';
import { supabase, Resource } from './lib/supabase';
import { fallbackResources } from './data/resources';
import { ResourceCard } from './components/ResourceCard';
import { FilterBar } from './components/FilterBar';

type TabType = 'all' | 'favorites';

function App() {
  const [resources, setResources] = useState<Resource[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [showNotice, setShowNotice] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [activeTab, setActiveTab] = useState<TabType>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState('all');
  const [selectedCategory, setSelectedCategory] = useState('all');

  useEffect(() => {
    fetchResources();
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        loadFavorites(firebaseUser.uid);
      } else {
        setFavorites(new Set());
        if (activeTab === 'favorites') {
          setActiveTab('all');
        }
      }
    });

    return () => unsubscribe();
  }, []);

  const fetchResources = async () => {
    try {
      setLoading(true);
      setError(null);
      setNotice(null);
      const { data, error } = await supabase
        .from('resources')
        .select('*')
        .order('featured', { ascending: false })
        .order('created_at', { ascending: false });

      if (error) throw error;

      if (data && data.length > 0) {
        setResources(data);
        setError(null);
        setNotice(null);
        setShowNotice(false);
      } else {
        setResources(fallbackResources);
        setNotice('Showing curated defaults because Supabase returned no records.');
        setShowNotice(true);
        setError(null);
      }
    } catch (err) {
      setResources(fallbackResources);
      setNotice('Supabase unavailable. Showing curated defaults.');
      setShowNotice(true);
      // Keep UI friendly when fallback is shown; surface details in console.
      // eslint-disable-next-line no-console
      console.error(err);
      setError(null);
    } finally {
      setLoading(false);
    }
  };

  const loadFavorites = async (userId: string) => {
    try {
      const q = query(collection(db, 'favorites'), where('userId', '==', userId));
      const querySnapshot = await getDocs(q);
      const favoriteIds = new Set<string>();
      querySnapshot.forEach((docSnapshot) => {
        favoriteIds.add(docSnapshot.data().resourceId);
      });
      setFavorites(favoriteIds);
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('Error loading favorites:', err);
    }
  };

  const toggleFavorite = async (resourceId: string) => {
    if (!user) {
      setNotice('Please sign in to add favorites.');
      setShowNotice(true);
      setTimeout(() => setShowNotice(false), 3000);
      return;
    }

    const favoriteDocId = `${user.uid}_${resourceId}`;

    try {
      const isFavorite = favorites.has(resourceId);

      if (isFavorite) {
        // Optimistic update first
        setFavorites((prev) => {
          const next = new Set(prev);
          next.delete(resourceId);
          return next;
        });
        await deleteDoc(doc(db, 'favorites', favoriteDocId));
      } else {
        // Optimistic add
        setFavorites((prev) => new Set(prev).add(resourceId));
        await setDoc(doc(db, 'favorites', favoriteDocId), {
          userId: user.uid,
          resourceId,
          createdAt: new Date().toISOString(),
        });
      }
    } catch (err) {
      // Roll back optimistic change on failure
      setFavorites((prev) => {
        const next = new Set(prev);
        if (prev.has(resourceId)) {
          next.delete(resourceId);
        } else {
          next.add(resourceId);
        }
        return next;
      });
      // eslint-disable-next-line no-console
      console.error('Error toggling favorite:', err);
      setError('Failed to update favorite. Please try again.');
    }
  };

  const signInWithGoogle = async () => {
    try {
      setError(null);
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('Error signing in:', err);
      setError('Failed to sign in. Please try again.');
    }
  };

  const signOut = async () => {
    try {
      await firebaseSignOut(auth);
      setFavorites(new Set());
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('Error signing out:', err);
    }
  };

  const categories = Array.from(new Set(resources.map((r) => r.category))).sort();

  const filteredResources = resources.filter((resource) => {
    const matchesSearch =
      searchTerm === '' ||
      resource.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      resource.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      resource.tags.some((tag) => tag.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesType = selectedType === 'all' || resource.type === selectedType;
    const matchesCategory = selectedCategory === 'all' || resource.category === selectedCategory;
    const matchesTab = activeTab === 'all' || (activeTab === 'favorites' && favorites.has(resource.id));

    return matchesSearch && matchesType && matchesCategory && matchesTab;
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-gray-100 to-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <header className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gray-900 rounded-2xl mb-4 shadow-lg">
            <Shield className="w-9 h-9 text-white" />
          </div>
          <div className="flex flex-col gap-3 items-center">
            <h1 className="text-4xl md:text-5xl font-bold text-gray-900">
              Web Security Hub
            </h1>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto leading-relaxed">
              A curated collection of essential security tools, educational videos, and research papers
              for developers and security professionals.
            </p>
            <div className="flex items-center gap-3">
              {!user && (
                <button
                  onClick={signInWithGoogle}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-300 bg-white text-gray-900 text-sm font-medium shadow-sm hover:shadow transition"
                >
                  <LogIn className="w-4 h-4" />
                  Sign in with Google
                </button>
              )}
              {user && (
                <div className="flex items-center gap-3 bg-white border border-gray-200 rounded-lg px-4 py-2 shadow-sm">
                  <div className="text-left">
                    <p className="text-sm text-gray-700 font-medium">
                      {user.displayName || user.email}
                    </p>
                    <p className="text-xs text-gray-500 truncate max-w-[240px]">
                      {user.email}
                    </p>
                  </div>
                  <button
                    onClick={signOut}
                    className="inline-flex items-center gap-2 px-3 py-2 rounded-md border border-gray-300 text-sm text-gray-700 hover:bg-gray-50 transition"
                  >
                    <LogOut className="w-4 h-4" />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
          <div className="flex items-center justify-center gap-6 mt-6 text-sm text-gray-500">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
              <span>{resources.filter((r) => r.type === 'tool').length} Tools</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-red-500 rounded-full"></div>
              <span>{resources.filter((r) => r.type === 'video').length} Videos</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <span>{resources.filter((r) => r.type === 'paper').length} Papers</span>
            </div>
            {user && (
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
                <span>{favorites.size} Favorites</span>
              </div>
            )}
          </div>
        </header>

        {/* Tab Navigation */}
        <div className="flex items-center justify-center gap-4 mb-6">
          <button
            onClick={() => setActiveTab('all')}
            className={`px-6 py-2.5 rounded-lg font-medium transition-colors ${
              activeTab === 'all'
                ? 'bg-gray-900 text-white shadow-md'
                : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
            }`}
          >
            All
          </button>
          <button
            onClick={() => {
              if (!user) {
                setNotice('Please sign in to view favorites.');
                setShowNotice(true);
                setTimeout(() => setShowNotice(false), 3000);
                return;
              }
              setActiveTab('favorites');
            }}
            className={`px-6 py-2.5 rounded-lg font-medium transition-colors inline-flex items-center gap-2 ${
              activeTab === 'favorites'
                ? 'bg-gray-900 text-white shadow-md'
                : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
            }`}
          >
            <Star className="w-4 h-4" />
            Favorites
            {user && favorites.size > 0 && (
              <span className="px-2 py-0.5 bg-yellow-500 text-white text-xs rounded-full">
                {favorites.size}
              </span>
            )}
          </button>
        </div>

        <FilterBar
          searchTerm={searchTerm}
          onSearchChange={setSearchTerm}
          selectedType={selectedType}
          onTypeChange={setSelectedType}
          selectedCategory={selectedCategory}
          onCategoryChange={setSelectedCategory}
          categories={categories}
        />

        {notice && showNotice && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6 text-sm text-blue-800 flex items-start gap-4">
            <div className="flex-1">{notice}</div>
            <button
              onClick={() => setShowNotice(false)}
              className="text-xs text-blue-700 hover:text-blue-900 font-medium"
            >
              Dismiss
            </button>
          </div>
        )}

        {loading && (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 text-gray-400 animate-spin" />
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
            <p className="text-red-800">{error}</p>
          </div>
        )}

        {!loading && activeTab === 'favorites' && !user && (
          <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
            <p className="text-gray-500 text-lg mb-4">Please sign in</p>
            <button
              onClick={signInWithGoogle}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-300 bg-white text-gray-900 text-sm font-medium shadow-sm hover:shadow transition"
            >
              <LogIn className="w-4 h-4" />
              Sign in with Google
            </button>
          </div>
        )}

        {!loading && activeTab === 'favorites' && user && filteredResources.length === 0 && (
          <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
            <p className="text-gray-500 text-lg">No favorites yet</p>
          </div>
        )}

        {!loading && filteredResources.length === 0 && activeTab === 'all' && (
          <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
            <p className="text-gray-500 text-lg">
              No resources found matching your criteria.
            </p>
          </div>
        )}

        {!loading && filteredResources.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredResources.map((resource) => (
              <ResourceCard
                key={resource.id}
                resource={resource}
                isFavorite={favorites.has(resource.id)}
                onToggleFavorite={() => toggleFavorite(resource.id)}
              />
            ))}
          </div>
        )}

        <footer className="mt-16 pt-8 border-t border-gray-300 text-center text-sm text-gray-500">
          <p>
            Built for the security community. All resources are carefully curated and publicly accessible.
          </p>
        </footer>
      </div>
    </div>
  );
}

export default App;
