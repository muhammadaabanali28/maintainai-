// ============================================================
// Supabase Client Initialization
// IMPORTANT: Replace these values with your actual Supabase project credentials
// Go to: supabase.com → Your Project → Settings → API
// ============================================================

const SUPABASE_URL = 'https://dmfvpawykntotwabylcz.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_VFw77T50PF3w4MW1zcsaPw_DTUybyhW';

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// ============================================================
// App Config
// ============================================================
export const APP_CONFIG = {
  appName: 'MaintainIQ',
  version: '1.0.0',
  baseUrl: window.location.origin,
};
