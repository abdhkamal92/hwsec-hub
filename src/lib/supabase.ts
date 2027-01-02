import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js'
import { useEffect, useState } from 'react'

export const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined
export const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

let client: SupabaseClient | null = null
export const supabaseConfigured = Boolean(supabaseUrl && supabaseKey)

export function getSupabase(): SupabaseClient | null {
  if (!supabaseConfigured) return null
  // The address is read in googleSignIn.ts: the router owns the part after #.
  if (!client) client = createClient(supabaseUrl!, supabaseKey!, { auth: { persistSession: true, autoRefreshToken: true, flowType: 'pkce', detectSessionInUrl: false } })
  return client
}

export function useSession() {
  const [session, setSession] = useState<Session | null>(null)
  useEffect(() => {
    const sb = getSupabase()
    if (!sb) return
    sb.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = sb.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])
  return session
}
