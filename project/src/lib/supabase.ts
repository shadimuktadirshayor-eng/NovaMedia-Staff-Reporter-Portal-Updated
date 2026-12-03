import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

if (!supabaseUrl || !supabaseAnonKey) {
  // Render a visible error instead of a blank page when configuration is
  // missing (e.g. environment variables not set on the hosting provider).
  document.body.innerHTML =
    '<div style="font-family:sans-serif;max-width:32rem;margin:15vh auto;padding:2rem;text-align:center;color:#1e293b">' +
    '<h1 style="font-size:1.25rem;font-weight:700">Configuration missing</h1>' +
    '<p style="margin-top:0.75rem;color:#475569;line-height:1.6">The app is not connected to its database. ' +
    'Set <code style="background:#f1f5f9;padding:2px 6px;border-radius:4px">VITE_SUPABASE_URL</code> and ' +
    '<code style="background:#f1f5f9;padding:2px 6px;border-radius:4px">VITE_SUPABASE_ANON_KEY</code> in your ' +
    'hosting provider\u2019s environment variables, then redeploy.</p></div>';
  throw new Error('Missing VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
});
