import { useState } from 'react'
import {
  BookOpen,
  Crown,
  Eye,
  Flame,
  Menu,
  Scale,
  Search,
  Skull,
  User,
  Vote,
} from 'lucide-react'
import type {
  ExecutivePowerType,
  HitlerPublicPlayer,
  HitlerPublicState,
  HitlerSecretState,
} from '../../lib/secretHitler/types'
import { HITLER_POLICY_CARDS, HITLER_ROLE_CARDS } from './hitlerAssets'

interface CouncilTableViewProps {
  publicState: HitlerPublicState
  secretState: HitlerSecretState
  myPlayerId: string
  eligibleChancellorIds: string[]
  submitting: boolean
  onNominate: (candidateId: string) => void
  onOpenVoteModal: () => void
  onOpenLegislativeModal: () => void
  onOpenExecutiveModal: () => void
  onOpenRulebook: () => void
  onOpenDrawer: () => void
}

function getFascistSlotPower(
  playerCount: number,
  slotIndex: number
): { label: string; icon: 'search' | 'peek' | 'election' | 'kill' | 'win' | 'none' } {
  // slotIndex is 0..5 (representing policy #1..#6)
  if (slotIndex === 5) return { label: 'فوز', icon: 'win' }
  if (slotIndex === 3) return { label: 'إعدام', icon: 'kill' }
  if (slotIndex === 4) return { label: 'إعدام+نقض', icon: 'kill' }

  if (playerCount <= 6) {
    if (slotIndex === 2) return { label: 'اطلاع', icon: 'peek' }
    return { label: '', icon: 'none' }
  }
  if (playerCount <= 8) {
    if (slotIndex === 1) return { label: 'كشف', icon: 'search' }
    if (slotIndex === 2) return { label: 'انتخاب', icon: 'election' }
    return { label: '', icon: 'none' }
  }
  // 9-10 players
  if (slotIndex === 0 || slotIndex === 1) return { label: 'كشف', icon: 'search' }
  if (slotIndex === 2) return { label: 'انتخاب', icon: 'election' }
  return { label: '', icon: 'none' }
}

const POWER_NAMES_AR: Record<ExecutivePowerType, string> = {
  investigate_loyalty: 'التحقق من الهوية',
  special_election: 'انتخاب خاص',
  policy_peek: 'الاطلاع على القوانين',
  execution: 'قرار الإعدام',
}

function getPhaseSubtitle(
  state: HitlerPublicState,
  myPlayerId: string
): string {
  const pres = state.players[state.presidentIndex]
  const presName = pres?.playerId === myPlayerId ? 'أنت' : pres?.nickname ?? 'الرئيس'
  switch (state.phase) {
    case 'nomination':
      return pres?.playerId === myPlayerId
        ? 'دورك كرئيس: اختر المستشار المرشح'
        : `الرئيس (${presName}) يختار المستشار`
    case 'voting':
      return 'التصويت السري على الحكومة'
    case 'vote_results':
      return 'نتائج التصويت'
    case 'legislative_president':
      return `الجلسة التشريعية • الرئيس (${presName}) يدرس القوانين`
    case 'legislative_chancellor': {
      const chan = state.players.find((p) => p.playerId === state.chancellorId)
      const chanName = chan?.playerId === myPlayerId ? 'أنت' : chan?.nickname ?? 'المستشار'
      return state.vetoRequested
        ? `طلب نقض • بانتظار قرار الرئيس (${presName})`
        : `الجلسة التشريعية • المستشار (${chanName}) يختار قانوناً`
    }
    case 'policy_enacted':
      return 'تم تمرير قانون جديد'
    case 'chaos_enacted':
      return 'فوضى دستورية!'
    case 'executive_power':
      return state.activePower
        ? `صلاحية رئاسية: ${POWER_NAMES_AR[state.activePower]}`
        : 'صلاحية رئاسية'
    case 'game_over':
      return 'انتهت المباراة'
    default:
      return ''
  }
}

