import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { CheckCircle2, Gamepad2, Loader2, ShieldCheck, Sparkles, WifiOff } from 'lucide-react'
import { Link } from 'react-router-dom'
import { GlassCard } from '../components/GlassCard'
import { isSupabaseConfigured, SUPABASE_PROJECT_URL, supabase } from '../lib/supabase'

type ConnectionState = 'checking' | 'connected' | 'error'

export function HomePage() {
  const [status, setStatus] = useState<ConnectionState>('checking')
  const [latencyMs, setLatencyMs] = useState<number | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  useEffect(() => {
    let active = true

    async function checkSupabase() {
      if (!isSupabaseConfigured) {
        setStatus('error')
        setErrorMsg('متغيرات البيئة غير مكتملة')
        return
      }

      const start = performance.now()
      try {
        // Lightweight auth/session + REST ping to verify live Supabase connectivity
        const { error } = await supabase.auth.getSession()
        if (error) throw error

        const { error: dbError } = await supabase
          .from('profiles')
          .select('id', { count: 'exact', head: true })

        if (dbError) throw dbError

        if (!active) return
        setLatencyMs(Math.round(performance.now() - start))
        setStatus('connected')
      } catch (err) {
        if (!active) return
        setStatus('error')
        setErrorMsg(err instanceof Error ? err.message : 'تعذر الاتصال بالخادم')
      }
    }

    checkSupabase()
    return () => {
      active = false
    }
  }, [])

  return (
    <div className="relative min-h-dvh pb-28">
      <div className="pointer-events-none fixed inset-x-0 top-0 h-80 ambient-gold" />

      <main className="relative mx-auto flex max-w-md flex-col gap-5 px-4 pt-10">
        <motion.header
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28 }}
          className="text-center"
        >
          <div className="mx-auto mb-3 inline-flex items-center gap-2 rounded-full border border-[#E5C158]/25 bg-[#E5C158]/10 px-3.5 py-1 text-xs font-medium text-[#E5C158]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>الإطلاق التجريبي v1</span>
          </div>

          <h1 className="text-4xl font-bold tracking-tight text-white">
            صُحْبَة
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            ألعاب الخداع والاستنتاج الجماعي — جلسات سريعة مع الأصدقاء
          </p>
        </motion.header>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.06 }}
        >
          <GlassCard accent={status === 'connected' ? 'emerald' : status === 'error' ? 'crimson' : 'gold'}>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                {status === 'checking' && (
                  <Loader2 className="h-6 w-6 animate-spin text-[#E5C158]" />
                )}
                {status === 'connected' && (
                  <CheckCircle2 className="h-6 w-6 text-emerald-400" />
                )}
                {status === 'error' && (
                  <WifiOff className="h-6 w-6 text-rose-400" />
                )}
                <div>
                  <p className="text-sm font-semibold text-white">
                    {status === 'checking' && 'جاري فحص الاتصال بـ Supabase...'}
                    {status === 'connected' && 'متصل بخادم Supabase بنجاح'}
                    {status === 'error' && 'تعذر التحقق من الاتصال'}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-400" dir="ltr">
                    {SUPABASE_PROJECT_URL.replace('https://', '')}
                  </p>
                </div>
              </div>

              {latencyMs !== null && (
                <span className="tabular-nums rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-300">
                  {latencyMs} ms
                </span>
              )}
            </div>

            {errorMsg && (
              <p className="mt-3 rounded-xl border border-rose-500/25 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                {errorMsg}
              </p>
            )}
          </GlassCard>
        </motion.div>

        <GlassCard className="space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>الخط والاتجاه</span>
            <span className="font-semibold text-slate-200">Alexandria • RTL</span>
          </div>
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>الأرقام الإنجليزية (Tabular)</span>
            <code className="tabular-nums font-semibold text-[#E5C158]">
              0123456789 • #SUH-2026
            </code>
          </div>
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>حماية الصفوف (RLS)</span>
            <span className="inline-flex items-center gap-1 font-semibold text-emerald-400">
              <ShieldCheck className="h-3.5 w-3.5" />
              مفعّلة (6 جداول)
            </span>
          </div>
        </GlassCard>

        <div className="grid grid-cols-2 gap-3 pt-1">
          <Link
            to="/games"
            className="btn-gold-3d flex items-center justify-center gap-2 py-3 text-sm"
          >
            <Gamepad2 className="h-4 w-4" />
            <span>استعراض الألعاب</span>
          </Link>
          <Link
            to="/lobby/SUHBA1"
            className="glass-card flex items-center justify-center rounded-full py-3 text-sm font-semibold text-slate-200 transition hover:border-white/20 hover:text-white"
          >
            <span>غرفة تجريبية</span>
          </Link>
        </div>
      </main>
    </div>
  )
}
