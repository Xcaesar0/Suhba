import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  BookOpen,
  ChevronDown,
  Crown,
  LogOut,
  RotateCcw,
  ScrollText,
  Skull,
  User,
  X,
} from 'lucide-react'
import type { HitlerPublicState } from '../../lib/secretHitler/types'

interface SecretHitlerSideDrawerProps {
  open: boolean
  onClose: () => void
  publicState: HitlerPublicState
  myPlayerId: string
  isDebug?: boolean
  onOpenRulebook: () => void
  onLeaveMatch: () => void
  onResetDebugMatch?: (playerCount?: number) => void
}

export function SecretHitlerSideDrawer({
  open,
  onClose,
  publicState,
  myPlayerId,
  isDebug,
  onOpenRulebook,
  onLeaveMatch,
  onResetDebugMatch,
}: SecretHitlerSideDrawerProps) {
  const [logsExpanded, setLogsExpanded] = useState(false)

  const aliveCount = publicState.players.filter((p) => p.alive).length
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
          className="fixed inset-0 z-50 flex justify-start bg-[rgba(5,5,7,0.72)]"
          onClick={onClose}
        >
          <motion.aside
            initial={{ x: 308 }}
            animate={{ x: 0 }}
            exit={{ x: 308 }}
            transition={{ type: 'spring', stiffness: 360, damping: 34 }}
            onClick={(e) => e.stopPropagation()}
            className="relative flex h-full w-[308px] flex-col justify-between border-l border-white/10 bg-[#0c0c10f5] px-[18px] py-[24px] shadow-[-16px_0_18px_rgba(0,0,0,0.85)] backdrop-blur-[13px] md:w-[340px]"
          >
            {/* Top Content */}
            <div className="flex min-h-0 flex-1 flex-col">
              <div className="flex items-start justify-between gap-[10px]">
                <div>
                  <h2 className="text-[18px] font-bold leading-[1.3] text-white">
                    أعضاء المجلس
                  </h2>
                  <p className="tabular-nums mt-[2px] text-[11px] font-medium text-[#9ca3af]">
                    الجولة {publicState.round} • {aliveCount} / {totalCount} أحياء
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

              {/* 2-Column Policy & Deck Strip */}
              <div className="mt-[14px] grid grid-cols-2 gap-[8px]">
                <div className="flex h-[56px] flex-col justify-center rounded-[14px] border border-[#38bdf84d] bg-[#091521d9] px-[12px]">
                  <span className="text-[10.5px] font-medium text-[#7dd3fc]">الليبرالية</span>
                  <span className="tabular-nums mt-[2px] text-[15px] font-extrabold text-white">
                    {publicState.liberalPolicies} / 5
                  </span>
                </div>
                <div className="flex h-[56px] flex-col justify-center rounded-[14px] border border-[#ef44444d] bg-[#1b0b0dd9] px-[12px]">
                  <span className="text-[10.5px] font-medium text-[#fca5a5]">الفاشية</span>
                  <span className="tabular-nums mt-[2px] text-[15px] font-extrabold text-white">
                    {publicState.fascistPolicies} / 6
                  </span>
                </div>
              </div>

              {/* Roster OR Logs */}
              {!logsExpanded ? (
                <div className="mt-[14px] min-h-0 flex-1 space-y-[8px] overflow-y-auto pl-[2px]">
                  {publicState.players.map((player) => {
                    const isMe = player.playerId === myPlayerId
                    const isPres = president?.playerId === player.playerId
                    const isChan = publicState.chancellorId === player.playerId
                    return (
                      <div
                        key={player.playerId}
                        className={`flex items-center justify-between rounded-[14px] border px-[11px] py-[9px] ${
                          !player.alive
                            ? 'border-white/5 bg-white/[0.02] opacity-50'
                            : isPres
                              ? 'border-[#f5b8414d] bg-[#1a140bd9]'
                              : 'border-white/10 bg-white/[0.03]'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-[9px]">
                          <div className="flex size-[32px] shrink-0 items-center justify-center rounded-full border border-white/12 bg-[#16161d]">
                            {!player.alive ? (
                              <Skull className="h-[14px] w-[14px] text-[#ef4444]" />
                            ) : isPres ? (
                              <Crown className="h-[14px] w-[14px] text-[#f5b841]" />
                            ) : (
                              <User className="h-[14px] w-[14px] text-[#d1d5db]" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-[13px] font-bold text-white">
                              {isMe ? `${player.nickname} (أنت)` : player.nickname}
                            </p>
                            <p className="text-[10px] font-semibold text-[#9ca3af]">
                              {!player.alive
                                ? 'مُعدم'
                                : isPres
                                  ? 'الرئيس الحالي'
                                  : isChan
                                    ? 'المستشار الحالي'
                                    : 'عضو مجلس'}
                            </p>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <div className="mt-[14px] min-h-0 flex-1 space-y-[7px] overflow-y-auto pl-[2px]">
                  {publicState.logs.map((entry) => (
                    <div
                      key={entry.id}
                      className="rounded-[12px] border border-white/8 bg-white/[0.03] px-[11px] py-[8px] text-[11.5px] leading-[1.5] text-[#d1d5db]"
                    >
                      {entry.text}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Bottom Actions */}
            <div className="mt-[14px] space-y-[8px] border-t border-white/10 pt-[12px]">
              {isDebug && onResetDebugMatch && (
                <div className="rounded-[14px] border border-[#f5b84133] bg-[#1a140b80] p-[9px]">
                  <div className="mb-[6px] flex items-center justify-between">
                    <span className="text-[10.5px] font-bold text-[#fde68a]">
                      وضع التجربة (عدد اللاعبين)
                    </span>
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
                  </div>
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
                </div>
              )}

              <button
                type="button"
                onClick={() => setLogsExpanded((v) => !v)}
                className="flex w-full items-center justify-between rounded-[14px] border border-white/10 bg-white/[0.04] px-[13px] py-[10px] text-[12.5px] font-bold text-white transition hover:bg-white/[0.08]"
              >
                <span className="flex items-center gap-[8px]">
                  <ScrollText className="h-[15px] w-[15px] text-[#f5b841]" />
                  {logsExpanded ? 'عرض اللاعبين' : 'سجل الأحداث'}
                </span>
                <ChevronDown
                  className={`h-[15px] w-[15px] transition-transform ${
                    logsExpanded ? 'rotate-180' : ''
                  }`}
                />
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose()
                  onOpenRulebook()
                }}
                className="flex w-full items-center gap-[8px] rounded-[14px] border border-white/10 bg-white/[0.04] px-[13px] py-[10px] text-[12.5px] font-bold text-white transition hover:bg-white/[0.08]"
              >
                <BookOpen className="h-[15px] w-[15px] text-[#7dd3fc]" />
                قواعد اللعبة
              </button>

              <button
                type="button"
                onClick={onLeaveMatch}
                className="flex w-full items-center gap-[8px] rounded-[14px] border border-[#ef444440] bg-[#220c0e] px-[13px] py-[10px] text-[12.5px] font-bold text-[#fca5a5] transition hover:bg-[#311114]"
              >
                <LogOut className="h-[15px] w-[15px]" />
                مغادرة الجلسة
              </button>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
