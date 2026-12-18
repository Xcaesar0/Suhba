import { useState } from 'react'
import { Crown, Flame, LayoutGrid, Loader2, Play, Plus, ShoppingBag, UserRound } from 'lucide-react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { createRoom } from '../lib/roomActions'
import { Modal } from './Modal'

export function BottomNav() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [pickerOpen, setPickerOpen] = useState(false)
  const [creating, setCreating] = useState<'hitler' | 'coup' | null>(null)

  const handleQuickCreate = async (gameType: 'hitler' | 'coup') => {
    if (!user) return
    setCreating(gameType)
    const res = await createRoom(user.id, gameType)
    setCreating(null)
    if (res.ok) {
      setPickerOpen(false)
      navigate(`/lobby/${res.code}`)
    }
  }

  return (
    <>
      <nav
        aria-label="التنقل الرئيسي"
        className="fixed bottom-4 inset-x-4 z-40 mx-auto max-w-[398px]"
      >
        <div className="glass-overlay grid h-[68px] grid-cols-5 items-center rounded-[28px] px-3 py-2">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-1 py-1 text-[10px] transition ${
                isActive ? 'font-bold text-[#FCD34D]' : 'font-medium text-[#71717A] hover:text-slate-200'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Play className={`h-5 w-5 ${isActive ? 'fill-[#FCD34D] text-[#FCD34D]' : ''}`} />
                <span>العب</span>
                {isActive && (
                  <span className="h-1 w-1 rounded-full bg-[#FCD34D] shadow-[0_0_6px_#FCD34D]" />
                )}
              </>
            )}
          </NavLink>

          <NavLink
            to="/games"
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-1 py-1 text-[10px] transition ${
                isActive ? 'font-bold text-[#FCD34D]' : 'font-medium text-[#71717A] hover:text-slate-200'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <LayoutGrid className="h-5 w-5" />
                <span>الألعاب</span>
                {isActive && (
                  <span className="h-1 w-1 rounded-full bg-[#FCD34D] shadow-[0_0_6px_#FCD34D]" />
                )}
              </>
            )}
          </NavLink>

          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={() => setPickerOpen(true)}
              aria-label="إنشاء غرفة جديدة"
              className="btn-gold-3d -mt-4 flex h-12 w-12 items-center justify-center"
            >
              <Plus className="h-6 w-6" strokeWidth={2.75} />
            </button>
          </div>

          <NavLink
            to="/shop"
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-1 py-1 text-[10px] transition ${
                isActive ? 'font-bold text-[#FCD34D]' : 'font-medium text-[#71717A] hover:text-slate-200'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <ShoppingBag className="h-5 w-5" />
                <span>المتجر</span>
                {isActive && (
                  <span className="h-1 w-1 rounded-full bg-[#FCD34D] shadow-[0_0_6px_#FCD34D]" />
                )}
              </>
            )}
          </NavLink>

          <NavLink
            to="/profile"
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-1 py-1 text-[10px] transition ${
                isActive ? 'font-bold text-[#FCD34D]' : 'font-medium text-[#71717A] hover:text-slate-200'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <UserRound className="h-5 w-5" />
                <span>حسابي</span>
                {isActive && (
                  <span className="h-1 w-1 rounded-full bg-[#FCD34D] shadow-[0_0_6px_#FCD34D]" />
                )}
              </>
            )}
          </NavLink>
        </div>
      </nav>

      <Modal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        title="إنشاء غرفة جديدة"
      >
        <p className="mb-4 text-xs text-slate-400">
          اختر اللعبة لإنشاء غرفة ودعوة أصدقائك فوراً.
        </p>
        <div className="space-y-3">
          <button
            type="button"
            disabled={creating !== null}
            onClick={() => handleQuickCreate('hitler')}
            className="glass-card ambient-crimson flex w-full items-center justify-between rounded-2xl p-4 text-right transition hover:border-rose-500/40"
          >
            <div className="flex items-center gap-3">
              <Flame className="h-6 w-6 text-rose-400" />
              <div>
                <p className="text-sm font-bold text-white">هتلر السري</p>
                <p className="tabular-nums text-xs text-slate-400">5 - 10 لاعبين</p>
              </div>
            </div>
            {creating === 'hitler' && <Loader2 className="h-4 w-4 animate-spin text-rose-400" />}
          </button>

          <button
            type="button"
            disabled={creating !== null}
            onClick={() => handleQuickCreate('coup')}
            className="glass-card ambient-gold flex w-full items-center justify-between rounded-2xl p-4 text-right transition hover:border-[#E5C158]/40"
          >
            <div className="flex items-center gap-3">
              <Crown className="h-6 w-6 text-[#E5C158]" />
              <div>
                <p className="text-sm font-bold text-white">انقلاب</p>
                <p className="tabular-nums text-xs text-slate-400">2 - 8 لاعبين</p>
              </div>
            </div>
            {creating === 'coup' && <Loader2 className="h-4 w-4 animate-spin text-[#E5C158]" />}
          </button>
        </div>
      </Modal>
    </>
  )
}
