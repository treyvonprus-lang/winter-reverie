import { create } from 'zustand'
type Flag = 'sound' | 'music'
export const usePrefs = create<{ sound: boolean; music: boolean; toggle: (key: Flag) => void }>((set) => ({
  sound: localStorage.inkSound !== 'off',
  music: localStorage.inkMusic === 'on',
  toggle: (key) =>
    set((s) => {
      const value = !s[key]
      localStorage[key === 'music' ? 'inkMusic' : 'inkSound'] = value ? 'on' : 'off'
      return { ...s, [key]: value }
    }),
}))
let ac: AudioContext,
  last = 0,
  beat = 0
export function unlock() {
  if (!window.AudioContext) return
  ac ??= new AudioContext()
  if (ac.state === 'suspended') ac.resume().catch(() => {})
}
function note(freq: number, duration: number, gain: number, delay = 0, noise = false, bg=false) {
  gain*=(bg?.68:.43)*Number(localStorage.winterVolume??.72)*Number(bg?(localStorage.winterBgm??.75):(localStorage.winterFx??.85))
  if(!gain)return
  const t = ac.currentTime + delay,
    g = ac.createGain()
  g.gain.setValueAtTime(0.0001, t)
  g.gain.linearRampToValueAtTime(gain,t+.012)
  g.gain.exponentialRampToValueAtTime(0.0001, t + duration)
  g.connect(ac.destination)
  if (noise) {
    const buf = ac.createBuffer(1, Math.ceil(duration * ac.sampleRate), ac.sampleRate),
      a = buf.getChannelData(0)
    for (let i = 0; i < a.length; i++) a[i] = 2 * Math.random() - 1
    const node = ac.createBufferSource(),
      filter = ac.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = freq
    node.buffer = buf
    node.connect(filter).connect(g)
    node.start(t)
  } else {
    const node = ac.createOscillator()
    node.frequency.value = freq
    node.connect(g)
    node.start(t)
    node.stop(t + duration)
  }
}
export function sound(key = 'page') {
  if (!ac || !usePrefs.getState().sound) return
  if (['pen', 'rub', 'type'].includes(key)) {
    if (performance.now() - last < 56) return
    last = performance.now()
    note(key === 'pen' ? 2150 : key === 'rub' ? 770 : 1120, 0.09, key === 'type' ? 0.055 : 0.022, 0, true)
  } else if (key === 'page') note(1300, 0.35, 0.1, 0, true)
  else {
    note(110, 0.2, 0.25)
    note(370, 0.19, 0.24, 0, true)
    ;(key === 'win' ? [523, 659, 784] : [440, 349]).forEach((n, i) => note(n, 0.4, 0.065, 0.2 + i * 0.125))
  }
}
export function music() {
  if (ac && usePrefs.getState().music && !document.hidden)
    note([330, 392, 494, 587, 493, 392, 294, 370, 440, 554, 440, 370][beat++ % 12], 1, 0.025,0,false,true)
}