function getSeatPosition(index: number, total: number): { left: string; top: string } {
  // Put seat 0 (me) at bottom center (90 deg), distribute others clockwise
  const angleRad = Math.PI / 2 + (index / total) * Math.PI * 2
  const rx = 41
  const ry = 39
  const left = 50 + rx * Math.cos(angleRad)
  const top = 50 + ry * Math.sin(angleRad)
  return { left: `${left.toFixed(1)}%`, top: `${top.toFixed(1)}%` }
}

export function CouncilTableView({
  publicState,
  secretState,
  myPlayerId,
  eligibleChancellorIds,
  submitting,
  onNominate,
  onOpenVoteModal,
  onOpenLegislativeModal,
  onOpenExecutiveModal,
  onOpenRulebook,
  onOpenDrawer,
}: CouncilTableViewProps) {
  const [peeking, setPeeking] = useState(false)

  const president = publicState.players[publicState.presidentIndex]
  const isMePresident = president?.playerId === myPlayerId
  const isMeChancellor = publicState.chancellorId === myPlayerId
  const me = publicState.players.find((p) => p.playerId === myPlayerId)
  const isMyNomination = publicState.phase === 'nomination' && isMePresident

  // Reorder players so `myPlayerId` is always seat 0 (bottom center)
  const myIdx = Math.max(
    0,
    publicState.players.findIndex((p) => p.playerId === myPlayerId)
  )
  const rotatedPlayers: HitlerPublicPlayer[] = [
    ...publicState.players.slice(myIdx),
    ...publicState.players.slice(0, myIdx),
  ]

  const canVoteNow =
    publicState.phase === 'voting' && Boolean(me?.alive) && !me?.hasVoted

  const canDoLegislative =
    (publicState.phase === 'legislative_president' && isMePresident) ||
    (publicState.phase === 'legislative_chancellor' &&
      ((!publicState.vetoRequested && isMeChancellor) ||
        (publicState.vetoRequested && isMePresident)))

  const canDoExecutive =
    publicState.phase === 'executive_power' && isMePresident

  const renderPrimaryCta = () => {
    if (isMyNomination) {
      return (
        <div className="figma-rim-gold flex flex-1 items-center justify-center gap-[8px] rounded-full bg-[#1b150bd9] px-[14px] py-[12px] text-center">
          <Crown className="h-[16px] w-[16px] shrink-0 text-[#f5b841]" />
          <span className="text-[12.5px] font-bold text-[#fde68a]">
            اضغط على لاعب متاح لترشيحه مستشاراً
          </span>
        </div>
      )
    }

    if (canVoteNow) {
      return (
        <button
          type="button"
          onClick={onOpenVoteModal}
          className="btn-gold-3d flex flex-1 items-center justify-center gap-[8px] rounded-full px-[16px] py-[12px] text-[13.5px] font-extrabold text-[#110d05]"
        >
          <Vote className="h-[16px] w-[16px]" />
          صوّت الآن (نعم / لا)
        </button>
      )
    }

    if (canDoLegislative) {
      return (
        <button
          type="button"
          onClick={onOpenLegislativeModal}
          className="btn-gold-3d flex flex-1 items-center justify-center gap-[8px] rounded-full px-[16px] py-[12px] text-[13.5px] font-extrabold text-[#110d05]"
        >
          <Scale className="h-[16px] w-[16px]" />
          {publicState.vetoRequested ? 'الرد على طلب النقض' : 'اتخاذ القرار التشريعي'}
        </button>
      )
    }

    if (canDoExecutive) {
      return (
        <button
          type="button"
          onClick={onOpenExecutiveModal}
          className="btn-crimson-3d flex flex-1 items-center justify-center gap-[8px] rounded-full px-[16px] py-[12px] text-[13.5px] font-extrabold text-white"
        >
          <Flame className="h-[16px] w-[16px]" />
          استخدام الصلاحية الرئاسية
        </button>
      )
    }

    return (
      <div className="figma-rim flex flex-1 items-center justify-center rounded-full bg-[#111117e6] px-[14px] py-[12px] text-center">
        <span className="text-[12px] font-semibold text-[#d1d5db]">
          {getPhaseSubtitle(publicState, myPlayerId)}
        </span>
      </div>
    )
  }

  return (
    <div className="relative flex min-h-dvh w-full flex-col justify-between px-[14px] pb-[18px] pt-[14px] md:px-[22px]">
      {/* Top HUD */}
      <header className="flex items-center justify-between gap-[10px]">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-[6px]">
            <span className="tabular-nums rounded-full border border-[#f5b8414d] bg-[#1a140bd9] px-[10px] py-[3px] text-[11px] font-bold text-[#fde68a]">
              الجولة {publicState.round}
            </span>
            <span className="tabular-nums rounded-full border border-white/10 bg-white/[0.05] px-[9px] py-[3px] text-[10.5px] font-semibold text-[#cbd5e1]">
              الرزمة {publicState.drawPileCount}
            </span>
          </div>
          <p className="mt-[4px] truncate text-[12px] font-semibold text-[#9ca3af]">
            {getPhaseSubtitle(publicState, myPlayerId)}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-[8px]">
          <button
            type="button"
            onClick={onOpenRulebook}
            aria-label="قواعد اللعبة"
            className="figma-rim flex size-[36px] items-center justify-center rounded-full bg-white/[0.06] text-white transition hover:bg-white/[0.12]"
          >
            <BookOpen className="h-[16px] w-[16px]" />
          </button>
          <button
            type="button"
            onClick={onOpenDrawer}
            aria-label="قائمة الطاولة"
            className="figma-rim flex size-[36px] items-center justify-center rounded-full bg-white/[0.06] text-white transition hover:bg-white/[0.12]"
          >
            <Menu className="h-[17px] w-[17px]" />
          </button>
        </div>
      </header>

      {/* Policy Tracks */}
      <section className="mt-[10px] space-y-[8px]">
        {/* Liberal Track (5 slots) */}
        <div className="rounded-[18px] border border-[#38bdf840] bg-[#091521cc] px-[12px] py-[9px] shadow-[0_8px_20px_rgba(0,0,0,0.45)]">
          <div className="mb-[6px] flex items-center justify-between">
            <span className="text-[11.5px] font-bold text-[#7dd3fc]">
              القوانين الليبرالية
            </span>
            <span className="tabular-nums text-[11.5px] font-extrabold text-[#bae6fd]">
              {publicState.liberalPolicies} / 5
            </span>
          </div>
          <div className="grid grid-cols-5 gap-[7px]">
            {Array.from({ length: 5 }, (_, idx) => {
              const filled = idx < publicState.liberalPolicies
              return (
                <div
                  key={idx}
                  className={`relative aspect-[2/3] overflow-hidden rounded-[9px] border transition-all ${
                    filled
                      ? 'border-[#38bdf8] shadow-[0_0_12px_rgba(56,189,248,0.35)]'
                      : 'border-[#38bdf82e] bg-[#071019]/80'
                  }`}
                >
                  {filled ? (
                    <img
                      src={HITLER_POLICY_CARDS.liberal}
                      alt="قانون ليبرالي"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center">
                      <span className="tabular-nums text-[10px] font-bold text-[#38bdf855]">
                        {idx + 1}
                      </span>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>

        {/* Fascist Track (6 slots) */}
        <div className="rounded-[18px] border border-[#ef444440] bg-[#1b0b0dcc] px-[12px] py-[9px] shadow-[0_8px_20px_rgba(0,0,0,0.45)]">
          <div className="mb-[6px] flex items-center justify-between">
            <span className="text-[11.5px] font-bold text-[#fca5a5]">
              القوانين الفاشية
            </span>
            <span className="tabular-nums text-[11.5px] font-extrabold text-[#fecaca]">
              {publicState.fascistPolicies} / 6
            </span>
          </div>
          <div className="grid grid-cols-6 gap-[6px]">
            {Array.from({ length: 6 }, (_, idx) => {
              const filled = idx < publicState.fascistPolicies
              const power = getFascistSlotPower(publicState.players.length, idx)
              return (
                <div
                  key={idx}
                  className={`relative aspect-[2/3] overflow-hidden rounded-[8px] border transition-all ${
                    filled
                      ? 'border-[#ef4444] shadow-[0_0_12px_rgba(239,68,68,0.38)]'
                      : 'border-[#ef44442e] bg-[#13080a]/80'
                  }`}
                >
                  {filled ? (
                    <img
                      src={HITLER_POLICY_CARDS.fascist}
                      alt="قانون فاشي"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center gap-[2px] px-[2px] text-center">
                      {power.icon === 'search' && (
                        <Search className="h-[11px] w-[11px] text-[#fca5a5b3]" />
                      )}
                      {power.icon === 'peek' && (
                        <Eye className="h-[11px] w-[11px] text-[#fca5a5b3]" />
                      )}
                      {power.icon === 'election' && (
                        <Crown className="h-[11px] w-[11px] text-[#fca5a5b3]" />
                      )}
                      {power.icon === 'kill' && (
                        <Skull className="h-[11px] w-[11px] text-[#fca5a5cc]" />
                      )}
                      {power.icon === 'win' && (
                        <Flame className="h-[11px] w-[11px] text-[#ef4444]" />
                      )}
                      {power.label ? (
                        <span className="text-[8px] font-bold leading-[1.1] text-[#fca5a5cc]">
                          {power.label}
                        </span>
                      ) : (
                        <span className="tabular-nums text-[9.5px] font-bold text-[#ef44444d]">
                          {idx + 1}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Oval Council Table */}
      <section className="relative my-[8px] flex min-h-[270px] flex-1 items-center justify-center">
        {/* Oval Ring */}
        <div className="relative h-[240px] w-full max-w-[356px] rounded-[120px] border border-white/12 bg-[radial-gradient(ellipse_at_center,rgba(28,28,36,0.72)_0%,rgba(12,12,17,0.92)_72%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_20px_40px_rgba(0,0,0,0.7)] md:h-[270px] md:max-w-[440px]">
          {/* Center Chaos Tracker */}
          <div className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-[5px] rounded-[16px] border border-white/10 bg-[#0b0b0fe6] px-[14px] py-[8px]">
            <span className="tabular-nums text-[10.5px] font-bold text-[#d1d5db]">
              مؤشر الفوضى: {publicState.electionTracker} / 3
            </span>
            <div className="flex items-center gap-[7px]">
              {[0, 1, 2].map((dot) => {
                const active = dot < publicState.electionTracker
                return (
                  <span
                    key={dot}
                    className={`size-[9px] rounded-full transition-all ${
                      active
                        ? 'bg-[#ef4444] shadow-[0_0_8px_rgba(239,68,68,0.75)]'
                        : 'border border-white/20 bg-white/[0.06]'
                    }`}
                  />
                )
              })}
            </div>
          </div>

          {/* Player Seats */}
          {rotatedPlayers.map((player, idx) => {
            const pos = getSeatPosition(idx, rotatedPlayers.length)
            const isPres = president?.playerId === player.playerId
            const isChan = publicState.chancellorId === player.playerId
            const isCand = publicState.chancellorCandidateId === player.playerId
            const isPrevChan = publicState.lastChancellorId === player.playerId
            const isMe = player.playerId === myPlayerId
            const isEligible =
              isMyNomination && eligibleChancellorIds.includes(player.playerId)

            return (
              <button
                key={player.playerId}
                type="button"
                disabled={!isEligible || submitting}
                onClick={() => {
                  if (isEligible) onNominate(player.playerId)
                }}
                style={{ left: pos.left, top: pos.top }}
                className={`absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-[3px] transition-transform ${
                  isEligible
                    ? 'z-20 cursor-pointer hover:scale-105 active:scale-95'
                    : 'cursor-default'
                }`}
              >
                <div
                  className={`relative flex size-[42px] items-center justify-center rounded-full border bg-[#121218] shadow-[0_6px_14px_rgba(0,0,0,0.65)] ${
                    !player.alive
                      ? 'border-white/10 opacity-45'
                      : isEligible
                        ? 'border-[#f5b841] ring-2 ring-[#f5b841]/45'
                        : isPres
                          ? 'border-[#f5b841]'
                          : isChan || isCand
                            ? 'border-[#10b981]'
                            : isMe
                              ? 'border-white/35'
                              : 'border-white/15'
                  }`}
                >
                  {!player.alive ? (
                    <Skull className="h-[17px] w-[17px] text-[#ef4444]" />
                  ) : (
                    <User className="h-[17px] w-[17px] text-[#e5e7eb]" />
                  )}

                  {isPres && player.alive && (
                    <span
                      title="الرئيس"
                      className="absolute -right-[4px] -top-[4px] flex size-[18px] items-center justify-center rounded-full border border-[#fde68a] bg-[#b45309] text-white shadow"
                    >
                      <Crown className="h-[10px] w-[10px]" />
                    </span>
                  )}
                </div>

                <span
                  className={`max-w-[74px] truncate rounded-full px-[7px] py-[1.5px] text-[10px] font-bold ${
                    isMe
                      ? 'bg-[#f5b84126] text-[#fde68a]'
                      : 'bg-[#0b0b10d9] text-[#e5e7eb]'
                  }`}
                >
                  {isMe ? 'أنت' : player.nickname}
                </span>

                {(isChan || isCand || isPrevChan || !player.alive) && (
                  <span
                    className={`rounded-full px-[6px] py-[1px] text-[8.5px] font-bold ${
                      !player.alive
                        ? 'bg-[#7f1d1d]/80 text-[#fecaca]'
                        : isChan || isCand
                          ? 'bg-[#065f46]/85 text-[#a7f3d0]'
                          : 'bg-white/10 text-[#9ca3af]'
                    }`}
                  >
                    {!player.alive
                      ? 'مُعدم'
                      : isChan
                        ? 'المستشار'
                        : isCand
                          ? 'مرشح'
                          : 'مستشار سابق'}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </section>

      {/* Peek Floating Card (while holding) */}
      {peeking && (
        <div className="pointer-events-none fixed inset-x-0 bottom-[82px] z-40 flex justify-center px-[18px]">
          <div className="figma-rim-gold flex items-center gap-[12px] rounded-[20px] bg-[#0e0e13f5] p-[12px] shadow-[0_18px_40px_rgba(0,0,0,0.9)] backdrop-blur-md">
            <div className="aspect-[2/3] w-[62px] shrink-0 overflow-hidden rounded-[10px] border border-white/15">
              <img
                src={HITLER_ROLE_CARDS[secretState.myRole]}
                alt="هويتك"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="max-w-[220px] text-right">
              <p className="text-[13px] font-extrabold text-white">
                {secretState.myRole === 'liberal'
                  ? 'ليبرالي'
                  : secretState.myRole === 'fascist'
                    ? 'فاشي'
                    : 'الفوهر'}
              </p>
              <p className="mt-[2px] text-[11px] text-[#cbd5e1]">
                {secretState.myParty === 'liberal'
                  ? 'حزب الليبراليين'
                  : 'حزب الفاشيين'}
              </p>
              {secretState.knownFascists.length > 0 && (
                <p className="mt-[4px] text-[10.5px] font-semibold text-[#fca5a5]">
                  الحلفاء:{' '}
                  {secretState.knownFascists
                    .map((f) => `${f.nickname}${f.role === 'fuhrer' ? ' (الفوهر)' : ''}`)
                    .join('، ')}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Bottom Split Dock */}
      <footer className="flex items-center gap-[10px]">
        {renderPrimaryCta()}

        <button
          type="button"
          onPointerDown={() => setPeeking(true)}
          onPointerUp={() => setPeeking(false)}
          onPointerLeave={() => setPeeking(false)}
          onPointerCancel={() => setPeeking(false)}
          onContextMenu={(e) => e.preventDefault()}
          className="figma-rim flex shrink-0 select-none touch-none items-center gap-[6px] rounded-full bg-[#14141af2] px-[14px] py-[12px] text-[12px] font-bold text-[#fde68a] transition active:scale-95"
        >
          <Eye className="h-[15px] w-[15px]" />
          هويتك السرية
        </button>
      </footer>
    </div>
  )
}
