/**
 * NeonAudioSynth — Procedural Web Audio SFX + dynamic music layers.
 * Strictly vanilla JS, attaches to an existing AudioContext from NeonEscape.
 */
class NeonAudioSynth {
    constructor(gameRef) {
        this.game = gameRef;
        this.dynamicMode = 'none'; // 'none' | 'overdrive' | 'boss' | 'singularity' | 'apexBoss'
        this.sequencerId = null;
        this.stepIndex = 0;
        this.nextNoteTime = 0;
        this.paused = false;
        this.volume = 0.4;
        this.masterGain = null;
        this.lastWallSlideSound = 0;
    }

    get ctx() {
        return this.game ? this.game.audioCtx : null;
    }

    EnsureMasterGain() {
        if (!this.ctx) return null;
        if (!this.masterGain) {
            this.masterGain = this.ctx.createGain();
            this.masterGain.gain.value = this.GetEffectiveLayerGain();
            this.masterGain.connect(this.ctx.destination);
        }
        return this.masterGain;
    }

    GetEffectiveLayerGain() {
        if (!this.game || this.game.muted || this.paused) return 0;
        if (this.dynamicMode === 'apexBoss') return Math.max(0.06, this.volume * 0.52);
        if (this.dynamicMode === 'boss') return Math.max(0.05, this.volume * 0.48);
        if (this.dynamicMode === 'singularity') return Math.max(0.035, this.volume * 0.32);
        if (this.dynamicMode === 'overdrive') return Math.max(0.03, this.volume * 0.28);
        return 0;
    }

    SetVolume(vol) {
        this.volume = Math.max(0, Math.min(1, Number(vol) || 0));
        if (this.masterGain && this.ctx) {
            this.masterGain.gain.setTargetAtTime(this.GetEffectiveLayerGain(), this.ctx.currentTime, 0.03);
        }
    }

    SetPaused(paused) {
        this.paused = Boolean(paused);
        if (this.masterGain && this.ctx) {
            this.masterGain.gain.setTargetAtTime(this.GetEffectiveLayerGain(), this.ctx.currentTime, 0.03);
        }
    }

    SyncMute() {
        if (this.masterGain && this.ctx) {
            this.masterGain.gain.setTargetAtTime(this.GetEffectiveLayerGain(), this.ctx.currentTime, 0.03);
        }
    }

    StartDynamicLayer(mode) {
        const nextMode = mode || 'none';
        if (nextMode === 'none') {
            this.StopDynamicLayer();
            return;
        }
        if (this.dynamicMode === nextMode && this.sequencerId !== null) {
            this.SyncMute();
            return;
        }
        this.StopDynamicLayer();
        this.dynamicMode = nextMode;
        if (!this.ctx) return;
        if (this.ctx.state === 'suspended') {
            this.ctx.resume().catch(() => {});
        }
        this.EnsureMasterGain();
        this.masterGain.gain.setTargetAtTime(this.GetEffectiveLayerGain(), this.ctx.currentTime, 0.06);

        this.stepIndex = 0;
        this.nextNoteTime = this.ctx.currentTime + 0.04;
        const stepMs = nextMode === 'apexBoss' ? 93 : (nextMode === 'boss' ? 98 : (nextMode === 'singularity' ? 104 : 108));
        this.sequencerId = window.setInterval(() => this.TickSequencer(stepMs / 1000), 50);
    }

