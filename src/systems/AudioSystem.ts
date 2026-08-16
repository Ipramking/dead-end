import { bus } from '../core/bus';
import { getGame } from '../core/GameManager';

class AudioSystem {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;

  private humOsc: OscillatorNode | null = null;
  private humGain: GainNode | null = null;
  private humFilter: BiquadFilterNode | null = null;

  private timerId: number | null = null;
  private nextNoteTime = 0;
  private beatCount = 0;
  private currentWorld = 1;
  private currentLevel = 1;
  private currentDifficulty = 1;

  constructor() {
    this.setupListeners();
  }

  private initContext() {
    if (this.ctx) return;
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;

    this.ctx = new AudioContextClass();
    this.masterGain = this.ctx.createGain();
    this.musicGain = this.ctx.createGain();
    this.sfxGain = this.ctx.createGain();

    this.masterGain.connect(this.ctx.destination);
    this.musicGain.connect(this.masterGain);
    this.sfxGain.connect(this.masterGain);

    this.updateVolumes();
    this.startScheduler();
  }

  private setupListeners() {
    // Resume audio context on any user interaction (browser security policy)
    const resumeAudio = () => {
      this.initContext();
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      this.updateVolumes();
    };

    window.addEventListener('click', resumeAudio);
    window.addEventListener('keydown', resumeAudio);
    window.addEventListener('touchstart', resumeAudio);

    // Subscribe to gameplay events
    bus.on('level:start', (payload) => {
      this.initContext();
      this.updateVolumes();
      const level = (payload.level as number) || 1;
      const world = (payload.world as number) || 1;
      const difficulty = (payload.difficulty as number) || 1;
      this.currentLevel = level;
      this.currentWorld = world;
      this.currentDifficulty = difficulty;
      this.stopQuestionHum(); // Clean up hum if returning from menu/checkpoint
    });

    bus.on('settings:change', () => {
      this.updateVolumes();
    });

    bus.on('jump', () => this.playJumpSFX());
    bus.on('land', () => this.playLandSFX());
    bus.on('death', (payload) => {
      this.playDeathSFX((payload.cause as string) || 'unknown');
      this.stopQuestionHum(); // Wipes hum on death
    });
    bus.on('portal', () => {
      this.playPortalSFX();
      this.stopQuestionHum();
    });
    bus.on('question:open', () => {
      this.playQuestionOpenSFX();
      this.startQuestionHum();
    });
    bus.on('question:answer', () => {
      this.stopQuestionHum();
    });
    bus.on('speak', () => {
      this.playSpeakSFX();
    });
    bus.on('gravity:flip', () => this.playGravityFlipSFX());
    bus.on('trap:sting' as any, (payload: any) => {
      this.playTrapSting(payload?.type);
    });

    // Listen to UI clicks via custom buttons pointerup if possible, or we can listen to click events.
    window.addEventListener('pointerup', (e) => {
      // If we clicked on an interactive canvas element that is a button
      const target = e.target as HTMLElement;
      if (target && target.tagName === 'CANVAS') {
        this.playUiClickSFX();
      }
    });
  }

