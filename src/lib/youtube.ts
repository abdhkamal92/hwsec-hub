/** YouTube without an API key: the official IFrame player, and oEmbed for titles. Both allow requests from any site. */
export interface YtPlayer {
  getPlaylist(): string[] | null
  getCurrentTime(): number
  destroy(): void
}
interface YtOptions {
  width?: string; height?: string; videoId?: string; playerVars?: Record<string, string | number>
  events?: { onReady?: () => void; onStateChange?: (e: { data: number }) => void; onError?: (e: { data: number }) => void }
}
interface YtApi { Player: new (el: HTMLElement, o: YtOptions) => YtPlayer }
type YtWindow = Window & { YT?: YtApi; onYouTubeIframeAPIReady?: () => void }
export const YT_STATE = { ended: 0, playing: 1, paused: 2 }

let api: Promise<YtApi> | null = null
export function youtubeApi(): Promise<YtApi> {
  return (api ??= new Promise<YtApi>((resolve, reject) => {
    const w = window as YtWindow, s = document.createElement('script')
    const fail = () => { api = null; s.remove(); reject(new Error('YouTube could not be reached. Check the connection and try again.')) }
    const timer = setTimeout(fail, 20_000)
    w.onYouTubeIframeAPIReady = () => { clearTimeout(timer); resolve(w.YT!) }
    s.src = 'https://www.youtube.com/iframe_api'
    s.onerror = () => { clearTimeout(timer); fail() }
    document.head.append(s)
  }))
}

/** The videos of a public or unlisted playlist, in order. */
export async function playlistVideos(list: string): Promise<string[]> {
  const YT = await youtubeApi(), box = document.createElement('div'), el = document.createElement('div')
  box.style.cssText = 'position:fixed;left:-9999px;top:0;width:320px;height:200px'
  box.append(el); document.body.append(box)
  let player: YtPlayer | undefined, poll: ReturnType<typeof setInterval> | undefined
  try {
    return await new Promise<string[]>((resolve, reject) => {
      const none = () => reject(new Error('YouTube did not give the list of this playlist. It may be private or empty.'))
      let tries = 0
      const look = () => { const ids = player?.getPlaylist?.(); if (ids?.length) resolve([...new Set(ids)]); else if (++tries > 40) none() }
      player = new YT.Player(el, { playerVars: { listType: 'playlist', list }, events: { onReady: look } })
      poll = setInterval(look, 400)
    })
  } finally {
    clearInterval(poll)
    try { player?.destroy() } catch { /* not ready yet */ }
    box.remove()
  }
}

export async function oembed(url: string): Promise<{ title: string; author: string } | null> {
  try {
    const r = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url)}`)
    if (!r.ok) return null
    const d = await r.json() as { title?: string; author_name?: string }
    return d.title ? { title: d.title, author: d.author_name ?? '' } : null
  } catch { return null }
}
