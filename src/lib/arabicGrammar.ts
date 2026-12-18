const KNOWN_FEMALE_NAMES = new Set([
  'سارة',
  'نورة',
  'ريم',
  'لينا',
  'مها',
  'شهد',
  'هند',
  'أمل',
  'ليلى',
  'فاطمة',
  'عائشة',
  'مريم',
  'دانا',
  'يارا',
  'جنى',
])

/**
 * Best-effort Arabic gender agreement helper for bot and player status text.
 */
export function isFemaleName(name?: string | null): boolean {
  if (!name) return false
  const first = name.trim().split(/\s+/)[0] ?? ''
  if (!first) return false
  if (KNOWN_FEMALE_NAMES.has(first)) return true
  return first.endsWith('ة')
}

export function agreeVerb(
  name: string | null | undefined,
  masculine: string,
  feminine: string
): string {
  return isFemaleName(name) ? feminine : masculine
}
