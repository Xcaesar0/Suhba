import { useMemo, useState } from 'react'
import { ArrowRight, BookOpen, Coins, Crosshair, UserRound } from 'lucide-react'
import {
  COUP_ROLES,
  type CoupPublicPlayer,
  type CoupPublicState,
} from '../../lib/coupEngine'
import { Modal } from '../Modal'
import {
  COUP_CARD_BACK,
  COUP_CARD_IMAGES,
  COUP_WOOD_TABLETOP,
  getCoupCardCropClass,
} from './coupAssets'

interface CoupTargetSelectViewProps {
  action: 'coup' | 'assassinate' | 'steal'
  publicState: CoupPublicState
  myPlayerId: string
  busy: boolean
  onConfirm: (targetId: string) => Promise<void>
  onCancel: () => void
}

interface SeatPosition {
  top: string
  left: string
  transform?: string
}

const SEAT_LAYOUTS: Record<number, SeatPosition[]> = {
  1: [{ top: '6px', left: '50%', transform: 'translateX(-50%)' }],
  2: [
    { top: '52px', left: '286px' },
    { top: '52px', left: '18px' },
  ],
  3: [
    { top: '6px', left: '50%', transform: 'translateX(-50%)' },
    { top: '198px', left: '286px' },
    { top: '198px', left: '18px' },
  ],
  4: [
    { top: '58px', left: '292px' },
    { top: '58px', left: '18px' },
    { top: '204px', left: '292px' },
    { top: '204px', left: '16px' },
  ],
  5: [
    { top: '6px', left: '50%', transform: 'translateX(-50%)' },
    { top: '58px', left: '292px' },
    { top: '58px', left: '18px' },
    { top: '204px', left: '294px' },
    { top: '204px', left: '16px' },
  ],
  6: [
    { top: '6px', left: '50%', transform: 'translateX(-50%)' },
    { top: '54px', left: '292px' },
    { top: '54px', left: '18px' },
    { top: '168px', left: '294px' },
    { top: '168px', left: '16px' },
    { top: '254px', left: '50%', transform: 'translateX(-50%)' },
  ],
  7: [
    { top: '6px', left: '50%', transform: 'translateX(-50%)' },
    { top: '48px', left: '292px' },
    { top: '48px', left: '18px' },
    { top: '154px', left: '294px' },
    { top: '154px', left: '16px' },
    { top: '246px', left: '252px' },
    { top: '246px', left: '52px' },
  ],
}

const ACTION_META: Record<
  'coup' | 'assassinate' | 'steal',
  {
    badge: string
    title: string
    subtitle: string
    cost: number
    verb: string
    confirmLabel: (name: string) => string
    summaryLabel: (name: string) => string
    accentColor: string
    gradient: string
    shadow: string
  }
> = {
  assassinate: {
    badge: 'القاتل • اغتيال (-3 عملات)',
    title: 'اختر هدفاً لتنفيذ الاغتيال',
    subtitle: 'سيخسر الهدف بطاقة نفوذ واحدة ما لم يتصدّ بالكونتيسا أو يتحداك.',
    cost: 3,
    verb: 'اغتيال',
    confirmLabel: (name) => `تأكيد الاغتيال ضد ${name}`,
    summaryLabel: (name) => `اغتيال ${name} مقابل 3 عملات`,
    accentColor: '#f87171',
    gradient: 'linear-gradient(180deg, #f87171 0%, #dc2626 50%, #991b1b 100%)',
    shadow:
      'inset 0px -2px 3px rgba(69,10,10,0.7), inset 0px 1px 1px rgba(255,255,255,0.5), 0px 6px 8px rgba(220,38,38,0.45)',
  },
  coup: {
    badge: 'انقلاب مباشر (-7 عملات)',
    title: 'اختر هدفاً لتنفيذ الانقلاب',
    subtitle: 'يخسر الهدف بطاقة نفوذ فوراً — لا يمكن التصدّي أو التحدّي.',
    cost: 7,
    verb: 'انقلاب',
    confirmLabel: (name) => `تأكيد الانقلاب ضد ${name}`,
    summaryLabel: (name) => `انقلاب ضد ${name} مقابل 7 عملات`,
    accentColor: '#ef4444',
    gradient: 'linear-gradient(180deg, #f87171 0%, #dc2626 50%, #991b1b 100%)',
    shadow:
      'inset 0px -2px 3px rgba(69,10,10,0.7), inset 0px 1px 1px rgba(255,255,255,0.5), 0px 6px 8px rgba(220,38,38,0.45)',
  },
  steal: {
    badge: 'القبطان • سطو (+2 عملات)',
    title: 'اختر هدفاً للسطو على عملاته',
    subtitle: 'تسرق عملتين من الهدف ما لم يتصدّ بالقبطان/السفير أو يتحداك.',
    cost: 0,
    verb: 'سطو',
    confirmLabel: (name) => `تأكيد السطو على ${name}`,
    summaryLabel: (name) => `سطو على ${name} (+2 عملات)`,
    accentColor: '#38bdf8',
    gradient: 'linear-gradient(180deg, #38bdf8 0%, #0284c7 50%, #075985 100%)',
    shadow:
      'inset 0px -2px 3px rgba(7,89,133,0.7), inset 0px 1px 1px rgba(255,255,255,0.5), 0px 6px 8px rgba(56,189,248,0.35)',
  },
}

