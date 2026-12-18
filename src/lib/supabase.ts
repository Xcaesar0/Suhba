import { createClient } from '@supabase/supabase-js'
import type { Database } from '../types/database'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn(
    '[Suhba] Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY in environment variables.'
  )
}

export const supabase = createClient<Database>(
  supabaseUrl ?? 'https://eakolwnxxowkcmznzkjl.supabase.co',
  supabaseAnonKey ?? '',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  }
)

export const SUPABASE_PROJECT_URL =
  supabaseUrl ?? 'https://eakolwnxxowkcmznzkjl.supabase.co'
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey)
