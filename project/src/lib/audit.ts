import { supabase } from './supabase';

/** Records an audit entry for an important staff action. */
export async function recordAudit(action: string, details: string) {
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  if (!user) return;

  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name')
    .eq('id', user.id)
    .maybeSingle();

  const { error } = await supabase.from('audit_logs').insert({
    actor_id: user.id,
    actor_name: profile?.full_name ?? user.email ?? 'Unknown',
    action,
    details,
  });
  if (error) console.error('Audit log write failed:', error.message);
}
