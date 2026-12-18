import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion';
import { Lock, X } from 'lucide-react';
import hitlerIcon from '../assets/icons/hitler-icon.png';
import coupIcon from '../assets/icons/coup-icon.png';
import mafiaIcon from '../assets/icons/mafia-icon.png';
import spyIcon from '../assets/icons/spy-icon.png';
import passwordIcon from '../assets/icons/password-icon.png';
import whoAmIIcon from '../assets/icons/who-am-i-icon.png';
import { SUHBA_GAMES, type SuhbaGameDef } from '../lib/gamesCatalog';

const GAME_ICONS: Record<SuhbaGameDef['id'], string> = {
  hitler: hitlerIcon,
  coup: coupIcon,
  mafia: mafiaIcon,
  spy: spyIcon,
  password: passwordIcon,
  who_am_i: whoAmIIcon,
};

interface LobbyAllGamesDrawerProps {
  open: boolean;
  onClose: () => void;
  selectedGame: 'hitler' | 'coup';
  isHost: boolean;
  onSelectGame: (game: 'hitler' | 'coup') => void;
}

export function LobbyAllGamesDrawer({
  open,
  onClose,
  selectedGame,
  isHost,
  onSelectGame,
}: LobbyAllGamesDrawerProps) {
  const content = (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[70] flex items-end justify-center bg-[#050507]/[0.88] backdrop-blur-[8px]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            dir="rtl"
            role="dialog"
            aria-modal="true"
            aria-label="كل الألعاب"
            className="figma-rim-gold relative max-h-[90dvh] w-full max-w-[390px] overflow-y-auto rounded-t-[28px] bg-[#0E0E13] px-[18px] pb-[28px] pt-[12px] shadow-[0_-18px_50px_rgba(0,0,0,0.92)] md:max-w-[540px]"
            style={{ backgroundColor: '#0E0E13' }}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 34 }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drag handle */}
            <div className="mx-auto mb-[14px] h-[4px] w-[40px] rounded-full bg-white/20" />

            {/* Header */}
            <div className="mb-[14px] flex items-center justify-between">
              <div>
                <h2 className="text-[16px] font-bold leading-[22px] text-white">
                  كل الألعاب
                </h2>
                <p className="mt-[2px] text-[11px] text-[#98a2b3]">
                  {isHost
                    ? 'اختر اللعبة التي تريد بدءها مع أصحابك'
                    : 'يمكن للمضيف فقط تغيير لعبة الغرفة'}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="إغلاق"
                className="flex h-[32px] w-[32px] items-center justify-center rounded-full border border-white/10 bg-white/[0.06] text-white/75 transition hover:bg-white/[0.12] hover:text-white"
              >
                <X className="h-[16px] w-[16px]" />
              </button>
            </div>

            {/* 3-Column Game Grid */}
            <div className="grid grid-cols-3 gap-[10px]">
              {SUHBA_GAMES.map((game) => {
                const isSelected = game.active && game.id === selectedGame;
                const isClickable = game.active && isHost;

                return (
                  <button
                    key={game.id}
                    type="button"
                    disabled={!isClickable}
                    onClick={() => {
                      if (!isClickable) return;
                      if (game.id === 'hitler' || game.id === 'coup') {
                        onSelectGame(game.id);
                        onClose();
                      }
                    }}
                    className={`relative flex flex-col items-center rounded-[18px] px-[8px] pb-[10px] pt-[12px] text-center transition ${
                      isSelected
                        ? 'border border-[#f3da99]/75 bg-[#1b1710] shadow-[0_0_20px_rgba(243,218,153,0.22)]'
                        : game.active
                          ? 'border border-white/12 bg-white/[0.04] hover:border-white/25 hover:bg-white/[0.08]'
                          : 'cursor-not-allowed border border-white/8 bg-white/[0.02] opacity-55'
                    }`}
                  >
                    <div className="relative mb-[8px] flex h-[54px] w-[54px] items-center justify-center rounded-[14px] bg-black/35 p-[4px]">
                      <img
                        src={GAME_ICONS[game.id]}
                        alt={game.titleAr}
                        className="h-full w-full object-contain"
                      />
                      {!game.active && (
                        <span className="absolute inset-0 flex items-center justify-center rounded-[14px] bg-black/45">
                          <span className="inline-flex items-center gap-[3px] rounded-full border border-[#f3da99]/50 bg-[#09090e]/90 px-[6px] py-[2px] text-[9px] font-bold text-[#f3da99]">
                            <Lock className="h-[9px] w-[9px]" />
                            قريباً
                          </span>
                        </span>
                      )}
                    </div>

                    <span className="text-[12px] font-bold leading-[16px] text-white">
                      {game.titleAr}
                    </span>
                    <span className="mt-[2px] text-[10px] tabular-nums text-[#98a2b3]">
                      {game.playersLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  if (typeof document === 'undefined') return content;
  return createPortal(content, document.body);
}