export function CoupTargetSelectView({
  action,
  publicState,
  myPlayerId,
  busy,
  onConfirm,
  onCancel,
}: CoupTargetSelectViewProps) {
  const [rulesOpen, setRulesOpen] = useState(false)
  const me =
    publicState.players.find((p) => p.playerId === myPlayerId) ?? publicState.players[0]

  const otherPlayers = useMemo(() => {
    const idx = publicState.players.findIndex((p) => p.playerId === myPlayerId)
    if (idx === -1) return publicState.players
    const ordered: CoupPublicPlayer[] = []
    for (let i = 1; i < publicState.players.length; i++) {
      ordered.push(publicState.players[(idx + i) % publicState.players.length])
    }
    return ordered
  }, [myPlayerId, publicState.players])

  const eligibleTargets = useMemo(
    () => otherPlayers.filter((p) => p.alive),
    [otherPlayers]
  )

  const [selectedId, setSelectedId] = useState<string | null>(
    eligibleTargets[0]?.playerId ?? null
  )

  const selectedPlayer =
    eligibleTargets.find((p) => p.playerId === selectedId) ?? eligibleTargets[0] ?? null
  const meta = ACTION_META[action]
  const seatPositions =
    SEAT_LAYOUTS[Math.min(7, Math.max(1, otherPlayers.length))] ?? SEAT_LAYOUTS[5]

  return (
    <div
      dir="rtl"
      className="relative mx-auto min-h-dvh w-full max-w-[390px] overflow-hidden bg-[#050507]"
    >
      {/* Rotated Wood Tabletop Background */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <div className="flex-none rotate-90">
          <div className="relative h-[390px] w-[844px]">
            <img
              alt=""
              src={COUP_WOOD_TABLETOP}
              className="absolute inset-0 block size-full max-w-none opacity-85"
            />
          </div>
        </div>
      </div>

      {/* Vignette */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 56% 56% at 50% 53%, rgba(5,5,7,0.05) 0%, rgba(5,5,7,0.35) 48%, rgba(5,5,7,0.88) 100%)',
        }}
      />

      <div className="relative z-10 flex min-h-dvh w-full flex-col items-center justify-between px-[16px] pb-[18px] pt-[16px]">
        {/* Top Bar + Title */}
        <div className="flex w-full flex-col items-center gap-[10px]">
          <div className="flex w-full items-center justify-between">
            <button
              type="button"
              onClick={onCancel}
              aria-label="رجوع"
              className="flex size-[40px] items-center justify-center rounded-full border border-white/15 bg-[#12101acc] text-[#f4f4f5] backdrop-blur-[8px] transition hover:border-white/30"
            >
              <ArrowRight className="h-[18px] w-[18px]" />
            </button>

            <div className="flex items-center gap-[6px] rounded-full border border-[#ef44448c] bg-[#2a0e14d1] px-[14px] py-[6px]">
              <Crosshair className="h-[13px] w-[13px] text-[#f87171]" />
              <span className="tabular-nums text-[11.5px] font-bold leading-normal text-[#fecaca]">
                {meta.badge}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setRulesOpen(true)}
              aria-label="القوانين"
              className="flex size-[40px] items-center justify-center rounded-full border border-white/15 bg-[#12101acc] text-[#fbbf24] backdrop-blur-[8px] transition hover:border-white/30"
            >
              <BookOpen className="h-[17px] w-[17px]" />
            </button>
          </div>

          <h1 className="text-center text-[20px] font-bold leading-normal text-white">
            {meta.title}
          </h1>
          <p className="text-center text-[11.5px] font-normal leading-normal text-[#c4c9d4]">
            {meta.subtitle}
          </p>
        </div>

        {/* Oval Table with Selectable Seats */}
        <section className="relative -mx-[16px] h-[366px] w-[390px] shrink-0">
          {/* Table_Oval_Rim */}
          <div className="absolute left-[73px] top-[58px] flex h-[240px] w-[244px] items-center justify-center rounded-full border-[1.5px] border-[#f8717159] bg-[#14101ae6] shadow-[0_12px_14px_rgba(0,0,0,0.85)]">
            <div className="relative flex h-[220px] w-[224px] flex-col items-center justify-center rounded-full border border-[#f8717126] bg-[#0b0a0f]">
              <div className="rounded-full border border-[#fde68a59] bg-[#141218e6] px-[14px] py-[7px]">
                <span className="text-[11px] font-semibold text-[#fde68a]">
                  اضغط على أحد اللاعبين لتحديده
                </span>
              </div>
            </div>
          </div>

          {/* Opponent Seats */}
          {otherPlayers.slice(0, 7).map((player, idx) => {
            const pos = seatPositions[idx]
            const isSelected = selectedPlayer?.playerId === player.playerId
            const isAlive = player.alive

            return (
              <button
                key={player.playerId}
                type="button"
                disabled={!isAlive}
                onClick={() => setSelectedId(player.playerId)}
                style={{
                  top: pos.top,
                  left: pos.left,
                  transform: pos.transform,
                }}
                className={`absolute flex flex-col items-center gap-[3px] transition ${
                  !isAlive ? 'cursor-not-allowed opacity-35' : 'cursor-pointer'
                }`}
              >
                <div className="flex items-center gap-[5px]">
                  <div
                    className={`relative flex size-[36px] items-center justify-center rounded-full border bg-[#12101a] transition ${
                      isSelected
                        ? 'scale-105 border-[2px] border-[#ef4444] shadow-[0_0_20px_rgba(239,68,68,0.65)]'
                        : isAlive
                          ? 'border-dashed border-[#fde68a66] hover:border-[#f87171]'
                          : 'border-white/20'
                    }`}
                  >
                    <UserRound className="h-[17px] w-[17px] text-[#e4e4e7]" />
                    {isSelected && (
                      <span className="absolute -right-1 -top-1 flex size-[14px] items-center justify-center rounded-full bg-[#ef4444] text-white shadow">
                        <Crosshair className="h-[9px] w-[9px]" />
                      </span>
                    )}
                  </div>

                  <div className="flex items-start gap-[3px]">
                    {Array.from({ length: player.hiddenCount }).map((_, cIdx) => (
                      <div
                        key={`h-${cIdx}`}
                        className="relative h-[26px] w-[18px] overflow-hidden rounded-[4px] border border-[#fde68a73]"
                      >
                        <img
                          alt=""
                          src={COUP_CARD_BACK}
                          className={getCoupCardCropClass()}
                        />
                      </div>
                    ))}
                    {player.revealedCards.map((role, rIdx) => (
                      <div
                        key={`r-${rIdx}`}
                        className="relative h-[26px] w-[18px] overflow-hidden rounded-[4px] border border-[#ef4444a6]"
                      >
                        <img
                          alt={COUP_ROLES[role].nameAr}
                          src={COUP_CARD_IMAGES[role]}
                          className={`${getCoupCardCropClass(role)} opacity-45`}
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-[5px]">
                  <span className="max-w-[54px] truncate text-[11px] font-semibold text-[#f3f4f6]">
                    {player.nickname}
                  </span>
                  <div className="flex items-center gap-[3px] rounded-full border border-[#fbbf2459] bg-[#1c160ccc] px-[6px] py-[2px]">
                    <Coins className="h-[9px] w-[9px] text-[#fde68a]" />
                    <span className="tabular-nums text-[9.5px] font-bold text-[#fde68a]">
                      {player.coins}
                    </span>
                  </div>
                </div>

                {isSelected && (
                  <span className="rounded-full bg-[#dc2626] px-[8px] py-[1.5px] text-[9px] font-bold text-white shadow">
                    هدف محدد
                  </span>
                )}
              </button>
            )
          })}

          {/* Self Seat at Bottom of Oval */}
          <div className="absolute left-1/2 top-[293px] flex -translate-x-1/2 flex-col items-center gap-[3px]">
            <div className="flex size-[46px] items-center justify-center rounded-full border border-white/25 bg-[#12101a]">
              <UserRound className="h-[22px] w-[22px] text-[#d4d4d8]" />
            </div>
            <span className="text-[10.5px] font-semibold text-[#9ca3af]">
              {me?.nickname ?? 'أنت'} (أنت)
            </span>
            <div className="flex items-center gap-[4px]">
              <span className="rounded-full border border-[#fbbf2473] bg-[#f59e0b33] px-[7px] py-[2px] text-[9px] font-bold text-[#fcd34d]">
                دورك
              </span>
              <span className="tabular-nums rounded-full border border-white/20 bg-[#16161cb8] px-[7px] py-[2px] text-[9px] font-medium text-[#cbd5e1]">
                {me?.coins ?? 0} عملات
              </span>
            </div>
          </div>
        </section>

        {/* Card_SelectedTargetSummary + Bottom_Action_Dock */}
        <div className="flex w-full flex-col gap-[12px]">
          {selectedPlayer && (
            <div className="flex h-[72px] w-full items-center justify-between rounded-[16px] border border-[#f87171b3] bg-[#1c0c10e0] px-[14px] shadow-[0_6px_9px_rgba(220,38,38,0.22)]">
              <div className="flex items-center gap-[10px]">
                <div className="flex size-[38px] items-center justify-center rounded-full border border-[#f871718c] bg-[#12101a]">
                  <UserRound className="h-[18px] w-[18px] text-white" />
                </div>
                <div className="flex flex-col items-start gap-[2px] text-right">
                  <span className="tabular-nums text-[11px] font-medium text-[#b8ae98]">
                    الهدف المختار • {selectedPlayer.hiddenCount} نفوذ متبقي
                  </span>
                  <span className="tabular-nums text-[14px] font-bold text-white">
                    {meta.summaryLabel(selectedPlayer.nickname)}
                  </span>
                </div>
              </div>

              {meta.cost > 0 ? (
                <div className="flex items-center gap-[4px] rounded-full border border-[#fbbf248c] bg-[#f59e0b38] px-[10px] py-[5px]">
                  <Coins className="h-[11px] w-[11px] text-[#fbbf24]" />
                  <span className="tabular-nums text-[12px] font-bold text-[#fde68a]">
                    -{meta.cost}
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-[4px] rounded-full border border-[#38bdf88c] bg-[#0c1824cc] px-[10px] py-[5px]">
                  <Coins className="h-[11px] w-[11px] text-[#38bdf8]" />
                  <span className="tabular-nums text-[12px] font-bold text-[#bae6fd]">
                    +2
                  </span>
                </div>
              )}
            </div>
          )}

          <div className="flex w-full flex-col items-center gap-[8px]">
            <button
              type="button"
              disabled={!selectedPlayer || busy}
              onClick={() => selectedPlayer && void onConfirm(selectedPlayer.playerId)}
              className="flex h-[54px] w-full items-center justify-center gap-[8px] rounded-full border border-[#fde68abf] px-[20px] transition active:scale-[0.99] disabled:opacity-55"
              style={{
                background: meta.gradient,
                boxShadow: meta.shadow,
              }}
            >
              <Crosshair className="h-[15px] w-[15px] text-white" />
              <span className="text-[15px] font-bold text-white">
                {selectedPlayer ? meta.confirmLabel(selectedPlayer.nickname) : 'اختر هدفاً'}
              </span>
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={onCancel}
              className="flex h-[40px] w-full items-center justify-center rounded-full border border-white/14 bg-[#14141a8c] text-[12px] font-medium text-[#c4c9d4] transition hover:bg-white/10"
            >
              إلغاء واختيار حركة أخرى
            </button>
          </div>
        </div>
      </div>

      {/* Rulebook Modal */}
      <Modal open={rulesOpen} onClose={() => setRulesOpen(false)} title="قوانين انقلاب (Coup)">
        <div className="space-y-2.5 text-xs text-slate-300">
          {(Object.values(COUP_ROLES)).map((r) => (
            <div
              key={r.id}
              className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0b0a0f] px-3 py-2.5"
            >
              <span className="font-bold" style={{ color: r.pillText }}>
                {r.nameAr}
              </span>
              <span className="tabular-nums text-[11px] text-slate-300">{r.abilityAr}</span>
            </div>
          ))}
        </div>
      </Modal>
    </div>
  )
}
