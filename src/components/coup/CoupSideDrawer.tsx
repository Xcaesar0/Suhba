import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { BookOpen, ChevronDown, Coins, LogOut, ScrollText, Skull, User, X } from 'lucide-react'
import { COUP_ROLES, type CoupPublicState } from '../../lib/coupEngine'

interface CoupSideDrawerProps {
  open: boolean
  onClose: () => void
  publicState: CoupPublicState
  myPlayerId: string
  onOpenRulebook: () => void
  onLeaveMatch: () => void
}

export function CoupSideDrawer({
  open,
  onClose,
  publicState,
  myPlayerId,
  onOpenRulebook,
  onLeaveMatch,
}: CoupSideDrawerProps) {
  const [logsExpanded, setLogsExpanded] = useState(false)

  const aliveCount = publicState.players.filter((p) => p.alive).length
  const totalCount = publicState.players.length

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
              {/* Header */}
              <div className="flex items-start justify-between gap-[10px]">
                <div>
                  <h2 className="text-[18px] font-bold leading-[1.3] text-white">
                    لاعبو الطاولة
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

              {/* 2-Column Progress Strip */}
              <div className="mt-[14px] grid grid-cols-2 gap-[8px]">
                <div className="flex h-[56px] flex-col justify-center rounded-[14px] border border-[#e5c1584d] bg-[#16130fd9] px-[12px]">
                  <span className="text-[10.5px] font-medium text-[#fde68a]">الخزينة</span>
                  <span className="tabular-nums mt-[2px] text-[15px] font-extrabold text-white">
                    {publicState.treasury} عملة
                  </span>
                </div>
                <div className="flex h-[56px] flex-col justify-center rounded-[14px] border border-[#a855f74d] bg-[#13101ad9] px-[12px]">
                  <span className="text-[10.5px] font-medium text-[#d8b4fe]">الرزمة</span>
                  <span className="tabular-nums mt-[2px] text-[15px] font-extrabold text-white">
                    {publicState.deckCount} أوراق
                  </span>
                </div>
              </div>

              {/* Toggleable View: Roster OR Logs */}
              {!logsExpanded ? (
                <div className="mt-[14px] min-h-0 flex-1 space-y-[8px] overflow-y-auto pl-[2px]">
                  {publicState.players.map((player) => {
                    const isMe = player.playerId === myPlayerId
                    const isTurn =
                      player.alive && publicState.turnPlayerId === player.playerId
                    return (
                      <div
                        key={player.playerId}
                        className={`flex h-[52px] items-center justify-between gap-[8px] rounded-[14px] px-[10px] transition ${
                          !player.alive
                            ? 'border border-white/[0.06] bg-white/[0.02] opacity-55'
                            : isTurn
                              ? 'border border-[#e5c15880] bg-[#1c170ed9]'
                              : 'border border-white/10 bg-white/[0.04]'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-[9px]">
                          <div
                            className={`flex size-[32px] shrink-0 items-center justify-center rounded-full border ${
                              !player.alive
                                ? 'border-rose-500/30 bg-rose-950/40 text-rose-300'
                                : isTurn
                                  ? 'border-[#e5c158] bg-[#2a2110] text-[#fde68a]'
                                  : 'border-white/15 bg-white/[0.06] text-slate-200'
                            }`}
                          >
                            {player.alive ? (
                              <User className="h-[15px] w-[15px]" />
                            ) : (
                              <Skull className="h-[15px] w-[15px]" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-[5px]">
                              <span className="truncate text-[12.5px] font-bold text-white">
                                {player.nickname}
                              </span>
                              {isMe && (
                                <span className="shrink-0 text-[10px] font-bold text-[#f3da99]">
                                  (أنت)
                                </span>
                              )}
                            </div>
                            <p className="tabular-nums text-[10px] font-medium text-[#9ca3af]">
                              {!player.alive
                                ? `مقصى${player.revealedCards.length ? ` • ${player.revealedCards.map((r) => COUP_ROLES[r].nameAr).join('، ')}` : ''}`
                                : isTurn
                                  ? 'دوره الآن'
                                  : `${player.hiddenCount} نفوذ متبقٍ`}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-[6px]">
                          <span className="tabular-nums inline-flex items-center gap-[4px] rounded-full border border-[#e5c15840] bg-[#e5c1581a] px-[8px] py-[3px] text-[11px] font-bold text-[#fde68a]">
                            <Coins className="h-[11px] w-[11px]" />
                            {player.coins}
                          </span>
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <div className="mt-[14px] min-h-0 flex-1 space-y-[7px] overflow-y-auto pl-[2px]">
                  {publicState.logs.length === 0 ? (
                    <div className="flex h-[100px] items-center justify-center rounded-[14px] border border-white/8 bg-white/[0.03] text-[12px] text-[#9ca3af]">
                      لا توجد أحداث مسجّلة بعد.
                    </div>
                  ) : (
                    publicState.logs.map((log) => (
                      <div
                        key={log.id}
                        className="rounded-[12px] border border-white/8 bg-white/[0.04] px-[11px] py-[9px] text-[11.5px] leading-[1.55] text-slate-200"
                      >
                        {log.text}
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* Footer Actions (3 × 46px rows matching 105:2) */}
            <div className="mt-[14px] space-y-[8px] border-t border-white/10 pt-[14px]">
              <button
                type="button"
                onClick={() => {
                  onClose()
                  onOpenRulebook()
                }}
                className="flex h-[46px] w-full items-center justify-between rounded-[14px] border border-[#e5c1584d] bg-[#17130cd9] px-[14px] text-[13px] font-bold text-[#fde68a] transition hover:brightness-110"
              >
                <span className="flex items-center gap-[9px]">
                  <BookOpen className="h-[16px] w-[16px]" />
                  دليل قوانين انقلاب
                </span>
              </button>

              <button
                type="button"
                onClick={() => setLogsExpanded((prev) => !prev)}
                className="flex h-[46px] w-full items-center justify-between rounded-[14px] border border-white/12 bg-white/[0.05] px-[14px] text-[13px] font-bold text-white transition hover:bg-white/[0.09]"
              >
                <span className="flex items-center gap-[9px]">
                  <ScrollText className="h-[16px] w-[16px] text-[#cbd5e1]" />
                  {logsExpanded ? 'عرض قائمة اللاعبين' : 'سجل أحداث الجولة'}
                </span>
                <ChevronDown
                  className={`h-[15px] w-[15px] text-[#9ca3af] transition-transform ${
                    logsExpanded ? 'rotate-180' : ''
                  }`}
                />
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose()
                  onLeaveMatch()
                }}
                className="flex h-[46px] w-full items-center justify-between rounded-[14px] border border-[#ef44444d] bg-[#220e12d9] px-[14px] text-[13px] font-bold text-[#fca5a5] transition hover:brightness-110"
              >
                <span className="flex items-center gap-[9px]">
                  <LogOut className="h-[16px] w-[16px]" />
                  مغادرة طاولة اللعب
                </span>
              </button>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
