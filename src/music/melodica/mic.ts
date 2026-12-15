// The microphone, for players with a real melodica. Opt-in only: nothing asks for the microphone
// until the player switches it on, the game is fully playable without it, and no audio is
// recorded or kept: the AudioWorklet reads pitch and drops each frame. Turning it off stops the
// microphone track at once (the browser's recording light goes out).
import workletUrl from './mic-worklet.ts?worker&url';
import { Calibration, NoteTracker, type NoteEvent, type PitchFrame } from './pitch';

export type MicState = 'off' | 'asking' | 'denied' | 'unsupported' | 'calibrating-quiet' | 'calibrating-note' | 'listening';

export class MelodicaMic {
  state: MicState = 'off';
  tracker = new NoteTracker();
  private stream: MediaStream | null = null;
  private node: AudioWorkletNode | null = null;
  private src: MediaStreamAudioSourceNode | null = null;
  private cal: Calibration | null = null;
  private calTimer: ReturnType<typeof setTimeout> | null = null;
  private t0 = 0;
  /** the latest reading (for the tuner needle) */
  last: PitchFrame = { f0: 0, clarity: 0, rms: 0 };
  onNote: (e: NoteEvent) => void = () => undefined;
  onState: (s: MicState) => void = () => undefined;

  static supported(): boolean {
    const md = (globalThis as { navigator?: Navigator }).navigator?.mediaDevices;
    return !!md && typeof md.getUserMedia === 'function' && typeof AudioWorkletNode !== 'undefined';
  }

  private set(s: MicState): void {
    this.state = s;
    this.onState(s);
  }

  /** Ask for the microphone and start listening (with a fresh calibration if `calibrate`). */
  async start(ctx: AudioContext, calibrate: boolean): Promise<boolean> {
    if (!MelodicaMic.supported()) {
      this.set('unsupported');
      return false;
    }
    this.set('asking');
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        // the melodica as it is: no voice processing that would bend or gate the tone
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 },
      });
    } catch {
      this.set('denied');
      return false;
    }
    try {
      await ctx.audioWorklet.addModule(workletUrl);
      this.src = ctx.createMediaStreamSource(this.stream);
      this.node = new AudioWorkletNode(ctx, 'melodica-ear', { numberOfInputs: 1, numberOfOutputs: 0 });
      this.src.connect(this.node);
    } catch {
      this.stop();
      this.set('unsupported');
      return false;
    }
    this.t0 = ctx.currentTime;
    this.node.port.onmessage = (e: MessageEvent<PitchFrame>) => this.frame(e.data, ctx.currentTime - this.t0);
    if (calibrate) this.calibrate();
    else this.set('listening');
    return true;
  }

  /** 1.5 s of quiet to hear the room, then one held note to hear the instrument's tuning. */
  calibrate(): void {
    this.cal = new Calibration();
    this.set('calibrating-quiet');
    if (this.calTimer) clearTimeout(this.calTimer);
    this.calTimer = setTimeout(() => this.set('calibrating-note'), 1500);
  }

  /** Skip the reference note (keep the room level, assume the instrument is in tune). */
  finishCalibration(): void {
    if (!this.cal) return;
    const r = this.cal.result();
    this.tracker.opts.gate = r.gate;
    this.tracker.opts.tuning = this.cal.heardReference ? r.tuning : 0;
    this.cal = null;
    this.set('listening');
  }

  private frame(fr: PitchFrame, at: number): void {
    this.last = fr;
    if (this.state === 'calibrating-quiet') {
      this.cal?.addSilence(fr);
      return;
    }
    if (this.state === 'calibrating-note') {
      this.cal?.addReference(fr);
      if (this.cal?.heardReference) this.finishCalibration();
      return;
    }
    if (this.state !== 'listening') return;
    for (const e of this.tracker.feed(fr, at)) this.onNote(e);
  }

  stop(): void {
    if (this.calTimer) clearTimeout(this.calTimer);
    try {
      this.src?.disconnect();
      this.node?.disconnect();
    } catch {
      /* ignore */
    }
    for (const t of this.stream?.getTracks() ?? []) t.stop();
    this.stream = null;
    this.node = null;
    this.src = null;
    this.tracker = new NoteTracker({ gate: this.tracker.opts.gate, tuning: this.tracker.opts.tuning });
    if (this.state !== 'denied' && this.state !== 'unsupported') this.set('off');
  }
}
