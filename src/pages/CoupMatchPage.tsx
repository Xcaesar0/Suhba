import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { CoupChallengePrompt } from '../components/coup/CoupChallengePrompt'
import { CoupChallengeResultView } from '../components/coup/CoupChallengeResultView'
import { CoupDealView } from '../components/coup/CoupDealView'
import { CoupEliminatedView } from '../components/coup/CoupEliminatedView'
import { CoupExchangeModal } from '../components/coup/CoupExchangeModal'
import { CoupLoseInfluenceModal } from '../components/coup/CoupLoseInfluenceModal'
import { CoupTableView } from '../components/coup/CoupTableView'
import { CoupVictoryView } from '../components/coup/CoupVictoryView'
import { CoupWaitingStateView } from '../components/coup/CoupWaitingStateView'
import { ReconnectingOverlay } from '../components/ReconnectingOverlay'
import { useAuth } from '../context/AuthContext'
import { useCoupGame } from '../hooks/useCoupGame'
import { supabase } from '../lib/supabase'

export function CoupMatchPage() {
  const { matchId } = useParams<{ matchId: string }>()
  const navigate = useNavigate()
  const { user } = useAuth()
  const {
    publicState,
    secretState,
    onlineIds,
    loading,
    error,
    actionBusy,
    reconnecting,
    reconnectAttempt,
    confirmDeal,
    declareAction,
    pass,
    block,
    challenge,
    loseInfluence,
    exchangeSelect,
  } = useCoupGame(matchId)

  const [dismissedChallengeId, setDismissedChallengeId] = useState<string | null>(null)
  const [spectating, setSpectating] = useState(false)

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#050507]">
        <Loader2 className="h-7 w-7 animate-spin text-[#FBBF24]" />
      </div>
    )
  }

  if (error || !publicState || !user) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-[#050507] px-6 text-center">
        <p className="text-base font-bold text-white">
          {error ?? 'تعذر تحميل المباراة'}
        </p>
        <Link to="/" className="btn-gold-3d mt-5 px-6 py-3 text-sm">
          العودة إلى الرئيسية
        </Link>
      </div>
    )
  }

  const me = publicState.players.find((p) => p.playerId === user.id)
  const confirmedCount = publicState.players.filter((p) => p.dealConfirmed).length
  const activeChallengeResult =
    publicState.lastChallengeResult &&
    publicState.lastChallengeResult.id !== dismissedChallengeId
      ? publicState.lastChallengeResult
      : null
  const mustLoseInfluence =
    !activeChallengeResult &&
    publicState.phase === 'lose_influence' &&
    publicState.pendingAction?.loserId === user.id
  const isMyExchange =
    !activeChallengeResult &&
    publicState.phase === 'exchange_select' &&
    publicState.pendingAction?.actorId === user.id
  const showWaitingState =
    !activeChallengeResult &&
    Boolean(me?.alive) &&
    ((publicState.phase === 'exchange_select' &&
      publicState.pendingAction?.actorId !== user.id) ||
      (publicState.phase === 'lose_influence' &&
        publicState.pendingAction?.loserId !== user.id))
  const showEliminated =
    !activeChallengeResult &&
    publicState.phase !== 'finished' &&
    me != null &&
    !me.alive &&
    !spectating

  const handleReturnToLobby = async () => {
    const { data: room } = await supabase
      .from('rooms')
      .select('code')
      .eq('id', publicState.roomId)
      .maybeSingle()
    if (room?.code) {
      navigate(`/lobby/${room.code}`)
    } else {
      navigate('/')
    }
  }

  return (
    <>
      {publicState.phase === 'deal' ? (
        <CoupDealView
          hand={secretState.hand}
          dealConfirmed={Boolean(me?.dealConfirmed)}
          confirmedCount={confirmedCount}
          totalPlayers={publicState.players.length}
          busy={actionBusy}
          onConfirmDeal={() => void confirmDeal()}
        />
      ) : publicState.phase === 'finished' ? (
        <CoupVictoryView
          publicState={publicState}
          myPlayerId={user.id}
          myHand={secretState.hand}
          onReturnToLobby={() => void handleReturnToLobby()}
          onReturnHome={() => navigate('/')}
        />
      ) : (
        <>
          <CoupTableView
            publicState={publicState}
            myPlayerId={user.id}
            myHand={secretState.hand}
            onlineIds={onlineIds}
            busy={actionBusy}
            onDeclareAction={declareAction}
          />
          <CoupChallengePrompt
            publicState={publicState}
            myPlayerId={user.id}
            myHand={secretState.hand}
            busy={actionBusy}
            onChallenge={challenge}
            onBlock={block}
            onPass={pass}
          />
          {activeChallengeResult && (
            <CoupChallengeResultView
              result={activeChallengeResult}
              publicState={publicState}
              myPlayerId={user.id}
              onDismiss={() => setDismissedChallengeId(activeChallengeResult.id)}
            />
          )}
          {mustLoseInfluence && (
            <CoupLoseInfluenceModal
              hand={secretState.hand}
              reason={publicState.pendingAction?.loseReason}
              busy={actionBusy}
              onConfirmLose={loseInfluence}
            />
          )}
          {isMyExchange && (
            <CoupExchangeModal
              options={secretState.exchangeOptions ?? secretState.hand}
              keepCount={secretState.hand.length}
              busy={actionBusy}
              onConfirmExchange={exchangeSelect}
            />
          )}
          {showWaitingState && (
            <CoupWaitingStateView
              publicState={publicState}
              myHand={secretState.hand}
            />
          )}
          {showEliminated && (
            <CoupEliminatedView
              revealedCards={me.revealedCards}
              onSpectate={() => setSpectating(true)}
              onLeaveRoom={() => void handleReturnToLobby()}
            />
          )}
        </>
      )}

      <ReconnectingOverlay
        visible={reconnecting}
        attempt={reconnectAttempt}
        maxAttempts={5}
      />
    </>
  )
}
