import { useState } from 'react'
import { Crown, Flame, Gamepad2, Loader2, Play, Plus, ShoppingBag, User } from 'lucide-react'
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
        className="fixed bottom-4 inset-x-4 z-40 mx-auto max-w-md"
      >
        <div className="glass-overlay grid grid-cols-5 items-center rounded-2xl px-2 py-2">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `flex flex-col items-center gap-1 rounded-xl py-1.5 text-[11px] font-medium transition ${
                isActive
                  ? 'text-[#E5C158] bg-[#E5C158]/10'
                  : 'text-slate-400 hover:text-slate-200'
              }`
            }
          >
            <Play className="h-5 w-5" />
            <span>العب</span>
          </NavLink>

          <NavLink
            to="/games"
            className={({ isActive }) =>
              `flex flex-col items-center gap-1 rounded-xl py-1.5 text-[11px] font-medium transition ${
                isActive
                  ? 'text-[#E5C158] bg-[#E5C158]/10'
                  : 'text-slate-400 hover:text-slate-200'
              }`
            }
          >
            <Gamepad2 className="h-5 w-5" />
            <span>الألعاب</span>
          </NavLink>

          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => setPickerOpen(true)}
              aria-label="إنشاء غرفة جديدة"
              className="btn-gold-3d -mt-5 flex h-12 w-12 items-center justify-center shadow-lg"
            >
              <Plus className="h-6 w-6" strokeWidth={2.5} />
            </button>
          </div>

          <NavLink
            to="/shop"
            className={({ isActive }) =>
              `flex flex-col items-center gap-1 rounded-xl py-1.5 text-[11px] font-medium transition ${
                isActive
                  ? 'text-[#E5C158] bg-[#E5C158]/10'
                  : 'text-slate-400 hover:text-slate-200'
              }`
            }
          >
            <ShoppingBag className="h-5 w-5" />
            <span>المتجر</span>
          </NavLink>

          <NavLink
            to="/profile"
            className={({ isActive }) =>
              `flex flex-col items-center gap-1 rounded-xl py-1.5 text-[11px] font-medium transition ${
                isActive
                  ? 'text-[#E5C158] bg-[#E5C158]/10'
                  : 'text-slate-400 hover:text-slate-200'
              }`
            }
          >
            <User className="h-5 w-5" />
            <span>حسابي</span>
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
