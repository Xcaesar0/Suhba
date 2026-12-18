import { useState } from 'react'
import { Flame, Scale, Skull, User, Vote } from 'lucide-react'
import { agreeVerb } from '../../lib/arabicGrammar'
import type {
  ExecutivePowerType,
  HitlerPublicPlayer,
  HitlerPublicState,
  HitlerSecretState,
} from '../../lib/secretHitler/types'
import { HITLER_ROLE_CARDS } from './hitlerAssets'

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
): { label: string; symbol: string; isWin?: boolean } {
  if (slotIndex === 5) return { label: 'فوز', symbol: '★', isWin: true }
  if (slotIndex === 3) return { label: 'إعدام', symbol: '✕' }
  if (slotIndex === 4) return { label: 'إعدام+نقض', symbol: '✕' }

  if (playerCount <= 6) {
    if (slotIndex === 2) return { label: 'كشف', symbol: '◉' }
    return { label: '', symbol: '•' }
  }
  if (playerCount <= 8) {
    if (slotIndex === 1) return { label: 'كشف', symbol: '◉' }
    if (slotIndex === 2) return { label: 'انتخاب', symbol: '♛' }
    return { label: '', symbol: '•' }
  }
  if (slotIndex === 0 || slotIndex === 1) return { label: 'كشف', symbol: '◉' }
  if (slotIndex === 2) return { label: 'انتخاب', symbol: '♛' }
  return { label: '', symbol: '•' }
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
            ? `${pres.nickname} (أنت) ${agreeVerb(pres.nickname, 'يختار', 'تختار')} المستشار...`
            : `الرئيس ${presName} ${agreeVerb(presName, 'يختار', 'تختار')} المستشار...`,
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
        title: `الرئيس ${presName} ${agreeVerb(presName, 'يدرس', 'تدرس')} القوانين...`,
      }
    case 'legislative_chancellor': {
      const chan = state.players.find((p) => p.playerId === state.chancellorId)
      const chanName = chan?.playerId === myPlayerId ? 'أنت' : chan?.nickname ?? 'المستشار'
      return {
        eyebrow: `الجولة ${state.round} • الجلسة التشريعية`,
        title: state.vetoRequested
          ? `طلب نقض • بانتظار ${presName}`
          : `المستشار ${chanName} ${agreeVerb(chan?.nickname, 'يختار', 'تختار')} قانوناً...`,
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

// Exact Figma 6-seat coordinates (relative to 358x384 stage) + clean radial fallback for 5, 7-10 players
const SIX_SEAT_COORDS: Array<{ left: string; top: string }> = [
  { left: '50%', top: '296px' }, // 0: Bottom center (you)
  { left: '44px', top: '200px' }, // 1: Lower left
  { left: '44px', top: '72px' }, // 2: Upper left
  { left: '50%', top: '0px' }, // 3: Top center
  { left: 'calc(100% - 44px)', top: '72px' }, // 4: Upper right
  { left: 'calc(100% - 44px)', top: '200px' }, // 5: Lower right
]

function getSeatStyle(index: number, total: number): { left: string; top: string; transform: string } {
  if (total === 6) {
    const coord = SIX_SEAT_COORDS[index]
    return {
      left: coord.left,
      top: coord.top,
      transform: 'translateX(-50%)',
    }
  }
  const angleRad = Math.PI / 2 + (index / total) * Math.PI * 2
  const left = 50 + 39 * Math.cos(angleRad)
  const top = 50 + 42 * Math.sin(angleRad)
  return {
    left: `${left.toFixed(1)}%`,
    top: `${top.toFixed(1)}%`,
    transform: 'translate(-50%, -50%)',
  }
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
        <div
          className="relative flex h-[52px] flex-1 items-center justify-center rounded-full border border-[#fef08abf] px-[14px] drop-shadow-[0_6px_7px_rgba(0,0,0,0.65)]"
        >
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 rounded-full bg-gradient-to-b from-[#fde047] via-[#f59e0b] to-[#b45309]"
          />
          <span className="relative z-10 text-center text-[12px] font-extrabold text-[#050507]">
            اختر المستشار من الطاولة
          </span>
          <div className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_-2px_2px_0_rgba(120,53,15,0.65),inset_0_1px_1px_0_rgba(255,255,255,0.55)]" />
        </div>
      )
    }

    if (canVoteNow) {
      return (
        <button
          type="button"
          onClick={onOpenVoteModal}
          className="relative flex h-[52px] flex-1 items-center justify-center gap-[6px] rounded-full border border-[#fef08abf] px-[14px] drop-shadow-[0_6px_7px_rgba(0,0,0,0.65)] transition active:scale-[0.98]"
        >
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 rounded-full bg-gradient-to-b from-[#fde047] via-[#f59e0b] to-[#b45309]"
          />
          <Vote className="relative z-10 h-[15px] w-[15px] text-[#050507]" />
          <span className="relative z-10 text-[12px] font-extrabold text-[#050507]">
            صوّت الآن (نعم / لا)
          </span>
          <div className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_-2px_2px_0_rgba(120,53,15,0.65),inset_0_1px_1px_0_rgba(255,255,255,0.55)]" />
        </button>
      )
    }

    if (canDoLegislative) {
      return (
        <button
          type="button"
          onClick={onOpenLegislativeModal}
          className="relative flex h-[52px] flex-1 items-center justify-center gap-[6px] rounded-full border border-[#fef08abf] px-[14px] drop-shadow-[0_6px_7px_rgba(0,0,0,0.65)] transition active:scale-[0.98]"
        >
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 rounded-full bg-gradient-to-b from-[#fde047] via-[#f59e0b] to-[#b45309]"
          />
          <Scale className="relative z-10 h-[15px] w-[15px] text-[#050507]" />
          <span className="relative z-10 text-[12px] font-extrabold text-[#050507]">
            {publicState.vetoRequested ? 'الرد على طلب النقض' : 'اتخاذ القرار التشريعي'}
          </span>
          <div className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_-2px_2px_0_rgba(120,53,15,0.65),inset_0_1px_1px_0_rgba(255,255,255,0.55)]" />
        </button>
      )
    }

    if (canDoExecutive) {
      return (
        <button
          type="button"
          onClick={onOpenExecutiveModal}
          className="btn-crimson-3d flex h-[52px] flex-1 items-center justify-center gap-[6px] rounded-full px-[14px] text-[12px] font-extrabold text-white"
        >
          <Flame className="h-[15px] w-[15px]" />
          استخدام الصلاحية الرئاسية
        </button>
      )
    }

    return (
      <div
        className="flex h-[52px] flex-1 items-center justify-center rounded-full border border-[#ffffff5c] px-[14px] backdrop-blur-[10px] drop-shadow-[0_6px_7px_rgba(0,0,0,0.65)]"
        style={{
          backgroundImage:
            'linear-gradient(90deg, rgba(255, 255, 255, 0.05) 0%, rgba(255, 255, 255, 0.05) 100%), linear-gradient(90deg, rgba(10, 10, 13, 0.82) 0%, rgba(10, 10, 13, 0.82) 100%)',
        }}
      >
        <span className="truncate text-[11.5px] font-bold text-[#d4d4d8]">
          {header.title}
        </span>
      </div>
    )
  }

  return (
    <div className="relative flex min-h-dvh w-full flex-col justify-between overflow-x-clip bg-gradient-to-b from-[#050507] via-[#08080a] to-[#050507] px-[16px] pb-[14px] pt-[14px]">
      {/* Dark Walnut / Obsidian Tabletop Texture Layer */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 opacity-[0.22]"
        style={{
          backgroundImage: "url('/assets/secret-hitler/wood-tabletop.svg')",
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />

      {/* Overhead Volumetric Spotlight SVG exported from Figma (78:4) */}
      <img
        src="/assets/secret-hitler/overhead-spotlight.svg"
        alt=""
        aria-hidden
        className="pointer-events-none fixed left-1/2 top-0 h-[520px] w-full max-w-[460px] -translate-x-1/2 object-cover opacity-90"
      />

      {/* Top HUD Header (78:8) */}
      <header className="relative z-10 flex h-[46px] items-center justify-between gap-[10px]">
        {/* Right in RTL: Council Roster Menu */}
        <button
          type="button"
          onClick={onOpenDrawer}
          aria-label="قائمة الطاولة"
          className="flex size-[40px] shrink-0 items-center justify-center rounded-full border border-[#ffffff57] backdrop-blur-[8px] drop-shadow-[0_6px_7px_rgba(0,0,0,0.65)] transition hover:bg-white/[0.1]"
          style={{
            backgroundImage:
              'linear-gradient(90deg, rgba(255, 255, 255, 0.05) 0%, rgba(255, 255, 255, 0.05) 100%), linear-gradient(90deg, rgba(10, 10, 13, 0.82) 0%, rgba(10, 10, 13, 0.82) 100%)',
          }}
        >
          <img
            src="/assets/secret-hitler/icon-hamburger.svg"
            alt=""
            className="h-[12px] w-[15px]"
          />
        </button>

        {/* Center Phase Status Stack */}
        <div className="flex min-w-0 flex-1 flex-col items-center justify-center gap-[2px] text-center">
          <p className="tabular-nums truncate text-[11px] font-semibold text-[#fde68a]">
            {header.eyebrow}
          </p>
          <h1 className="truncate text-[15px] font-extrabold text-white">
            {header.title}
          </h1>
        </div>

        {/* Left in RTL: Rulebook */}
        <button
          type="button"
          onClick={onOpenRulebook}
          aria-label="قواعد اللعبة"
          className="flex size-[40px] shrink-0 items-center justify-center rounded-full border border-[#ffffff57] backdrop-blur-[8px] drop-shadow-[0_6px_7px_rgba(0,0,0,0.65)] transition hover:bg-white/[0.1]"
          style={{
            backgroundImage:
              'linear-gradient(90deg, rgba(255, 255, 255, 0.05) 0%, rgba(255, 255, 255, 0.05) 100%), linear-gradient(90deg, rgba(10, 10, 13, 0.82) 0%, rgba(10, 10, 13, 0.82) 100%)',
          }}
        >
          <img
            src="/assets/secret-hitler/icon-open-book.svg"
            alt=""
            className="size-[15px]"
          />
        </button>
      </header>

      {/* Oval Council Table Stage (384px tall so full screen fits 844px cleanly) */}
      <section className="relative z-10 my-[6px] h-[384px] w-full">
        {/* Table_Oval_Rim (78:19) */}
        <div className="absolute left-1/2 top-[44px] h-[292px] w-[246px] -translate-x-1/2 rounded-[999px] border-[1.5px] border-[#ffffff70] bg-gradient-to-b from-[#18181e] via-[#111116] to-[#0c0c10] drop-shadow-[0_18px_18px_rgba(0,0,0,0.85)]">
          {/* Table_Inner_Felt (78:20) */}
          <div className="absolute left-[10px] top-[10px] flex h-[269px] w-[223px] items-center justify-center rounded-[999px] border border-[#f59e0b38] bg-[#08080b]">
            {/* Table_CenterTracker (78:21) */}
            <div className="flex flex-col items-center justify-center gap-[10px]">
              <img
                src="/assets/secret-hitler/council-emblem.svg"
                alt=""
                className="size-[52px]"
              />
              <div className="flex flex-col items-center justify-center gap-[6px] rounded-[14px] border border-[#ffffff26] bg-[#121217db] px-[14px] py-[7px]">
                <span className="tabular-nums whitespace-nowrap text-center text-[10px] font-bold text-[#d4d4d8]">
                  مؤشر الفوضى: {publicState.electionTracker} / 3
                </span>
                <div className="flex items-center gap-[7px]">
                  {[0, 1, 2].map((dot) => {
                    const active = dot < publicState.electionTracker
                    return (
                      <span
                        key={dot}
                        className={`size-[8px] rounded-full transition-all ${
                          active
                            ? 'bg-[#f59e0b] shadow-[0_0_8px_rgba(245,158,11,0.85)]'
                            : 'border border-white/25 bg-transparent'
                        }`}
                      />
                    )
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Perimeter Seats (78:30) */}
        <div className="relative h-full w-full">
          {rotatedPlayers.map((player, idx) => {
            const seatPos = getSeatStyle(idx, rotatedPlayers.length)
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
                style={seatPos}
                className={`absolute flex flex-col items-center justify-center gap-[3px] transition-transform ${
                  isEligible
                    ? 'z-20 cursor-pointer hover:scale-105 active:scale-95'
                    : 'z-10 cursor-default'
                }`}
              >
                {/* Avatar */}
                <div
                  className={`flex items-center justify-center rounded-full bg-[#121217f5] drop-shadow-[0_6px_7px_rgba(0,0,0,0.65)] ${
                    isMe
                      ? 'size-[52px]'
                      : isChan || isCand
                        ? 'size-[44px]'
                        : 'size-[42px]'
                  } ${
                    !player.alive
                      ? 'border border-white/10 opacity-45'
                      : isEligible
                        ? 'border-2 border-[#fbbf24] ring-4 ring-[#f59e0b40]'
                        : isPres
                          ? 'border-2 border-[#fbbf24e0] drop-shadow-[0_0_7px_rgba(245,158,11,0.38)]'
                          : isChan || isCand
                            ? 'border-[1.5px] border-[#22d3eec7]'
                            : 'border-[1.2px] border-[#ffffff33]'
                  }`}
                >
                  {!player.alive ? (
                    <Skull className="h-[17px] w-[17px] text-[#ef4444]" />
                  ) : (
                    <User className="h-[17px] w-[17px] text-[#a1a1aa]" />
                  )}
                </div>

                {/* Name_Label */}
                <span
                  className={`max-w-[84px] truncate rounded-full border border-[#ffffff24] bg-[#0a0a0de6] px-[8px] py-[2px] text-center font-bold text-white ${
                    isMe ? 'text-[10.5px]' : 'text-[9.5px]'
                  }`}
                >
                  {isMe ? `${player.nickname} (أنت)` : player.nickname}
                </span>

                {/* Role_Badge */}
                {!player.alive ? (
                  <span className="rounded-full border border-[#ef444466] bg-[#2a0f12] px-[7px] py-[2px] text-[8.5px] font-bold text-[#fca5a5]">
                    مُعدم
                  </span>
                ) : isPres ? (
                  <span className="rounded-full bg-gradient-to-b from-[#fde047] to-[#f59e0b] px-[7px] py-[2px] text-[8.5px] font-extrabold text-[#050507]">
                    الرئيس
                  </span>
                ) : isChan || isCand ? (
                  <span className="rounded-full border border-[#22d3ee8c] bg-[#06b6d438] px-[7px] py-[2px] text-[8.5px] font-bold text-[#a5f3fc]">
                    {isChan ? 'المستشار' : 'مرشح'}
                  </span>
                ) : isPrevChan ? (
                  <span className="rounded-full border border-[#ffffff29] bg-[#18181beb] px-[7px] py-[2px] text-[8px] font-semibold text-[#a1a1aa]">
                    مستشار سابق
                  </span>
                ) : null}
              </button>
            )
          })}
        </div>
      </section>

      {/* Policy_Boards_Stack (78:67) */}
      <section className="relative z-10 flex flex-col gap-[10px]">
        {/* Board_LiberalPolicies (78:68) */}
        <div
          className="flex h-[134px] w-full flex-col justify-between rounded-[18px] border border-[#ffffff5c] p-[12px] backdrop-blur-[10px] drop-shadow-[0_6px_7px_rgba(0,0,0,0.65)]"
          style={{
            backgroundImage:
              'linear-gradient(90deg, rgba(30, 58, 138, 0.14) 0%, rgba(30, 58, 138, 0.14) 100%), linear-gradient(90deg, rgba(10, 10, 13, 0.84) 0%, rgba(10, 10, 13, 0.84) 100%)',
          }}
        >
          <div className="flex w-full items-center justify-between">
            <span className="text-[12px] font-extrabold text-[#7dd3fc]">
              القوانين الليبرالية
            </span>
            <span
              dir="ltr"
              className="tabular-nums rounded-full border border-[#38bdf873] bg-[#38bdf82e] px-[8px] py-[2px] text-[9.5px] font-bold text-[#7dd3fc]"
            >
              {publicState.liberalPolicies} / 5
            </span>
          </div>

          <div className="flex w-full items-center justify-center gap-[8px]">
            {Array.from({ length: 5 }, (_, idx) => {
              const filled = idx < publicState.liberalPolicies
              const isWinSlot = idx === 4
              return (
                <div
                  key={idx}
                  className={`relative h-[84px] w-[59px] shrink-0 overflow-hidden rounded-[8px] ${
                    filled
                      ? 'border-[1.5px] border-[#38bdf8d9]'
                      : isWinSlot
                        ? 'flex flex-col items-center justify-center gap-[3px] border border-[#38bdf899] bg-[#07080ceb]'
                        : 'flex flex-col items-center justify-center gap-[3px] border border-dashed border-[#38bdf840] bg-[#07080ceb]'
                  }`}
                >
                  {filled ? (
                    <img
                      src="/assets/secret-hitler/liberal-policy.png"
                      alt="قانون ليبرالي"
                      className="size-full rounded-[8px] object-cover"
                    />
                  ) : (
                    <>
                      <span
                        className={`text-[13px] font-bold ${
                          isWinSlot ? 'text-[#fcd34d]' : 'text-[#7dd3fc]'
                        }`}
                      >
                        {isWinSlot ? '★' : '✦'}
                      </span>
                      <span
                        className={`text-[8px] font-semibold ${
                          isWinSlot ? 'text-[#fde68a]' : 'text-[#a1a1aa]'
                        }`}
                      >
                        {isWinSlot ? 'فوز' : 'ليبرالي'}
                      </span>
                    </>
                  )}
                </div>
              )
            })}
          </div>
        </div>

        {/* Board_FascistPolicies (78:85) */}
        <div
          className="flex h-[120px] w-full flex-col justify-between rounded-[18px] border border-[#ffffff5c] p-[12px] backdrop-blur-[10px] drop-shadow-[0_6px_7px_rgba(0,0,0,0.65)]"
          style={{
            backgroundImage:
              'linear-gradient(90deg, rgba(153, 27, 27, 0.14) 0%, rgba(153, 27, 27, 0.14) 100%), linear-gradient(90deg, rgba(10, 10, 13, 0.84) 0%, rgba(10, 10, 13, 0.84) 100%)',
          }}
        >
          <div className="flex w-full items-center justify-between">
            <span className="text-[12px] font-extrabold text-[#fca5a5]">
              القوانين الفاشية
            </span>
            <span
              dir="ltr"
              className="tabular-nums rounded-full border border-[#ef444473] bg-[#ef44442e] px-[8px] py-[2px] text-[9.5px] font-bold text-[#fca5a5]"
            >
              {publicState.fascistPolicies} / 6
            </span>
          </div>

          <div className="flex w-full items-center justify-center gap-[8px]">
            {Array.from({ length: 6 }, (_, idx) => {
              const filled = idx < publicState.fascistPolicies
              const power = getFascistSlotPower(publicState.players.length, idx)
              return (
                <div
                  key={idx}
                  className={`relative h-[70px] w-[48px] shrink-0 overflow-hidden rounded-[8px] ${
                    filled
                      ? 'border-[1.5px] border-[#f59e0bd9]'
                      : power.isWin
                        ? 'flex flex-col items-center justify-center gap-[3px] border border-[#fbbf2499] bg-[#0a0608eb]'
                        : 'flex flex-col items-center justify-center gap-[3px] border border-dashed border-[#ef444447] bg-[#0a0608eb]'
                  }`}
                >
                  {filled ? (
                    <img
                      src="/assets/secret-hitler/fascist-policy.png"
                      alt="قانون فاشي"
                      className="size-full rounded-[8px] object-cover"
                    />
                  ) : (
                    <>
                      <span
                        className={`text-[11px] font-bold ${
                          power.isWin ? 'text-[#fcd34d]' : 'text-[#fca5a5]'
                        }`}
                      >
                        {power.symbol}
                      </span>
                      {power.label && (
                        <span
                          className={`text-[6.5px] font-semibold ${
                            power.isWin ? 'text-[#fde68a]' : 'text-[#a1a1aa]'
                          }`}
                        >
                          {power.label}
                        </span>
                      )}
                    </>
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
              {secretState.myRole && HITLER_ROLE_CARDS[secretState.myRole] && (
                <img
                  src={HITLER_ROLE_CARDS[secretState.myRole]}
                  alt="هويتك"
                  className="h-full w-full object-cover"
                />
              )}
            </div>
            <div className="max-w-[220px] text-right">
              <p className="text-[13.5px] font-extrabold text-white">
                {secretState.myRole === 'liberal'
                  ? 'ليبرالي'
                  : secretState.myRole === 'fascist'
                    ? 'فاشي'
                    : 'الفوهرر'}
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
                    .map((f) => `${f.nickname}${f.role === 'fuhrer' ? ' (الفوهرر)' : ''}`)
                    .join('، ')}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Bottom_Action_Dock (78:105) */}
      <footer className="relative z-10 mt-[10px] flex h-[52px] w-full items-center justify-between gap-[10px]">
        {renderPrimaryDockButton()}

        <button
          type="button"
          onPointerDown={() => setPeeking(true)}
          onPointerUp={() => setPeeking(false)}
          onPointerLeave={() => setPeeking(false)}
          onPointerCancel={() => setPeeking(false)}
          onContextMenu={(e) => e.preventDefault()}
          className="flex h-[52px] w-[134px] shrink-0 select-none touch-none items-center justify-center gap-[7px] rounded-full border border-[#ffffff5c] px-[12px] backdrop-blur-[10px] drop-shadow-[0_6px_7px_rgba(0,0,0,0.65)] transition active:scale-95"
          style={{
            backgroundImage:
              'linear-gradient(90deg, rgba(255, 255, 255, 0.05) 0%, rgba(255, 255, 255, 0.05) 100%), linear-gradient(90deg, rgba(10, 10, 13, 0.82) 0%, rgba(10, 10, 13, 0.82) 100%)',
          }}
        >
          <span className="flex flex-col items-end justify-center gap-[1px] text-right">
            <span className="text-[10px] font-bold text-white">هويتك السرية</span>
            <span className="text-[8.5px] font-medium text-[#fbbf24]">
              اضغط مطوّلاً
            </span>
          </span>
          <img
            src="/assets/secret-hitler/icon-fingerprint.svg"
            alt=""
            className="size-[14px] shrink-0"
          />
        </button>
      </footer>
    </div>
  )
}
