import { useMemo } from 'react'

/** The numbers 0 to n-1 in random order (Fisher-Yates). */
export function shuffled(n: number, random = Math.random): number[] {
  const a = Array.from({ length: n }, (_, i) => i)
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a
}
/** The order in which to show the options of each question: random on every attempt, stable while the attempt lasts.
 *  Answers keep the index the option has in the source, so nothing stored or scored depends on the order. */
export const useOrder = (key: unknown, sizes: number[]) => useMemo(() => sizes.map((n) => shuffled(n)), [key]) // eslint-disable-line react-hooks/exhaustive-deps
