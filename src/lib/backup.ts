import { Capacitor } from '@capacitor/core'
import { Directory, Filesystem } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate'
import { rereadProgress } from '../academy/progress'
import { blobToBase64 } from './ai'
import { backend, exportAll, importAll } from './store'

/** Device settings worth keeping besides the collections (reading positions, reader prefs, tabs…). */
const LS_KEYS = ['hwsec.pos.book', 'hwsec.pos.docs', 'hwsec.read.prefs', 'hwsec.tabs', 'hwsec.theme', 'hwsec.news.keywords', 'hwsec.chat', 'hwsec.dock', 'hwsec.academy', 'hwsec.academy.captions', 'hwsec.academy.volume']

/** One .zip with data.json plus every stored file (PDFs, books). */
export async function exportFull(onProgress?: (msg: string) => void): Promise<Blob> {
  const data = await exportAll() as Record<string, unknown>
  data.localSettings = Object.fromEntries(LS_KEYS.map((k) => [k, localStorage.getItem(k)]).filter(([, v]) => v !== null))
  const files: Record<string, Uint8Array> = { 'data.json': strToU8(JSON.stringify(data)) }
  const docs = (data.docs as { filePath?: string }[]) ?? []
  const keys = new Set<string>(docs.map((d) => d.filePath).filter((k): k is string => !!k))
  ;(await backend().allFileKeys()).forEach((k) => keys.add(k))
  let i = 0
  for (const k of keys) {
    onProgress?.(`Packing file ${++i} of ${keys.size}…`)
    const b = await backend().getFileBlob(k)
    if (b) files[`files/${k}`] = new Uint8Array(await b.arrayBuffer())
  }
  onProgress?.('Compressing…')
  // PDFs are already compressed: store them, deflate only the JSON
  const zipped = zipSync(Object.fromEntries(Object.entries(files).map(([k, v]) => [k, [v, { level: k.endsWith('.json') ? 6 : 0 }]])) as never)
  return new Blob([zipped as BlobPart], { type: 'application/zip' })
}

export async function importFull(file: Blob, onProgress?: (msg: string) => void) {
  const entries = unzipSync(new Uint8Array(await file.arrayBuffer()))
  if (!entries['data.json']) throw new Error('Not a Hardware Security Hub backup (data.json missing)')
  const data = JSON.parse(strFromU8(entries['data.json'])) as Record<string, unknown>
  const fileKeys = Object.keys(entries).filter((k) => k.startsWith('files/'))
  let i = 0
  for (const k of fileKeys) {
    onProgress?.(`Restoring file ${++i} of ${fileKeys.length}…`)
    await backend().putFile(k.slice(6), new Blob([entries[k] as BlobPart], { type: 'application/pdf' }))
  }
  await importAll(data)
  for (const [k, v] of Object.entries((data.localSettings as Record<string, string>) ?? {})) localStorage.setItem(k, v)
  rereadProgress()
  return { files: fileKeys.length }
}

/** Save a generated file: share sheet on Android (save to Drive, Files, email…), download in a browser. */
export async function saveOrShare(blob: Blob, name: string) {
  if (Capacitor.isNativePlatform()) {
    const res = await Filesystem.writeFile({ path: name, data: await blobToBase64(blob), directory: Directory.Cache })
    await Share.share({ title: name, files: [res.uri], dialogTitle: 'Save backup' })
    return
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000)
}
