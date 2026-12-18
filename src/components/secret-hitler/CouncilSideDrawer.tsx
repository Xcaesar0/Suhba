import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  BookOpen,
  ChevronLeft,
  LogOut,
  Mic,
  RotateCcw,
  ScrollText,
  SlidersHorizontal,
  User,
  Volume2,
  X,
} from 'lucide-react'
import type {
  ExecutivePowerType,
  HitlerParty,
  HitlerPublicState,
} from '../../lib/secretHitler/types'
import { isSfxEnabled, playSfx, setSfxEnabled as persistSfxEnabled } from '../../lib/sfx'

interface CouncilSideDrawerProps {
  open: boolean
  onClose: () => void
  publicState: HitlerPublicState
  myPlayerId: string
  isDebug?: boolean
  onOpenRulebook: () => void
  onLeaveMatch: () => void
  onResetDebugMatch?: (playerCount?: number) => void
  onDebugForcePower?: (power: ExecutivePowerType) => void
  onDebugForceVictory?: (winner: HitlerParty) => void
}

function readBoolPref(key: string, fallback = true): boolean {
  if (typeof window === 'undefined') return fallback
  const v = window.localStorage.getItem(key)
  if (v === null) return fallback
  return v === 'true'
}

export function CouncilSideDrawer({
  open,
  onClose,
  publicState,
  myPlayerId,
  isDebug,
  onOpenRulebook,
  onLeaveMatch,
  onResetDebugMatch,
  onDebugForcePower,
  onDebugForceVictory,
}: CouncilSideDrawerProps) {
  const [activePanel, setActivePanel] = useState<'roster' | 'logs' | 'settings'>('roster')
  const [sfxEnabled, setSfxEnabled] = useState(() => isSfxEnabled())
  const [narratorEnabled, setNarratorEnabled] = useState(() =>
    readBoolPref('suhba_sh_narrator', true)
  )

  const toggleSfx = () => {
    setSfxEnabled((prev) => {
      const next = !prev
      persistSfxEnabled(next)
      if (next) playSfx('ui-toggle')
      return next
    })
  }

  const toggleNarrator = () => {
    setNarratorEnabled((prev) => {
      const next = !prev
      window.localStorage.setItem('suhba_sh_narrator', String(next))
      return next
    })
  }

  const totalCount = publicState.players.length
  const president = publicState.players[publicState.presidentIndex]

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex justify-start bg-[rgba(5,5,7,0.78)]"
          onClick={onClose}
        >
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="قائمة المجلس"
            initial={{ x: 308 }}
            animate={{ x: 0 }}
            exit={{ x: 308 }}
            transition={{ type: 'spring', stiffness: 360, damping: 34 }}
            onClick={(e) => e.stopPropagation()}
            className="relative flex h-full w-[308px] flex-col justify-between border-l border-white/10 bg-[#0e0e13] px-[18px] py-[22px] shadow-[-16px_0_24px_rgba(0,0,0,0.88)]"
          >
            {/* Top Content */}
            <div className="flex min-h-0 flex-1 flex-col">
              {/* Header */}
              <div className="flex items-start justify-between gap-[10px]">
                <div>
                  <h2 className="text-[19px] font-extrabold leading-[1.3] text-white">
                    أعضاء المجلس
                  </h2>
                  <p className="tabular-nums mt-[2px] text-[11px] font-medium text-[#9ca3af]">
                    الجولة {publicState.round} • {totalCount} لاعبين
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="إغلاق القائمة"
                  className="flex size-[32px] shrink-0 items-center justify-center rounded-full border border-white/12 bg-white/[0.06] text-white transition hover:bg-white/12"
                >
                  <X className="h-[15px] w-[15px]" />
                </button>
              </div>

              {/* Compact Policy Counts */}
              <div className="mt-[14px] grid grid-cols-2 gap-[8px]">
                <div className="flex h-[54px] items-center justify-center gap-[6px] rounded-[14px] border border-[#38bdf84d] bg-[#09121cd9] px-[10px]">
                  <span dir="ltr" className="tabular-nums text-[15px] font-extrabold text-[#38bdf8]">
                    {publicState.liberalPolicies} / 5
                  </span>
                  <span className="text-[11px] font-bold text-[#e5e7eb]">ليبرالية</span>
                </div>
                <div className="flex h-[54px] items-center justify-center gap-[6px] rounded-[14px] border border-[#ef44444d] bg-[#180b0dd9] px-[10px]">
                  <span dir="ltr" className="tabular-nums text-[15px] font-extrabold text-[#f87171]">
                    {publicState.fascistPolicies} / 6
                  </span>
                  <span className="text-[11px] font-bold text-[#e5e7eb]">فاشية</span>
                </div>
              </div>

              {/* Panel Content: Roster, Logs, or 12B Session Settings */}
              {activePanel === 'roster' && (
                <div className="mt-[14px] min-h-0 flex-1 space-y-[8px] overflow-y-auto pl-[2px]">
                  {publicState.players.map((player) => {
                    const isMe = player.playerId === myPlayerId
                    const isPres = president?.playerId === player.playerId
                    const isChan = publicState.chancellorId === player.playerId
                    const isPrevChan = publicState.lastChancellorId === player.playerId

                    return (
                      <div
                        key={player.playerId}
                        className={`flex items-center justify-between rounded-[14px] border px-[11px] py-[9px] ${
                          !player.alive
                            ? 'border-[#ef444433] bg-[#170b0d]'
                            : isPres
                              ? 'border-[#f5b8414d] bg-[#171209]'
                              : isChan
                                ? 'border-[#2dd4bf4d] bg-[#091716]'
                                : 'border-white/10 bg-[#14141a]'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-[9px]">
                          <div className="flex size-[30px] shrink-0 items-center justify-center rounded-full border border-white/12 bg-[#17171e]">
                            <User className="h-[14px] w-[14px] text-[#d1d5db]" />
                          </div>
                          <span className="truncate text-[13px] font-bold text-white">
                            {isMe ? `${player.nickname} (أنت)` : player.nickname}
                          </span>
                        </div>

                        {!player.alive ? (
                          <span className="shrink-0 rounded-full border border-[#ef44444d] bg-[#2a0f12] px-[9px] py-[2px] text-[10px] font-bold text-[#fca5a5]">
                            مُستبعد
                          </span>
                        ) : isPres ? (
                          <span className="shrink-0 rounded-full border border-[#f5b8414d] bg-[#2a1f0a] px-[9px] py-[2px] text-[10px] font-bold text-[#fde68a]">
                            الرئيس
                          </span>
                        ) : isChan ? (
                          <span className="shrink-0 rounded-full border border-[#2dd4bf4d] bg-[#0b2421] px-[9px] py-[2px] text-[10px] font-bold text-[#5eead4]">
                            المستشار
                          </span>
                        ) : isPrevChan ? (
                          <span className="shrink-0 rounded-full border border-white/12 bg-white/[0.06] px-[9px] py-[2px] text-[10px] font-semibold text-[#9ca3af]">
                            مستشار سابق
                          </span>
                        ) : (
                          <span className="inline-flex shrink-0 items-center gap-[4px] text-[11px] font-bold text-[#34d399]">
                            <span className="size-[6px] rounded-full bg-[#34d399]" />
                            حي
                          </span>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}

              {activePanel === 'logs' && (
                <div className="mt-[14px] min-h-0 flex-1 space-y-[7px] overflow-y-auto pl-[2px]">
                  {publicState.logs.map((entry) => (
                    <div
                      key={entry.id}
                      className="rounded-[12px] border border-white/8 bg-[#14141a] px-[11px] py-[8px] text-[11.5px] leading-[1.5] text-[#d1d5db]"
                    >
                      {entry.text}
                    </div>
                  ))}
                </div>
              )}

              {activePanel === 'settings' && (
                <div className="mt-[14px] min-h-0 flex-1 space-y-[10px] overflow-y-auto pl-[2px]">
                  <p className="text-[11.5px] font-bold text-[#fde68a]">
                    إعدادات الجلسة (الصوت والراوي)
                  </p>

                  {/* Sound Effects Toggle */}
                  <button
                    type="button"
                    role="switch"
                    aria-checked={sfxEnabled}
                    onClick={toggleSfx}
                    className="flex w-full items-center justify-between rounded-[14px] border border-white/10 bg-[#14141a] px-[12px] py-[11px]"
                  >
                    <span className="flex items-center gap-[8px] text-[12.5px] font-bold text-white">
                      <Volume2 className="h-[15px] w-[15px] text-[#f5b841]" />
                      المؤثرات الصوتية
                    </span>
                    <span
                      className={`flex h-[22px] w-[40px] items-center rounded-full p-[2px] transition-colors ${
                        sfxEnabled ? 'justify-start bg-[#10b981]' : 'justify-end bg-white/15'
                      }`}
                    >
                      <span className="size-[18px] rounded-full bg-white shadow" />
                    </span>
                  </button>

                  {/* Narrator Toggle */}
                  <button
                    type="button"
                    role="switch"
                    aria-checked={narratorEnabled}
                    onClick={toggleNarrator}
                    className="flex w-full items-center justify-between rounded-[14px] border border-white/10 bg-[#14141a] px-[12px] py-[11px]"
                  >
                    <span className="flex items-center gap-[8px] text-[12.5px] font-bold text-white">
                      <Mic className="h-[15px] w-[15px] text-[#7dd3fc]" />
                      الراوي الصوتي
                    </span>
                    <span
                      className={`flex h-[22px] w-[40px] items-center rounded-full p-[2px] transition-colors ${
                        narratorEnabled ? 'justify-start bg-[#10b981]' : 'justify-end bg-white/15'
                      }`}
                    >
                      <span className="size-[18px] rounded-full bg-white shadow" />
                    </span>
                  </button>

                  {/* Debug-Only Triggers (invisible in production) */}
                  {isDebug && (
                    <div className="mt-[10px] space-y-[8px] rounded-[14px] border border-[#f5b84133] bg-[#1a140b99] p-[10px]">
                      <div className="flex items-center justify-between">
                        <span className="text-[10.5px] font-bold text-[#fde68a]">
                          اختبار سريع (?debug=1)
                        </span>
                        {onResetDebugMatch && (
                          <button
                            type="button"
                            onClick={() => {
                              onResetDebugMatch(totalCount)
                              onClose()
                            }}
                            className="inline-flex items-center gap-[4px] text-[10.5px] font-bold text-[#f5b841]"
                          >
                            <RotateCcw className="h-[11px] w-[11px]" />
                            إعادة
                          </button>
                        )}
                      </div>

                      {onResetDebugMatch && (
                        <div className="grid grid-cols-6 gap-[4px]">
                          {[5, 6, 7, 8, 9, 10].map((cnt) => (
                            <button
                              key={cnt}
                              type="button"
                              onClick={() => {
                                onResetDebugMatch(cnt)
                                onClose()
                              }}
                              className={`tabular-nums rounded-[8px] py-[4px] text-[11px] font-bold ${
                                totalCount === cnt
                                  ? 'bg-[#f5b841] text-[#110d05]'
                                  : 'bg-white/[0.06] text-[#d1d5db]'
                              }`}
                            >
                              {cnt}
                            </button>
                          ))}
                        </div>
                      )}

                      {onDebugForcePower && (
                        <div className="grid grid-cols-2 gap-[5px] pt-[2px]">
                          {(
                            [
                              { id: 'investigate_loyalty', label: 'كشف الولاء' },
                              { id: 'special_election', label: 'انتخاب استثنائي' },
                              { id: 'policy_peek', label: 'كشف 3 أوراق' },
                              { id: 'execution', label: 'إعدام' },
                            ] as const
                          ).map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => {
                                onClose()
                                onDebugForcePower(item.id)
                              }}
                              className="rounded-[8px] border border-white/10 bg-[#14141a] py-[6px] text-[10px] font-bold text-[#fde68a] hover:bg-white/[0.08]"
                            >
                              {item.label}
                            </button>
                          ))}
                        </div>
                      )}

                      {onDebugForceVictory && (
                        <div className="grid grid-cols-2 gap-[5px]">
                          <button
                            type="button"
                            onClick={() => {
                              onClose()
                              onDebugForceVictory('liberal')
                            }}
                            className="rounded-[8px] border border-[#38bdf840] bg-[#091521] py-[6px] text-[10px] font-bold text-[#7dd3fc]"
                          >
                            فوز الليبراليين
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onClose()
                              onDebugForceVictory('fascist')
                            }}
                            className="rounded-[8px] border border-[#ef444440] bg-[#220c0e] py-[6px] text-[10px] font-bold text-[#fca5a5]"
                          >
                            فوز الفاشيين
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Bottom Actions */}
            <div className="mt-[14px] space-y-[8px] pt-[10px]">
              <button
                type="button"
                onClick={() => {
                  onClose()
                  onOpenRulebook()
                }}
                className="flex w-full items-center justify-between rounded-[14px] border border-white/10 bg-[#14141a] px-[13px] py-[11px] text-[12.5px] font-bold text-white transition hover:bg-white/[0.08]"
              >
                <span className="flex items-center gap-[8px]">
                  <BookOpen className="h-[15px] w-[15px] text-[#f5b841]" />
                  دليل قوانين المجلس
                </span>
                <ChevronLeft className="h-[14px] w-[14px] text-[#9ca3af]" />
              </button>

              <button
                type="button"
                onClick={() =>
                  setActivePanel((p) => (p === 'logs' ? 'roster' : 'logs'))
                }
                className="flex w-full items-center justify-between rounded-[14px] border border-white/10 bg-[#14141a] px-[13px] py-[11px] text-[12.5px] font-bold text-white transition hover:bg-white/[0.08]"
              >
                <span className="flex items-center gap-[8px]">
                  <ScrollText className="h-[15px] w-[15px] text-[#7dd3fc]" />
                  {activePanel === 'logs' ? 'عرض أعضاء المجلس' : 'سجل الأحداث'}
                </span>
                <ChevronLeft className="h-[14px] w-[14px] text-[#9ca3af]" />
              </button>

              <button
                type="button"
                onClick={() =>
                  setActivePanel((p) => (p === 'settings' ? 'roster' : 'settings'))
                }
                className="flex w-full items-center justify-between rounded-[14px] border border-white/10 bg-[#14141a] px-[13px] py-[11px] text-[12.5px] font-bold text-white transition hover:bg-white/[0.08]"
              >
                <span className="flex items-center gap-[8px]">
                  <SlidersHorizontal className="h-[15px] w-[15px] text-[#f5b841]" />
                  {activePanel === 'settings' ? 'عرض أعضاء المجلس' : 'إعدادات الجلسة'}
                </span>
                <ChevronLeft className="h-[14px] w-[14px] text-[#9ca3af]" />
              </button>

              <button
                type="button"
                onClick={onLeaveMatch}
                className="flex w-full items-center justify-between rounded-[14px] border border-[#ef444440] bg-[#1e0c0e] px-[13px] py-[11px] text-[12.5px] font-bold text-[#fca5a5] transition hover:bg-[#2d1114]"
              >
                <span className="flex items-center gap-[8px]">
                  <LogOut className="h-[15px] w-[15px]" />
                  مغادرة طاولة المجلس
                </span>
                <ChevronLeft className="h-[14px] w-[14px] text-[#fca5a5]" />
              </button>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
