import { useState } from 'react'
import {
  BookOpen,
  Crown,
  Eye,
  Fingerprint,
  Flame,
  Menu,
  Scale,
  Search,
  Shield,
  Skull,
  Sparkles,
  Star,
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

function getHeaderLabels(
  state: HitlerPublicState,
  myPlayerId: string
): { eyebrow: string; title: string } {
  const pres = state.players[state.presidentIndex]
  const presName = pres?.playerId === myPlayerId ? 'أنت' : pres?.nickname ?? 'الرئيس'

  switch (state.phase) {
    case 'nomination':
      return {
        eyebrow: `الجولة ${state.round} • مرحلة الترشيح`,
        title:
          pres?.playerId === myPlayerId
            ? 'اختر المستشار من الطاولة'
            : `الرئيس ${presName} يختار المستشار...`,
      }
    case 'voting':
      return {
        eyebrow: `الجولة ${state.round} • التصويت السري`,
        title: 'التصويت على الحكومة المقترحة',
      }
    case 'vote_results':
      return {
        eyebrow: `الجولة ${state.round} • نتائج التصويت`,
        title: 'إعلان نتيجة التصويت',
      }
    case 'legislative_president':
      return {
        eyebrow: `الجولة ${state.round} • الجلسة التشريعية`,
        title: `الرئيس ${presName} يدرس القوانين...`,
      }
    case 'legislative_chancellor': {
      const chan = state.players.find((p) => p.playerId === state.chancellorId)
      const chanName = chan?.playerId === myPlayerId ? 'أنت' : chan?.nickname ?? 'المستشار'
      return {
        eyebrow: `الجولة ${state.round} • الجلسة التشريعية`,
        title: state.vetoRequested
          ? `طلب نقض • بانتظار ${presName}`
          : `المستشار ${chanName} يختار قانوناً...`,
      }
    }
    case 'executive_power':
      return {
        eyebrow: `الجولة ${state.round} • صلاحية رئاسية`,
        title: state.activePower ? POWER_NAMES_AR[state.activePower] : 'صلاحية رئاسية',
      }
    default:
      return {
        eyebrow: `الجولة ${state.round}`,
        title: 'طاولة المجلس',
      }
  }
}

function getSeatPosition(index: number, total: number): { left: string; top: string } {
  // Seat 0 (you) at bottom center (90 deg), others clockwise around the vertical oval
  const angleRad = Math.PI / 2 + (index / total) * Math.PI * 2
  const rx = 46
  const ry = 46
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

  const header = getHeaderLabels(publicState, myPlayerId)

  const renderPrimaryDockButton = () => {
    if (isMyNomination) {
      return (
        <div className="btn-gold-3d flex flex-1 items-center justify-center rounded-full px-[14px] py-[14px] text-center text-[13.5px] font-extrabold text-[#110d05]">
          اختر المستشار من الطاولة
        </div>
      )
    }

    if (canVoteNow) {
      return (
        <button
          type="button"
          onClick={onOpenVoteModal}
          className="btn-gold-3d flex flex-1 items-center justify-center gap-[8px] rounded-full px-[14px] py-[14px] text-[13.5px] font-extrabold text-[#110d05]"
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
          className="btn-gold-3d flex flex-1 items-center justify-center gap-[8px] rounded-full px-[14px] py-[14px] text-[13.5px] font-extrabold text-[#110d05]"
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
          className="btn-crimson-3d flex flex-1 items-center justify-center gap-[8px] rounded-full px-[14px] py-[14px] text-[13.5px] font-extrabold text-white"
        >
          <Flame className="h-[16px] w-[16px]" />
          استخدام الصلاحية الرئاسية
        </button>
      )
    }

    return (
      <div className="figma-rim flex flex-1 items-center justify-center rounded-full bg-[#121217f2] px-[14px] py-[14px] text-center">
        <span className="truncate text-[12px] font-bold text-[#d1d5db]">
          {header.title}
        </span>
      </div>
    )
  }

  return (
    <div className="relative flex min-h-dvh w-full flex-col justify-between px-[16px] pb-[18px] pt-[14px]">
      {/* Top HUD (06_Council_Table) */}
      <header className="flex items-center justify-between gap-[10px]">
        <button
          type="button"
          onClick={onOpenDrawer}
          aria-label="قائمة الطاولة"
          className="figma-rim flex size-[38px] shrink-0 items-center justify-center rounded-full bg-[#121216]/90 text-white transition hover:bg-white/[0.1]"
        >
          <Menu className="h-[17px] w-[17px]" />
        </button>

        <div className="min-w-0 flex-1 text-center">
          <p className="tabular-nums truncate text-[11px] font-bold text-[#f5b841]">
            {header.eyebrow}
          </p>
          <h1 className="mt-[2px] truncate text-[15.5px] font-extrabold text-white">
            {header.title}
          </h1>
        </div>

        <button
          type="button"
          onClick={onOpenRulebook}
          aria-label="قواعد اللعبة"
          className="figma-rim flex size-[38px] shrink-0 items-center justify-center rounded-full bg-[#121216]/90 text-[#f5b841] transition hover:bg-white/[0.1]"
        >
          <BookOpen className="h-[17px] w-[17px]" />
        </button>
      </header>

      {/* Oval Council Table (generous vertical oval matching 06_Council_Table) */}
      <section className="relative my-[10px] flex min-h-[300px] flex-1 items-center justify-center py-[12px]">
        <div className="relative h-[268px] w-[238px] rounded-[130px] border border-[#f5b84138] bg-[radial-gradient(ellipse_at_center,rgba(24,24,30,0.78)_0%,rgba(10,10,14,0.95)_75%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_22px_48px_rgba(0,0,0,0.78)] md:h-[296px] md:w-[276px]">
          {/* Center Shield + Chaos Tracker */}
          <div className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-[8px]">
            <div className="flex size-[44px] items-center justify-center rounded-full border border-[#f5b84138] bg-[#14120e]/90 shadow-[0_0_20px_rgba(245,184,65,0.12)]">
              <Shield className="h-[20px] w-[20px] text-[#f5b84180]" />
            </div>

            <div className="flex flex-col items-center gap-[5px] rounded-[14px] border border-white/10 bg-[#0d0d12f2] px-[14px] py-[7px] shadow-[0_6px_16px_rgba(0,0,0,0.6)]">
              <span className="tabular-nums whitespace-nowrap text-[11px] font-bold text-[#e5e7eb]">
                مؤشر الفوضى: {publicState.electionTracker} / 3
              </span>
              <div className="flex items-center gap-[6px]">
                {[0, 1, 2].map((dot) => {
                  const active = dot < publicState.electionTracker
                  return (
                    <span
                      key={dot}
                      className={`size-[8px] rounded-full transition-all ${
                        active
                          ? 'bg-[#f5b841] shadow-[0_0_8px_rgba(245,184,65,0.85)]'
                          : 'border border-white/25 bg-transparent'
                      }`}
                    />
                  )
                })}
              </div>
            </div>
          </div>

          {/* Perimeter Seats */}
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
                className={`absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center transition-transform ${
                  isEligible
                    ? 'z-20 cursor-pointer hover:scale-105 active:scale-95'
                    : 'z-10 cursor-default'
                }`}
              >
                {/* Avatar Ring */}
                <div
                  className={`relative flex items-center justify-center rounded-full border-2 bg-[#14141a] shadow-[0_8px_18px_rgba(0,0,0,0.75)] ${
                    isPres || isChan || isCand ? 'size-[46px]' : 'size-[40px]'
                  } ${
                    !player.alive
                      ? 'border-white/10 opacity-45'
                      : isEligible
                        ? 'border-[#f5b841] ring-4 ring-[#f5b841]/30'
                        : isPres
                          ? 'border-[#f5b841] shadow-[0_0_18px_rgba(245,184,65,0.35)]'
                          : isChan || isCand
                            ? 'border-[#2dd4bf] shadow-[0_0_16px_rgba(45,212,191,0.3)]'
                            : 'border-white/20'
                  }`}
                >
                  {!player.alive ? (
                    <Skull className="h-[17px] w-[17px] text-[#ef4444]" />
                  ) : (
                    <User className="h-[17px] w-[17px] text-[#d1d5db]" />
                  )}
                </div>

                {/* Name Pill */}
                <span className="-mt-[6px] max-w-[82px] truncate rounded-full border border-white/10 bg-[#101015f5] px-[9px] py-[2px] text-[10.5px] font-bold text-white shadow">
                  {isMe ? `${player.nickname} (أنت)` : player.nickname}
                </span>

                {/* Role / Status Pill */}
                {(isPres || isChan || isCand || isPrevChan || !player.alive) && (
                  <span
                    className={`mt-[2px] rounded-full px-[8px] py-[1.5px] text-[9px] font-extrabold ${
                      !player.alive
                        ? 'bg-[#7f1d1d] text-[#fecaca]'
                        : isPres
                          ? 'bg-[#f5b841] text-[#110d05]'
                          : isChan || isCand
                            ? 'bg-[#14b8a6] text-[#042f2e]'
                            : 'border border-white/10 bg-[#181820] text-[#9ca3af]'
                    }`}
                  >
                    {!player.alive
                      ? 'مُعدم'
                      : isPres
                        ? 'الرئيس'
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

      {/* Stacked Policy Boards (matching 06_Council_Table proportions) */}
      <section className="space-y-[10px]">
        {/* Liberal Board (5 slots, 59x84 ratio) */}
        <div className="rounded-[18px] border border-[#38bdf840] bg-[#0b1017]/95 p-[10px] shadow-[0_10px_24px_rgba(0,0,0,0.55)]">
          <div className="mb-[8px] flex items-center justify-between">
            <span className="text-[12.5px] font-extrabold text-[#7dd3fc]">
              القوانين الليبرالية
            </span>
            <span className="tabular-nums rounded-full border border-[#38bdf84d] bg-[#0f1d2b] px-[10px] py-[2px] text-[11px] font-extrabold text-[#7dd3fc]">
              {publicState.liberalPolicies} / 5
            </span>
          </div>

          <div className="grid grid-cols-5 gap-[8px]">
            {Array.from({ length: 5 }, (_, idx) => {
              const filled = idx < publicState.liberalPolicies
              const isWinSlot = idx === 4
              return (
                <div
                  key={idx}
                  className={`relative aspect-[59/84] overflow-hidden rounded-[9px] transition-all ${
                    filled
                      ? 'border border-[#38bdf8] shadow-[0_0_12px_rgba(56,189,248,0.3)]'
                      : isWinSlot
                        ? 'border border-[#38bdf855] bg-[#09121c]'
                        : 'border border-dashed border-[#38bdf833] bg-[#080e15]'
                  }`}
                >
                  {filled ? (
                    <img
                      src={HITLER_POLICY_CARDS.liberal}
                      alt="قانون ليبرالي"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center gap-[4px]">
                      {isWinSlot ? (
                        <Star className="h-[13px] w-[13px] fill-[#f5b841] text-[#f5b841]" />
                      ) : (
                        <Sparkles className="h-[12px] w-[12px] text-[#38bdf8]" />
                      )}
                      <span className="text-[9.5px] font-bold text-[#94a3b8]">
                        {isWinSlot ? 'فوز' : 'ليبرالي'}
                      </span>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>

        {/* Fascist Board (6 slots, 48x70 ratio) */}
        <div className="rounded-[18px] border border-[#ef444440] bg-[#160b0d]/95 p-[10px] shadow-[0_10px_24px_rgba(0,0,0,0.55)]">
          <div className="mb-[8px] flex items-center justify-between">
            <span className="text-[12.5px] font-extrabold text-[#fca5a5]">
              القوانين الفاشية
            </span>
            <span className="tabular-nums rounded-full border border-[#ef44444d] bg-[#2a1014] px-[10px] py-[2px] text-[11px] font-extrabold text-[#fca5a5]">
              {publicState.fascistPolicies} / 6
            </span>
          </div>

          <div className="grid grid-cols-6 gap-[8px]">
            {Array.from({ length: 6 }, (_, idx) => {
              const filled = idx < publicState.fascistPolicies
              const power = getFascistSlotPower(publicState.players.length, idx)
              const isWinSlot = idx === 5
              return (
                <div
                  key={idx}
                  className={`relative aspect-[48/70] overflow-hidden rounded-[8px] transition-all ${
                    filled
                      ? 'border border-[#f5b84180] shadow-[0_0_12px_rgba(239,68,68,0.35)]'
                      : isWinSlot
                        ? 'border border-[#f5b84155] bg-[#18100c]'
                        : 'border border-dashed border-[#ef444433] bg-[#11080a]'
                  }`}
                >
                  {filled ? (
                    <img
                      src={HITLER_POLICY_CARDS.fascist}
                      alt="قانون فاشي"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center gap-[3px] px-[2px] text-center">
                      {power.icon === 'search' && (
                        <Search className="h-[11px] w-[11px] text-[#fca5a5]" />
                      )}
                      {power.icon === 'peek' && (
                        <Eye className="h-[11px] w-[11px] text-[#fca5a5]" />
                      )}
                      {power.icon === 'election' && (
                        <Crown className="h-[11px] w-[11px] text-[#fca5a5]" />
                      )}
                      {power.icon === 'kill' && (
                        <Skull className="h-[11px] w-[11px] text-[#fca5a5]" />
                      )}
                      {power.icon === 'win' && (
                        <Star className="h-[12px] w-[12px] fill-[#f5b841] text-[#f5b841]" />
                      )}
                      <span className="text-[8px] font-bold leading-[1.15] text-[#cbd5e1]">
                        {power.label || `${idx + 1}`}
                      </span>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Peek Floating Card (while holding) */}
      {peeking && (
        <div className="pointer-events-none fixed inset-x-0 bottom-[86px] z-40 flex justify-center px-[18px]">
          <div className="figma-rim-gold flex items-center gap-[12px] rounded-[20px] bg-[#0e0e13f5] p-[12px] shadow-[0_18px_40px_rgba(0,0,0,0.92)] backdrop-blur-md">
            <div className="aspect-[2/3] w-[62px] shrink-0 overflow-hidden rounded-[10px] border border-white/15">
              <img
                src={HITLER_ROLE_CARDS[secretState.myRole]}
                alt="هويتك"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="max-w-[220px] text-right">
              <p className="text-[13.5px] font-extrabold text-white">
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

      {/* Bottom Split Action Dock (06_Council_Table) */}
      <footer className="mt-[12px] flex items-center gap-[10px]">
        {renderPrimaryDockButton()}

        <button
          type="button"
          onPointerDown={() => setPeeking(true)}
          onPointerUp={() => setPeeking(false)}
          onPointerLeave={() => setPeeking(false)}
          onPointerCancel={() => setPeeking(false)}
          onContextMenu={(e) => e.preventDefault()}
          className="figma-rim flex shrink-0 select-none touch-none items-center gap-[8px] rounded-full bg-[#131318f5] px-[14px] py-[9px] text-right transition active:scale-95"
        >
          <Fingerprint className="h-[16px] w-[16px] shrink-0 text-[#f5b841]" />
          <span className="flex flex-col leading-[1.2]">
            <span className="text-[11.5px] font-extrabold text-white">
              هويتك السرية
            </span>
            <span className="text-[9.5px] font-bold text-[#f5b841]">
              اضغط مطولاً
            </span>
          </span>
        </button>
      </footer>
    </div>
  )
}
