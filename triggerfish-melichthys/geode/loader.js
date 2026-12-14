// Copyright 2026 Andrew Condon. MIT licence (see LICENSE).
//
// The main-thread side: load a firmware into an AudioWorkletNode and play it.
// Consumers import geode.js, which imports this at the distribution's current
// version (loader.js?v=<version>); this passes the same version to everything
// it loads, so a new build is never served from a stale cache.
//
//   const ctx = new AudioContext({ sampleRate: 48000 });
//   const obsidian = await loadFirmware(ctx, 'obsidian');
//   obsidian.node.connect(ctx.destination);
//   obsidian.set('note', 60, ctx.currentTime + 0.1);
//   obsidian.trigger(ctx.currentTime + 0.1);

const base = new URL('.', import.meta.url);
export const version = new URL(import.meta.url).searchParams.get('v') ?? '';
const v = version ? `?v=${version}` : '';
export const { firmwares } = await import(new URL(`firmwares.js${v}`, base));
const modules = new Map();
const worklets = new WeakSet();

async function compiled(name) {
  if (!modules.has(name)) {
    modules.set(name, WebAssembly.compileStreaming(fetch(new URL(`wasm/${name}.wasm${v}`, base))));
  }
  return modules.get(name);
}

export async function loadFirmware(ctx, name) {
  const firmware = firmwares[name];
  if (!firmware) throw new Error(`no firmware named ${name}`);
  if (!worklets.has(ctx)) {
    await ctx.audioWorklet.addModule(new URL(`geode-worklet.js${v}`, base));
    worklets.add(ctx);
  }
  const module = await compiled(name);
  const node = new AudioWorkletNode(ctx, 'geode', {
    // IN is mono: a stereo source is mixed down ((L + R) / 2) by Web Audio.
    numberOfInputs: 1,
    channelCount: 1,
    channelCountMode: 'explicit',
    channelInterpretation: 'speakers',
    // Most firmwares have one stereo output; a kit has several (`outputs`).
    numberOfOutputs: firmware.outputs ?? 1,
    outputChannelCount: Array(firmware.outputs ?? 1).fill(2),
    processorOptions: { module, mono: firmware.mono },
  });
  const initial = await new Promise(resolve => {
    node.port.onmessage = ({ data }) => data.type === 'ready' && resolve(data.params);
  });
  const values = firmware.params.map((p, i) => initial[i]);
  const index = name => {
    const i = firmware.index[name];
    if (i === undefined) throw new Error(`${firmware.title} has no param ${name}`);
    return i;
  };
  return {
    name,
    firmware,
    node,
    // The value last sent, by param name (what the panel should show).
    get: name => values[index(name)],
    set(name, value, at) {
      const i = index(name);
      values[i] = value;
      node.port.postMessage({ type: 'param', index: i, value, at });
    },
    trigger(at) {
      node.port.postMessage({ type: 'trigger', at });
    },
    // A struck note (MIDI number, fractional is fine) and its trigger, at
    // once: it decays by itself, and velocity in [0, 1] scales it. On a module
    // firmware the note then holds, as a sequencer's V/oct would; on a poly
    // variant it takes a voice.
    note(note, velocity, at) {
      node.port.postMessage({ type: 'note', note, velocity, at });
    },
    // A kit's pad n (from 1), struck by its key: the same as note(key).
    strike(pad, velocity, at) {
      node.port.postMessage({ type: 'note', note: values[index(`pad${pad}.key`)], velocity, at });
    },
    // A held note, a keyboard's: on Plaits, gate times velocity into LEVEL,
    // so it sounds until noteOff and then dies away at DECAY's rate. On
    // Rings, noteOn strums and noteOff does nothing.
    noteOn(note, velocity, at) {
      node.port.postMessage({ type: 'noteOn', note, velocity, at });
    },
    noteOff(note, at) {
      node.port.postMessage({ type: 'noteOff', note, at });
    },
    // The same three, addressed to part n (from 1) of an instrument that has
    // parts (obsidian-parts: `parts` in its firmwares.js entry).
    notePart(part, note, velocity, at) {
      node.port.postMessage({ type: 'note', part: part - 1, note, velocity, at });
    },
    noteOnPart(part, note, velocity, at) {
      node.port.postMessage({ type: 'noteOn', part: part - 1, note, velocity, at });
    },
    noteOffPart(part, note, at) {
      node.port.postMessage({ type: 'noteOff', part: part - 1, note, at });
    },
    // A cable from this instrument's output to another's IN. The receiver
    // also hears that its IN is patched (its in_patched param), as the
    // module's jack detection would.
    patch(to) {
      node.connect(to.node);
      if (to.firmware.index.in_patched !== undefined) to.set('in_patched', 1);
    },
    unpatch(to) {
      node.disconnect(to.node);
      if (to.firmware.index.in_patched !== undefined) to.set('in_patched', 0);
    },
  };
}
