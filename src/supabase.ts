import { createClient as createSupabaseClient, SupabaseClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = (() => {
  if (!supabaseUrl || !supabaseKey) {
    return {
      auth: {
        getUser: async () => ({ data: { user: null }, error: null }),
        signInWithPassword: async () => ({
          data: null,
          error: new Error("Missing Supabase configuration"),
        }),
        signUp: async () => ({
          data: null,
          error: new Error("Missing Supabase configuration"),
        }),
      },
    } as unknown as SupabaseClient;
  }
  return createSupabaseClient(supabaseUrl, supabaseKey);
})();
