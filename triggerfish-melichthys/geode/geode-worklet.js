// Copyright 2026 Andrew Condon. MIT licence (see LICENSE).
//
// One AudioWorkletProcessor for every Geode firmware: it instantiates the
// compiled module it is handed and speaks the C ABI in wrappers/host.h.
//
// Messages (port.postMessage), each optionally with `at`, an AudioContext
// time in seconds; without it, as soon as possible:
//   { type: 'param', index, value, at }
//   { type: 'trigger', at }
//   { type: 'note', note, velocity, at }      struck; velocity in [0, 1]
//   { type: 'noteOn', note, velocity, at }    held, until
//   { type: 'noteOff', note, at }
// A note, noteOn or noteOff with `part` (from 0) is addressed to that part of
// an instrument that has parts (obsidian-parts); any other ignores it.
// A trigger or note lands on its own frame (to within one firmware block); a
// param change lands at the start of the 128-frame quantum it falls in.

class GeodeProcessor extends AudioWorkletProcessor {
  constructor(options) {
    super();
    const { module, mono } = options.processorOptions;
    const x = new WebAssembly.Instance(module, {}).exports;
    x._initialize();
    x.geode_init(sampleRate);
    this.x = x;
    this.mono = mono;
    const buffer = x.memory.buffer;  // Fixed size: memory never grows.
    // A stereo pair per output, output k at k * 128 (wrappers/host.h).
    this.outputs = x.geode_num_outputs();
    this.params = new Float32Array(buffer, x.geode_params(), x.geode_num_params());
    this.input = new Float32Array(buffer, x.geode_input(), 128);
    this.left = new Float32Array(buffer, x.geode_out_left(), 128 * this.outputs);
    this.right = new Float32Array(buffer, x.geode_out_right(), 128 * this.outputs);
    this.queue = [];
    this.port.onmessage = ({ data }) => {
      for (const event of Array.isArray(data) ? data : [data]) {
        const frame = event.at === undefined ? 0 : Math.round(event.at * sampleRate);
        this.queue.push({ ...event, frame });
      }
      this.queue.sort((a, b) => a.frame - b.frame);
    };
    this.port.postMessage({ type: 'ready', params: Array.from(this.params) });
  }

  process(inputs, outputs) {
    const frames = outputs[0][0].length;
    const end = currentFrame + frames;
    while (this.queue.length && this.queue[0].frame < end) {
      const event = this.queue.shift();
      if (event.type === 'param') {
        this.params[event.index] = event.value;
      } else if (event.type === 'trigger') {
        this.x.geode_trigger(Math.max(0, event.frame - currentFrame));
      } else if (event.type === 'note' || event.type === 'noteOn' || event.type === 'noteOff') {
        const offset = Math.max(0, event.frame - currentFrame);
        const velocity = event.velocity ?? -1;
        const x = this.x;
        if (event.part === undefined) {
          if (event.type === 'note') x.geode_note(offset, event.note, velocity);
          else if (event.type === 'noteOn') x.geode_note_on(offset, event.note, velocity);
          else x.geode_note_off(offset, event.note);
        } else {
          if (event.type === 'note') x.geode_part_note(offset, event.part, event.note, velocity);
          else if (event.type === 'noteOn') x.geode_part_note_on(offset, event.part, event.note, velocity);
          else x.geode_part_note_off(offset, event.part, event.note);
        }
      }
    }
    const input = inputs[0];
    if (input && input.length) {
      this.input.set(input[0]);
    } else {
      this.input.fill(0);
    }
    this.x.geode_render(frames);
    for (let k = 0; k < Math.min(outputs.length, this.outputs); ++k) {
      const out = outputs[k], at = k * 128;
      out[0].set(this.left.subarray(at, at + frames));
      if (out.length > 1) {
        out[1].set((this.mono ? this.left : this.right).subarray(at, at + frames));
      }
    }
    return true;
  }
}

registerProcessor('geode', GeodeProcessor);
