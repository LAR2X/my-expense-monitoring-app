import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
export const supabase = url && key ? createClient(url, key) : null;
export type Transaction = {
  id: string;
  user_id?: string;
  title: string;
  category: string;
  amount: number;
  kind: 'income' | 'expense';
  occurred_on: string;
  created_at?: string;
};
