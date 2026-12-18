import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { CoupChallengePrompt } from '../components/coup/CoupChallengePrompt'
import { CoupChallengeResultView } from '../components/coup/CoupChallengeResultView'
import { CoupDealView } from '../components/coup/CoupDealView'
import { CoupLoseInfluenceModal } from '../components/coup/CoupLoseInfluenceModal'
import { CoupTableView } from '../components/coup/CoupTableView'
import { ReconnectingOverlay } from '../components/ReconnectingOverlay'
import { useAuth } from '../context/AuthContext'
import { useCoupGame } from '../hooks/useCoupGame'

export function CoupMatchPage() {
  const { matchId } = useParams<{ matchId: string }>()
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
  } = useCoupGame(matchId)

  const [dismissedChallengeId, setDismissedChallengeId] = useState<string | null>(null)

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