  private updateVolumes() {
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.sfxGain) return;
    try {
      const game = getGame();
      const settings = game.save.get().settings;
      const now = this.ctx.currentTime;
      this.masterGain.gain.setValueAtTime(settings.masterVolume, now);
      this.musicGain.gain.setValueAtTime(settings.musicVolume, now);
      this.sfxGain.gain.setValueAtTime(settings.sfxVolume * 0.8, now); // scale sfx slightly
    } catch (e) {
      console.warn('[AudioSystem] Failed to read save settings:', e);
    }
  }

  private getBpm(): number {
    let baseBpm = 110;
    if (this.currentWorld === 1) baseBpm = 95;  // Quiet Garden
    if (this.currentWorld === 2) baseBpm = 110; // Machinery
    if (this.currentWorld === 3) baseBpm = 120; // Inverted City
    if (this.currentWorld === 4) baseBpm = 85;  // Forgotten Place
    if (this.currentWorld === 5) baseBpm = 135; // Impossible

    if (this.currentLevel > 30) {
      baseBpm *= 1.25; // Accelerate the tension
    }

    // Dynamic difficulty music speed scaling (Round 6)
    baseBpm += (this.currentDifficulty - 1) * 3;

    return baseBpm;
  }

  private startScheduler() {
    if (this.timerId) return;
    this.nextNoteTime = this.ctx!.currentTime;
    const scheduleAheadTime = 0.15; // 150ms
    const lookahead = 40.0; // poll every 40ms

    const tick = () => {
      if (!this.ctx) return;
      this.updateVolumes();
      while (this.nextNoteTime < this.ctx.currentTime + scheduleAheadTime) {
        this.scheduleNote(this.beatCount, this.nextNoteTime);
        this.advanceNote();
      }
      this.timerId = setTimeout(tick, lookahead) as unknown as number;
    };
    tick();
  }

  private advanceNote() {
    const bpm = this.getBpm();
    const secondsPerBeat = 60.0 / bpm;
    this.nextNoteTime += secondsPerBeat * 0.5; // 8th notes
    this.beatCount = (this.beatCount + 1) % 16;
  }

  private scheduleNote(step: number, time: number) {
    if (!this.ctx) return;
    const isIntensityHigh = this.currentLevel > 30;

    // Difficulty-based percussion / glitch overlays (Round 6 phase variation)
    if (this.currentDifficulty >= 5) {
      if (this.currentWorld !== 2 && step % 4 === 2) {
        this.playNoiseSFX(time, 0.02, 3800, 0.012); // subtle digital click hats
      }
      if (this.currentDifficulty >= 8 && step % 8 === 6) {
        const accentFreq = (this.currentWorld === 1 ? 220 : this.currentWorld === 3 ? 164.81 : 146.83) * 3.0;
        this.playMusicNote(accentFreq, time, 0.05, 'sine', 0.014); // high digital sine accent
      }
    }

    // Chords and progressions per world
    if (this.currentWorld === 1) {
      // Quiet Garden: peaceful A minor progression (Am, F, C, G)
      const chordIndex = Math.floor(step / 4);
      const chordRoots = [220.0, 174.61, 261.63, 196.0]; // A3, F3, C4, G3
      const root = chordRoots[chordIndex];

      // Pad chord (long soft notes) - escalates from soft sines to triangles
      if (step % 4 === 0) {
        const padType: OscillatorType = this.currentDifficulty >= 8 ? 'triangle' : 'sine';
        const padVol = this.currentDifficulty >= 8 ? 0.08 : 0.12;
        this.playMusicNote(root, time, 1.2, padType, padVol);
        this.playMusicNote(root * 1.5, time, 1.2, padType, padVol * 0.65); // fifth
        this.playMusicNote(root * 1.2, time, 1.2, padType, padVol * 0.5); // third (minor/major)
      }
      // Gentle arpeggio
      if (step % 2 === 0) {
        const arpPattern = [1.0, 1.2, 1.5, 2.0];
        const multiplier = arpPattern[step % 4];
        this.playMusicNote(root * multiplier, time, 0.25, 'triangle', 0.04);
      }
    } else if (this.currentWorld === 2) {
      // The Machinery: industrial rhythm, D Dorian (D, F, A, B)
      const root = 146.83; // D3
      // Bass synth - switches to sharper sawtooth on higher difficulty
      if (step % 2 === 0) {
        const bassPattern = [1.0, 1.0, 1.2, 1.5, 1.0, 1.35, 1.2, 0.75];
        const freq = root * bassPattern[step % 8];
        const bassType: OscillatorType = this.currentDifficulty >= 8 ? 'sawtooth' : 'square';
        const bassVol = bassType === 'sawtooth' ? 0.035 : 0.05;
        this.playMusicNote(freq, time, 0.2, bassType, bassVol);
      }
      // Metallic hi-hat tick (procedural noise)
      if (step % 2 === 1) {
        this.playNoiseSFX(time, 0.04, 3000, 0.02);
      }
    } else if (this.currentWorld === 3) {
      // The Inverted City: neon synthwave, E minor (Em, D, C, Bm)
      const roots = [164.81, 146.83, 130.81, 123.47]; // E3, D3, C3, B3
      const root = roots[Math.floor(step / 4)];

      // Upbeat driving bassline - escalates depth with difficulty
      const freq = root * (step % 2 === 0 ? 1 : 0.5);
      const bassType: OscillatorType = this.currentDifficulty >= 8 ? 'sawtooth' : (this.currentDifficulty >= 5 ? 'triangle' : 'sine');
      const bassVol = bassType === 'sawtooth' ? 0.045 : (bassType === 'triangle' ? 0.075 : 0.11);
      this.playMusicNote(freq, time, 0.18, bassType, bassVol);

      // Off-beat neon blips
      if (step % 4 === 2) {
        const blipType: OscillatorType = this.currentDifficulty >= 8 ? 'square' : 'triangle';
        this.playMusicNote(root * 3.0, time, 0.15, blipType, 0.035);
      }
    } else if (this.currentWorld === 4) {
      // The Forgotten Place: slow, sparse, hollow (D minor)
      // Play notes very rarely to create eerie silence
      const root = 146.83; // D3
      const oscType: OscillatorType = this.currentDifficulty >= 8 ? 'triangle' : 'sine';
      const oscVol = oscType === 'triangle' ? 0.075 : 0.1;
      if (step === 0 || step === 6 || step === 10) {
        this.playMusicNote(root, time, 0.8, oscType, oscVol);
      }
      if (step === 3 || step === 9) {
        this.playMusicNote(root * 1.5, time, 0.6, oscType, oscVol * 0.6);
      }
    } else if (this.currentWorld === 5) {
      // The Impossible: chaotic, dissonant tritone & detuned saw waves
      const baseFreq = 110.0; // A2
      const detune = isIntensityHigh ? 1.03 : 1.015;

      // Unstable beating drone
      if (step % 8 === 0) {
        this.playMusicNote(baseFreq, time, 1.8, 'sawtooth', 0.07);
        this.playMusicNote(baseFreq * detune, time, 1.8, 'sawtooth', 0.06);
        this.playMusicNote(baseFreq * 1.414, time, 1.8, 'sine', 0.05); // Tritone dissonance
      }

      // Chaotic high glitches
      if (step % 3 === 1) {
        const glitchFreq = baseFreq * 4 * (1 + 0.5 * Math.sin(step));
        this.playMusicNote(glitchFreq, time, 0.07, 'square', 0.02);
      }
    }

    // Additional intensity track when level > 30 (fast pulse)
    if (isIntensityHigh && step % 4 === 1) {
      const highFreq = 440 * (this.currentWorld === 5 ? 1.414 : 1.5);
      this.playMusicNote(highFreq, time, 0.08, 'sawtooth', 0.025);
    }
  }

  private playMusicNote(freq: number, startTime: number, duration: number, type: OscillatorType, gainVal: number) {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    gainNode.gain.setValueAtTime(0, startTime);
    gainNode.gain.linearRampToValueAtTime(gainVal, startTime + 0.05);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gainNode);
    gainNode.connect(this.musicGain);

    osc.start(startTime);
    osc.stop(startTime + duration);
  }

  // ── SOUND EFFECTS (SFX) ───────────────────────────────────

  private playSimpleSFX(freq: number, targetFreq: number, duration: number, type: OscillatorType, volume: number) {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (targetFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(targetFreq, now + duration);
    }

    gain.gain.setValueAtTime(volume, now);
    gain.gain.linearRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(now);
    osc.stop(now + duration);
  }

  private playJumpSFX() {
    this.playSimpleSFX(150, 450, 0.15, 'triangle', 0.22);
  }

  private playLandSFX() {
    this.playSimpleSFX(120, 50, 0.12, 'sine', 0.28);
  }

  private playPortalSFX() {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    // Rising arpeggio blips
    for (let i = 0; i < 6; i++) {
      const time = now + i * 0.06;
      const freq = 220 * Math.pow(1.5, i);
      this.playSFXNoteAtTime(freq, time, 0.1, 'sine', 0.2);
    }
  }

  private playQuestionOpenSFX() {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    
    // Heavier, dramatic, cluster doom sting (Round 5)
    this.playSimpleSFX(65, 45, 1.2, 'sawtooth', 0.35); // Deep rumble sweep
    this.playNoiseSFX(now, 0.4, 150, 0.2); // Frictional noise burst

    this.playSFXNoteAtTime(110, now, 1.1, 'sine', 0.25);
    this.playSFXNoteAtTime(154.5, now + 0.08, 1.1, 'sawtooth', 0.12); // Tritone clash
    this.playSFXNoteAtTime(220, now + 0.16, 1.1, 'sine', 0.2);
    this.playSFXNoteAtTime(329.6, now + 0.24, 1.1, 'triangle', 0.15);
  }

  private playSpeakSFX() {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    // A short, creepy digital murmur with slight variation
    const baseFreq = 70 + Math.random() * 40;
    const duration = 0.08 + Math.random() * 0.05;

    // Beating/vibrating tone - tuned softer and warmer for headphones
    this.playSFXNoteAtTime(baseFreq, now, duration, 'sine', 0.09);
    this.playSFXNoteAtTime(baseFreq * 1.07, now, duration, 'triangle', 0.06);

    // Occasional quick digital click tick
    if (Math.random() > 0.5) {
      this.playSFXNoteAtTime(baseFreq * 4.5 + Math.random() * 100, now, 0.015, 'sine', 0.01);
    }
  }

  private startQuestionHum() {
    if (!this.ctx || !this.sfxGain || this.humOsc) return;
    try {
      const now = this.ctx.currentTime;
      this.humOsc = this.ctx.createOscillator();
      this.humGain = this.ctx.createGain();
      this.humFilter = this.ctx.createBiquadFilter();

      this.humOsc.type = 'sawtooth';
      this.humOsc.frequency.setValueAtTime(55, now); // Low A hum

      this.humFilter.type = 'lowpass';
      this.humFilter.frequency.setValueAtTime(110, now); // Muffle high frequencies

      this.humOsc.connect(this.humFilter);
      this.humFilter.connect(this.humGain);
      this.humGain.connect(this.sfxGain);

      // Smooth fade-in to prevent sharp click
      this.humGain.gain.setValueAtTime(0, now);
      this.humGain.gain.linearRampToValueAtTime(0.35, now + 0.3);

      this.humOsc.start();
    } catch (e) {
      console.warn('[AudioSystem] Failed to start question hum:', e);
    }
  }

  private stopQuestionHum() {
    if (!this.ctx || !this.humOsc || !this.humGain) return;
    try {
      const now = this.ctx.currentTime;
      this.humGain.gain.cancelScheduledValues(now);
      this.humGain.gain.setValueAtTime(this.humGain.gain.value, now);
      this.humGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);

      const osc = this.humOsc;
      const gain = this.humGain;
      window.setTimeout(() => {
        try {
          osc.stop();
          osc.disconnect();
          gain.disconnect();
        } catch (e) {}
      }, 300);
    } catch (e) {}
    this.humOsc = null;
    this.humGain = null;
    this.humFilter = null;
  }

  private playGravityFlipSFX() {
    if (this.currentDifficulty >= 5) {
      this.playSimpleSFX(380, 70, 0.45, 'sawtooth', 0.22);
      this.playSimpleSFX(400, 100, 0.45, 'sine', 0.15);
      if (this.ctx) {
        this.playNoiseSFX(this.ctx.currentTime, 0.08, 600, 0.12);
      }
    } else {
      this.playSimpleSFX(380, 90, 0.35, 'sine', 0.3);
    }
  }

  private playTrapSting(type?: string) {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const diff = this.currentDifficulty;

    if (type === 'pop-out') {
      if (diff >= 7) {
        this.playSimpleSFX(1600, 300, 0.14, 'sawtooth', 0.28);
        this.playNoiseSFX(now, 0.08, 1200, 0.22);
      } else {
        this.playSimpleSFX(1200, 400, 0.1, 'triangle', 0.24);
      }
    } else if (type === 'crush-windup') {
      if (diff >= 7) {
        this.playSimpleSFX(70, 190, 0.45, 'square', 0.26);
      } else {
        this.playSimpleSFX(90, 140, 0.35, 'sine', 0.22);
      }
    } else if (type === 'laser-charge') {
      if (diff >= 7) {
        this.playSimpleSFX(500, 1500, 0.3, 'sawtooth', 0.14);
      } else {
        this.playSimpleSFX(600, 1100, 0.25, 'sine', 0.18);
      }
    } else if (type === 'projectile') {
      if (diff >= 7) {
        this.playSimpleSFX(400, 100, 0.18, 'triangle', 0.18);
        this.playNoiseSFX(now, 0.04, 1800, 0.08);
      } else {
        this.playSimpleSFX(450, 150, 0.14, 'sine', 0.18);
      }
    }
  }

  private playUiClickSFX() {
    this.playSimpleSFX(880, 880, 0.05, 'sine', 0.15);
  }

  private playSFXNoteAtTime(freq: number, startTime: number, duration: number, type: OscillatorType, gainVal: number) {
    if (!this.ctx || !this.sfxGain) return;
    const osc = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    gainNode.gain.setValueAtTime(gainVal, startTime);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gainNode);
    gainNode.connect(this.sfxGain);

    osc.start(startTime);
    osc.stop(startTime + duration);
  }

  private playNoiseSFX(startTime: number, duration: number, frequencyCutoff: number, gainVal: number) {
    if (!this.ctx || !this.sfxGain) return;
    try {
      const bufferSize = this.ctx.sampleRate * duration;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(frequencyCutoff, startTime);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(gainVal, startTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);

      noise.start(startTime);
      noise.stop(startTime + duration);
    } catch (e) {
      // Fallback to sine bleep if buffer fails
      this.playSFXNoteAtTime(frequencyCutoff, startTime, duration, 'sine', gainVal);
    }
  }

  private playDeathSFX(cause: string) {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    if (cause === 'spike') {
      // Sharp high hiss sizzle
      this.playNoiseSFX(now, 0.28, 2500, 0.4);
    } else if (cause === 'void') {
      // Long falling deep rumble
      this.playSimpleSFX(180, 35, 0.6, 'sawtooth', 0.35);
    } else if (cause === 'crush') {
      // Heavy metal clank/thud
      this.playSimpleSFX(90, 20, 0.25, 'square', 0.45);
      this.playNoiseSFX(now, 0.2, 500, 0.25);
    } else {
      // Unknown general explosion
      this.playSimpleSFX(300, 80, 0.3, 'triangle', 0.3);
    }
  }
}

// Instantiate and export singleton
export const audioSystem = new AudioSystem();
