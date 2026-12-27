import { Check, X } from 'lucide-react'
import { useState } from 'react'
import { LabShell, Stat } from '../components/ui'
import { may, mayDelete, octal, type Right, symbolic, type Who } from '../lib/permlab'
import { Panel, Split, Verdict } from './foundations'

const WHO: [Who, string][] = [['owner', 'You, the owner'], ['group', 'A colleague in the group'], ['other', 'Any other account'], ['root', 'root']]
const RIGHTS: Right[] = ['read', 'write', 'run']
const Yes = ({ ok }: { ok: boolean }) => (ok ? <Check size={16} className="mx-auto text-emerald-300" aria-label="yes" /> : <X size={16} className="mx-auto text-rose-300" aria-label="no" />)

/* ------------------------------------------------------------------ harden */
export function FilePermissions() {
  const [mode, setMode] = useState(0o644)
  const [folder, setFolder] = useState(0o755)
  const openKey = may(mode, 'group', 'read') || may(mode, 'other', 'read')
  return (
    <LabShell title="Who can do what with this file?" intro="The file is a private key that belongs to you. Switch the nine bits and watch who gets in. Then change the folder around it."
      takeaway="A secret file wants 600. The kernel looks at one class only, root passes the read and write checks, and deleting is decided by the folder, not by the file.">
      <Split stage={<div className="space-y-3">
        <Panel className="!p-2"><table className="w-full table-fixed text-xs sm:text-sm">
          <thead><tr className="text-ink-400"><th className="w-[40%] p-1.5 text-left">who</th>{RIGHTS.map((r) => <th key={r} className="p-1.5">{r}</th>)}<th className="p-1.5">delete</th></tr></thead>
          <tbody>{WHO.map(([w, name]) => <tr key={w} className="border-t border-white/10"><td className="p-1.5">{name}</td>{RIGHTS.map((r) => <td key={r} className="p-1.5"><Yes ok={may(mode, w, r)} /></td>)}<td className="p-1.5"><Yes ok={mayDelete(folder, w)} /></td></tr>)}</tbody>
        </table></Panel>
        <Verdict ok={!openKey}>{openKey ? 'Other accounts can read your private key. SSH refuses to use a key in this state.' : 'No other ordinary account can read the key.'}</Verdict>
      </div>}>
        {(['owner', 'group', 'others'] as const).map((label, i) => (
          <div key={label} className="flex items-center gap-2"><span className="w-16 text-sm text-ink-300">{label}</span>
            {['r', 'w', 'x'].map((c, j) => {
              const bit = (4 >> j) << (6 - 3 * i), on = (mode & bit) !== 0
              return <button key={c} aria-label={`${label} ${c}`} aria-pressed={on} className={`${on ? 'btn-primary' : 'btn-ghost'} h-10 w-10 justify-center font-mono`} onClick={() => setMode(mode ^ bit)}>{c}</button>
            })}
          </div>
        ))}
        <Stat label="chmod" value={`${octal(mode)}  ${symbolic(mode)}`} />
        <p className="text-sm text-ink-300">The folder around it</p>
        <div className="grid grid-cols-3 gap-2">{[0o700, 0o755, 0o777].map((f) => <button key={f} aria-pressed={folder === f} className={folder === f ? 'btn-primary justify-center' : 'btn-ghost justify-center'} onClick={() => setFolder(f)}>{octal(f)}</button>)}</div>
      </Split>
    </LabShell>
  )
}
