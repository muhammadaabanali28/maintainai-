import { supabase } from './supabase-client.js';

// ============================================================
// Auth Utilities
// ============================================================

export async function getSession() {
  const { data: { session } } = await supabase.auth.getSession();
  return session;
}

export async function getCurrentUser() {
  const session = await getSession();
  if (!session) return null;
  const { data } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', session.user.id)
    .single();
  return data;
}

export async function requireAuth(allowedRoles = []) {
  const user = await getCurrentUser();
  if (!user) {
    window.location.href = '/index.html';
    return null;
  }
  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    window.location.href = '/dashboard.html';
    return null;
  }
  return user;
}

export async function login(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

export async function logout() {
  await supabase.auth.signOut();
  window.location.href = '/index.html';
}

export async function register(email, password, fullName, role = 'reporter') {
  const { data, error } = await supabase.auth.signUp({ email, password });
  if (error) throw error;
  if (data.user) {
    await supabase.from('profiles').upsert({
      id: data.user.id,
      full_name: fullName,
      role,
    });
  }
  return data;
}

// ============================================================
// Role redirect logic after login
// ============================================================
export async function redirectAfterLogin() {
  const user = await getCurrentUser();
  if (!user) return;
  if (user.role === 'admin') {
    window.location.href = '/dashboard.html';
  } else if (user.role === 'technician') {
    window.location.href = '/issues.html';
  } else {
    window.location.href = '/assets.html';
  }
}
