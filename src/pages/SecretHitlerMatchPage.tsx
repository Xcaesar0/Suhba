import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { CouncilTableView } from '../components/secret-hitler/CouncilTableView'
import { ExecutivePowerView } from '../components/secret-hitler/ExecutivePowerView'
import { LegislativeView } from '../components/secret-hitler/LegislativeView'
import { PolicyEnactedModal } from '../components/secret-hitler/PolicyEnactedModal'
import { RoleRevealView } from '../components/secret-hitler/RoleRevealView'
import { SecretHitlerRulebookModal } from '../components/secret-hitler/SecretHitlerRulebookModal'
import { SecretHitlerSideDrawer } from '../components/secret-hitler/SecretHitlerSideDrawer'
import { VictoryView } from '../components/secret-hitler/VictoryView'
import { VoteResultsModal } from '../components/secret-hitler/VoteResultsModal'
import { VotingBallotModal } from '../components/secret-hitler/VotingBallotModal'
import { useAuth } from '../context/AuthContext'
import { useLocalSecretHitlerGame } from '../hooks/useLocalSecretHitlerGame'
import { IS_DEBUG, withDebug } from '../lib/debugMode'

export function SecretHitlerMatchPage() {
  const { matchId } = useParams<{ matchId: string }>()
  const navigate = useNavigate()
  const { profile } = useAuth()
  const humanId = 'debug-me'

  const game = useLocalSecretHitlerGame(
    matchId ?? 'debug-match',
    humanId,
    profile?.nickname ?? 'أنت'
  )

  const [rulebookOpen, setRulebookOpen] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [voteModalOpen, setVoteModalOpen] = useState(false)
  const [legislativeModalOpen, setLegislativeModalOpen] = useState(false)
  const [executiveModalOpen, setExecutiveModalOpen] = useState(false)

  const { publicState, secretState } = game
  const president = publicState.players[publicState.presidentIndex]
  const isMePresident = president?.playerId === humanId
  const isMeChancellor = publicState.chancellorId === humanId
  const me = publicState.players.find((p) => p.playerId === humanId)

  // Auto-open contextual modals when phase transitions require human action
  useEffect(() => {
    if (publicState.phase === 'voting' && me?.alive && !me.hasVoted) {
      setVoteModalOpen(true)
    } else {
      setVoteModalOpen(false)
    }

    if (
      (publicState.phase === 'legislative_president' && isMePresident) ||
      (publicState.phase === 'legislative_chancellor' &&
        ((!publicState.vetoRequested && isMeChancellor) ||
          (publicState.vetoRequested && isMePresident)))
    ) {
      setLegislativeModalOpen(true)
    } else {
      setLegislativeModalOpen(false)
    }

    if (publicState.phase === 'executive_power' && isMePresident) {
      setExecutiveModalOpen(true)
    } else {
      setExecutiveModalOpen(false)
    }
  }, [
    isMeChancellor,
    isMePresident,
    me?.alive,
    me?.hasVoted,
    publicState.phase,
    publicState.vetoRequested,
  ])

  const handleExitLobby = () => {
    if (IS_DEBUG) {
      navigate(withDebug('/lobby/999999'))
    } else {
      navigate('/')
    }
  }

  if (!IS_DEBUG) {
    return (
      <div className="relative flex min-h-dvh w-full items-center justify-center bg-[#050507] px-[18px]">
        <div className="figma-rim-gold w-full max-w-[360px] rounded-[26px] bg-[#0e0e13] p-[22px] text-center shadow-[0_24px_60px_rgba(0,0,0,0.9)]">
          <h1 className="text-[19px] font-extrabold text-white">
            هتلر السري — الطور الجماعي قريباً
          </h1>
          <p className="mt-[8px] text-[12.5px] leading-[1.6] text-[#cbd5e1]">
            الطور الجماعي المباشر قيد التجهيز في المرحلة الثانية. يمكنك تجربة
            اللعبة كاملة الآن ضد البوتات في وضع التجربة!
          </p>
          <button
            type="button"
            onClick={() => navigate(`/game/secret-hitler/${matchId ?? 'debug-match'}?debug=1`)}
            className="btn-gold-3d mt-[16px] w-full rounded-full py-[13px] text-[14px] font-extrabold text-[#110d05]"
          >
            تجربة مع البوتات (?debug=1)
          </button>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="figma-rim mt-[10px] w-full rounded-full bg-white/[0.05] py-[12px] text-[13px] font-bold text-[#e5e7eb]"
          >
            العودة للرئيسية
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="relative min-h-dvh w-full overflow-x-clip bg-[#050507] text-white">
      {/* Overhead Radial Spotlight */}
      <div
        className="pointer-events-none fixed inset-x-0 top-0 h-[360px]"
        style={{
          background:
            'radial-gradient(ellipse 65% 55% at 50% 0%, rgba(255,255,255,0.08) 0%, rgba(5,5,7,0) 100%)',
        }}
      />

      <main className="relative z-10 mx-auto w-full max-w-[390px] md:max-w-[640px]">
        {publicState.phase === 'role_reveal' ? (
          <RoleRevealView
            publicState={publicState}
            secretState={secretState}
            myPlayerId={humanId}
            submitting={game.submitting}
            onConfirmRole={game.confirmRole}
            onOpenRulebook={() => setRulebookOpen(true)}
          />
        ) : publicState.phase === 'game_over' ? (
          <VictoryView
            publicState={publicState}
            allRoles={game.serverRoles}
            myPlayerId={humanId}
            onPlayAgain={() => game.resetMatch()}
            onExitLobby={handleExitLobby}
          />
        ) : (
          <CouncilTableView
            publicState={publicState}
            secretState={secretState}
            myPlayerId={humanId}
            eligibleChancellorIds={game.eligibleChancellorIds}
            submitting={game.submitting}
            onNominate={game.nominateChancellor}
            onOpenVoteModal={() => setVoteModalOpen(true)}
            onOpenLegislativeModal={() => setLegislativeModalOpen(true)}
            onOpenExecutiveModal={() => setExecutiveModalOpen(true)}
            onOpenRulebook={() => setRulebookOpen(true)}
            onOpenDrawer={() => setDrawerOpen(true)}
          />
        )}
      </main>

      {/* Modals */}
      <VotingBallotModal
        open={voteModalOpen && publicState.phase === 'voting'}
        publicState={publicState}
        myPlayerId={humanId}
        submitting={game.submitting}
        onCastVote={game.castVote}
        onClose={() => setVoteModalOpen(false)}
      />

      <VoteResultsModal
        open={publicState.phase === 'vote_results'}
        publicState={publicState}
        myPlayerId={humanId}
        submitting={game.submitting}
        onContinue={game.proceedFromVoteResults}
      />

      <LegislativeView
        open={
          legislativeModalOpen &&
          (publicState.phase === 'legislative_president' ||
            publicState.phase === 'legislative_chancellor')
        }
        publicState={publicState}
        secretState={secretState}
        myPlayerId={humanId}
        submitting={game.submitting}
        onPresidentDiscard={game.presidentDiscard}
        onChancellorEnact={game.chancellorEnact}
        onRequestVeto={game.requestVeto}
        onRespondVeto={game.respondVeto}
        onOpenRulebook={() => setRulebookOpen(true)}
        onClose={() => setLegislativeModalOpen(false)}
      />

      <PolicyEnactedModal
        open={
          publicState.phase === 'policy_enacted' ||
          publicState.phase === 'chaos_enacted'
        }
        publicState={publicState}
        submitting={game.submitting}
        onContinue={game.continueAfterEnacted}
      />

      <ExecutivePowerView
        open={executiveModalOpen && publicState.phase === 'executive_power'}
        publicState={publicState}
        secretState={secretState}
        myPlayerId={humanId}
        submitting={game.submitting}
        onUsePower={game.useExecutivePower}
        onFinishInvestigate={game.finishInvestigate}
        onOpenRulebook={() => setRulebookOpen(true)}
        onClose={() => setExecutiveModalOpen(false)}
      />

      <SecretHitlerSideDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        publicState={publicState}
        myPlayerId={humanId}
        isDebug={IS_DEBUG}
        onOpenRulebook={() => setRulebookOpen(true)}
        onLeaveMatch={handleExitLobby}
        onResetDebugMatch={(cnt) => game.resetMatch(cnt)}
      />

      <SecretHitlerRulebookModal
        open={rulebookOpen}
        onClose={() => setRulebookOpen(false)}
      />
    </div>
  )
}
