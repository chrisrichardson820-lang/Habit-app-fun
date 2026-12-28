let sharedCtx: AudioContext | null = null;
let sharedReverb: ConvolverNode | null = null;

function getAudioContextAndReverb(): {
  ctx: AudioContext;
  reverb: ConvolverNode;
} | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;

  if (!sharedCtx) {
    sharedCtx = new Ctor();
  }
  if (sharedCtx.state === 'suspended') {
    void sharedCtx.resume();
  }

  if (!sharedReverb) {
    const sampleRate = sharedCtx.sampleRate;
    const length = Math.floor(sampleRate * 2.6);
    const impulse = sharedCtx.createBuffer(2, length, sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < length; i++) {
        const decay = Math.pow(1 - i / length, 2.35);
        const white = (Math.random() * 2 - 1) * decay;
        lp = lp * 0.72 + white * 0.28;
        data[i] = lp;
      }
    }
    sharedReverb = sharedCtx.createConvolver();
    sharedReverb.buffer = impulse;
    const wetMaster = sharedCtx.createGain();
    wetMaster.gain.value = 0.26;
    sharedReverb.connect(wetMaster);
    wetMaster.connect(sharedCtx.destination);
  }

  return { ctx: sharedCtx, reverb: sharedReverb };
}

export function playGyroSpinUp(durationMs = 1150) {
  try {
    const setup = getAudioContextAndReverb();
    if (!setup) return;
    const { ctx, reverb } = setup;
    const now = ctx.currentTime;
    const dur = durationMs / 1000;

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(125, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + dur);

    const shimmer = ctx.createOscillator();
    shimmer.type = 'sine';
    shimmer.frequency.setValueAtTime(250, now);
    shimmer.frequency.exponentialRampToValueAtTime(1280, now + dur);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.025, now + dur * 0.88);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc.connect(gain);
    shimmer.connect(gain);
    gain.connect(ctx.destination);
    gain.connect(reverb);

    osc.start(now);
    shimmer.start(now);
    osc.stop(now + dur + 0.04);
    shimmer.stop(now + dur + 0.04);
  } catch {
    // Ignore audio context errors
  }
}

export function playGyroTick() {
  try {
    const setup = getAudioContextAndReverb();
    if (!setup) return;
    const { ctx, reverb } = setup;
    const now = ctx.currentTime;

    // Sharp mechanical detent tick
    const clickOsc = ctx.createOscillator();
    clickOsc.type = 'square';
    clickOsc.frequency.setValueAtTime(1550, now);
    clickOsc.frequency.exponentialRampToValueAtTime(280, now + 0.055);

    const thudOsc = ctx.createOscillator();
    thudOsc.type = 'sine';
    thudOsc.frequency.setValueAtTime(220, now);
    thudOsc.frequency.exponentialRampToValueAtTime(58, now + 0.09);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);

    clickOsc.connect(gain);
    thudOsc.connect(gain);
    gain.connect(ctx.destination);
    gain.connect(reverb);

    clickOsc.start(now);
    thudOsc.start(now);
    clickOsc.stop(now + 0.11);
    thudOsc.stop(now + 0.11);
  } catch {
    // Ignore audio context errors
  }
}

function playLowReverbTail() {
  try {
    const setup = getAudioContextAndReverb();
    if (!setup) return;
    const { ctx, reverb } = setup;
    const now = ctx.currentTime;

    const dryGain = ctx.createGain();
    dryGain.gain.setValueAtTime(0.12, now);
    dryGain.connect(ctx.destination);

    // Stereo slapback delay feeding back into the reverb for deep echo
    const delay = ctx.createDelay(1.0);
    delay.delayTime.setValueAtTime(0.21, now);
    const fb = ctx.createGain();
    fb.gain.setValueAtTime(0.28, now);
    delay.connect(fb);
    fb.connect(delay);
    delay.connect(reverb);

    // Low formant-filtered vocal-like drone ("geeeked")
    const osc1 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(78, now);
    osc1.frequency.exponentialRampToValueAtTime(64, now + 0.55);
    osc1.frequency.exponentialRampToValueAtTime(55, now + 1.05);

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(39, now);
    osc2.frequency.exponentialRampToValueAtTime(32, now + 1.05);

    const formant = ctx.createBiquadFilter();
    formant.type = 'bandpass';
    formant.Q.setValueAtTime(3.2, now);
    formant.frequency.setValueAtTime(220, now);
    formant.frequency.exponentialRampToValueAtTime(420, now + 0.25);
    formant.frequency.exponentialRampToValueAtTime(190, now + 0.95);

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.setValueAtTime(680, now);
    lowpass.frequency.exponentialRampToValueAtTime(240, now + 1.1);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(0.09, now + 0.08);
    env.gain.setValueAtTime(0.075, now + 0.42);
    env.gain.exponentialRampToValueAtTime(0.001, now + 1.15);

    // Bright electric laser whoosh shimmer into the same reverb
    const beamOsc = ctx.createOscillator();
    beamOsc.type = 'sine';
    beamOsc.frequency.setValueAtTime(520, now);
    beamOsc.frequency.exponentialRampToValueAtTime(110, now + 0.45);
    const beamEnv = ctx.createGain();
    beamEnv.gain.setValueAtTime(0.04, now);
    beamEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.48);

    osc1.connect(formant);
    osc2.connect(lowpass);
    formant.connect(lowpass);
    lowpass.connect(env);
    beamOsc.connect(beamEnv);

    env.connect(dryGain);
    env.connect(reverb);
    env.connect(delay);
    beamEnv.connect(reverb);
    beamEnv.connect(dryGain);

    osc1.start(now);
    osc2.start(now);
    beamOsc.start(now);
    osc1.stop(now + 1.2);
    osc2.stop(now + 1.2);
    beamOsc.stop(now + 0.5);
  } catch {
    // Ignore audio context errors on restricted devices
  }
}

export function playGeekedVoice() {
  playLowReverbTail();

  try {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance('geeked');
    utter.rate = 0.62;
    utter.pitch = 0.12;
    utter.volume = 0.15;
    const voices = window.speechSynthesis.getVoices();
    const preferred =
      voices.find((v) => /david|mark|daniel|alex|fred|en-us/i.test(`${v.name} ${v.lang}`)) ??
      voices.find((v) => v.lang.toLowerCase().startsWith('en'));
    if (preferred) utter.voice = preferred;
    window.speechSynthesis.speak(utter);
  } catch {
    // Ignore speech synthesis errors on restricted browsers
  }
}
