export function formatSpiesCount(count: number): string {
  const n = Math.max(0, Math.floor(count));
  if (n === 1) return 'جاسوس واحد';
  if (n === 2) return 'جاسوسان';
  if (n >= 3 && n <= 10) return `${n} جواسيس`;
  return `${n} جاسوساً`;
}

export function formatRoundsCount(count: number): string {
  const n = Math.max(0, Math.floor(count));
  if (n === 1) return 'جولة واحدة';
  if (n === 2) return 'جولتان';
  if (n >= 3 && n <= 10) return `${n} جولات`;
  return `${n} جولة`;
}
