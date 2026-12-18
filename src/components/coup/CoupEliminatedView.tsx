import { Eye, X } from 'lucide-react'
import { COUP_ROLES, type CoupRole } from '../../lib/coupEngine'
import { COUP_CARD_IMAGES, getCoupCardCropClass } from './coupAssets'

interface CoupEliminatedViewProps {
  revealedCards: CoupRole[]
  onSpectate: () => void
  onLeaveRoom: () => void
}

export function CoupEliminatedView({
  revealedCards,
  onSpectate,
  onLeaveRoom,
}: CoupEliminatedViewProps) {
  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 mx-auto flex w-full max-w-[390px] flex-col items-center justify-center overflow-y-auto bg-[#050507e0] px-[19px] py-[16px] backdrop-blur-[7px] md:max-w-[640px]"
    >
      <div
        className="pointer-events-none absolute left-[25px] top-[210px] h-[360px] w-[340px] rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(239,68,68,0.22) 0%, rgba(127,29,29,0.08) 45%, transparent 75%)',
        }}
      />

      <div className="relative flex w-full flex-col items-center gap-[16px] rounded-[26px] border border-[#ef44448c] bg-[#0e0c10f0] px-[20px] py-[22px] shadow-[0_18px_20px_rgba(0,0,0,0.88)] backdrop-blur-[13px]">
        <div className="rounded-full border border-[#ef44448c] bg-[#2a0e12d1] px-[12px] py-[5px]">
          <span className="text-[11px] font-bold text-[#fecaca]">
            تم إقصاؤك من الجولة
          </span>
        </div>

        <h2 className="w-full text-center text-[22px] font-bold text-white">
          فقدت كل نفوذك!
        </h2>

        <p className="w-full text-center text-[12px] text-[#c4c9d4]">
          كُشفت كلتا بطاقتيك — يمكنك متابعة الطاولة حتى نهاية الجولة.
        </p>

        {/* Lost_Cards_2_Row */}
        <div className="flex items-start justify-center gap-[14px]">
          {revealedCards.map((role, idx) => (
            <div key={`${role}-${idx}`} className="relative h-[160px] w-[110px]">
              <div className="relative h-[160px] w-[110px] overflow-hidden rounded-[12px] border-[1.5px] border-[#ef44448c]">
                <img
                  alt={COUP_ROLES[role].nameAr}
                  src={COUP_CARD_IMAGES[role]}
                  className={`${getCoupCardCropClass(role)} opacity-60`}
                />
              </div>
              <span className="absolute -right-[6px] -top-[6px] flex size-[22px] items-center justify-center rounded-full border-2 border-white bg-[#ef4444] shadow">
                <X className="h-[12px] w-[12px] stroke-[3] text-white" />
              </span>
            </div>
          ))}
        </div>

        {/* Eliminated_Actions */}
        <div className="flex w-full flex-col gap-[8px]">
          <button
            type="button"
            onClick={onSpectate}
            className="flex h-[50px] w-full items-center justify-center gap-[8px] rounded-full border border-[#d8b4fea6] text-[14px] font-bold text-[#f3e8ff] transition active:scale-[0.99]"
            style={{
              background: 'linear-gradient(180deg, #581c87 0%, #2e104a 100%)',
            }}
          >
            <Eye className="h-[15px] w-[15px]" />
            <span>متابعة كمتفرّج</span>
          </button>

          <button
            type="button"
            onClick={onLeaveRoom}
            className="flex h-[44px] w-full items-center justify-center rounded-full border border-white/16 bg-[#16161cb3] text-[12.5px] font-semibold text-[#c4c9d4] transition hover:bg-white/10"
          >
            مغادرة الغرفة
          </button>
        </div>
      </div>
    </div>
  )
}
