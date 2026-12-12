import { useId, useRef } from 'react'

export default function ArchiveButton({ kind, name, disabled, onArchive }: {
  kind: 'project' | 'task'
  name: string
  disabled: boolean
  onArchive: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const title = useId()
  return <>
    <button type="button" className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
      disabled={disabled} onClick={() => dialog.current?.showModal()}>Archive</button>
    <dialog ref={dialog} aria-labelledby={title} className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl border border-slate-200 bg-white p-5 text-slate-900 shadow-xl backdrop:bg-slate-950/60">
      <h2 id={title} className="text-lg font-semibold">Archive {kind}?</h2>
      <p className="mt-2 break-words text-sm text-slate-600">{name} will disappear from active views. Its records will be retained.</p>
      <div className="mt-5 flex justify-end gap-2">
        <button type="button" autoFocus className="rounded-lg border border-slate-200 px-3 py-2 text-sm" onClick={() => dialog.current?.close()}>Cancel</button>
        <button type="button" className="rounded-lg bg-red-700 px-3 py-2 text-sm font-semibold text-white" disabled={disabled}
          onClick={() => { dialog.current?.close(); onArchive() }}>Archive {kind}</button>
      </div>
    </dialog>
  </>
}
