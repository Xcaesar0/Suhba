import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { CouncilSideDrawer } from '../components/secret-hitler/CouncilSideDrawer'
import { CouncilTableView } from '../components/secret-hitler/CouncilTableView'
import { ExecutivePowerModal } from '../components/secret-hitler/ExecutivePowerModal'
import { LegislativeChancellorModal } from '../components/secret-hitler/LegislativeChancellorModal'
import { LegislativePresidentModal } from '../components/secret-hitler/LegislativePresidentModal'
import { PolicyEnactedOverlay } from '../components/secret-hitler/PolicyEnactedOverlay'
import { RoleRevealView } from '../components/secret-hitler/RoleRevealView'
import { SecretHitlerRulebookModal } from '../components/secret-hitler/SecretHitlerRulebookModal'
import { SecretHitlerVictoryModal } from '../components/secret-hitler/SecretHitlerVictoryModal'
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
  // Auto-open contextual modals on phase transitions
  useEffect(() => {
    if (publicState.phase === 'voting') {
      setVoteModalOpen(true)
    } else {
      setVoteModalOpen(false)
    }

    if (
      publicState.phase === 'legislative_president' ||
      publicState.phase === 'legislative_chancellor'
    ) {
      setLegislativeModalOpen(true)
    } else {
      setLegislativeModalOpen(false)
    }

    if (publicState.phase === 'executive_power') {
      setExecutiveModalOpen(true)
    } else {
      setExecutiveModalOpen(false)
    }
  }, [publicState.phase])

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
        secretState={secretState}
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

      <LegislativePresidentModal
        open={legislativeModalOpen && publicState.phase === 'legislative_president'}
        publicState={publicState}
        secretState={secretState}
        myPlayerId={humanId}
        submitting={game.submitting}
        onDiscard={game.presidentDiscard}
        onOpenRulebook={() => setRulebookOpen(true)}
        onClose={() => setLegislativeModalOpen(false)}
      />

      <LegislativeChancellorModal
        open={legislativeModalOpen && publicState.phase === 'legislative_chancellor'}
        publicState={publicState}
        secretState={secretState}
        myPlayerId={humanId}
        submitting={game.submitting}
        onEnact={game.chancellorEnact}
        onRequestVeto={game.requestVeto}
        onRespondVeto={game.respondVeto}
        onOpenRulebook={() => setRulebookOpen(true)}
        onClose={() => setLegislativeModalOpen(false)}
      />

      <PolicyEnactedOverlay
        open={
          publicState.phase === 'policy_enacted' ||
          publicState.phase === 'chaos_enacted'
        }
        publicState={publicState}
        submitting={game.submitting}
        onContinue={game.continueAfterEnacted}
      />

      <ExecutivePowerModal
        open={executiveModalOpen && publicState.phase === 'executive_power'}
        publicState={publicState}
        secretState={secretState}
        myPlayerId={humanId}
        submitting={game.submitting}
        onUsePower={game.useExecutivePower}
        onFinishInvestigate={game.finishInvestigate}
        onClose={() => setExecutiveModalOpen(false)}
      />

      <SecretHitlerVictoryModal
        open={publicState.phase === 'game_over'}
        publicState={publicState}
        allRoles={game.serverRoles}
        myPlayerId={humanId}
        onPlayAgain={() => game.resetMatch()}
        onExitLobby={handleExitLobby}
      />

      <CouncilSideDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        publicState={publicState}
        myPlayerId={humanId}
        isDebug={IS_DEBUG}
        onOpenRulebook={() => setRulebookOpen(true)}
        onLeaveMatch={handleExitLobby}
        onResetDebugMatch={(cnt) => game.resetMatch(cnt)}
        onDebugForcePower={IS_DEBUG ? game.forceExecutivePower : undefined}
        onDebugForceVictory={IS_DEBUG ? game.forceVictory : undefined}
      />

      <SecretHitlerRulebookModal
        open={rulebookOpen}
        onClose={() => setRulebookOpen(false)}
      />
    </div>
  )
}
