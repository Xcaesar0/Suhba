import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import type { Tables } from '../types/database'

export type Profile = Tables<'profiles'>

interface AuthActionResult {
  ok: boolean
  error?: string
}

interface AuthContextValue {
  session: Session | null
  user: User | null
  profile: Profile | null
  loading: boolean
  needsOnboarding: boolean
  isGoogleLinked: boolean
  completeGuestOnboarding: (nickname: string) => Promise<AuthActionResult>
  linkGoogleAccount: () => Promise<AuthActionResult>
  updateNickname: (newName: string) => Promise<AuthActionResult>
  updateAvatar: (avatarId: string) => Promise<AuthActionResult>
  refreshProfile: () => Promise<void>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

function generateSuhbaTag(): string {
  const digits = Math.floor(1000 + Math.random() * 9000)
  return `#SUH-${digits}`
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)

  const fetchProfile = useCallback(async (userId: string) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle()
    if (!error) {
      setProfile(data ?? null)
    }
    return data ?? null
  }, [])

  const refreshProfile = useCallback(async () => {
    if (session?.user?.id) {
      await fetchProfile(session.user.id)
    }
  }, [fetchProfile, session?.user?.id])

  useEffect(() => {
    let mounted = true

    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return
      setSession(data.session)
      if (data.session?.user?.id) {
        await fetchProfile(data.session.user.id)
      }
      if (mounted) setLoading(false)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      if (nextSession?.user?.id) {
        fetchProfile(nextSession.user.id)
      } else {
        setProfile(null)
      }
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [fetchProfile])

  const completeGuestOnboarding = useCallback(
    async (rawNickname: string): Promise<AuthActionResult> => {
      const nickname = rawNickname.trim()
      if (nickname.length < 2 || nickname.length > 16) {
        return {
          ok: false,
          error: 'يجب أن يكون الاسم بين 2 و 16 حرفاً.',
        }
      }

      let activeUser = session?.user ?? null

      if (!activeUser) {
        const { data: anonData, error: anonError } =
          await supabase.auth.signInAnonymously()
        if (anonError || !anonData.user) {
          return {
            ok: false,
            error:
              anonError?.message ?? 'تعذر إنشاء جلسة ضيف. حاول مرة أخرى.',
          }
        }
        activeUser = anonData.user
        setSession(anonData.session)
      }

      // Retry up to 4 times in case of a #SUH-XXXX tag collision
      for (let attempt = 0; attempt < 4; attempt += 1) {
        const tag = generateSuhbaTag()
        const { data: inserted, error: insertError } = await supabase
          .from('profiles')
          .upsert(
            {
              id: activeUser.id,
              nickname,
              tag,
              avatar_id: 'default',
              cash: 0,
              level: 1,
              xp: 0,
              games_played: 0,
              wins: 0,
            },
            { onConflict: 'id' }
          )
          .select('*')
          .single()

        if (!insertError && inserted) {
          setProfile(inserted)
          return { ok: true }
        }

        if (insertError?.code !== '23505') {
          return {
            ok: false,
            error: insertError?.message ?? 'تعذر حفظ الملف الشخصي.',
          }
        }
      }

      return {
        ok: false,
        error: 'تعذر توليد وسم فريد. حاول مرة أخرى.',
      }
    },
    [session?.user]
  )

  const linkGoogleAccount = useCallback(async (): Promise<AuthActionResult> => {
    const redirectTo = `${window.location.origin}/profile`

    if (session?.user) {
      const { error: linkError } = await supabase.auth.linkIdentity({
        provider: 'google',
        options: { redirectTo },
      })

      if (!linkError) {
        return { ok: true }
      }
    }

    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo },
    })

    if (oauthError) {
      return { ok: false, error: oauthError.message }
    }
    return { ok: true }
  }, [session?.user])

  const updateNickname = useCallback(
    async (newName: string): Promise<AuthActionResult> => {
      const trimmed = newName.trim()
      if (trimmed.length < 2 || trimmed.length > 16) {
        return { ok: false, error: 'يجب أن يكون الاسم بين 2 و 16 حرفاً.' }
      }
      if (!session?.user?.id) {
        return { ok: false, error: 'لا توجد جلسة نشطة.' }
      }

      const { data, error } = await supabase
        .from('profiles')
        .update({ nickname: trimmed })
        .eq('id', session.user.id)
        .select('*')
        .single()

      if (error || !data) {
        return { ok: false, error: error?.message ?? 'تعذر تحديث الاسم.' }
      }

      setProfile(data)
      return { ok: true }
    },
    [session?.user?.id]
  )

  const updateAvatar = useCallback(
    async (avatarId: string): Promise<AuthActionResult> => {
      if (!session?.user?.id) {
        return { ok: false, error: 'لا توجد جلسة نشطة.' }
      }

      const { data, error } = await supabase
        .from('profiles')
        .update({ avatar_id: avatarId })
        .eq('id', session.user.id)
        .select('*')
        .single()

      if (error || !data) {
        return { ok: false, error: error?.message ?? 'تعذر تحديث الصورة.' }
      }

      setProfile(data)
      return { ok: true }
    },
    [session?.user?.id]
  )

  const signOut = useCallback(async () => {
    try {
      await supabase.auth.signOut({ scope: 'local' })
    } finally {
      if (typeof window !== 'undefined') {
        for (const key of Object.keys(window.localStorage)) {
          if (key.startsWith('sb-') && key.endsWith('-auth-token')) {
            window.localStorage.removeItem(key)
          }
        }
        window.localStorage.removeItem('suhba_debug_avatar')
      }
      setSession(null)
      setProfile(null)
    }
  }, [])

  const isGoogleLinked = useMemo(() => {
    const user = session?.user
    if (!user) return false
    const fromIdentities = user.identities?.some(
      (identity) => identity.provider === 'google'
    )
    const providers = user.app_metadata?.providers as string[] | undefined
    return Boolean(fromIdentities || providers?.includes('google'))
  }, [session?.user])

  const needsOnboarding = !loading && (!session || !profile)

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        profile,
        loading,
        needsOnboarding,
        isGoogleLinked,
        completeGuestOnboarding,
        linkGoogleAccount,
        updateNickname,
        updateAvatar,
        refreshProfile,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return ctx
}
