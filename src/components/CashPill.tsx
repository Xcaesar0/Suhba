export function CashPill({ className = '' }: { className?: string }) {
  return (
    <div
      dir="ltr"
      className={`figma-rim-pill tabular-nums inline-flex items-center gap-1.5 rounded-full bg-[#0A0A0D]/80 py-1 pr-2.5 pl-1.5 shadow-[0_6px_7px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.2)] ${className}`}
      style={{
        backgroundImage:
          'linear-gradient(90deg, rgba(16, 185, 129, 0.08) 0%, rgba(16, 185, 129, 0.08) 100%), linear-gradient(90deg, rgba(10, 10, 13, 0.82) 0%, rgba(10, 10, 13, 0.82) 100%)',
      }}
    >
      <span className="flex h-5 w-5 items-center justify-center rounded-full border border-[#10B981]/55 bg-[#10B981]/15 text-[11px] font-semibold text-[#A1A1AA] shadow-inner">
        $
      </span>
      <span className="text-xs font-bold text-[#34D399]">0</span>
    </div>
  )
}
