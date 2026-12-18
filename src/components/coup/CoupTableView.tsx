import { useMemo, useState } from 'react'
import { BookOpen, Coins, Menu, UserRound, X, Zap } from 'lucide-react'
import {
  COUP_ROLES,
  canAffordAction,
  type CoupActionType,
  type CoupPublicPlayer,
  type CoupPublicState,
  type CoupRole,
} from '../../lib/coupEngine'
import { CoupRulebookModal } from './CoupRulebookModal'
import { CoupTargetSelectView } from './CoupTargetSelectView'
import {
  COUP_CARD_BACK,
  COUP_CARD_IMAGES,
  COUP_WOOD_TABLETOP,
  getCoupCardCropClass,
} from './coupAssets'

interface CoupTableViewProps {
  publicState: CoupPublicState
  myPlayerId: string
  myHand: CoupRole[]
  onlineIds: string[]
  busy: boolean
  onDeclareAction: (action: CoupActionType, targetId?: string) => Promise<{ ok: boolean; error?: string }>
  onDebugAddCoins?: () => void
  onDebugReset?: () => void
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

export function CoupTableView({
  publicState,
  myPlayerId,
  myHand,
  onlineIds,
  busy,
  onDeclareAction,
  onDebugAddCoins,
  onDebugReset,
}: CoupTableViewProps) {
  const [peekingHand, setPeekingHand] = useState(false)
  const [rulesOpen, setRulesOpen] = useState(false)
  const [rosterOpen, setRosterOpen] = useState(false)
  const [targetingAction, setTargetingAction] = useState<'coup' | 'assassinate' | 'steal' | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const me = publicState.players.find((p) => p.playerId === myPlayerId) ?? publicState.players[0]
  const turnPlayer = publicState.players.find((p) => p.playerId === publicState.turnPlayerId)
  const isMyTurn =
    publicState.phase === 'turn_action' &&
    publicState.turnPlayerId === myPlayerId &&
    Boolean(me?.alive)

  const otherPlayers = useMemo(() => {
    const idx = publicState.players.findIndex((p) => p.playerId === myPlayerId)
    if (idx === -1) return publicState.players
    const ordered: CoupPublicPlayer[] = []
    for (let i = 1; i < publicState.players.length; i++) {
      ordered.push(publicState.players[(idx + i) % publicState.players.length])
    }
    return ordered
  }, [myPlayerId, publicState.players])

  const onlineSet = useMemo(() => new Set(onlineIds), [onlineIds])
  const seatPositions = SEAT_LAYOUTS[Math.min(7, Math.max(1, otherPlayers.length))] ?? SEAT_LAYOUTS[5]

  const handleActionPress = async (action: CoupActionType) => {
    if (!isMyTurn || busy || !me) return
    if (!canAffordAction(me.coins, action)) return
    setActionError(null)

    if (action === 'coup' || action === 'assassinate' || action === 'steal') {
      setTargetingAction(action)
      return
    }

    const res = await onDeclareAction(action)
    if (!res.ok && res.error) setActionError(res.error)
  }

  const handleSelectTarget = async (targetId: string) => {
    if (!targetingAction || busy) return
    const action = targetingAction
    setTargetingAction(null)
    const res = await onDeclareAction(action, targetId)
    if (!res.ok && res.error) setActionError(res.error)
  }

  const myCoins = me?.coins ?? 0
  const mustCoup = myCoins >= 10

  if (targetingAction && isMyTurn) {
    return (
      <CoupTargetSelectView
        action={targetingAction}
        publicState={publicState}
        myPlayerId={myPlayerId}
        busy={busy}
        onConfirm={handleSelectTarget}
        onCancel={() => setTargetingAction(null)}
      />
    )
  }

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

      {/* Vignette_Outer_Darkness */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 56% 56% at 50% 53%, rgba(5,5,7,0.05) 0%, rgba(5,5,7,0.35) 48%, rgba(5,5,7,0.88) 100%)',
        }}
      />

      {/* Tabletop_Ambient_LightPool */}
      <div
        className="pointer-events-none absolute left-[25px] top-[140px] h-[380px] w-[340px] rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(126,34,206,0.18) 0%, rgba(251,191,36,0.06) 45%, rgba(5,5,7,0) 75%)',
        }}
      />

      {/* UI_Content_Stack */}
      <div className="relative z-10 flex min-h-dvh w-full flex-col items-center justify-between px-[16px] pb-[14px] pt-[16px]">
        {/* Top_HUD_Header */}
        <header className="flex h-[46px] w-full items-center justify-between">
          <button
            type="button"
            onClick={() => setRosterOpen(true)}
            aria-label="اللاعبون والسجل"
            className="flex size-[40px] items-center justify-center rounded-full border border-white/15 bg-[#12101acc] text-[#f4f4f5] backdrop-blur-[8px] transition hover:border-white/30"
          >
            <Menu className="h-[18px] w-[18px]" />
          </button>

          <div className="flex flex-col items-center gap-[2px] text-center">
            <span
              className={`tabular-nums text-[11px] font-medium leading-normal ${
                isMyTurn && mustCoup ? 'text-[#fca5a5]' : 'text-[#d8b4fe]'
              }`}
            >
              {isMyTurn && mustCoup
                ? `رصيدك ${myCoins} عملات – انقلاب إجباري`
                : `انقلاب • الجولة ${publicState.round}`}
            </span>
            <h1 className="text-[15px] font-bold leading-normal text-white">
              {isMyTurn && mustCoup
                ? 'انقلاب إجباري – اختر الهدف'
                : isMyTurn
                  ? 'دورك الآن — اختر إجراءك'
                  : `دور ${turnPlayer?.nickname ?? '...'}`}
            </h1>
          </div>

          <button
            type="button"
            onClick={() => setRulesOpen(true)}
            aria-label="القوانين"
            className="flex size-[40px] items-center justify-center rounded-full border border-white/15 bg-[#12101acc] text-[#fbbf24] backdrop-blur-[8px] transition hover:border-white/30"
          >
            <BookOpen className="h-[17px] w-[17px]" />
          </button>
        </header>

        {/* Debug-only Controls Bar */}
        {(onDebugAddCoins || onDebugReset) && (
          <div className="flex items-center gap-2 rounded-full border border-[#fbbf2459] bg-[#14110ad9] px-3 py-1">
            {onDebugAddCoins && (
              <button
                type="button"
                onClick={onDebugAddCoins}
                className="tabular-nums rounded-full bg-[#fbbf24] px-2.5 py-0.5 text-[10.5px] font-bold text-[#050507]"
              >
                +3 عملات
              </button>
            )}
            {onDebugReset && (
              <button
                type="button"
                onClick={onDebugReset}
                className="rounded-full bg-white/12 px-2.5 py-0.5 text-[10.5px] font-semibold text-slate-200 hover:bg-white/20"
              >
                إعادة تعيين
              </button>
            )}
          </div>
        )}

        {/* Coup_Oval_Table (326px height, 390px stage) */}
        <section className="relative -mx-[16px] h-[326px] w-[390px] shrink-0">
          {/* Table_Oval_Rim */}
          <div className="absolute left-[73px] top-[58px] flex h-[240px] w-[244px] items-center justify-center rounded-full border-[1.5px] border-[#fde68a80] bg-[#14101ae6] shadow-[0_12px_14px_rgba(0,0,0,0.85)]">
            {/* Table_Inner_Felt */}
            <div className="relative flex h-[220px] w-[224px] flex-col items-center justify-center rounded-full border border-[#fde68a24] bg-[#0b0a0f]">
              <div className="flex flex-col items-center gap-[8px]">
                <div className="flex flex-col items-center gap-[4px]">
                  <div className="relative h-[50px] w-[34px] overflow-hidden rounded-[6px] border border-[#fde68aa6] shadow-[0_4px_10px_rgba(0,0,0,0.7)]">
                    <img
                      alt="الرزمة"
                      src={COUP_CARD_BACK}
                      className={getCoupCardCropClass()}
                    />
                  </div>
                  <span className="tabular-nums text-[10.5px] font-semibold leading-normal text-[#cbd5e1]">
                    الرزمة: {publicState.deckCount}
                  </span>
                </div>

                <div className="flex items-center gap-[6px] rounded-full border border-[#fbbf248c] bg-[#1e160cd9] px-[12px] py-[5px]">
                  <Coins className="h-[12px] w-[12px] text-[#fbbf24]" />
                  <span className="tabular-nums text-[11.5px] font-bold leading-normal text-[#fde68a]">
                    الخزينة: {publicState.treasury}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Opponent Seats */}
          {otherPlayers.slice(0, 7).map((player, idx) => {
            const pos = seatPositions[idx]
            const isSeatTurn = publicState.turnPlayerId === player.playerId && player.alive
            const isDangerCoins = player.coins >= 7
            const isOnline = onlineSet.size === 0 || onlineSet.has(player.playerId)
            const isTargetable = Boolean(targetingAction) && player.alive

            return (
              <button
                key={player.playerId}
                type="button"
                disabled={!isTargetable}
                onClick={() => {
                  if (isTargetable) void handleSelectTarget(player.playerId)
                }}
                style={{
                  top: pos.top,
                  left: pos.left,
                  transform: pos.transform,
                }}
                className={`absolute flex flex-col items-center gap-[3px] transition ${
                  !player.alive ? 'opacity-40' : ''
                } ${isTargetable ? 'scale-105 cursor-pointer' : 'cursor-default'}`}
              >
                <div className="flex items-center gap-[5px]">
                  <div
                    className={`relative flex size-[36px] items-center justify-center rounded-full border bg-[#12101a] ${
                      isTargetable
                        ? 'animate-pulse border-[#ef4444] shadow-[0_0_16px_rgba(239,68,68,0.65)]'
                        : isSeatTurn
                          ? 'border-[#fbbf24] shadow-[0_0_14px_rgba(251,191,36,0.45)]'
                          : isDangerCoins
                            ? 'border-[#ef4444cc] shadow-[0_0_12px_rgba(239,68,68,0.35)]'
                            : 'border-[#fde68a59]'
                    }`}
                  >
                    <UserRound className="h-[17px] w-[17px] text-[#e4e4e7]" />
                    {!isOnline && player.alive && (
                      <span className="absolute -bottom-0.5 -right-0.5 size-[8px] rounded-full border border-[#050507] bg-rose-500" />
                    )}
                  </div>

                  {/* Mini_Cards_2 (crisp CSS rectangles, zero raster images) */}
                  <div className="flex items-start gap-[3px]">
                    {Array.from({ length: player.hiddenCount }).map((_, cIdx) => (
                      <div
                        key={`h-${cIdx}`}
                        className="flex h-[26px] w-[18px] items-center justify-center rounded-[4px] border border-[#fde68a80]"
                        style={{
                          background:
                            'linear-gradient(180deg, #241938 0%, #110d1b 100%)',
                        }}
                      >
                        <span className="h-[5px] w-[5px] rotate-45 rounded-[1px] bg-[#fde68a]/65" />
                      </div>
                    ))}
                    {player.revealedCards.map((role, rIdx) => {
                      const roleMeta = COUP_ROLES[role]
                      return (
                        <div
                          key={`r-${rIdx}`}
                          title={roleMeta.nameAr}
                          className="flex h-[26px] w-[18px] items-center justify-center rounded-[4px] border opacity-70"
                          style={{
                            backgroundColor: roleMeta.pillBg,
                            borderColor: roleMeta.pillBorder,
                          }}
                        >
                          <span
                            className="text-[9px] font-extrabold leading-none"
                            style={{ color: roleMeta.pillText }}
                          >
                            ×
                          </span>
                        </div>
                      )
                    })}
                  </div>
                </div>

                {/* Name_And_Coins */}
                <div className="flex items-center gap-[5px]">
                  <span className="max-w-[54px] truncate text-[11px] font-bold leading-normal text-[#f3f4f6]">
                    {player.nickname}
                  </span>
                  <div
                    className={`flex items-center gap-[3px] rounded-full border bg-[#1c160ccc] px-[6px] py-[2px] ${
                      isDangerCoins ? 'border-[#ef4444a6]' : 'border-[#fbbf2459]'
                    }`}
                  >
                    <Coins
                      className={`h-[9px] w-[9px] ${
                        isDangerCoins ? 'text-[#fca5a5]' : 'text-[#fde68a]'
                      }`}
                    />
                    <span
                      className={`tabular-nums text-[10px] font-bold leading-normal ${
                        isDangerCoins ? 'text-[#fca5a5]' : 'text-[#fde68a]'
                      }`}
                    >
                      {player.coins}
                    </span>
                  </div>
                </div>
              </button>
            )
          })}
        </section>

        {/* Your_Hand_Bar */}
        <section className="flex h-[82px] w-full items-center justify-between rounded-[18px] border border-[#fde68aa6] bg-[#161020db] px-[12px] shadow-[0_6px_9px_rgba(0,0,0,0.65)]">
          {/* My_2_Cards_Peek (strict press & hold) */}
          <button
            type="button"
            onPointerDown={() => setPeekingHand(true)}
            onPointerUp={() => setPeekingHand(false)}
            onPointerLeave={() => setPeekingHand(false)}
            onPointerCancel={() => setPeekingHand(false)}
            onContextMenu={(e) => e.preventDefault()}
            className="relative h-[62px] w-[68px] shrink-0 select-none touch-none"
          >
            {[0, 1].map((idx) => {
              const role = myHand[idx]
              const lostRole = !role ? me?.revealedCards[idx - myHand.length] : undefined
              const showRole = peekingHand && role
              return (
                <div
                  key={idx}
                  style={{ left: idx === 0 ? '0px' : '26px' }}
                  className={`absolute top-[3px] h-[56px] w-[38px] overflow-hidden rounded-[6px] border ${
                    lostRole
                      ? 'border-[#ef4444a6] opacity-40'
                      : 'border-[#fde68ab3]'
                  }`}
                >
                  <img
                    alt={showRole ? COUP_ROLES[role].nameAr : 'بطاقة'}
                    src={
                      lostRole
                        ? COUP_CARD_IMAGES[lostRole]
                        : showRole
                          ? COUP_CARD_IMAGES[role]
                          : COUP_CARD_BACK
                    }
                    className={getCoupCardCropClass(showRole ? role : lostRole)}
                  />
                </div>
              )
            })}
            <span className="absolute left-[14px] top-[44px] rounded-full border border-[#c084fcbf] bg-[#1e122eeb] px-[6px] py-[2px] text-[8.5px] font-bold leading-normal text-[#e9d5ff]">
              {peekingHand ? 'مكشوف' : 'اكشف'}
            </span>
          </button>

          {/* Hand_Center_Labels */}
          <div className="flex flex-1 flex-col items-start gap-[3px] px-[10px] text-right">
            {peekingHand ? (
              <>
                <span className="text-[10px] font-semibold leading-normal text-[#fde68a]">
                  بطاقاتك السرية:
                </span>
                <div className="flex flex-wrap items-center gap-[5px]">
                  {myHand.map((role, i) => (
                    <span
                      key={`${role}-${i}`}
                      className="rounded-full border px-[8px] py-[2px] text-[11px] font-bold leading-normal"
                      style={{
                        backgroundColor: COUP_ROLES[role].pillBg,
                        borderColor: COUP_ROLES[role].pillBorder,
                        color: COUP_ROLES[role].pillText,
                      }}
                    >
                      {COUP_ROLES[role].nameAr}
                    </span>
                  ))}
                </div>
              </>
            ) : (
              <>
                <span className="tabular-nums text-[13px] font-bold leading-normal text-white">
                  نفوذك السري ({myHand.length})
                </span>
                <span className="text-[9.5px] font-normal leading-normal text-[#c4c9d4]">
                  اضغط مطوّلاً على أوراقك للاطلاع
                </span>
              </>
            )}
          </div>

          {/* Pill_MyCoins */}
          <div className="flex items-center gap-[6px] rounded-full border border-[#fbbf2499] bg-[#f59e0b38] px-[12px] py-[7px]">
            <Coins className="h-[14px] w-[14px] text-[#fbbf24]" />
            <span className="tabular-nums text-[13px] font-bold leading-normal text-[#fde68a]">
              {myCoins} عملات
            </span>
          </div>
        </section>

          {/* Actions_Panel */}
        <section className="flex w-full flex-col gap-[8px]">
          <div className="flex items-center justify-between">
            <p className="tabular-nums text-[12px] font-semibold leading-normal text-[#b8ae98]">
              {isMyTurn && mustCoup
                ? 'الحركة المتاحة فقط: انقلاب (-7)'
                : isMyTurn
                  ? 'اختر حركتك لهذا الدور'
                  : `بانتظار حركة ${turnPlayer?.nickname ?? '...'}`}
            </p>
          </div>

          {actionError && (
            <p className="text-[11px] font-semibold text-rose-400">{actionError}</p>
          )}

          {/* 04C_Coup_Forced_Coup CTA when coins >= 10 */}
          {isMyTurn && mustCoup && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleActionPress('coup')}
              className="flex h-[52px] w-full items-center justify-center gap-[8px] rounded-full border border-[#fde68abf] px-[20px] shadow-[0_6px_8px_rgba(220,38,38,0.45)] transition active:scale-[0.99] disabled:opacity-55"
              style={{
                background:
                  'linear-gradient(180deg, #f87171 0%, #dc2626 50%, #991b1b 100%)',
                boxShadow:
                  'inset 0px 1px 1px rgba(255,255,255,0.5), 0px 6px 8px rgba(220,38,38,0.45)',
              }}
            >
              <Zap className="h-[14px] w-[14px] text-[#fde68a]" />
              <span className="tabular-nums text-[14px] font-bold text-white">
                تنفيذ انقلاب إجباري (-7 عملات)
              </span>
            </button>
          )}

          {/* Row_Basic_Actions */}
          <div className="flex w-full items-start gap-[8px]">
            <button
              type="button"
              disabled={!isMyTurn || busy || !canAffordAction(myCoins, 'income')}
              onClick={() => void handleActionPress('income')}
              className={`flex h-[46px] flex-1 flex-col items-center justify-center rounded-[12px] border border-[#ffffff73] bg-[#14151cd1] transition hover:brightness-110 ${
                mustCoup ? 'opacity-35' : 'disabled:opacity-45'
              }`}
            >
              <span className="tabular-nums text-[12px] font-bold text-[#f3f4f6]">
                دخل +1
              </span>
            </button>

            <button
              type="button"
              disabled={!isMyTurn || busy || !canAffordAction(myCoins, 'foreign_aid')}
              onClick={() => void handleActionPress('foreign_aid')}
              className={`flex h-[46px] flex-1 flex-col items-center justify-center gap-px rounded-[12px] border border-[#34d39973] bg-[#0c1c18d1] transition hover:brightness-110 ${
                mustCoup ? 'opacity-35' : 'disabled:opacity-45'
              }`}
            >
              <span className="tabular-nums text-[12px] font-bold text-[#a7f3d0]">
                مساعدة +2
              </span>
              <span className="text-[8.5px] font-medium text-[#6ee7b7]">تُمنع</span>
            </button>

            {!(isMyTurn && mustCoup) && (
              <button
                type="button"
                disabled={!isMyTurn || busy || !canAffordAction(myCoins, 'coup')}
                onClick={() => void handleActionPress('coup')}
                className={`flex h-[46px] flex-1 flex-col items-center justify-center rounded-[12px] border border-[#ef444447] bg-[#220e108c] transition hover:brightness-110 ${
                  !isMyTurn || !canAffordAction(myCoins, 'coup') ? 'opacity-55' : ''
                }`}
              >
                <span className="tabular-nums text-[12px] font-bold text-[#fca5a5]">
                  انقلاب (-7)
                </span>
              </button>
            )}
          </div>

          {/* Row_Claim_1 */}
          <div className="flex w-full items-start gap-[8px]">
            <button
              type="button"
              disabled={!isMyTurn || busy || !canAffordAction(myCoins, 'tax')}
              onClick={() => void handleActionPress('tax')}
              className={`flex h-[54px] flex-1 flex-col items-center justify-center gap-[2px] rounded-[14px] border border-[#a855f7b3] bg-[#1a1028d9] transition hover:brightness-110 ${
                mustCoup ? 'opacity-35' : 'disabled:opacity-45'
              }`}
            >
              <span className="tabular-nums text-[13px] font-bold text-[#e9d5ff]">
                ضريبة (+3)
              </span>
              <span className="text-[10px] font-semibold text-[#c084fc]">الدوق</span>
            </button>

            <button
              type="button"
              disabled={!isMyTurn || busy || !canAffordAction(myCoins, 'assassinate')}
              onClick={() => void handleActionPress('assassinate')}
              className={`flex h-[54px] flex-1 flex-col items-center justify-center gap-[2px] rounded-[14px] border border-[#ef4444b3] bg-[#1e0e12d9] transition hover:brightness-110 ${
                mustCoup ? 'opacity-35' : 'disabled:opacity-45'
              }`}
            >
              <span className="tabular-nums text-[13px] font-bold text-[#fecaca]">
                اغتيال (-3)
              </span>
              <span className="text-[10px] font-semibold text-[#f87171]">القاتل</span>
            </button>
          </div>

          {/* Row_Claim_2 */}
          <div className="flex w-full items-start gap-[8px]">
            <button
              type="button"
              disabled={!isMyTurn || busy || !canAffordAction(myCoins, 'steal')}
              onClick={() => void handleActionPress('steal')}
              className={`flex h-[54px] flex-1 flex-col items-center justify-center gap-[2px] rounded-[14px] border border-[#38bdf8b3] bg-[#0c1824d9] transition hover:brightness-110 ${
                mustCoup ? 'opacity-35' : 'disabled:opacity-45'
              }`}
            >
              <span className="tabular-nums text-[13px] font-bold text-[#bae6fd]">
                سطو (+2)
              </span>
              <span className="text-[10px] font-semibold text-[#38bdf8]">القبطان</span>
            </button>

            <button
              type="button"
              disabled={!isMyTurn || busy || !canAffordAction(myCoins, 'exchange')}
              onClick={() => void handleActionPress('exchange')}
              className={`flex h-[54px] flex-1 flex-col items-center justify-center gap-[2px] rounded-[14px] border border-[#10b981b3] bg-[#0c1c18d9] transition hover:brightness-110 ${
                mustCoup ? 'opacity-35' : 'disabled:opacity-45'
              }`}
            >
              <span className="text-[13px] font-bold text-[#a7f3d0]">
                تبادل أوراق
              </span>
              <span className="text-[10px] font-semibold text-[#34d399]">السفير</span>
            </button>
          </div>
        </section>

        {/* Bottom Hint */}
        <p className="w-full text-center text-[10.5px] font-normal leading-normal text-[#9ca3af]">
          {isMyTurn && mustCoup
            ? 'حسب قوانين انقلاب: عند امتلاك 10 عملات أو أكثر يجب تنفيذ انقلاب.'
            : 'يمكن لأي لاعب التحدّي عند الادّعاء بشخصية غير الدخل أو الانقلاب.'}
        </p>
      </div>

      {/* 07_Coup_Rulebook_Modal */}
      <CoupRulebookModal open={rulesOpen} onClose={() => setRulesOpen(false)} />

      {/* Roster & Logs Drawer */}
      {rosterOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-[6px]"
          onClick={() => setRosterOpen(false)}
        >
          <div
            className="w-full max-w-[390px] rounded-t-[24px] border-t border-white/15 bg-[#0e0e13] px-[18px] pb-[24px] pt-[14px]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-bold text-white">اللاعبون وسجل الجولة</h2>
              <button
                type="button"
                onClick={() => setRosterOpen(false)}
                className="flex size-8 items-center justify-center rounded-full bg-white/10 text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-[260px] space-y-2 overflow-y-auto text-xs">
              {publicState.logs.map((log) => (
                <div
                  key={log.id}
                  className="rounded-xl border border-white/8 bg-white/[0.03] px-3 py-2 text-slate-200"
                >
                  {log.text}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
