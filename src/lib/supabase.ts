import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://placeholder.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'placeholder-key';

// Create Supabase client even if env vars are missing (will use fallback data)
export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface Resource {
  id: string;
  title: string;
  description: string;
  url: string;
  type: 'tool' | 'video' | 'paper';
  category: string;
  tags: string[];
  featured: boolean;
  author: string;
  created_at: string;
}
