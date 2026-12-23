const _ac = { c: null };
function getAC() {
  if (!_ac.c) try { _ac.c = new (window.AudioContext || window.webkitAudioContext)(); } catch { /* Браузер может блокировать звук. */ }
  return _ac.c;
}

export function playSound(type) {
  const ctx = getAC();
  if (!ctx) return;
  try {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.connect(g); g.connect(ctx.destination);
    const t = ctx.currentTime;
    if (type === "check") {
      o.frequency.value = 980;
      g.gain.setTargetAtTime(0.001,t,0.04);
      o.start(t); o.stop(t+0.22);
    } else if (type === "move") {
      o.type = "triangle";
      o.frequency.setValueAtTime(880, t);
      o.frequency.exponentialRampToValueAtTime(440, t + 0.08);
      g.gain.setValueAtTime(0.2, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
      o.start(t); o.stop(t + 0.2);
    } else if (type === "capture") {
      o.type = "sawtooth";
      o.frequency.setValueAtTime(550, t);
      o.frequency.exponentialRampToValueAtTime(180, t + 0.15);
      g.gain.setValueAtTime(0.3, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      o.start(t); o.stop(t + 0.25);
    } else if (type === "wrong") {
      o.type = "sine";
      o.frequency.setValueAtTime(280, t);
      g.gain.setValueAtTime(0.15, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      o.start(t); o.stop(t + 0.3);
    } else if (type === "correct") {
      o.type = "sine";
      o.frequency.setValueAtTime(660, t);
      o.frequency.setValueAtTime(880, t + 0.1);
      g.gain.setValueAtTime(0.15, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      o.start(t); o.stop(t + 0.3);
    }
  } catch { /* Браузер может блокировать звук. */ }
}
