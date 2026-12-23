type Cue = 'click' | 'coin' | 'gate' | 'finish' | 'buy' | 'start' | 'hit';

const volume = 0.78;

function studio() {
  const context = new AudioContext({ latencyHint: 'interactive' });
  const output = new GainNode(context, { gain: volume });
  output.connect(context.destination);
  const musicBus = new GainNode(context, { gain: 0 });
  musicBus.connect(context.destination);
  // 讓瀏覽器串流解碼音樂，避免在手機記憶體常駐整首無壓縮音軌。
  const music = new Audio();
  music.preload = 'none';
  music.loop = true;
  music.src = new URL('kyoto-ride.mp3', document.baseURI).href;
  context.createMediaElementSource(music).connect(musicBus);

  // 同一段白雜訊以不同速度通過濾波器，分別模擬風、胎噪與河水。
  const noise = context.createBuffer(1, 3 * context.sampleRate, context.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = 2 * Math.random() - 1;

  // 以輪周 2.1 公尺、時速 28.8 公里合成一圈 18 齒棘輪聲，再依輪速調整播放速度。
  const ratchet = context.createBuffer(1, Math.round((context.sampleRate * 2.1) / 8), context.sampleRate);
  const teeth = ratchet.getChannelData(0);
  for (let i = 0; i < teeth.length; i++) {
    const phase = (i / teeth.length) * 18;
    const t = ((phase % 1) * ratchet.duration) / 18;
    const click = 0.58 * Math.sin(2 * Math.PI * 1810 * t) + 0.38 * (2 * Math.random() - 1);
    teeth[i] = click * Math.exp(-850 * t) * (0.87 + 0.13 * Math.cos((phase * Math.PI) / 3));
  }
  return { context, output, noise, ratchet, musicBus, music };
}

function ridingMix({ context, output, noise, ratchet }: ReturnType<typeof studio>) {
  const bus = new GainNode(context, { gain: 0 });
  bus.connect(output);
  bus.gain.setTargetAtTime(1, context.currentTime, 0.07);

  function layer(buffer: AudioBuffer, frequency: number, playbackRate: number) {
    const source = new AudioBufferSourceNode(context, { buffer, loop: true, playbackRate });
    const filter = new BiquadFilterNode(context, { type: 'bandpass', frequency, Q: 0.78 });
    const fader = new GainNode(context, { gain: 0 });
    source.connect(filter).connect(fader).connect(bus);
    source.start();
    return { source, gain: fader.gain, frequency: filter.frequency };
  }

  const wind = layer(noise, 270, 0.91);
  const tires = layer(noise, 910, 1.14);
  const water = layer(noise, 1580, 0.72);
  const hub = layer(ratchet, 2200, 1);
  return { bus, wind, tires, water, hub };
}

function tone(
  bus: GainNode,
  frequency: number,
  level: number,
  duration: number,
  delay = 0,
  end = frequency,
  attack = 0.009,
) {
  const context = bus.context;
  const at = context.currentTime + delay;
  const osc = new OscillatorNode(context, { frequency });
  const envelope = new GainNode(context, { gain: 0 });
  osc.frequency.setValueAtTime(frequency, at);
  osc.frequency.exponentialRampToValueAtTime(end, at + duration);
  envelope.gain.setValueAtTime(0, at);
  envelope.gain.linearRampToValueAtTime(level, at + attack);
  envelope.gain.exponentialRampToValueAtTime(0.00001, at + duration);
  osc.connect(envelope).connect(bus);
  osc.start(at);
  osc.stop(at + duration);
}

function atmosphere(bus: GainNode, zone: number) {
  if (zone === 2 || (zone === 0 && Math.random() < 0.3)) {
    // 寺鐘的泛音比基音衰減得快，並略微偏離整數倍。
    tone(bus, 164.8, 0.057, 5.7, 0, 164.5, 0.042);
    tone(bus, 167, 0.026, 4.9, 0, 166.8, 0.04);
    tone(bus, 336, 0.024, 3.8);
    tone(bus, 438, 0.014, 2.8);
    tone(bus, 727, 0.012, 1.6);
  } else {
    const pitch = 1800 + 640 * Math.random();
    tone(bus, pitch, 0.018, 0.39, 0, pitch * 1.29, 0.13);
    tone(bus, pitch * 1.52, 0.021, 0.16, 0.41, pitch * 1.06, 0.036);
    tone(bus, pitch * 1.32, 0.016, 0.19, 0.56, pitch * 0.85, 0.048);
  }
}

export class RideSound {
  private audio: ReturnType<typeof studio> | undefined;
  private mix: ReturnType<typeof ridingMix> | undefined;
  private enabled = true;
  private musicOn = true;
  private musicLevel = 0.23;
  private fadeTimer?: number;

  music(on: boolean, scene: string) {
    this.musicOn = on;
    this.musicLevel = scene === 'pause' ? 0.1 : scene === 'ride' ? 0.34 : 0.23;
    this.updateMusic();
  }

  private updateMusic() {
    if (!this.audio) return;
    const { music, musicBus, context } = this.audio;
    clearTimeout(this.fadeTimer);
    const play = this.musicOn && !document.hidden;
    musicBus.gain.setTargetAtTime(play ? this.musicLevel : 0, context.currentTime, play ? 0.24 : 0.035);
    if (play && music.paused) void music.play().catch(() => {});
    else if (!play && !music.paused) {
      if (document.hidden) music.pause();
      else this.fadeTimer = window.setTimeout(() => music.pause(), 160);
    }
  }
  private nextUpdate = 0;
  private nextAmbient = 0;
  private zone = -1;

  // 只從使用者的點擊、鍵盤或觸控事件呼叫。
  unlock(): void {
    try {
      if (!this.audio || this.audio.context.state === 'closed') {
        this.audio = studio();
        this.audio.output.gain.value = this.enabled ? volume : 0;
      }
      const ctx = this.audio.context;
      if (ctx.state !== 'running') void ctx.resume().catch(() => {});
      if (this.musicOn && this.audio.music.paused) this.updateMusic();
    } catch {
      // 瀏覽器不支援 Web Audio 時仍可無聲遊玩。
    }
  }

  enable(on: boolean): void {
    this.enabled = on;
    if (!on) this.idle();
    if (this.audio) {
      this.audio.output.gain.setTargetAtTime(on ? volume : 0, this.audio.context.currentTime, 0.012);
    }
  }

  ride(speedMS: number, pedaling: boolean, sprint: boolean, zone: number): void {
    if (!this.enabled || !this.audio || this.audio.context.state !== 'running') return;
    const now = this.audio.context.currentTime;
    if (now < this.nextUpdate) return;
    this.nextUpdate = now + 1 / 30;
    this.mix ??= ridingMix(this.audio);
    const { bus, wind, tires, water, hub } = this.mix;
    const speed = Math.min(22, Math.max(0, speedMS));
    const pace = speed / 15;

    const gust = 1 + 0.09 * Math.sin(now * 2.7) + 0.08 * Math.sin(now * 4.2);
    wind.frequency.setTargetAtTime(155 + speed * 21 * gust, now, 0.18);
    wind.gain.setTargetAtTime((0.04 + pace * (sprint ? 0.36 : 0.28)) * gust, now, 0.21);
    tires.frequency.setTargetAtTime(690 + speed * 42, now, 0.12);
    tires.gain.setTargetAtTime(0.105 * Math.sqrt(pace), now, 0.09);
    water.gain.setTargetAtTime(zone === 1 ? 0.061 : 0, now, 0.7);
    hub.source.playbackRate.setTargetAtTime(Math.max(0.1, speed / 8), now, 0.05);
    hub.gain.setTargetAtTime((pedaling ? 0.027 : 0.21) * Math.min(1, speed / 3), now, 0.035);

    if (zone !== this.zone) {
      this.zone = zone;
      this.nextAmbient = now + 1.6 + Math.random() * 2;
    }
    if (now >= this.nextAmbient) {
      atmosphere(bus, zone);
      this.nextAmbient = now + (zone === 2 ? 19 : 7) + Math.random() * 9;
    }
  }

  idle(): void {
    if (!this.mix) return;
    const { bus, wind, tires, water, hub } = this.mix;
    const now = bus.context.currentTime;
    bus.gain.setTargetAtTime(0, now, 0.035);
    for (const track of [wind, tires, water, hub]) track.source.stop(now + 0.24);
    this.mix = undefined;
    this.nextUpdate = 0;
    this.zone = -1;
  }

  play(event: Cue): void {
    if (!this.enabled || !this.audio) return;
    const { output, context, noise } = this.audio;
    switch (event) {
      case 'click':
        tone(output, 740, 0.091, 0.078, 0, 435, 0.003);
        break;
      case 'coin':
        tone(output, 988, 0.106, 0.19);
        tone(output, 1480, 0.075, 0.32, 0.048);
        break;
      case 'gate':
        tone(output, 494, 0.13, 0.72);
        tone(output, 740, 0.118, 0.81, 0.095);
        tone(output, 988, 0.089, 0.88, 0.19);
        break;
      case 'buy':
        tone(output, 659, 0.11, 0.45);
        tone(output, 880, 0.105, 0.48, 0.072);
        tone(output, 1319, 0.081, 0.61, 0.144);
        break;
      case 'start':
        tone(output, 330, 0.135, 0.58);
        tone(output, 659, 0.12, 0.86, 0.14);
        break;
      case 'finish':
        [370, 494, 554, 740, 988].forEach((f, i) => tone(output, f, 0.119, 1.35, i * 0.115));
        tone(output, 247, 0.126, 1.84, 0.46);
        break;
      case 'hit': {
        const gravel = new AudioBufferSourceNode(context, { buffer: noise });
        const filter = new BiquadFilterNode(context, { type: 'lowpass', frequency: 2200 });
        const fader = new GainNode(context, { gain: 0.31 });
        fader.gain.exponentialRampToValueAtTime(0.00001, context.currentTime + 0.36);
        gravel.connect(filter).connect(fader).connect(output);
        gravel.start(0, 0, 0.36);
        tone(output, 206, 0.22, 0.31, 0, 63, 0.004);
        break;
      }
    }
  }
}
