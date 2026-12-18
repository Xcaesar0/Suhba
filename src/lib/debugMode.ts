export const IS_DEBUG =
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).get('debug') === '1'

export function withDebug(path: string): string {
  if (!IS_DEBUG) return path
  if (path.includes('debug=1')) return path
  return path.includes('?') ? `${path}&debug=1` : `${path}?debug=1`
}
