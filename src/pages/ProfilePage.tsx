import { Avatar } from '../components/Avatar'
import { GlassCard } from '../components/GlassCard'
import { useAuth } from '../context/AuthContext'

export function ProfilePage() {
  const { profile, user } = useAuth()

  return (
    <div className="mx-auto max-w-md space-y-4 px-4 pt-8 pb-28">
      <h1 className="text-2xl font-bold text-white">الملف الشخصي</h1>
      <GlassCard className="flex items-center gap-4">
        <Avatar name={profile?.nickname ?? 'ص'} size="lg" online={Boolean(user)} />
        <div>
          <p className="text-base font-bold text-white">
            {profile?.nickname ?? 'ضيف صُحْبَة'}
          </p>
          <code className="tabular-nums text-xs text-[#E5C158]">
            {profile?.tag ?? '#SUH-0000'}
          </code>
          <p className="mt-1 tabular-nums text-xs text-slate-400">
            المستوى {profile?.level ?? 1} • {profile?.wins ?? 0} انتصار
          </p>
        </div>
      </GlassCard>
    </div>
  )
}