    StopDynamicLayer() {
        if (this.sequencerId !== null) {
            window.clearInterval(this.sequencerId);
            this.sequencerId = null;
        }
        this.dynamicMode = 'none';
        if (this.masterGain && this.ctx) {
            this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.04);
        }
    }

    TickSequencer(stepSec) {
        if (!this.ctx || this.paused || this.game.muted || this.dynamicMode === 'none') {
            if (this.ctx) this.nextNoteTime = this.ctx.currentTime + 0.05;
            return;
        }
        if (this.ctx.state === 'suspended') return;

        // Schedule up to 120ms ahead for tight timing
        const horizon = this.ctx.currentTime + 0.12;
        if (this.nextNoteTime < this.ctx.currentTime - 0.15) {
            this.nextNoteTime = this.ctx.currentTime + 0.02;
        }
        while (this.nextNoteTime < horizon) {
            this.ScheduleStep(this.stepIndex, this.nextNoteTime, stepSec);
            this.nextNoteTime += stepSec;
            this.stepIndex = (this.stepIndex + 1) % 32;
        }
    }

    ScheduleStep(step, time, stepSec) {
        const dest = this.EnsureMasterGain();
        if (!dest) return;

        const playNode = (freq, endFreq, dur, wave, vol, filterFreq = 0) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = wave;
            osc.frequency.setValueAtTime(freq, time);
            if (endFreq !== freq) {
                osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), time + dur);
            }
            gain.gain.setValueAtTime(Math.max(0.0001, vol), time);
            gain.gain.exponentialRampToValueAtTime(0.0008, time + dur);

            if (filterFreq > 0) {
                const filter = this.ctx.createBiquadFilter();
                filter.type = 'lowpass';
                filter.frequency.setValueAtTime(filterFreq, time);
                osc.connect(filter);
                filter.connect(gain);
            } else {
                osc.connect(gain);
            }
            gain.connect(dest);
            osc.start(time);
            osc.stop(time + dur + 0.01);
        };

        if (this.dynamicMode === 'overdrive') {
            // Driving Stage 2 sub-bass pulse + airy synthwave arp
            const bassNotes = [55, 55, 55, 55, 55, 55, 55, 55, 43.65, 43.65, 43.65, 43.65, 49, 49, 49, 49];
            if (step % 2 === 0) {
                const f = bassNotes[Math.floor(step / 2) % bassNotes.length];
                playNode(f, f * 0.98, stepSec * 1.6, 'sawtooth', 0.22, 280);
            }
            if (step % 4 === 0) {
                playNode(110, 42, 0.09, 'sine', 0.28, 0);
            }
            const arp = [220, 261.63, 329.63, 392, 329.63, 261.63, 293.66, 349.23];
            if (step % 2 === 1) {
                const af = arp[(Math.floor(step / 2) + (step >= 16 ? 2 : 0)) % arp.length];
                playNode(af, af, stepSec * 0.85, 'triangle', 0.09, 1400);
            }
        } else if (this.dynamicMode === 'boss') {
            // Aggressive 152 BPM minor-key boss drive + alarm stabs
            const bossBass = [
                65.41, 65.41, 130.81, 65.41, 65.41, 65.41, 123.47, 65.41,
                58.27, 58.27, 116.54, 58.27, 55, 55, 110, 58.27
            ];
            const bf = bossBass[step % 16];
            playNode(bf, bf * 0.96, stepSec * 0.9, 'sawtooth', 0.34, 480);

            if (step % 4 === 0) {
                // Punchy kick
                playNode(135, 38, 0.11, 'sine', 0.55, 0);
            }
            if (step % 8 === 4) {
                // Crisp synth snare burst
                playNode(260, 90, 0.07, 'square', 0.16, 1200);
            }
            if (step === 0 || step === 16 || step === 22) {
                // Urgent brassy alarm stab
                playNode(261.63, 246.94, stepSec * 2.2, 'sawtooth', 0.14, 1500);
                playNode(311.13, 293.66, stepSec * 2.2, 'sawtooth', 0.12, 1500);
            }
            const lead = [523.25, 0, 622.25, 587.33, 523.25, 0, 466.16, 493.88];
            const lf = lead[step % 8];
            if (lf > 0 && step >= 16) {
                playNode(lf, lf, stepSec * 0.75, 'square', 0.08, 1900);
            }
        } else if (this.dynamicMode === 'singularity') {
            // 144 BPM deep violet pulse + shimmering high-pass arp
            const sBass = [49, 49, 55, 55, 65.41, 65.41, 61.74, 55];
            if (step % 2 === 0) {
                const f = sBass[Math.floor(step / 4) % sBass.length];
                playNode(f, f * 0.99, stepSec * 1.5, 'sawtooth', 0.26, 360);
            }
            if (step % 4 === 0) {
                playNode(122, 40, 0.1, 'sine', 0.34, 0);
            }
            const sArp = [293.66, 349.23, 440, 523.25, 587.33, 523.25, 440, 349.23];
            if (step % 2 === 1) {
                const af = sArp[(Math.floor(step / 2) + (step >= 16 ? 3 : 0)) % sArp.length];
                playNode(af, af, stepSec * 0.8, 'triangle', 0.1, 1750);
            }
        } else if (this.dynamicMode === 'apexBoss') {
            // 160 BPM relentless double-kick + aggressive minor bass & stabs
            const aBass = [
                55, 55, 110, 55, 65.41, 55, 123.47, 55,
                58.27, 58.27, 116.54, 58.27, 49, 55, 98, 61.74
            ];
            const bf = aBass[step % 16];
            playNode(bf, bf * 0.96, stepSec * 0.85, 'sawtooth', 0.38, 620);

            // Double-kick accents
            if (step % 4 === 0 || step === 14 || step === 30) {
                playNode(150, 36, 0.1, 'sine', 0.58, 0);
            }
            if (step % 8 === 4) {
                playNode(290, 95, 0.065, 'square', 0.2, 1450);
            }
            if (step === 0 || step === 12 || step === 16 || step === 26) {
                playNode(329.63, 311.13, stepSec * 1.9, 'sawtooth', 0.16, 1850);
                playNode(392.0, 369.99, stepSec * 1.9, 'sawtooth', 0.13, 1850);
            }
            const aLead = [587.33, 659.25, 0, 783.99, 739.99, 0, 659.25, 587.33];
            const lf = aLead[step % 8];
            if (lf > 0 && step >= 12) {
                playNode(lf, lf, stepSec * 0.7, 'square', 0.095, 2200);
            }
        }
    }

    Play(type, extra = {}) {
        if (!this.game || this.game.muted || !this.ctx) return;
        if (this.ctx.state === 'suspended') {
            this.ctx.resume().catch(() => {});
        }

        const now = this.ctx.currentTime;
        const playTone = (freqStart, freqEnd, dur, wave, vol, delay = 0) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = wave;
            osc.frequency.setValueAtTime(Math.max(25, freqStart), now + delay);
            osc.frequency.exponentialRampToValueAtTime(Math.max(25, freqEnd), now + delay + dur);
            gain.gain.setValueAtTime(Math.max(0.0001, vol), now + delay);
            gain.gain.exponentialRampToValueAtTime(0.001, now + delay + dur);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now + delay);
            osc.stop(now + delay + dur + 0.01);
        };

        const combo = Number(extra.combo) || 1;
        const comboPitch = 1.0 + Math.min(0.45, Math.max(0, combo - 1) * 0.08);

        switch (type) {
            case 'shard': {
                const pitchBoost = Math.min(8, this.game.shardStreak || 0) * 45;
                playTone(620 + pitchBoost, 960 + pitchBoost, 0.09, 'triangle', 0.16);
                break;
            }
            case 'bounce':
                playTone(190, 680, 0.18, 'sawtooth', 0.14);
                break;
            case 'dash':
                playTone(540, 180, 0.11, 'sawtooth', 0.13);
                break;
            case 'dashStrike':
                playTone(880 * comboPitch, 220 * comboPitch, 0.14, 'sawtooth', 0.16, 0);
                playTone(1320 * comboPitch, 660 * comboPitch, 0.11, 'triangle', 0.12, 0.02);
                break;
            case 'phase':
                playTone(960, 1440, 0.09, 'sine', 0.12);
                break;
            case 'slamWindup':
                playTone(720, 420, 0.06, 'triangle', 0.1);
                break;
            case 'slamImpact':
                playTone(140, 36, 0.26, 'sawtooth', 0.2, 0);
                playTone(95, 32, 0.28, 'triangle', 0.22, 0);
                break;
            case 'land':
                playTone(110, 45, 0.06, 'triangle', 0.08);
                break;
            case 'wallJump':
                playTone(280, 580, 0.09, 'triangle', 0.13);
                break;
            case 'wallSlide':
                if (now - this.lastWallSlideSound >= 0.12) {
                    this.lastWallSlideSound = now;
                    playTone(180, 140, 0.03, 'sawtooth', 0.035);
                }
                break;
            case 'shieldHit':
                playTone(520, 120, 0.22, 'sawtooth', 0.18, 0);
                playTone(980, 340, 0.16, 'square', 0.12, 0.02);
                break;
            case 'shieldRestore':
                playTone(440, 660, 0.1, 'triangle', 0.15, 0);
                playTone(660, 880, 0.14, 'triangle', 0.16, 0.08);
                break;
            case 'speedPad':
                playTone(220, 920, 0.2, 'sawtooth', 0.14);
                break;
            case 'switchHit':
                playTone(523.25, 523.25, 0.09, 'triangle', 0.16, 0);
                playTone(783.99, 783.99, 0.14, 'triangle', 0.18, 0.07);
                break;
            case 'overclock':
                playTone(640, 180, 0.28, 'sine', 0.18, 0);
                playTone(480, 140, 0.24, 'triangle', 0.12, 0.04);
                break;
            case 'droneFire':
                playTone(680, 210, 0.13, 'square', 0.08);
                break;
            case 'turretZap':
                playTone(880, 160, 0.22, 'sawtooth', 0.09);
                break;
            case 'chargerAlert':
                playTone(420, 660, 0.09, 'square', 0.09, 0);
                playTone(660, 880, 0.1, 'square', 0.09, 0.09);
                break;
            case 'crumble':
                playTone(160, 58, 0.22, 'sawtooth', 0.14);
                break;
            case 'checkpoint':
                playTone(440, 440, 0.14, 'triangle', 0.18, 0);
                playTone(659, 659, 0.18, 'triangle', 0.18, 0.09);
                playTone(880, 880, 0.28, 'triangle', 0.18, 0.18);
                break;
            case 'bossWarn':
                playTone(440, 620, 0.18, 'sawtooth', 0.14, 0);
                playTone(440, 620, 0.18, 'sawtooth', 0.14, 0.24);
                break;
            case 'apexCharge':
                playTone(260, 820, 0.22, 'sawtooth', 0.16, 0);
                playTone(390, 980, 0.2, 'triangle', 0.11, 0.02);
                break;
            case 'meteorDrop':
                playTone(920, 180, 0.26, 'sawtooth', 0.14, 0);
                break;
            case 'bossHit':
                playTone(260, 90, 0.16, 'sawtooth', 0.18, 0);
                playTone(520, 180, 0.08, 'square', 0.1, 0);
                break;
            case 'bossDefeat':
                playTone(300, 60, 0.35, 'sawtooth', 0.2, 0);
                playTone(240, 48, 0.42, 'sawtooth', 0.2, 0.2);
                playTone(523.25, 523.25, 0.14, 'triangle', 0.16, 0.55);
                playTone(659.25, 659.25, 0.14, 'triangle', 0.16, 0.68);
                playTone(783.99, 783.99, 0.14, 'triangle', 0.16, 0.81);
                playTone(1046.5, 1046.5, 0.4, 'triangle', 0.2, 0.94);
                break;
            case 'winFanfare':
                playTone(523, 523, 0.14, 'triangle', 0.18, 0);
                playTone(659, 659, 0.14, 'triangle', 0.18, 0.12);
                playTone(784, 784, 0.14, 'triangle', 0.18, 0.24);
                playTone(1046, 1046, 0.36, 'triangle', 0.2, 0.36);
                break;
            case 'death':
                playTone(320, 75, 0.34, 'sawtooth', 0.18);
                break;
            default:
                break;
        }
    }
}
