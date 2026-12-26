/**
 * Playback clock. The audio element is the master when there is a recording; its currentTime only ticks every
 * ~20-200 ms on Android, so between ticks we extrapolate with performance.now(). Without audio it is a plain timer.
 */
export class Clock {
  audio: HTMLAudioElement | null
  duration: number
  playing = false
  private rate = 1
  private base = 0
  private stamp = 0
  private lastAudio = -1
  constructor(src: string | undefined, duration: number) {
    this.duration = duration
    this.audio = src ? new Audio(src) : null
    if (this.audio) this.audio.preload = 'auto'
  }
  now() {
    if (!this.playing) return this.base
    const a = this.audio
    if (a && a.currentTime !== this.lastAudio) {
      const est = this.base + ((performance.now() - this.stamp) / 1000) * this.rate, err = a.currentTime - est
      this.lastAudio = a.currentTime
      // Small drift is absorbed gently so motion stays smooth; a real jump (stall, seek) snaps.
      this.base = Math.abs(err) > 0.15 ? a.currentTime : est + err * 0.15; this.stamp = performance.now()
    }
    const waiting = !!a && a.readyState < 3 && !a.ended // at its end the audio has no next frame, but the picture still finishes
    if (waiting) { this.stamp = performance.now(); return this.base }
    return Math.min(this.duration, this.base + ((performance.now() - this.stamp) / 1000) * this.rate)
  }
  async play() {
    if (this.audio) { this.audio.currentTime = this.base; this.audio.playbackRate = this.rate; await this.audio.play() }
    this.lastAudio = -1; this.stamp = performance.now(); this.playing = true
  }
  pause() { this.base = this.now(); this.playing = false; this.audio?.pause() }
  seek(t: number) {
    this.base = Math.min(this.duration, Math.max(0, t)); this.stamp = performance.now(); this.lastAudio = -1
    if (this.audio) this.audio.currentTime = this.base
  }
  setRate(r: number) { this.base = this.now(); this.stamp = performance.now(); this.rate = r; if (this.audio) this.audio.playbackRate = r }
  /** False where the system alone sets the level (iPhone and iPad ignore `volume`); muting works everywhere. */
  setVolume(v: number) {
    const a = this.audio
    if (!a) return true
    a.muted = v === 0
    if (v > 0) a.volume = v
    return v === 0 || Math.abs(a.volume - v) < 0.01
  }
  destroy() { this.pause() }
}
