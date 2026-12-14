// Utilidades comunes: barajar, sonidos y pantalla siempre encendida
export const shuffle = list => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
let audio, lock, wanted = false;
// Llamar desde un toque: el iPhone solo así permite sonar
export function unlockAudio() {
  try { audio ??= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch {}
}
export function tone(freq, secs = 0.12, type = 'sine', volume = 0.25) {
  if (!audio) return;
  const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(volume, t); g.gain.exponentialRampToValueAtTime(0.001, t + secs);
  o.connect(g).connect(audio.destination); o.start(); o.stop(t + secs);
}
export function keepAwake(on) {
  wanted = on;
  if (!on) { lock?.release().catch(() => {}); lock = undefined; return; }
  navigator.wakeLock?.request('screen').then(l => { if (wanted) lock = l; else l.release(); }).catch(() => {});
}

export function fanfare() { unlockAudio(); [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.25, 'triangle'), i * 120)); }
export function confetti() {
  const colors = ['#ff4f9a', '#ffd23f', '#3ee0c8', '#ff7a2f'];
  for (let i = 0; i < 70; i++) {
    const p = document.createElement('i');
    p.className = 'confetti';
    p.style.cssText = `left:${Math.random() * 100}%;background:${colors[i % 4]};animation-duration:${1.6 + Math.random() * 1.6}s;animation-delay:${Math.random() * 0.4}s`;
    document.body.append(p);
    setTimeout(() => p.remove(), 3800);
  }
}
export function celebrate() { fanfare(); confetti(); }
