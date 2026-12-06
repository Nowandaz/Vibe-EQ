// Vibe EQ audio engine. Runs on every page, routes the sound of any <video>
// or <audio> that plays through a Web Audio chain and follows the settings
// saved by the popup. Nothing is built until something actually plays.
//
// source -> preamp -> vocal-cut crossover -> mid/side matrix -> 10-band EQ -> bass boost
//        -> tape wobble -> drive (+ phantom bass) -> [dry | reverb | echo]
//        -> bus (+ vinyl crackle) -> crossfeed -> [direct | 8D orbit | 360 place | room layout]
//        -> leveller -> limiter -> analyser -> output
(() => {
  const FREQS = [32, 64, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];
  const BARS = 48;
  const DEFAULTS = {
    enabled: true,
    gains: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    preamp: 0,
    bass: 0, // 0..100 bass boost, centred where bass is felt (40 - 120 Hz)
    reverb: 0,
    echo: 0, // 0..100
    spin: false,
    spinRate: 0.15, // laps per second
    speed: 1,
    mid: 1, // level of what both ears share (lead vocal, kick, bass)
    side: 1, // level of what differs between ears (width)
    drive: 0, // 0..1 distortion
    crackle: 0, // 0..1 vinyl noise
    vocalCut: false, // instrumental mode: cancel the centre of the vocal range
    wobble: 0, // 0..1 tape wow and flutter
    phantom: 0, // 0..1 bass harmonics that small speakers can reproduce
    crossfeed: 0, // 0..1 blend between ears, like speakers in a room
    squash: 0, // 0..1 dynamics leveller
    // 360 positioning. mode: 'mix' (one source), 'lr' (A = left channel, B = right),
    // 'ms' (A = centre, usually the voice; B = everything around it).
    // a / b are compass angles in degrees: 0 front, 90 right, 180 back, 270 left.
    // muteA / muteB silence one of the two sources.
    // 'room' splits the mix into five parts (voice, bass, left, right, highs):
    // r holds their angles and rm their mute switches.
    place: { on: false, mode: 'mix', a: 0, b: 270, muteA: false, muteB: false, r: [0, 180, 300, 60, 150], rm: [false, false, false, false, false] },
    smart: false,
    preset: 'flat',
  };
  // Smart mode steers the song's own octave-band balance toward this curve
  // (dB, relative): full lows and mids, gently falling highs.
  const SMART_TARGET = [-6, -1, 0, -1, -2, -3, -5, -8, -12, -20];
  const SMART_MAX = 6;

  let state = { ...DEFAULTS };
  let ctx = null;
  let nodes = null;
  let speedForced = false;
  let lastDrive = null;
  let bandAvg = null;
  let smartGains = FREQS.map(() => 0);
  const hooked = new WeakSet();
  const players = new Set();
  let locked = false; // something is playing that cannot be processed
  // Elements the page plays without putting them in the document (hook.js
  // reports them), held weakly so finished ones can be freed.
  const offDom = [];
  const offDomSeen = new WeakSet();
  const allMedia = () => {
    const list = [...document.querySelectorAll('video, audio')];
    for (let i = offDom.length - 1; i >= 0; i--) {
      const el = offDom[i].deref();
      if (!el) offDom.splice(i, 1);
      else if (!list.includes(el)) list.push(el);
    }
    return list;
  };

  const num = (v, fallback) => (Number.isFinite(Number(v)) ? Number(v) : fallback);
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const isPlaying = () => [...players].some((v) => !v.paused);

  function makeImpulse(seconds) {
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
      }
    }
    return buf;
  }

  function makeCrackle() {
    const len = Math.floor(ctx.sampleRate * 5);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * 0.006; // surface hiss
    for (let p = 0; p < 70; p++) { // pops
      const at = Math.floor(Math.random() * len);
      const amp = 0.05 + Math.pow(Math.random(), 3) * 0.35;
      const n = 20 + Math.floor(Math.random() * 60);
      for (let j = 0; j < n && at + j < len; j++) d[at + j] += (Math.random() * 2 - 1) * amp * (1 - j / n);
    }
    return buf;
  }

  function makeCurve(k) {
    const n = 2048;
    const curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i / (n - 1)) * 2 - 1;
      curve[i] = ((1 + k) * x) / (1 + k * Math.abs(x));
    }
    return curve;
  }

  function build() {
    ctx = new AudioContext();

    const input = ctx.createGain(); // preamp; always hands on a stereo signal
    input.channelCount = 2;
    input.channelCountMode = 'explicit';
    input.channelInterpretation = 'speakers';
    const pre = ctx.createAnalyser(); // what the song itself sounds like, for smart mode
    pre.fftSize = 8192;
    pre.smoothingTimeConstant = 0.6;
    input.connect(pre);

    // Mid/side matrix: out L = a*L + b*R, out R = a*R + b*L.
    const split = ctx.createChannelSplitter(2);
    const merge = ctx.createChannelMerger(2);
    const ll = ctx.createGain(), rr = ctx.createGain(), lr = ctx.createGain(), rl = ctx.createGain();
    lr.gain.value = 0;
    rl.gain.value = 0;
    // Vocal cut: only the 180 Hz - 8 kHz band goes through the matrix (where the
    // centre gets cancelled); bass, kick and top-end air bypass it untouched.
    const biquad = (type, freq) => {
      const b = ctx.createBiquadFilter();
      b.type = type;
      b.frequency.value = freq;
      b.Q.value = -3.01; // dB for these filter types: no resonant bump, so the bands sum flat
      return b;
    };
    const chain = (...list) => { list.reduce((a, b) => (a.connect(b), b)); return list[list.length - 1]; };
    const vcOff = ctx.createGain();
    const vcOn = ctx.createGain();
    const lowKeep = ctx.createGain();
    const highKeep = ctx.createGain();
    vcOn.gain.value = 0;
    lowKeep.gain.value = 0;
    highKeep.gain.value = 0;
    chain(input, vcOff, split);
    chain(input, biquad('highpass', 180), biquad('highpass', 180), biquad('lowpass', 8000), biquad('lowpass', 8000), vcOn, split);
    chain(input, biquad('lowpass', 180), biquad('lowpass', 180), lowKeep);
    chain(input, biquad('highpass', 8000), biquad('highpass', 8000), highKeep);
    split.connect(ll, 0); ll.connect(merge, 0, 0);
    split.connect(lr, 0); lr.connect(merge, 0, 1);
    split.connect(rr, 1); rr.connect(merge, 0, 1);
    split.connect(rl, 1); rl.connect(merge, 0, 0);

    const filters = FREQS.map((f, i) => {
      const b = ctx.createBiquadFilter();
      b.type = i === 0 ? 'lowshelf' : i === FREQS.length - 1 ? 'highshelf' : 'peaking';
      // A shelf is at half strength at its own frequency, so the lowest band's
      // shelf sits a little higher to be at work by 32 Hz.
      b.frequency.value = i === 0 ? 48 : f;
      b.Q.value = 1.1;
      return b;
    });
    let node = merge;
    for (const f of filters) {
      node.connect(f);
      node = f;
    }

    lowKeep.connect(filters[0]);
    highKeep.connect(filters[0]);
    // Bass boost: a wide shelf under 110 Hz plus a bump at 60 Hz, the range
    // that headphones and speakers can actually play and that the body feels.
    const bassShelf = ctx.createBiquadFilter();
    bassShelf.type = 'lowshelf';
    bassShelf.frequency.value = 110;
    const bassPeak = ctx.createBiquadFilter();
    bassPeak.type = 'peaking';
    bassPeak.frequency.value = 60;
    bassPeak.Q.value = 0.9;
    const eqOut = chain(node, bassShelf, bassPeak);

    // Tape wobble: a short delay whose length drifts slowly (wow) and shivers
    // quickly (flutter), which bends the pitch the way a worn cassette does.
    const wow = ctx.createDelay(0.05);
    wow.delayTime.value = 0.012;
    const wowLfo = ctx.createOscillator();
    wowLfo.frequency.value = 0.55;
    const wowDepth = ctx.createGain();
    wowDepth.gain.value = 0;
    const flutLfo = ctx.createOscillator();
    flutLfo.frequency.value = 7;
    const flutDepth = ctx.createGain();
    flutDepth.gain.value = 0;
    chain(wowLfo, wowDepth).connect(wow.delayTime);
    chain(flutLfo, flutDepth).connect(wow.delayTime);
    wowLfo.start();
    flutLfo.start();

    const shaper = ctx.createWaveShaper();
    shaper.oversample = '2x';
    const driveOut = ctx.createGain(); // makes up for the level the drive adds
    const post = ctx.createGain();
    chain(eqOut, wow, shaper, driveOut, post);

    // Phantom bass: turn the deep bass into harmonics an octave or two up. The
    // ear fills in the missing low note, so small speakers seem to reach deeper.
    const phShaper = ctx.createWaveShaper();
    const phCurve = new Float32Array(2048);
    for (let i = 0; i < phCurve.length; i++) {
      const x = (i / (phCurve.length - 1)) * 2 - 1;
      phCurve[i] = 0.7 * Math.abs(x) + 0.5 * Math.tanh(4 * x);
    }
    phShaper.curve = phCurve;
    phShaper.oversample = '2x';
    const phantom = ctx.createGain();
    phantom.gain.value = 0;
    chain(eqOut, biquad('lowpass', 110), biquad('lowpass', 110), phShaper, biquad('highpass', 120), biquad('highpass', 120), biquad('lowpass', 420), phantom, post);

    const bus = ctx.createGain();
    const dry = ctx.createGain();
    const wet = ctx.createGain();
    wet.gain.value = 0;
    const convolver = ctx.createConvolver();
    convolver.buffer = makeImpulse(2.8);
    post.connect(dry);
    dry.connect(bus);
    post.connect(convolver);
    convolver.connect(wet);
    wet.connect(bus);

    const delay = ctx.createDelay(1);
    delay.delayTime.value = 0.32;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.45;
    const echoWet = ctx.createGain();
    echoWet.gain.value = 0;
    post.connect(delay);
    delay.connect(feedback);
    feedback.connect(delay);
    delay.connect(echoWet);
    echoWet.connect(bus);

    const crackleSrc = ctx.createBufferSource();
    crackleSrc.buffer = makeCrackle();
    crackleSrc.loop = true;
    const crackle = ctx.createGain();
    crackle.gain.value = 0;
    crackleSrc.connect(crackle);
    crackle.connect(bus);
    crackleSrc.start();

    // 8D: the whole mix orbits the listener's head on a circle, rendered with
    // HRTF so it is heard passing in front, beside and behind (needs headphones).
    const direct = ctx.createGain();
    const orbit = ctx.createPanner();
    orbit.panningModel = 'HRTF';
    orbit.distanceModel = 'linear';
    orbit.rolloffFactor = 0;
    const orbitOut = ctx.createGain();
    orbitOut.gain.value = 0;
    const sin = ctx.createOscillator();
    sin.frequency.value = DEFAULTS.spinRate;
    const cos = ctx.createOscillator();
    cos.setPeriodicWave(ctx.createPeriodicWave(new Float32Array([0, 1]), new Float32Array([0, 0])));
    cos.frequency.value = DEFAULTS.spinRate;
    sin.connect(orbit.positionX);
    cos.connect(orbit.positionZ);
    const t0 = ctx.currentTime + 0.05;
    sin.start(t0);
    cos.start(t0);

    const limiter = ctx.createDynamicsCompressor(); // stops boosts from clipping
    limiter.threshold.value = -1;
    limiter.knee.value = 0;
    limiter.ratio.value = 20;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.25;
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 2048;
    analyser.smoothingTimeConstant = 0.75;

    // Crossfeed: each ear also gets a quieter, duller, slightly late copy of the
    // other side, which is what happens with real speakers in a room.
    bus.channelCount = 2;
    bus.channelCountMode = 'explicit';
    bus.channelInterpretation = 'speakers';
    const cfSplit = ctx.createChannelSplitter(2);
    const cfMerge = ctx.createChannelMerger(2);
    const cfL = ctx.createGain(), cfR = ctx.createGain(), cfLR = ctx.createGain(), cfRL = ctx.createGain();
    cfLR.gain.value = 0;
    cfRL.gain.value = 0;
    const cfDelay = () => { const d = ctx.createDelay(0.01); d.delayTime.value = 0.00028; return d; };
    bus.connect(cfSplit);
    cfSplit.connect(cfL, 0); cfL.connect(cfMerge, 0, 0);
    cfSplit.connect(cfR, 1); cfR.connect(cfMerge, 0, 1);
    const xl = biquad('lowpass', 700); cfSplit.connect(xl, 0); chain(xl, cfDelay(), cfLR).connect(cfMerge, 0, 1);
    const xr = biquad('lowpass', 700); cfSplit.connect(xr, 1); chain(xr, cfDelay(), cfRL).connect(cfMerge, 0, 0);

    // Leveller: pulls loud and quiet passages closer together.
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = 0;
    comp.ratio.value = 1;
    comp.knee.value = 12;
    comp.attack.value = 0.008;
    comp.release.value = 0.3;
    const compOut = ctx.createGain();

    chain(cfMerge, direct, comp);
    chain(cfMerge, orbit, orbitOut, comp);
    chain(comp, compOut, limiter);

    // 360 positioning: up to two mono sources cut from the stereo mix, each
    // pinned to its own spot around the listener with HRTF.
    const pSplit = ctx.createChannelSplitter(2);
    cfMerge.connect(pSplit);
    const tap = (channel, dest) => {
      const g = ctx.createGain();
      g.gain.value = 0;
      pSplit.connect(g, channel);
      g.connect(dest);
      return g;
    };
    const spot = () => {
      const p = ctx.createPanner();
      p.panningModel = 'HRTF';
      p.distanceModel = 'linear';
      p.rolloffFactor = 0;
      p.positionZ.value = -1;
      return p;
    };
    const srcA = ctx.createGain(), srcB = ctx.createGain();
    const aL = tap(0, srcA), aR = tap(1, srcA), bL = tap(0, srcB), bR = tap(1, srcB);
    const panA = spot(), panB = spot();
    const placeOut = ctx.createGain();
    placeOut.gain.value = 0;
    chain(srcA, panA, placeOut, comp);
    chain(srcB, panB, placeOut);
    // Room layout: the mix cut into five parts by where they sit in the stereo
    // picture and by pitch range, each with its own spot around the listener.
    const blend = (l, r) => { // one mono signal made of some left and some right
      const out = ctx.createGain();
      out.gain.value = 0;
      for (const [channel, amount] of [[0, l], [1, r]]) {
        const g = ctx.createGain();
        g.gain.value = amount;
        pSplit.connect(g, channel);
        g.connect(out);
      }
      return out;
    };
    const centre = blend(0.5, 0.5);
    const leftOnly = blend(1, -0.5); // subtracting half the other side pushes the centre back
    const rightOnly = blend(-0.5, 1);
    const roomOut = ctx.createGain();
    roomOut.gain.value = 1.3;
    roomOut.connect(comp);
    const part = (...path) => {
      const level = ctx.createGain();
      const pan = spot();
      chain(...path, level, pan, roomOut);
      return { level, pan };
    };
    const room = [
      part(centre, biquad('highpass', 200), biquad('highpass', 200), biquad('lowpass', 5000), biquad('lowpass', 5000)), // voice
      part(centre, biquad('lowpass', 200), biquad('lowpass', 200)), // bass
      part(leftOnly, biquad('highpass', 200), biquad('highpass', 200)), // left
      part(rightOnly, biquad('highpass', 200), biquad('highpass', 200)), // right
      part(centre, biquad('highpass', 5000), biquad('highpass', 5000)), // highs
    ];
    const roomSrc = [centre, leftOnly, rightOnly];
    limiter.connect(analyser);
    analyser.connect(ctx.destination);

    nodes = { room, roomSrc, bassShelf, bassPeak, aL, aR, bL, bR, panA, panB, placeOut, input, pre, ll, rr, lr, rl, vcOff, vcOn, lowKeep, highKeep, wowDepth, flutDepth, phantom, driveOut, cfL, cfR, cfLR, cfRL, comp, compOut, filters, shaper, dry, wet, echoWet, crackle, direct, orbitOut, sin, cos, analyser };
    setInterval(smartTick, 500);
    applyAudio();
  }

  function applyAudio() {
    if (!nodes) return;
    const on = state.enabled;
    const t = ctx.currentTime;
    const set = (param, v) => param.setTargetAtTime(v, t, 0.03);

    set(nodes.input.gain, on ? Math.pow(10, num(state.preamp, 0) / 20) : 1);

    const mid = on ? num(state.mid, 1) : 1;
    const side = on ? num(state.side, 1) : 1;
    const cut = on && !!state.vocalCut;
    set(nodes.vcOff.gain, cut ? 0 : 1);
    set(nodes.vcOn.gain, cut ? 1 : 0);
    set(nodes.lowKeep.gain, cut ? 1 : 0);
    set(nodes.highKeep.gain, cut ? 0.6 : 0);
    if (cut) { // both ears get left minus right: whatever sat dead centre is gone
      set(nodes.ll.gain, 1.4);
      set(nodes.lr.gain, 1.4);
      set(nodes.rr.gain, -1.4);
      set(nodes.rl.gain, -1.4);
    } else {
      set(nodes.ll.gain, (mid + side) / 2);
      set(nodes.rr.gain, (mid + side) / 2);
      set(nodes.lr.gain, (mid - side) / 2);
      set(nodes.rl.gain, (mid - side) / 2);
    }

    const wobble = on ? clamp(num(state.wobble, 0), 0, 1) : 0;
    set(nodes.wowDepth.gain, wobble * 0.0025);
    set(nodes.flutDepth.gain, wobble * 0.00012);
    set(nodes.phantom.gain, on ? clamp(num(state.phantom, 0), 0, 1) * 1.8 : 0);

    const feed = on ? clamp(num(state.crossfeed, 0), 0, 1) : 0;
    set(nodes.cfL.gain, 1 - 0.12 * feed);
    set(nodes.cfR.gain, 1 - 0.12 * feed);
    set(nodes.cfLR.gain, 0.5 * feed);
    set(nodes.cfRL.gain, 0.5 * feed);

    const squash = on ? clamp(num(state.squash, 0), 0, 1) : 0;
    set(nodes.comp.threshold, squash ? -8 - 34 * squash : 0);
    set(nodes.comp.ratio, 1 + 9 * squash);
    set(nodes.compOut.gain, Math.pow(10, (squash * 3) / 20));

    const gains = state.smart ? smartGains : state.gains;
    nodes.filters.forEach((f, i) => set(f.gain, on ? num(gains[i], 0) : 0));

    const bass = on ? clamp(num(state.bass, 0), 0, 100) / 100 : 0;
    set(nodes.bassShelf.gain, bass * 12);
    set(nodes.bassPeak.gain, bass * 4);

    const drive = on ? clamp(num(state.drive, 0), 0, 1) : 0;
    if (drive !== lastDrive) {
      lastDrive = drive;
      const k = drive * 12;
      nodes.shaper.curve = null;
      if (drive > 0) nodes.shaper.curve = makeCurve(k);
      set(nodes.driveOut.gain, 1 / Math.pow(1 + k, 0.6));
    }

    const mix = clamp(num(state.reverb, 0), 0, 100) / 100;
    set(nodes.wet.gain, on ? mix * 0.9 : 0);
    set(nodes.dry.gain, on ? 1 - mix * 0.4 : 1);
    set(nodes.echoWet.gain, on ? (clamp(num(state.echo, 0), 0, 100) / 100) * 0.8 : 0);
    set(nodes.crackle.gain, on && isPlaying() ? clamp(num(state.crackle, 0), 0, 1) : 0);

    const place = on && state.place && state.place.on ? state.place : null;
    const feedMix = { // how much of the left and right channel feeds each source
      mix: [0.5, 0.5, 0, 0],
      lr: [1, 0, 0, 1],
      ms: [0.5, 0.5, 0.7, -0.7],
    }[place ? place.mode : 'mix'] || [0.5, 0.5, 0, 0];
    const two = place && place.mode !== 'mix'; // muting only applies with two sources
    const hearA = two && place.muteA ? 0 : 1;
    const hearB = two && place.muteB ? 0 : 1;
    set(nodes.aL.gain, feedMix[0] * hearA);
    set(nodes.aR.gain, feedMix[1] * hearA);
    set(nodes.bL.gain, feedMix[2] * hearB);
    set(nodes.bR.gain, feedMix[3] * hearB);
    const aim = (pan, deg) => { // listener faces -Z, +X is to the right
      const r = (num(deg, 0) * Math.PI) / 180;
      pan.positionX.setTargetAtTime(Math.sin(r), t, 0.05);
      pan.positionZ.setTargetAtTime(-Math.cos(r), t, 0.05);
    };
    if (place) {
      aim(nodes.panA, place.a);
      aim(nodes.panB, place.b);
    }
    const roomOn = !!place && place.mode === 'room';
    nodes.roomSrc.forEach((g) => set(g.gain, roomOn ? 1 : 0));
    if (roomOn) {
      const angles = Array.isArray(place.r) ? place.r : DEFAULTS.place.r;
      const muted = Array.isArray(place.rm) ? place.rm : [];
      nodes.room.forEach((p, i) => {
        aim(p.pan, num(angles[i], DEFAULTS.place.r[i]));
        set(p.level.gain, muted[i] ? 0 : 1);
      });
    }
    set(nodes.placeOut.gain, place && !roomOn ? 1.4 : 0);
    const spin = on && state.spin && !place;
    const rate = clamp(num(state.spinRate, DEFAULTS.spinRate), 0.02, 2);
    set(nodes.sin.frequency, rate);
    set(nodes.cos.frequency, rate);
    set(nodes.direct.gain, spin || place ? 0 : 1);
    set(nodes.orbitOut.gain, spin ? 1.4 : 0);
  }

  // Smart mode: twice a second, measure the song's energy in each of the ten
  // bands, keep a running average, and nudge the EQ toward the target balance.
  function smartTick() {
    if (!state.enabled || !state.smart || ctx.state !== 'running' || !isPlaying()) return;
    const data = new Float32Array(nodes.pre.frequencyBinCount);
    nodes.pre.getFloatFrequencyData(data);
    const binHz = ctx.sampleRate / nodes.pre.fftSize;
    const now = FREQS.map((f) => {
      const a = Math.max(1, Math.floor(f / Math.SQRT2 / binHz));
      const b = Math.min(data.length, Math.ceil((f * Math.SQRT2) / binHz));
      let power = 0;
      for (let j = a; j < b; j++) power += Math.pow(10, data[j] / 10);
      return 10 * Math.log10(power + 1e-12);
    });
    if (Math.max(...now) < -75) return; // silence between songs
    bandAvg = bandAvg ? bandAvg.map((v, i) => v * 0.8 + now[i] * 0.2) : now;
    const offset = bandAvg.reduce((s, v, i) => s + v - SMART_TARGET[i], 0) / FREQS.length;
    smartGains = bandAvg.map((v, i) => clamp(0.6 * (SMART_TARGET[i] - v + offset), -SMART_MAX, SMART_MAX));
    nodes.filters.forEach((f, i) => f.gain.setTargetAtTime(smartGains[i], ctx.currentTime, 0.4));
  }

  function applySpeed() {
    const want = state.enabled ? num(state.speed, 1) : 1;
    if (want === 1 && !speedForced) return;
    const vids = allMedia();
    if (want !== 1) {
      speedForced = true;
      vids.forEach((v) => {
        v.preservesPitch = false; // pitch follows speed: the nightcore / slowed sound
        if (Math.abs(v.playbackRate - want) > 0.001) v.playbackRate = want;
      });
    } else if (speedForced) {
      speedForced = false;
      vids.forEach((v) => {
        v.preservesPitch = true;
        v.playbackRate = 1;
      });
    }
  }

  // A file from another site played without CORS comes out of Web Audio as
  // silence, and capturing an element cannot be undone. So only elements whose
  // sound is known to be readable are captured; the rest play untouched.
  // Returns true, false, or null while a same-site address is being checked.
  const checked = new Map();
  function canProcess(v) {
    if (v.srcObject) return false; // live streams such as video calls
    const src = v.currentSrc || v.src;
    if (!src) return null;
    if (/^(blob|data):/i.test(src)) return true; // streaming players (YouTube, Spotify, Netflix)
    let url;
    try { url = new URL(src, location.href); } catch (e) { return false; }
    if (v.crossOrigin !== null) return true;
    if (url.origin !== location.origin) return false;
    if (checked.has(src)) return checked.get(src);
    checked.set(src, null);
    // Same site, but it may redirect to a file host elsewhere.
    fetch(src, { method: 'HEAD', mode: 'no-cors' })
      .then((r) => r.type === 'basic', () => false)
      .then((ok) => {
        checked.set(src, ok);
        if (!v.paused) tryHook(v);
      });
    return null;
  }

  function tryHook(v) {
    if (!state.enabled || hooked.has(v)) return;
    const ok = canProcess(v);
    if (ok === false) locked = true;
    if (!ok) return;
    if (!ctx) build();
    // Never capture a video while the context is suspended, or it would go silent.
    if (ctx.state !== 'running') {
      ctx.resume().then(() => {
        if (ctx.state === 'running') tryHook(v);
      }).catch(() => {});
      return;
    }
    hooked.add(v);
    try {
      ctx.createMediaElementSource(v).connect(nodes.input);
      players.add(v);
      applyAudio();
    } catch (e) {
      // Another extension already owns this video's audio; leave it alone.
    }
  }

  function scan() {
    locked = false;
    allMedia().forEach((v) => {
      if (!v.paused) tryHook(v);
    });
    applySpeed();
  }

  function applyAll() {
    applyAudio();
    scan();
  }

  const MEDIA_EVENTS = ['play', 'playing', 'loadeddata', 'pause', 'ended', 'emptied'];
  function onMedia(e) {
    const v = e.target;
    if (!(v instanceof HTMLMediaElement)) return;
    if (e.type === 'emptied') bandAvg = null; // new song: smart mode listens afresh
    scan();
    applyAudio();
  }
  function onRate(e) {
    if (e.target instanceof HTMLMediaElement && state.enabled && num(state.speed, 1) !== 1) applySpeed();
  }
  for (const type of MEDIA_EVENTS) document.addEventListener(type, onMedia, true);
  document.addEventListener('ratechange', onRate, true);

  // Elements reported by hook.js. Their events never reach the document when
  // they sit outside it (or inside a shadow tree), so listen on them directly.
  document.addEventListener('vibe-eq-media', (e) => {
    const v = e.relatedTarget;
    if (!(v instanceof HTMLMediaElement) || offDomSeen.has(v)) return;
    offDomSeen.add(v);
    offDom.push(new WeakRef(v));
    for (const type of MEDIA_EVENTS) v.addEventListener(type, onMedia);
    v.addEventListener('ratechange', onRate);
    if (!v.paused) tryHook(v);
  });
  document.dispatchEvent(new Event('vibe-eq-ping'));
  for (const type of ['pointerdown', 'keydown']) {
    document.addEventListener(type, () => {
      if (ctx && ctx.state === 'suspended') ctx.resume().then(scan).catch(() => {});
      else scan();
    }, true);
  }

  chrome.storage.local.get('state', (r) => {
    state = { ...DEFAULTS, ...(r && r.state) };
    applyAll();
  });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local' || !changes.state) return;
    state = { ...DEFAULTS, ...changes.state.newValue };
    applyAll();
  });

  // Live spectrum (and smart mode's current gains) for the popup.
  chrome.runtime.onConnect.addListener((port) => {
    if (port.name !== 'viz') return;
    const timer = setInterval(() => {
      const msg = { hooked: !!(nodes && players.size && ctx.state === 'running') };
      if (locked && !isPlaying()) { msg.hooked = false; msg.locked = true; }
      if (msg.hooked) {
        const data = new Uint8Array(nodes.analyser.frequencyBinCount);
        nodes.analyser.getByteFrequencyData(data);
        const binHz = ctx.sampleRate / nodes.analyser.fftSize;
        msg.bins = [];
        for (let i = 0; i < BARS; i++) {
          const f0 = 30 * Math.pow(16000 / 30, i / BARS);
          const f1 = 30 * Math.pow(16000 / 30, (i + 1) / BARS);
          const a = Math.floor(f0 / binHz);
          const b = Math.max(a + 1, Math.ceil(f1 / binHz));
          let max = 0;
          for (let j = a; j < b && j < data.length; j++) if (data[j] > max) max = data[j];
          msg.bins.push(max);
        }
        if (state.smart) msg.gains = smartGains;
      }
      try {
        port.postMessage(msg);
      } catch (e) {
        clearInterval(timer);
      }
    }, 33);
    port.onDisconnect.addListener(() => clearInterval(timer));
  });
})();
