import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  BookOpen,
  ChevronLeft,
  LogOut,
  RotateCcw,
  ScrollText,
  SlidersHorizontal,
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
  const [settingsExpanded, setSettingsExpanded] = useState(false)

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
          className="fixed inset-0 z-50 flex justify-start bg-[rgba(5,5,7,0.74)]"
          onClick={onClose}
        >
          <motion.aside
            initial={{ x: 308 }}
            animate={{ x: 0 }}
            exit={{ x: 308 }}
            transition={{ type: 'spring', stiffness: 360, damping: 34 }}
            onClick={(e) => e.stopPropagation()}
            className="relative flex h-full w-[308px] flex-col justify-between border-l border-white/10 bg-[#0b0b0ff5] px-[18px] py-[22px] shadow-[-16px_0_24px_rgba(0,0,0,0.88)] backdrop-blur-[13px] md:w-[340px]"
          >
            {/* Top Content */}
            <div className="flex min-h-0 flex-1 flex-col">
              {/* Header (12C_Council_Side_Drawer) */}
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

              {/* 2-Column Policy Strip (12C) */}
              <div className="mt-[14px] grid grid-cols-2 gap-[8px]">
                <div className="flex h-[54px] items-center justify-center gap-[6px] rounded-[14px] border border-[#38bdf84d] bg-[#09121cd9] px-[10px]">
                  <span className="tabular-nums text-[15px] font-extrabold text-[#38bdf8]">
                    {publicState.liberalPolicies} / 5
                  </span>
                  <span className="text-[11px] font-bold text-[#e5e7eb]">ليبرالية</span>
                </div>
                <div className="flex h-[54px] items-center justify-center gap-[6px] rounded-[14px] border border-[#ef44444d] bg-[#180b0dd9] px-[10px]">
                  <span className="tabular-nums text-[15px] font-extrabold text-[#f87171]">
                    {publicState.fascistPolicies} / 6
                  </span>
                  <span className="text-[11px] font-bold text-[#e5e7eb]">فاشية</span>
                </div>
              </div>

              {/* Roster OR Logs */}
              {!logsExpanded ? (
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
                                : 'border-white/10 bg-[#121216]'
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
              ) : (
                <div className="mt-[14px] min-h-0 flex-1 space-y-[7px] overflow-y-auto pl-[2px]">
                  {publicState.logs.map((entry) => (
                    <div
                      key={entry.id}
                      className="rounded-[12px] border border-white/8 bg-[#121216] px-[11px] py-[8px] text-[11.5px] leading-[1.5] text-[#d1d5db]"
                    >
                      {entry.text}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Bottom Actions (12C_Council_Side_Drawer) */}
            <div className="mt-[14px] space-y-[8px] pt-[10px]">
              {isDebug && settingsExpanded && onResetDebugMatch && (
                <div className="rounded-[14px] border border-[#f5b84133] bg-[#1a140b99] p-[10px]">
                  <div className="mb-[6px] flex items-center justify-between">
                    <span className="text-[10.5px] font-bold text-[#fde68a]">
                      عدد اللاعبين (وضع التجربة)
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
                onClick={() => setLogsExpanded((v) => !v)}
                className="flex w-full items-center justify-between rounded-[14px] border border-white/10 bg-[#14141a] px-[13px] py-[11px] text-[12.5px] font-bold text-white transition hover:bg-white/[0.08]"
              >
                <span className="flex items-center gap-[8px]">
                  <ScrollText className="h-[15px] w-[15px] text-[#7dd3fc]" />
                  {logsExpanded ? 'عرض أعضاء المجلس' : 'سجل الأحداث'}
                </span>
                <ChevronLeft className="h-[14px] w-[14px] text-[#9ca3af]" />
              </button>

              {isDebug && (
                <button
                  type="button"
                  onClick={() => setSettingsExpanded((v) => !v)}
                  className="flex w-full items-center justify-between rounded-[14px] border border-white/10 bg-[#14141a] px-[13px] py-[11px] text-[12.5px] font-bold text-white transition hover:bg-white/[0.08]"
                >
                  <span className="flex items-center gap-[8px]">
                    <SlidersHorizontal className="h-[15px] w-[15px] text-[#f5b841]" />
                    إعدادات الجلسة
                  </span>
                  <ChevronLeft className="h-[14px] w-[14px] text-[#9ca3af]" />
                </button>
              )}

              <button
                type="button"
                onClick={onLeaveMatch}
                className="flex w-full items-center justify-between rounded-[14px] border border-[#ef444440] bg-[#1e0c0e] px-[13px] py-[11px] text-[12.5px] font-bold text-[#fca5a5] transition hover:bg-[#2d1114]"
              >
                <span className="flex items-center gap-[8px]">
                  <LogOut className="h-[15px] w-[15px]" />
                  مغادرة طاولة المجلس
                </span>
                <ChevronLeft className="h-[14px] w-[14px]" />
              </button>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
