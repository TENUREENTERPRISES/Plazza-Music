import { createClient } from '@supabase/supabase-js';

// Public Supabase client credentials for the dedicated "Plazza Music" project
// (fxlmrdseokthmkeoiccd). Protected by Row-Level Security (RLS) on every table.
const supabaseUrl =
  import.meta.env.VITE_SUPABASE_URL || 'https://plazza-api.appfinder2026.workers.dev';
const supabasePublishableKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  'sb_publishable_lFT7b8GJfAR3cwGpZ0A-jg_bfUEJUI-';

export const supabase = createClient(supabaseUrl, supabasePublishableKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});
