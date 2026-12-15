// Soundtrack for composition.html, rendered offline with Web Audio: a warm 100 BPM loop in D
// (Dmaj9 – Bm7 – Gmaj9 – Asus2), drums from the phone's entrance until the privacy break,
// back for the outro, a final chord; whooshes on scene changes, soft clicks on taps.
// window.renderAudio() returns a base64 16-bit stereo WAV the length of the video.
window.renderAudio = async () => {
  const { PHONE_IN, PHONE_OUT, PRIVACY, OUTRO, DURATION, scenes, taps } = window.TIMES;
  const sr = 48000;
  const ctx = new OfflineAudioContext(2, Math.ceil(sr * DURATION), sr);
  const midi = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const BEAT = 0.6, BAR = 2.4;

  // ---- buses ----
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -16; comp.ratio.value = 3; comp.attack.value = 0.008; comp.release.value = 0.25;
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, 0);
  master.gain.exponentialRampToValueAtTime(0.85, 0.4);
  master.gain.setValueAtTime(0.85, DURATION - 1.6);
  master.gain.linearRampToValueAtTime(0, DURATION - 0.02);
  master.connect(comp).connect(ctx.destination);

  const noise = (sec) => {
    const b = ctx.createBuffer(1, Math.ceil(sr * sec), sr);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return b;
  };
  const impulse = (sec, decay) => {
    const b = ctx.createBuffer(2, Math.ceil(sr * sec), sr);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, decay);
    }
    return b;
  };
  const reverb = ctx.createConvolver();
  reverb.buffer = impulse(2.8, 2.4);
  const revOut = ctx.createGain(); revOut.gain.value = 0.32;
  reverb.connect(revOut).connect(master);

  const delay = ctx.createDelay(1); delay.delayTime.value = BEAT * 0.75;
  const fb = ctx.createGain(); fb.gain.value = 0.3;
  const delayOut = ctx.createGain(); delayOut.gain.value = 0.22;
  delay.connect(fb).connect(delay); delay.connect(delayOut).connect(master);

  // Drums sit out the privacy break; the pad filter closes a little there too.
  const drumsOn = (t) => (t >= PHONE_IN + 0.05 && t < PRIVACY - 0.1) || (t >= OUTRO - 0.05 && t < DURATION - 2.2);
  const breakdown = (t) => t >= PRIVACY - 0.1 && t < OUTRO - 0.05;

  // ---- harmony ----
  const CH = [
    { bass: 38, pad: [57, 61, 64, 66], arp: [69, 73, 76, 78, 81, 78, 76, 73] }, // Dmaj9
    { bass: 35, pad: [54, 57, 62, 64], arp: [66, 69, 74, 76, 78, 76, 74, 69] }, // Bm7(11)
    { bass: 43, pad: [54, 57, 59, 62], arp: [67, 71, 74, 78, 79, 78, 74, 71] }, // Gmaj9
    { bass: 45, pad: [52, 57, 59, 64], arp: [69, 71, 76, 81, 83, 81, 76, 71] }, // Asus2
  ];
  const bars = Math.ceil(DURATION / BAR);
  const finalBar = Math.floor((DURATION - 2.6) / BAR); // the last chord rings out from here

  function pad(t0, dur, notes, bright) {
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 0.6;
    f.frequency.setValueAtTime(bright ? 1500 : 800, t0);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(0.05, t0 + 0.35);
    g.gain.setValueAtTime(0.05, t0 + dur);
    g.gain.linearRampToValueAtTime(0, t0 + dur + 0.9);
    f.connect(g); g.connect(master); g.connect(reverb);
    for (const n of notes) for (const det of [-7, 7]) {
      const o = ctx.createOscillator(); o.type = 'sawtooth';
      o.frequency.value = midi(n); o.detune.value = det;
      o.connect(f); o.start(t0); o.stop(t0 + dur + 1);
    }
  }
  function pluck(t0, n, vel) {
    const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = midi(n);
    const o2 = ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = midi(n + 12);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(0.09 * vel, t0 + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0005, t0 + 0.32);
    const g2 = ctx.createGain(); g2.gain.value = 0.25;
    o.connect(g); o2.connect(g2).connect(g);
    const pan = ctx.createStereoPanner(); pan.pan.value = Math.sin(t0 * 2.1) * 0.35;
    g.connect(pan); pan.connect(master); pan.connect(delay); pan.connect(reverb);
    o.start(t0); o.stop(t0 + 0.4); o2.start(t0); o2.stop(t0 + 0.4);
  }
  function bass(t0, dur, n) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(0.22, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.08, t0 + dur * 0.8);
    g.gain.linearRampToValueAtTime(0, t0 + dur);
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420;
    g.connect(f).connect(master);
    for (const [type, mul, lvl] of [['sine', 1, 1], ['triangle', 2, 0.25]]) {
      const o = ctx.createOscillator(); o.type = type; o.frequency.value = midi(n) * mul;
      const og = ctx.createGain(); og.gain.value = lvl;
      o.connect(og).connect(g); o.start(t0); o.stop(t0 + dur + 0.05);
    }
  }
  function kick(t0) {
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(150, t0); o.frequency.exponentialRampToValueAtTime(45, t0 + 0.11);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.75, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.34);
    o.connect(g).connect(master); o.start(t0); o.stop(t0 + 0.36);
  }
  function snare(t0) {
    const s = ctx.createBufferSource(); s.buffer = noise(0.25);
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1700; f.Q.value = 0.7;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.16, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.16);
    s.connect(f).connect(g); g.connect(master); g.connect(reverb); s.start(t0);
  }
  function hat(t0, lvl) {
    const s = ctx.createBufferSource(); s.buffer = noise(0.06);
    const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 8000;
    const g = ctx.createGain(); g.gain.setValueAtTime(lvl, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.04);
    s.connect(f).connect(g).connect(master); s.start(t0);
  }
  function whoosh(tc, lvl = 0.16) {
    const t0 = tc - 0.3, d = 0.55;
    const s = ctx.createBufferSource(); s.buffer = noise(d);
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2;
    f.frequency.setValueAtTime(350, t0); f.frequency.exponentialRampToValueAtTime(4200, t0 + d * 0.6);
    f.frequency.exponentialRampToValueAtTime(1800, t0 + d);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(lvl, t0 + d * 0.55); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    const pan = ctx.createStereoPanner(); pan.pan.setValueAtTime(-0.6, t0); pan.pan.linearRampToValueAtTime(0.6, t0 + d);
    s.connect(f).connect(g).connect(pan); pan.connect(master); pan.connect(reverb); s.start(t0);
  }
  function click(t0) {
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(2100, t0); o.frequency.exponentialRampToValueAtTime(900, t0 + 0.03);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.07, t0); g.gain.exponentialRampToValueAtTime(0.0005, t0 + 0.05);
    o.connect(g).connect(master); o.start(t0); o.stop(t0 + 0.06);
  }
  function bell(t0, n, lvl) {
    for (const [ratio, amp, dec] of [[1, 1, 1.6], [2.76, 0.35, 0.7], [5.4, 0.15, 0.35]]) {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = midi(n) * ratio;
      const g = ctx.createGain(); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(lvl * amp, t0 + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0005, t0 + dec);
      o.connect(g); g.connect(master); g.connect(reverb); o.start(t0); o.stop(t0 + dec + 0.05);
    }
  }

  for (let b = 0; b < bars; b++) {
    const t0 = b * BAR;
    if (t0 >= DURATION) break;
    const ch = CH[b % 4];
    if (b > finalBar) break;
    if (b === finalBar) {
      // last chord: Dmaj9, held, with a bell on top
      pad(t0, DURATION - t0 - 0.8, CH[0].pad, true);
      bass(t0, DURATION - t0 - 0.6, CH[0].bass);
      bell(t0, 81, 0.07); bell(t0 + 0.02, 88, 0.035);
      continue;
    }
    pad(t0, BAR, ch.pad, !breakdown(t0 + 0.1));
    for (let i = 0; i < 8; i++) {
      const tt = t0 + i * BEAT / 2;
      const vel = breakdown(tt) ? 0.55 : b === 0 ? 0.6 : 1;
      pluck(tt, ch.arp[i], vel * (i % 2 ? 0.75 : 1));
    }
    if (!breakdown(t0 + 0.1) && t0 >= PHONE_IN - 0.1) {
      bass(t0, BEAT * 1.6, ch.bass);
      bass(t0 + BEAT * 2.5, BEAT * 1.3, ch.bass);
    }
    for (let i = 0; i < 4; i++) {
      const tt = t0 + i * BEAT;
      if (!drumsOn(tt)) continue;
      if (i === 0 || i === 2) kick(tt);
      if (i === 2 && b % 2 === 1) kick(tt + BEAT / 2);
      if (i === 1 || i === 3) snare(tt);
      hat(tt + BEAT / 2, 0.05);
      hat(tt + BEAT / 4, 0.018); hat(tt + BEAT * 3 / 4, 0.018);
    }
  }

  // intro shimmer as the ring draws, and a soft rise into the phone's entrance
  [0, 1, 2, 3, 4].forEach((i) => bell(0.25 + i * 0.22, [69, 73, 76, 78, 81][i], 0.035));
  whoosh(PHONE_IN + 0.25, 0.2);
  for (const name of ['add', 'receipt', 'paste']) whoosh(scenes[name].start, 0.13);
  whoosh(PHONE_OUT + 0.1, 0.17);
  whoosh(OUTRO, 0.15);
  bell(OUTRO + 0.1, 86, 0.05);
  for (const t of taps) click(t);

  const buf = await ctx.startRendering();
  // 16-bit PCM WAV
  const n = buf.length, ch = 2, bytes = 44 + n * ch * 2;
  const view = new DataView(new ArrayBuffer(bytes));
  const str = (o, s) => [...s].forEach((c, i) => view.setUint8(o + i, c.charCodeAt(0)));
  str(0, 'RIFF'); view.setUint32(4, bytes - 8, true); str(8, 'WAVE'); str(12, 'fmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, ch, true);
  view.setUint32(24, sr, true); view.setUint32(28, sr * ch * 2, true); view.setUint16(32, ch * 2, true);
  view.setUint16(34, 16, true); str(36, 'data'); view.setUint32(40, n * ch * 2, true);
  const L = buf.getChannelData(0), R = buf.getChannelData(1);
  let peak = 0;
  for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
  const norm = peak > 0.89 ? 0.89 / peak : 1;
  for (let i = 0, o = 44; i < n; i++, o += 4) {
    view.setInt16(o, clampS(L[i] * norm) * 32767, true);
    view.setInt16(o + 2, clampS(R[i] * norm) * 32767, true);
  }
  function clampS(x) { return Math.max(-1, Math.min(1, x)); }
  console.log(`audio: ${DURATION.toFixed(2)}s, peak ${peak.toFixed(3)}`);
  const u8 = new Uint8Array(view.buffer);
  let s = '';
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
  return btoa(s);
};
