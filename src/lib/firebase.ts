// Import the functions you need from the SDKs you need
import { initializeApp } from 'firebase/app';
import { getAnalytics, type Analytics } from 'firebase/analytics';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: 'AIzaSyA1NYC0j5l9iSPCDsIafd8nEcjW_HZ4kKc',
  authDomain: 'fir-7a64e.firebaseapp.com',
  projectId: 'fir-7a64e',
  storageBucket: 'fir-7a64e.firebasestorage.app',
  messagingSenderId: '6770620756',
  appId: '1:6770620756:web:629bf06a442cb4d89af0c1',
  measurementId: 'G-LPBWB6Y0LH',
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const googleProvider = new GoogleAuthProvider();

// Initialize Analytics only in browser environment
let analytics: Analytics | null = null;
if (typeof window !== 'undefined') {
  try {
    analytics = getAnalytics(app);
  } catch (err) {
    // eslint-disable-next-line no-console
    console.warn('Firebase Analytics initialization failed:', err);
  }
}

export { app, analytics, auth, db, googleProvider };
