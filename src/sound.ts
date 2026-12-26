/** Geri sayım uyarıları. Ses dosyası yok; tarayıcıda üretilir, internetsiz çalışır. */
let context: AudioContext | null = null

/** Tarayıcılar sesi ancak bir dokunuştan sonra açar; oturumdaki her dokunuşta çağrılır. */
export function unlockSound() {
  try {
    context ??= new AudioContext()
    if (context.state !== 'running') void context.resume()
  } catch {
    // Ses desteklenmiyorsa ekrandaki geri sayım yeter
  }
}

export function beep(last: boolean) {
  if (context?.state !== 'running') return
  const tone = context.createOscillator()
  const gain = context.createGain()
  const [start, length] = [context.currentTime, last ? 0.45 : 0.14]
  tone.frequency.value = last ? 880 : 587
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(0.5, start + 0.01)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length)
  tone.connect(gain).connect(context.destination)
  tone.start(start)
  tone.stop(start + length)
}
