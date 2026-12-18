import { useState } from 'react'
import { Crown, Flame, LayoutGrid, Loader2, Play, Plus, ShoppingBag, UserRound } from 'lucide-react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { IS_DEBUG, withDebug } from '../lib/debugMode'
import { createRoom } from '../lib/roomActions'
import { Modal } from './Modal'

export function BottomNav() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [pickerOpen, setPickerOpen] = useState(false)
  const [creating, setCreating] = useState<'hitler' | 'coup' | null>(null)

  const handleQuickCreate = async (gameType: 'hitler' | 'coup') => {
    if (IS_DEBUG) {
      window.sessionStorage.setItem('suhba_debug_game', gameType)
      setPickerOpen(false)
      navigate(withDebug('/lobby/999999'))
      return
    }
    if (!user) return
    setCreating(gameType)
    const res = await createRoom(user.id, gameType)
    setCreating(null)
    if (res.ok) {
      setPickerOpen(false)
      navigate(withDebug(`/lobby/${res.code}`))
    }
  }

  return (
    <>
      <nav
        aria-label="التنقل الرئيسي"
        className="fixed bottom-[18px] inset-x-0 z-40 mx-auto w-[calc(100%-32px)] max-w-[358px] md:bottom-[22px] md:max-w-[560px]"
      >
        <div
          className="figma-rim flex h-[68px] items-center justify-between rounded-[28px] px-[18px] py-[8px] shadow-[0_6px_14px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.22)] backdrop-blur-[13px]"
          style={{
            backgroundImage:
              'linear-gradient(90deg, rgba(255, 255, 255, 0.04) 0%, rgba(255, 255, 255, 0.04) 100%), linear-gradient(90deg, rgba(10, 10, 13, 0.8) 0%, rgba(10, 10, 13, 0.8) 100%)',
          }}
        >
          <NavLink
            to={withDebug('/')}
            end
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-[4px] px-[8px] py-[4px] text-[10px] leading-normal transition ${
                isActive ? 'font-bold text-[#FCD34D]' : 'font-medium text-[#71717A] hover:text-slate-200'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Play className={`h-[20px] w-[20px] ${isActive ? 'fill-[#FCD34D] text-[#FCD34D]' : ''}`} />
                <span>العب</span>
                {isActive && (
                  <span className="h-[4px] w-[4px] rounded-full bg-[#FCD34D] shadow-[0_0_6px_#FCD34D]" />
                )}
              </>
            )}
          </NavLink>

          <NavLink
            to={withDebug('/games')}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-[4px] px-[8px] py-[4px] text-[10px] leading-normal transition ${
                isActive ? 'font-bold text-[#FCD34D]' : 'font-medium text-[#71717A] hover:text-slate-200'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <LayoutGrid className="h-[20px] w-[20px]" />
                <span>الألعاب</span>
                {isActive && (
                  <span className="h-[4px] w-[4px] rounded-full bg-[#FCD34D] shadow-[0_0_6px_#FCD34D]" />
                )}
              </>
            )}
          </NavLink>

          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            aria-label="إنشاء غرفة جديدة"
            className="btn-gold-3d flex h-[48px] w-[48px] shrink-0 items-center justify-center"
          >
            <Plus className="h-[24px] w-[24px]" strokeWidth={2.75} />
          </button>

          <NavLink
            to={withDebug('/shop')}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-[4px] px-[8px] py-[4px] text-[10px] leading-normal transition ${
                isActive ? 'font-bold text-[#FCD34D]' : 'font-medium text-[#71717A] hover:text-slate-200'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <ShoppingBag className="h-[20px] w-[20px]" />
                <span>المتجر</span>
                {isActive && (
                  <span className="h-[4px] w-[4px] rounded-full bg-[#FCD34D] shadow-[0_0_6px_#FCD34D]" />
                )}
              </>
            )}
          </NavLink>

          <NavLink
            to={withDebug('/profile')}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-[4px] px-[8px] py-[4px] text-[10px] leading-normal transition ${
                isActive ? 'font-bold text-[#FCD34D]' : 'font-medium text-[#71717A] hover:text-slate-200'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <UserRound className="h-[20px] w-[20px]" />
                <span>حسابي</span>
                {isActive && (
                  <span className="h-[4px] w-[4px] rounded-full bg-[#FCD34D] shadow-[0_0_6px_#FCD34D]" />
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
                <p className="text-sm font-bold text-white">الانقلاب</p>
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
