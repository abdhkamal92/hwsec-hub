/** Linux file permissions as the kernel applies them, for the permissions lab. A mode is nine bits, rwx for owner, group and others. */
export type Who = 'root' | 'owner' | 'group' | 'other'
export type Right = 'read' | 'write' | 'run'
const BIT: Record<Right, number> = { read: 4, write: 2, run: 1 }

export const octal = (mode: number) => mode.toString(8).padStart(3, '0')
export const symbolic = (mode: number) => [6, 3, 0].map((s) => ['r', 'w', 'x'].map((c, i) => ((mode >> s) & (4 >> i) ? c : '-')).join('')).join('')

/** May this kind of user do this to a plain file? Only one class is consulted; root needs an x bit only to run. */
export function may(mode: number, who: Who, right: Right): boolean {
  if (who === 'root') return right !== 'run' || (mode & 0o111) !== 0
  const shift = who === 'owner' ? 6 : who === 'group' ? 3 : 0
  return ((mode >> shift) & BIT[right]) !== 0
}

/** Deleting a file is a change to its folder: it takes write and pass-through rights there, whatever the file allows. */
export const mayDelete = (folderMode: number, who: Who) => who === 'root' || (may(folderMode, who, 'write') && may(folderMode, who, 'run'))
