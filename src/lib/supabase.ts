import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://dmfvpawykntotwabylcz.supabase.co'
const supabaseAnonKey = 'sb_publishable_VFw77T50PF3w4MW1zcsaPw_DTUybyhW'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          full_name: string | null
          email: string | null
          role: 'admin' | 'technician' | 'reporter'
          created_at: string
        }
        Insert: {
          id: string
          full_name?: string | null
          email?: string | null
          role?: 'admin' | 'technician' | 'reporter'
          created_at?: string
        }
        Update: {
          id?: string
          full_name?: string | null
          email?: string | null
          role?: 'admin' | 'technician' | 'reporter'
          created_at?: string
        }
      }
    }
  }
}
