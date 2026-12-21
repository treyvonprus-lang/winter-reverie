let audio,
  master,
  an,
  notes,
  timer,
  idx = 0
export let playing = false,
  sound = true
export const tracks = ['铃儿响叮当', '平安夜', '圣诞树', '冬日即兴']
const tunes = [
  '333033303513402222232233332251',
  '5653056530876055100653056530',
  '155556777076606655504444565333',
  '13587532135897532467864213565643',
]
export function init() {
  if (!audio) {
    audio = new AudioContext()
    master = audio.createGain()
    an = audio.createAnalyser()
    an.fftSize = 128
    const lp=audio.createBiquadFilter(),limit=audio.createDynamicsCompressor()
    lp.frequency.value=2450;lp.Q.value=.1
    limit.threshold.value=-22;limit.ratio.value=5
    master.connect(lp).connect(limit).connect(an).connect(audio.destination)
    const volume=()=>master.gain.setTargetAtTime((document.hidden?0:.72)*Number(localStorage.winterVolume??.72)*Number(localStorage.winterFx??.85),audio.currentTime,.04)
    volume()
    window.addEventListener('volumechange',volume);document.addEventListener('visibilitychange',volume)
  }
  audio.resume()
}
export function note(f = 720, d = 0.54, vol = 0.076) {
  init()
  for (let k of [1, 2.003, 3.006]) {
    let a = audio.createOscillator(),
      g = audio.createGain()
    a.frequency.value = f * k
    const now=audio.currentTime
    g.gain.setValueAtTime(.00001,now)
    g.gain.linearRampToValueAtTime(vol*.77/(k*k),now+.011)
    g.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(.055,d*1.55/k))
    a.connect(g).connect(master)
    a.start()
    a.stop(now+Math.max(.08,d*1.55/k)+.02)
  }
}
export function track(i) {
  clearInterval(timer)
  playing = i >= 0
  if (!playing) return
  idx = 0
  let step = () => {
    let n = +tunes[i][idx++ % tunes[i].length]
    if (n) note([0, 392, 440, 494, 523, 587, 659, 740, 784, 880][n], 1.4, 0.05)
    if (idx % 4 === 1) note([196, 147, 164.81, 130.81][Math.floor(idx / 4) % 4], 1.95, 0.042)
  }
  step()
  timer = setInterval(step, [285, 460, 358, 348][i])
}
export function bars() {
  let el = document.querySelector('.eq')
  if (el && an) {
    let a = new Uint8Array(64)
    an.getByteFrequencyData(a)
    ;[...el.children].forEach((b, i) => (b.style.height = 3 + a[i] * 0.13 + 'px'))
  }
}
export function toggle() {
  sound = !sound
}
let lastPaper=-100
export function rustle(speed = 1, tone = 1, d = 0.092) {
  if (!sound||performance.now()-lastPaper<65) return
  lastPaper=performance.now()
  init()
  let n = Math.floor(audio.sampleRate * d),
    b = audio.createBuffer(1, n, audio.sampleRate),
    a = b.getChannelData(0)
  for (let i = 0; i < n; i++)
    a[i] =
      (Math.random() * 2 - 1) *
      Math.sin(Math.PI*i/n)**.75 * (1-i/n) *
      (0.36 + Math.random() * 0.64) *
      Math.min(speed, 1.6) *
      0.12
  let src = audio.createBufferSource(),
    f = audio.createBiquadFilter()
  src.buffer = b
  f.type = 'bandpass'
  let freq=(document.body.dataset.page==='gift'?1550:1030)*tone
  f.frequency.setValueAtTime(freq*.72,audio.currentTime)
  f.frequency.linearRampToValueAtTime(freq*1.55,audio.currentTime+d*.42)
  f.frequency.linearRampToValueAtTime(freq*.66,audio.currentTime+d)
  src.connect(f).connect(master)
  src.start()
}
