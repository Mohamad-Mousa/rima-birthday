/* A synthesised music-box "Happy Birthday" (no audio files needed).
   The tap on the door unlocks audio, so it can start by itself at the party. */
const G4 = 392, A4 = 440, B4 = 493.88, C5 = 523.25, D5 = 587.33, E5 = 659.25, F5 = 698.46, G5 = 783.99;
const SONG = [
  [G4, .75], [G4, .25], [A4, 1], [G4, 1], [C5, 1], [B4, 2],
  [G4, .75], [G4, .25], [A4, 1], [G4, 1], [D5, 1], [C5, 2],
  [G4, .75], [G4, .25], [G5, 1], [E5, 1], [C5, 1], [B4, 1], [A4, 1],
  [F5, .75], [F5, .25], [E5, 1], [C5, 1], [D5, 1], [C5, 3],
];

export function createSong(onChange) {
  let actx = null, gain = null, endAt = 0, on = false, wanted = false;
  const set = (v) => { if (on !== v) { on = v; onChange(v); } };

  function init() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!actx) actx = new AC();
      if (actx.state === 'suspended') actx.resume().catch(() => {});
      // play a silent buffer inside the tap so iOS Safari unlocks audio
      const b = actx.createBuffer(1, 1, 22050), src = actx.createBufferSource();
      src.buffer = b; src.connect(actx.destination); src.start(0);
    } catch (e) { /* audio unavailable */ }
  }

  function tone(f, start, dur) {
    const o = actx.createOscillator(), o2 = actx.createOscillator(), g = actx.createGain(), g2 = actx.createGain();
    o.type = 'triangle'; o.frequency.value = f; o2.type = 'sine'; o2.frequency.value = f * 2; g2.gain.value = .22;
    const len = Math.max(.4, dur * 1.15);
    g.gain.setValueAtTime(.0001, start);
    g.gain.exponentialRampToValueAtTime(1, start + .012);
    g.gain.exponentialRampToValueAtTime(.0001, start + len);
    o.connect(g); o2.connect(g2); g2.connect(g); g.connect(gain);
    const end = start + len + .1;
    o.start(start); o2.start(start); o.stop(end); o2.stop(end);
  }

  function schedule() {
    const beat = .52;
    let t = actx.currentTime + .15;
    gain = actx.createGain(); gain.gain.value = .26; gain.connect(actx.destination);
    SONG.forEach(([f, d]) => { tone(f, t, d * beat); t += d * beat; });
    [1046.5, 1318.5, 1568, 2093].forEach((f, i) => tone(f, t - .4 + i * .09, .5));
    endAt = t + 1; wanted = false; set(true);
  }

  function stop() {
    if (gain && actx) {
      const g = gain;
      try { g.gain.cancelScheduledValues(actx.currentTime); g.gain.setTargetAtTime(0, actx.currentTime, .05); } catch (e) { /* noop */ }
      setTimeout(() => { try { g.disconnect(); } catch (e) { /* noop */ } }, 400);
    }
    gain = null; set(false);
  }

  function play() {
    if (!actx) return;
    stop(); wanted = true;
    const go = () => { if (actx.state === 'running') schedule(); };
    if (actx.state === 'running') go();
    else { try { actx.resume().then(go).catch(() => {}); } catch (e) { /* noop */ } }
  }

  return {
    init, play, stop,
    toggle() { on ? stop() : play(); },
    isOn: () => on,
    isWanted: () => wanted,
    clearWanted() { wanted = false; },
    tick() { if (on && actx && actx.currentTime > endAt) set(false); },
    dispose() { stop(); if (actx && actx.close) actx.close().catch(() => {}); },
  };
}
