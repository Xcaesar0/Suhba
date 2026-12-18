export function CashPill({ className = '' }: { className?: string }) {
  return (
    <div
      dir="ltr"
      className={`tabular-nums inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/12 px-3 py-1 text-xs font-bold text-emerald-300 ${className}`}
    >
      <span>$</span>
      <span>0</span>
    </div>
  )
}
