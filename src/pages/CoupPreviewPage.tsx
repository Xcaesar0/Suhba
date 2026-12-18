import { useMemo, useState } from 'react'
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Eye } from 'lucide-react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { CoupChallengePrompt } from '../components/coup/CoupChallengePrompt'
import { CoupChallengeResultView } from '../components/coup/CoupChallengeResultView'
import { CoupDealView } from '../components/coup/CoupDealView'
import { CoupEliminatedView } from '../components/coup/CoupEliminatedView'
import { CoupExchangeModal } from '../components/coup/CoupExchangeModal'
import { CoupLoseInfluenceModal } from '../components/coup/CoupLoseInfluenceModal'
import { CoupRulebookModal } from '../components/coup/CoupRulebookModal'
import { CoupTableView } from '../components/coup/CoupTableView'
import { CoupTargetSelectView } from '../components/coup/CoupTargetSelectView'
import { CoupVictoryView } from '../components/coup/CoupVictoryView'
import { CoupWaitingStateView } from '../components/coup/CoupWaitingStateView'
import type {
  CoupChallengeResult,
  CoupPublicPlayer,
  CoupPublicState,
  CoupRole,
} from '../lib/coupEngine'

type PreviewViewId =
  | '01A'
  | '01B'
  | '02'
  | '03A'
  | '03B'
  | '03C'
  | '03D'
  | '04A'
  | '04B'
  | '04C'
  | '04D'
  | '04E'
  | '05A'
  | '05B'
  | '05C'
  | '06'
  | '07'

const PREVIEW_VIEWS: { id: PreviewViewId; label: string }[] = [
  { id: '01A', label: '01A توزيع مقلوب' },
  { id: '01B', label: '01B توزيع مكشوف' },
  { id: '02', label: '02 الطاولة' },
  { id: '03A', label: '03A اختيار الهدف' },
  { id: '03B', label: '03B تحدّي الهدف' },
  { id: '03C', label: '03C تحدّي للجميع' },
  { id: '03D', label: '03D تحدّي التصدّي' },
  { id: '04A', label: '04A كشف الكذب' },
  { id: '04B', label: '04B خسارة بطاقة' },
  { id: '04C', label: '04C انقلاب إجباري' },
  { id: '04D', label: '04D إثبات الصدق' },
  { id: '04E', label: '04E سحب بديلة' },
  { id: '05A', label: '05A تبادل السفير' },
  { id: '05B', label: '05B شاشة الانتظار' },
  { id: '05C', label: '05C تم الإقصاء' },
  { id: '06', label: '06 شاشة الفوز' },
  { id: '07', label: '07 دليل القوانين' },
]

const SAMPLE_PLAYERS: CoupPublicPlayer[] = [
  {
    playerId: 'me',
    nickname: 'طارق',
    avatarId: 'default',
    seatIndex: 0,
    coins: 4,
    alive: true,
    hiddenCount: 2,
    revealedCards: [],
    dealConfirmed: true,
  },
  {
    playerId: 'p2',
    nickname: 'سارة',
    avatarId: 'default',
    seatIndex: 1,
    coins: 7,
    alive: true,
    hiddenCount: 1,
    revealedCards: ['captain'],
    dealConfirmed: true,
  },
  {
    playerId: 'p3',
    nickname: 'خالد',
    avatarId: 'default',
    seatIndex: 2,
    coins: 4,
    alive: true,
    hiddenCount: 2,
    revealedCards: [],
    dealConfirmed: true,
  },
  {
    playerId: 'p4',
    nickname: 'فيصل',
    avatarId: 'default',
    seatIndex: 3,
    coins: 2,
    alive: true,
    hiddenCount: 2,
    revealedCards: [],
    dealConfirmed: true,
  },
  {
    playerId: 'p5',
    nickname: 'نورة',
    avatarId: 'default',
    seatIndex: 4,
    coins: 5,
    alive: true,
    hiddenCount: 2,
    revealedCards: [],
    dealConfirmed: true,
  },
  {
    playerId: 'p6',
    nickname: 'ليلى',
    avatarId: 'default',
    seatIndex: 5,
    coins: 1,
    alive: true,
    hiddenCount: 1,
    revealedCards: ['ambassador'],
    dealConfirmed: true,
  },
  {
    playerId: 'p7',
    nickname: 'راشد',
    avatarId: 'default',
    seatIndex: 6,
    coins: 3,
    alive: true,
    hiddenCount: 2,
    revealedCards: [],
    dealConfirmed: true,
  },
  {
    playerId: 'p8',
    nickname: 'مها',
    avatarId: 'default',
    seatIndex: 7,
    coins: 0,
    alive: false,
    hiddenCount: 0,
    revealedCards: ['duke', 'assassin'],
    dealConfirmed: true,
  },
]

