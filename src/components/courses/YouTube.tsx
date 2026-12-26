import { ExternalLink } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { YT_STATE, youtubeApi, type YtPlayer } from '../../lib/youtube'

/** Plays one video. `onLeave` gets the second reached when it is paused, changed or closed; `onEnd` when it has been watched to the end. */
export function YouTube({ id, start, url, onEnd, onLeave }: { id: string; start: number; url: string; onEnd: (id: string) => void; onLeave: (id: string, sec: number) => void }) {
  const box = useRef<HTMLDivElement>(null), cb = useRef({ onEnd, onLeave })
  cb.current = { onEnd, onLeave }
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    let live = true, at = 0, ended = false, made: YtPlayer | null = null
    setError(null)
    const el = document.createElement('div')
    box.current!.append(el)
    const timer = setInterval(() => { try { at = made?.getCurrentTime?.() ?? at } catch { /* not ready */ } }, 1000)
    const leave = () => { if (!ended && at > 5) cb.current.onLeave(id, at) }
    youtubeApi().then((YT) => {
      if (!live) return
      made = new YT.Player(el, {
        width: '100%', height: '100%', videoId: id, playerVars: { autoplay: 1, playsinline: 1, rel: 0, start: Math.floor(start) },
        events: {
          onStateChange: ({ data }) => {
            if (data === YT_STATE.playing) ended = false
            if (data === YT_STATE.ended) { ended = true; cb.current.onEnd(id) }
            if (data === YT_STATE.paused) { at = made?.getCurrentTime() ?? at; leave() }
          },
          onError: () => setError('YouTube does not play this video inside the app.'),
        },
      })
    }).catch((e: Error) => live && setError(e.message))
    const host = box.current!
    return () => { live = false; clearInterval(timer); leave(); try { made?.destroy() } catch { /* not ready yet */ } host.replaceChildren() }
  }, [id]) // eslint-disable-line react-hooks/exhaustive-deps -- `start` is where this video begins, not a live value
  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-[#000]">
      <div ref={box} className="absolute inset-0" />
      {error && <div className="absolute inset-0 grid place-content-center justify-items-center gap-3 bg-ink-900 p-4 text-center text-sm"><p>{error}</p><a className="btn-primary" href={url} target="_blank" rel="noreferrer"><ExternalLink size={16} /> Watch it on YouTube</a></div>}
    </div>
  )
}
