// Short cues use the same timeline as the motion in the scene.
export function roadAudio() {
  let context, indicator;
  function stop() {
    clearInterval(indicator);
    context?.close().catch(() => {});
    context = null;
  }
  function cue(type, start, end, volume, duration, delay = 0, pan = 0) {
    if (!context) return;
    const t = context.currentTime + delay;
    const gain = context.createGain();
    let source;
    if (type === "noise") {
      source = context.createBufferSource();
      const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * duration), context.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      source.buffer = buffer;
      const filter = context.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(start,t);
      filter.frequency.exponentialRampToValueAtTime(end,t + duration);
      source.connect(filter).connect(gain);
    } else {
      source = context.createOscillator();
      source.type = type;
      source.frequency.setValueAtTime(start,t);
      source.frequency.linearRampToValueAtTime(end,t + duration);
      source.connect(gain);
    }
    gain.gain.setValueAtTime(0,t);
    gain.gain.linearRampToValueAtTime(volume,t + duration * 0.32);
    gain.gain.linearRampToValueAtTime(0,t + duration);
    if (pan && context.createStereoPanner) {
      const stereo = context.createStereoPanner();
      stereo.pan.setValueAtTime(-pan,t);
      stereo.pan.linearRampToValueAtTime(pan,t + duration);
      gain.connect(stereo).connect(context.destination);
    } else gain.connect(context.destination);
    source.start(t);
    source.stop(t + duration);
  }
  function start() {
    if (context) return true;
    try {
      context = new AudioContext();
      context.resume().catch(stop);
      const motor = context.createOscillator();
      const level = context.createGain();
      motor.type = "triangle";
      motor.frequency.value = 67;
      level.gain.value = 0.045;
      motor.connect(level).connect(context.destination);
      motor.start();
      let tick = false;
      indicator = setInterval(() => {
        tick = !tick;
        cue("noise",tick ? 1700 : 920,560,0.12,0.047);
      },550);
      return true;
    } catch { stop(); return false; }
  }
  function play(event) {
    if (event === "approach") {
      cue("triangle",103,65,0.07,1.4);
      cue("noise",840,220,0.065,1.3);
    }
    if (event === "pass") {
      cue("noise",1350,320,0.15,1.25,0,0.9);
      cue("triangle",143,85,0.06,1.2,0,0.9);
    }
    if (event === "brake") {
      cue("noise",1250,350,0.16,0.68,0.25);
      cue("sine",1060,620,0.018,0.42,0.33);
    }
    if (event === "steps") {
      for (let i=0; i<4; i++) cue("noise",420,165,0.12,0.14,i*0.32);
    }
  }
  return {start, stop, play};
}