const MY_HAND: CoupRole[] = ['duke', 'contessa']

export function CoupPreviewPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const rawView = (searchParams.get('view') ?? '02') as PreviewViewId
  const activeView: PreviewViewId = PREVIEW_VIEWS.some((v) => v.id === rawView)
    ? rawView
    : '02'

  const [menuOpen, setMenuOpen] = useState(false)
  const [playerCount, setPlayerCount] = useState<2 | 4 | 6 | 8>(6)
  const [targetAction, setTargetAction] = useState<'coup' | 'assassinate' | 'steal'>('assassinate')
  const [toast, setToast] = useState<string | null>(null)

  const showToast = (msg: string) => {
    setToast(msg)
    window.setTimeout(() => setToast(null), 2000)
  }

  const selectView = (view: PreviewViewId) => {
    setSearchParams({ view }, { replace: true })
    setMenuOpen(false)
  }

  const activeIndex = PREVIEW_VIEWS.findIndex((v) => v.id === activeView)
  const goPrev = () => {
    const idx = (activeIndex - 1 + PREVIEW_VIEWS.length) % PREVIEW_VIEWS.length
    selectView(PREVIEW_VIEWS[idx].id)
  }
  const goNext = () => {
    const idx = (activeIndex + 1) % PREVIEW_VIEWS.length
    selectView(PREVIEW_VIEWS[idx].id)
  }

  const players = useMemo(() => {
    const list = SAMPLE_PLAYERS.slice(0, playerCount).map((p) => ({ ...p }))
    if (activeView === '04C') {
      list[0].coins = 10
    }
    if (activeView === '05C') {
      list[0].alive = false
      list[0].hiddenCount = 0
      list[0].revealedCards = ['captain', 'duke']
    }
    if (activeView === '06') {
      list.forEach((p, idx) => {
        if (idx !== 1) {
          p.alive = false
          p.hiddenCount = 0
        }
      })
    }
    return list
  }, [activeView, playerCount])

  const basePublicState: CoupPublicState = useMemo(
    () => ({
      roomId: 'preview-room',
      phase:
        activeView === '01A' || activeView === '01B'
          ? 'deal'
          : activeView === '03B' || activeView === '03C'
            ? 'challenge_window'
            : activeView === '03D'
              ? 'block_challenge_window'
              : activeView === '04A' || activeView === '04B' || activeView === '04D' || activeView === '04E'
                ? 'lose_influence'
                : activeView === '05A' || activeView === '05B'
                  ? 'exchange_select'
                  : activeView === '06'
                    ? 'finished'
                    : 'turn_action',
      round: 3,
      turnPlayerId: 'me',
      treasury: 27,
      deckCount: 3,
      players,
      pendingAction:
        activeView === '03B'
          ? {
              type: 'assassinate',
              actorId: 'p2',
              targetId: 'me',
              claimedRole: 'assassin',
              passedPlayerIds: [],
            }
          : activeView === '03C'
            ? {
                type: 'assassinate',
                actorId: 'p2',
                targetId: 'p3',
                claimedRole: 'assassin',
                passedPlayerIds: [],
              }
            : activeView === '03D'
              ? {
                  type: 'assassinate',
                  actorId: 'me',
                  targetId: 'p2',
                  claimedRole: 'assassin',
                  blockerId: 'p2',
                  blockerRole: 'contessa',
                  passedPlayerIds: [],
                }
              : activeView === '05A'
                ? {
                    type: 'exchange',
                    actorId: 'me',
                    claimedRole: 'ambassador',
                    passedPlayerIds: [],
                  }
                : activeView === '05B'
                  ? {
                      type: 'exchange',
                      actorId: 'p3',
                      claimedRole: 'ambassador',
                      passedPlayerIds: [],
                    }
                  : null,
      winnerId: activeView === '06' ? 'p2' : null,
      logs: [
        { id: '1', text: 'بدأت جولة انقلاب للمعاينة.', createdAt: '' },
        { id: '2', text: 'سارة أخذت ضريبة الدوق (+3).', createdAt: '' },
      ],
    }),
    [activeView, players]
  )

  const bluffResult: CoupChallengeResult = {
    id: 'preview-bluff',
    verdict: 'bluff',
    claimedRole: 'assassin',
    claimantId: 'me',
    challengerId: 'p2',
    loserId: 'me',
    actionType: 'assassinate',
    refundedCoins: 3,
    needsReplacement: false,
  }

  const truthResult: CoupChallengeResult = {
    id: 'preview-truth',
    verdict: 'truth',
    claimedRole: 'contessa',
    claimantId: 'me',
    challengerId: 'p2',
    loserId: 'p2',
    actionType: 'assassinate',
    needsReplacement: true,
  }

  const activeLabel = PREVIEW_VIEWS[activeIndex]?.label ?? activeView

  return (
    <div className="relative min-h-dvh bg-[#050507]">
      {/* Rendered View Using Real Components */}
      {activeView === '01A' && (
        <CoupDealView
          key="01A"
          hand={MY_HAND}
          dealConfirmed={false}
          confirmedCount={0}
          totalPlayers={players.length}
          busy={false}
          onConfirmDeal={() => showToast('تم تنفيذ: confirmDeal()')}
        />
      )}

      {activeView === '01B' && (
        <CoupDealView
          key="01B"
          hand={MY_HAND}
          dealConfirmed={false}
          confirmedCount={0}
          totalPlayers={players.length}
          busy={false}
          initialRevealed
          onConfirmDeal={() => showToast('تم تنفيذ: confirmDeal()')}
        />
      )}

      {(activeView === '02' ||
        activeView === '04C' ||
        activeView === '03B' ||
        activeView === '03C' ||
        activeView === '03D' ||
        activeView === '04A' ||
        activeView === '04B' ||
        activeView === '04D' ||
        activeView === '04E' ||
        activeView === '05A' ||
        activeView === '05B' ||
        activeView === '05C' ||
        activeView === '07') && (
        <CoupTableView
          publicState={basePublicState}
          myPlayerId="me"
          myHand={MY_HAND}
          onlineIds={players.map((p) => p.playerId)}
          busy={false}
          onDeclareAction={async (action, targetId) => {
            showToast(`تم تنفيذ: declareAction(${action}${targetId ? `, ${targetId}` : ''})`)
            return { ok: true }
          }}
        />
      )}

      {activeView === '03A' && (
        <CoupTargetSelectView
          action={targetAction}
          publicState={basePublicState}
          myPlayerId="me"
          busy={false}
          onConfirm={async (targetId) => {
            showToast(`تم تنفيذ: declareAction(${targetAction}, ${targetId})`)
          }}
          onCancel={() => selectView('02')}
        />
      )}

      {(activeView === '03B' || activeView === '03C' || activeView === '03D') && (
        <CoupChallengePrompt
          publicState={basePublicState}
          myPlayerId="me"
          myHand={MY_HAND}
          busy={false}
          disableAutoPass
          onChallenge={async () => {
            showToast('تم تنفيذ: challenge()')
            return { ok: true }
          }}
          onBlock={async (role) => {
            showToast(`تم تنفيذ: block(${role})`)
            return { ok: true }
          }}
          onPass={async () => {
            showToast('تم تنفيذ: pass()')
            return { ok: true }
          }}
        />
      )}

      {activeView === '04A' && (
        <CoupChallengeResultView
          result={bluffResult}
          publicState={basePublicState}
          myPlayerId="me"
          disableAutoAdvance
          onDismiss={() => selectView('04B')}
        />
      )}

      {activeView === '04B' && (
        <CoupLoseInfluenceModal
          hand={['captain', 'duke']}
          reason="challenge_lost"
          busy={false}
          onConfirmLose={async (idx) => {
            showToast(`تم تنفيذ: loseInfluence(${idx})`)
            return { ok: true }
          }}
        />
      )}

      {activeView === '04D' && (
        <CoupChallengeResultView
          result={truthResult}
          publicState={basePublicState}
          myPlayerId="me"
          initialStep="verdict"
          disableAutoAdvance
          onDismiss={() => selectView('04E')}
        />
      )}

      {activeView === '04E' && (
        <CoupChallengeResultView
          result={truthResult}
          publicState={basePublicState}
          myPlayerId="me"
          initialStep="replace"
          disableAutoAdvance
          onDismiss={() => showToast('تم تنفيذ: سحب البطاقة الجديدة')}
        />
      )}

      {activeView === '05A' && (
        <CoupExchangeModal
          options={['ambassador', 'captain', 'contessa', 'duke']}
          keepCount={2}
          busy={false}
          onConfirmExchange={async (indices) => {
            showToast(`تم تنفيذ: exchangeSelect([${indices.join(', ')}])`)
            return { ok: true }
          }}
        />
      )}

      {activeView === '05B' && (
        <CoupWaitingStateView publicState={basePublicState} myHand={MY_HAND} />
      )}

      {activeView === '05C' && (
        <CoupEliminatedView
          revealedCards={['captain', 'duke']}
          onSpectate={() => showToast('تم تنفيذ: متابعة كمتفرّج')}
          onLeaveRoom={() => navigate('/preview')}
        />
      )}

      {activeView === '06' && (
        <CoupVictoryView
          publicState={basePublicState}
          myPlayerId="me"
          myHand={MY_HAND}
          onReturnToLobby={() => showToast('تم تنفيذ: العودة إلى الغرفة')}
          onReturnHome={() => navigate('/preview')}
        />
      )}

      {activeView === '07' && (
        <CoupRulebookModal open onClose={() => selectView('02')} />
      )}

      {/* Action Toast Pill */}
      {toast && (
        <div
          dir="ltr"
          className="fixed left-1/2 top-[56px] z-[70] -translate-x-1/2 rounded-full border border-[#34d39999] bg-[#0a241cf0] px-3.5 py-1.5 text-[11px] font-bold text-[#6ee7b7] shadow-lg backdrop-blur-md"
        >
          {toast}
        </div>
      )}

      {/* Compact Floating Preview Switcher */}
      <div
        dir="rtl"
        className="fixed bottom-[12px] left-[12px] z-[65] flex flex-col items-start gap-[8px]"
      >
        {menuOpen && (
          <div className="w-[310px] rounded-[20px] border border-[#fde68a66] bg-[#0d0d12f2] p-[12px] shadow-[0_14px_30px_rgba(0,0,0,0.9)] backdrop-blur-[14px]">
            <div className="mb-[8px] flex items-center justify-between">
              <span className="text-[11.5px] font-bold text-[#fde68a]">
                شاشات انقلاب (17)
              </span>
              <div className="flex items-center gap-[4px]">
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="الشاشة السابقة"
                  className="flex size-[26px] items-center justify-center rounded-full border border-white/15 bg-white/10 text-white hover:bg-white/20"
                >
                  <ChevronRight className="h-[14px] w-[14px]" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="الشاشة التالية"
                  className="flex size-[26px] items-center justify-center rounded-full border border-white/15 bg-white/10 text-white hover:bg-white/20"
                >
                  <ChevronLeft className="h-[14px] w-[14px]" />
                </button>
              </div>
            </div>

            {/* Player count toggle for table views */}
            {(activeView === '02' || activeView === '03A' || activeView === '04C') && (
              <div className="mb-[8px] flex items-center justify-between rounded-[10px] border border-white/10 bg-white/[0.04] px-[8px] py-[5px]">
                <span className="text-[10.5px] text-[#9ca3af]">عدد اللاعبين:</span>
                <div className="flex gap-[4px]">
                  {([2, 4, 6, 8] as const).map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => setPlayerCount(cnt)}
                      className={`tabular-nums rounded-full px-[8px] py-[2px] text-[10px] font-bold transition ${
                        playerCount === cnt
                          ? 'bg-[#fbbf24] text-[#050507]'
                          : 'bg-white/10 text-slate-300 hover:bg-white/20'
                      }`}
                    >
                      {cnt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Target action toggle for 03A */}
            {activeView === '03A' && (
              <div className="mb-[8px] flex items-center justify-between rounded-[10px] border border-white/10 bg-white/[0.04] px-[8px] py-[5px]">
                <span className="text-[10.5px] text-[#9ca3af]">الحركة:</span>
                <div className="flex gap-[4px]">
                  {(
                    [
                      { id: 'assassinate', label: 'اغتيال' },
                      { id: 'coup', label: 'انقلاب' },
                      { id: 'steal', label: 'سطو' },
                    ] as const
                  ).map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => setTargetAction(a.id)}
                      className={`rounded-full px-[8px] py-[2px] text-[10px] font-bold transition ${
                        targetAction === a.id
                          ? 'bg-[#ef4444] text-white'
                          : 'bg-white/10 text-slate-300 hover:bg-white/20'
                      }`}
                    >
                      {a.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="grid max-h-[240px] grid-cols-2 gap-[5px] overflow-y-auto pr-0.5">
              {PREVIEW_VIEWS.map((v) => {
                const isSelected = v.id === activeView
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => selectView(v.id)}
                    className={`tabular-nums rounded-[10px] border px-[8px] py-[6px] text-right text-[10.5px] font-semibold transition ${
                      isSelected
                        ? 'border-[#fbbf24] bg-[#f59e0b29] text-[#fde68a]'
                        : 'border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/[0.08]'
                    }`}
                  >
                    {v.label}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        <div className="flex items-center gap-[5px]">
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            className="flex items-center gap-[6px] rounded-full border border-[#fde68a66] bg-[#0d0d12d9] px-[10px] py-[5px] text-[10.5px] font-bold text-[#fde68a] shadow-lg backdrop-blur-[10px] transition hover:border-[#fbbf24]"
          >
            <Eye className="h-[12px] w-[12px] text-[#fbbf24]" />
            <span className="tabular-nums">معاينة: {activeLabel}</span>
            {menuOpen ? (
              <ChevronDown className="h-[12px] w-[12px]" />
            ) : (
              <ChevronUp className="h-[12px] w-[12px]" />
            )}
          </button>

          <button
            type="button"
            onClick={goPrev}
            aria-label="السابق"
            className="flex size-[26px] items-center justify-center rounded-full border border-white/15 bg-[#0d0d12d9] text-white/80 backdrop-blur-[10px] hover:text-white"
          >
            <ChevronRight className="h-[13px] w-[13px]" />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="التالي"
            className="flex size-[26px] items-center justify-center rounded-full border border-white/15 bg-[#0d0d12d9] text-white/80 backdrop-blur-[10px] hover:text-white"
          >
            <ChevronLeft className="h-[13px] w-[13px]" />
          </button>
        </div>
      </div>
    </div>
  )
}
