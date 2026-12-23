/* 電子ピアノの鍵盤で答える（Web MIDI API）
 *
 * USB でつないだ電子ピアノの鍵盤を押すと、その音（MIDI 番号）が届く。
 * 「オクターブまで正確に」なら出題の音そのものの鍵盤、そうでなければ同じ音名のどの鍵盤でも正解。
 * Web MIDI は PC・Android の Chrome / Edge で使える（iPhone・iPad のブラウザは非対応）。
 * 判定の部分は test/midi.test.mjs で検証。
 */
<<<<<<< HEAD
import { midiOf } from './theory.js?v=202612231009';
=======
import { midiOf } from './theory.js?v=202612231009';
>>>>>>> origin/main

const PC_TO_LETTER = { 0: 0, 2: 1, 4: 2, 5: 3, 7: 4, 9: 5, 11: 6 };

/* MIDI メッセージ → { type: 'on' | 'off', note, vel } または null */
export function parseMidiMessage(data) {
  if (!data || data.length < 3) return null;
  const st = data[0] & 0xf0, note = data[1], vel = data[2];
  if (st === 0x90 && vel > 0) return { type: 'on', note, vel };
  if (st === 0x80 || (st === 0x90 && vel === 0)) return { type: 'off', note, vel };
  return null;
}

/* 押した鍵盤の音名（白鍵なら 0=ド … 6=シ、黒鍵なら null） */
export function letterOfMidi(m) {
  const l = PC_TO_LETTER[((m % 12) + 12) % 12];
  return l === undefined ? null : l;
}

export function octaveOfMidi(m) {
  return Math.floor(m / 12) - 1;
}

/* 判定。strict: オクターブまで一致が必要。そうでなければ同じ鍵盤の音名（ピッチクラス）なら正解
 * （ミ♯ = ファの鍵盤、のような異名同音も、同じ鍵盤を押せば正解） */
export function judgeKey(pressed, target, strict = true) {
  const t = midiOf(target);
  const exact = pressed === t;
  const samePc = (((pressed - t) % 12) + 12) % 12 === 0;
  return {
    letter: letterOfMidi(pressed),
    pc: ((pressed % 12) + 12) % 12,
    ok: strict ? exact : samePc,
    exact,
    octaveOff: samePc && !exact,   // 鍵盤の音名は合っているがオクターブがちがう
  };
}

export function midiSupported() {
  return typeof navigator !== 'undefined' && typeof navigator.requestMIDIAccess === 'function';
}

export class MidiInput {
  constructor() {
    this.access = null;
    this.onNote = null;        // (midi, vel) => void
    this.onDevices = null;     // (names[]) => void
  }

  async start() {
    if (!midiSupported()) throw new Error('このブラウザは電子ピアノ（MIDI）の接続に対応していません。PC か Android の Chrome で開いてください');
    if (!this.access) {
      try {
        this.access = await navigator.requestMIDIAccess({ sysex: false });
      } catch (e) {
        throw new Error('電子ピアノへのアクセスが許可されませんでした。アドレスバーの鍵マークから「MIDI デバイス」を許可してください');
      }
      this.access.onstatechange = () => this.bind();
    }
    this.bind();
    return this.devices();
  }

  devices() {
    if (!this.access) return [];
    return [...this.access.inputs.values()].filter(i => i.state !== 'disconnected').map(i => i.name || '電子ピアノ');
  }

  bind() {
    if (!this.access) return;
    for (const input of this.access.inputs.values()) {
      input.onmidimessage = ev => {
        const m = parseMidiMessage(ev.data);
        if (m && m.type === 'on' && this.onNote) this.onNote(m.note, m.vel);
      };
    }
    if (this.onDevices) this.onDevices(this.devices());
  }
}
