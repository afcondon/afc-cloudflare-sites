// Copyright 2026 Andrew Condon. MIT licence (see LICENSE).
//
// Each firmware's panel, as the browser sees it: the params in the order of
// the wrapper's enum (wrappers/<name>.cc), with their ranges. A param's index
// is its position here. `panel: false` params exist but are not drawn.

const knob = (name, label, extra = {}) => ({ name, label, kind: 'knob', min: 0, max: 1, step: 0.001, ...extra });
const choice = (name, label, options, extra = {}) => ({ name, label, kind: 'choice', options, ...extra });
const toggle = (name, label, extra = {}) => ({ name, label, kind: 'toggle', ...extra });
const hidden = (name) => ({ name, kind: 'knob', min: 0, max: 1, panel: false });

export const firmwares = {
  obsidian: {
    title: 'Obsidian',
    module: 'Plaits',
    summary: 'A 4-operator FM instrument: 8 algorithms, 8 evolving voices, 8 FM percussion voices.',
    mono: true,
    params: [
      choice('bank', 'Bank', ['green · algorithms', 'red · voices', 'orange · percussion', 'yellow · voices']),
      choice('slot', 'Slot', ['1', '2', '3', '4', '5', '6', '7', '8']),
      knob('note', 'Note', { min: 24, max: 96, step: 1 }),
      knob('harmonics', 'Harmonics'),
      knob('timbre', 'Timbre'),
      knob('morph', 'Morph'),
      knob('decay', 'Decay'),
      knob('waveform', 'Waveform'),
      knob('level', 'Level'),
      toggle('level_patched', 'Level patched'),
      toggle('trigger_patched', 'Trigger patched'),
      hidden('timbre_attenuverter'),
      hidden('morph_attenuverter'),
      knob('detune', 'Detune'),
      knob('fold', 'Fold'),
      hidden('waveform_target'),
      hidden('red_feedback'),
      hidden('red_lfo_rate'),
      hidden('orange_feedback'),
      hidden('yellow_feedback'),
      hidden('yellow_lfo_rate'),
      hidden('harmonics_cv'),
      hidden('timbre_cv'),
      hidden('morph_cv'),
      hidden('cv_patched'),
      choice('bank_b', 'Tween to · bank', ['none', 'green · algorithms', 'red · voices', 'orange · percussion', 'yellow · voices']),
      choice('slot_b', 'Tween to · slot', ['1', '2', '3', '4', '5', '6', '7', '8']),
      knob('tween', 'Tween'),
    ],
  },
  mica: {
    title: 'Mica',
    module: 'Plaits',
    summary: "A chord machine on Joe McMullen's scale-relative table, in every mode of the major and minor scales, plus rooted jazz chords.",
    mono: true,
    params: [
      choice('slot', 'Mode', ['Ionian', 'Dorian', 'Phrygian', 'Lydian', 'Mixolydian', 'Aeolian', 'Locrian',
        'Harmonic minor', 'Locrian ♮6', 'Ionian ♯5', 'Dorian ♯4', 'Phrygian dominant', 'Lydian ♯2', 'Ultralocrian',
        'Melodic minor', 'Dorian ♭2', 'Lydian augmented', 'Lydian dominant', 'Mixolydian ♭6', 'Locrian ♮2', 'Altered',
        'Jazz chords']),
      knob('note', 'Key', { min: 36, max: 72, step: 1 }),
      knob('harmonics', 'Harmonics · chord'),
      knob('timbre', 'Timbre · voicing'),
      knob('morph', 'Morph · sound'),
      knob('decay', 'Decay'),
      knob('lpg_colour', 'LPG colour'),
      knob('fine_tune', 'Fine tune', { min: -1, max: 1 }),
      toggle('walk', 'V/oct walks the table'),
      toggle('chord_slide', 'Chord slides'),
      knob('voct', 'V/oct', { min: -12, max: 12, step: 1 }),
      knob('level', 'Level'),
      toggle('level_patched', 'Level patched'),
      toggle('trigger_patched', 'Trigger patched'),
    ],
  },
  galena: {
    title: 'Galena',
    module: 'Rings',
    summary: 'Wide chords for pads and dub stabs, overlapping tails, a resonant low-pass and a ping-pong echo.',
    mono: false,
    params: [
      choice('chord', 'Chord', ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11']),
      knob('brightness', 'Brightness'),
      knob('damping', 'Damping'),
      knob('position', 'Position'),
      hidden('structure'),
      knob('tonic', 'Tonic', { min: 24, max: 72, step: 1 }),
      knob('note', 'Note', { min: -24, max: 24, step: 1 }),
      choice('bank', 'Bank', ['jazz', 'fourths', 'colours']),
      choice('body', 'Body', ['strings', 'mallets', 'organ']),
      toggle('in_patched', 'IN patched'),
      toggle('trigger_patched', 'Strum patched'),
      toggle('delay_on', 'Echo'),
      toggle('delay_sync', 'Echo synced'),
      knob('delay_time', 'Echo time'),
      knob('delay_feedback', 'Echo feedback'),
      knob('delay_tone', 'Echo tone'),
      knob('delay_mix', 'Echo mix'),
      knob('delay_width', 'Echo width'),
    ],
  },
  calcite: {
    title: 'Calcite',
    module: 'Rings',
    summary: "Rings' resonators in fourteen tuning systems, from Partch's tonality diamond to slendro and pélog.",
    mono: false,
    params: [
      choice('tuning', 'Tuning', ['Partch 11-limit diamond', 'Wilson hexany 1.3.5.7', 'Wilson eikosany 1.3.5.7.9.11',
        'Bohlen-Pierce (just)', 'Arabic maqam (Cairo 1932)', 'Turkish makam (AEU)', '22 shruti', 'Slendro (30 gamelans)',
        'Pélog (Kantjilbelik)', '19 equal', '31 equal', 'Werckmeister III', 'Kirnberger III', 'Vallotti']),
      knob('chord', 'Structure · chord'),
      knob('brightness', 'Brightness'),
      knob('damping', 'Damping'),
      knob('position', 'Position'),
      knob('tonic', 'Tonic', { min: 24, max: 72, step: 1 }),
      knob('note', 'V/oct', { min: -24, max: 24, step: 1 }),
      knob('temper', 'Temper · pure → 12-TET'),
      choice('model', 'Resonator', ['modal', 'sympathetic strings', 'strings', 'sines']),
      choice('pitch_mode', 'Pitch', ['locked: V/oct is 1/1', 'degrees: 1 V a period', 'steps: a semitone a degree']),
      choice('tintinnabuli', 'Tintinnabuli', ['off', 'superior', 'inferior', 'alternating']),
      toggle('hold_chord', 'Hold chord'),
      toggle('in_patched', 'IN patched'),
      toggle('trigger_patched', 'Strum patched'),
    ],
  },
  halite: {
    title: 'Halite',
    module: 'Beads',
    effect: true,
    summary: "Beads' reverb as a send effect: mono in, stereo out, wet only. A Griesinger loop with slow shimmer, stored in 16 bits.",
    mono: false,
    params: [
      knob('amount', 'Reverb'),
      choice('quality', 'Quality', ['hi-fi', 'vintage digital', 'tape']),
      knob('level', 'Return level'),
    ],
  },
  magnetite: {
    title: 'Magnetite',
    module: 'tape delay',
    effect: true,
    soft: true,
    summary: 'A tape delay of our own: four playback heads, repeats that darken or thin, smear into a halo and saturate, with wow, flutter, ping-pong, tempo sync and a glide that bends the pitch when the time moves. Mono in, stereo out; wet only at MIX 1.',
    mono: false,
    params: [
      knob('time', 'Time (s)', { min: 0.001, max: 4, step: 0.001 }),
      toggle('sync', 'Sync to tempo'),
      choice('division', 'Division', ['1/32', '1/16T', '1/16', '1/8T', '1/8', '1/8D', '1/4T', '1/4', '1/4D', '1/2', '1 bar']),
      knob('tempo', 'Tempo (BPM)', { min: 20, max: 300, step: 0.1 }),
      knob('feedback', 'Feedback', { max: 1.2 }),
      knob('tone', 'Tone · dark–thin'),
      toggle('pingpong', 'Ping-pong'),
      knob('width', 'Width'),
      knob('wow', 'Wow'),
      knob('drive', 'Drive'),
      knob('mix', 'Mix'),
      toggle('freeze', 'Freeze'),
      knob('flutter', 'Flutter'),
      knob('halo', 'Halo'),
      knob('glide', 'Glide'),
      knob('heads', 'Heads', { min: 1, max: 4, step: 1 }),
      choice('spacing', 'Spacing', ['even', 'swung', 'golden']),
      knob('level', 'Level'),
    ],
  },

  celestine: {
    title: 'Celestine',
    module: 'plate reverb',
    effect: true,
    soft: true,
    summary: "A classic plate of our own: Dattorro's figure-eight tank, in full precision, with a modulated tail, pre-delay, low cut, freeze, and an optional shimmer. Mono in, stereo out; wet only at MIX 1.",
    mono: false,
    params: [
      knob('size', 'Size · 0.3–12 s'),
      knob('damping', 'Damping'),
      knob('diffusion', 'Diffusion'),
      knob('predelay', 'Pre-delay (ms)', { min: 0, max: 200, step: 1 }),
      knob('modulation', 'Modulation'),
      knob('lowcut', 'Low cut'),
      knob('mix', 'Mix'),
      toggle('freeze', 'Freeze'),
      knob('width', 'Width'),
      knob('shimmer', 'Shimmer'),
      choice('interval', 'Shimmer interval', ['octave up', 'fifth up', 'octave down']),
      knob('level', 'Level'),
    ],
  },
};

// The poly soft variants: the module firmware's panel, then the voices'.
const polyParams = [
  knob('voices', 'Voices', { min: 1, max: 8, step: 1 }),
  knob('spread', 'Stereo spread'),
  knob('gain', 'Gain'),
  knob('aux', 'AUX mix'),
];
for (const [name, summary] of [
  ['obsidian', 'Eight Obsidian voices from one panel: a note already sounding is struck again on its own voice.'],
  ['mica', 'Eight Mica voices from one panel: chords overlap, each keeping the chord it latched when struck.'],
]) {
  const f = firmwares[name];
  firmwares[`${name}-poly`] = {
    ...f,
    title: `${f.title} poly`,
    soft: true,
    summary,
    mono: false,
    params: [...f.params, ...polyParams],
  };
}

// The kit: sixteen pads, each its own Obsidian patch, struck by note number
// (a pad sounds when the note equals its key). Pad n's params are named
// `pad<n>.<param>`, n from 1, in the order of wrappers/obsidian-kit.cc.
// `pads` lists each pad's default name and key, for a consumer's panel.
const kitPads = [
  ['kick', 36], ['snare', 38], ['clap', 39], ['rim', 37],
  ['closed hat', 42], ['pedal hat', 44], ['open hat', 46],
  ['low tom', 41], ['mid tom', 47], ['high tom', 50],
  ['ride', 51], ['ride bell', 53], ['crash', 49],
  ['cowbell', 56], ['tambourine', 54], ['shaker', 70],
];
const padParams = n => [
  knob(`pad${n}.key`, 'Key (note)', { min: 0, max: 127, step: 1 }),
  choice(`pad${n}.bank`, 'Bank', ['green · algorithms', 'red · voices', 'orange · percussion', 'yellow · voices']),
  choice(`pad${n}.slot`, 'Slot', ['1', '2', '3', '4', '5', '6', '7', '8']),
  knob(`pad${n}.tune`, 'Tune', { min: 24, max: 96, step: 1 }),
  knob(`pad${n}.harmonics`, 'Harmonics'),
  knob(`pad${n}.timbre`, 'Timbre'),
  knob(`pad${n}.morph`, 'Morph'),
  knob(`pad${n}.decay`, 'Decay'),
  knob(`pad${n}.fold`, 'Fold'),
  knob(`pad${n}.detune`, 'Detune'),
  knob(`pad${n}.level`, 'Level'),
  knob(`pad${n}.pan`, 'Pan', { min: -1, max: 1, step: 0.01 }),
  choice(`pad${n}.choke`, 'Choke group', ['none', '1', '2', '3', '4']),
  choice(`pad${n}.out`, 'Output', ['1', '2', '3', '4']),
];
firmwares['obsidian-kit'] = {
  title: 'Obsidian kit',
  module: 'Plaits',
  soft: true,
  kit: true,
  summary: 'A drum kit as one instrument: sixteen pads, each an Obsidian voice with its own patch, struck by General MIDI note. Choke groups, four stereo outputs.',
  mono: false,
  outputs: 4,
  pads: kitPads.map(([name, key], i) => ({ pad: i + 1, name, key })),
  params: [...kitPads.flatMap((_, i) => padParams(i + 1)), knob('gain', 'Gain')],
};

// The parts: eight, each its own Obsidian patch, played at any pitch by notes
// addressed to the part (notePart). Part n's params are named
// `part<n>.<param>`, n from 1, in the order of wrappers/obsidian-parts.cc.
const partParams = n => [
  choice(`part${n}.bank`, 'Bank', ['green · algorithms', 'red · voices', 'orange · percussion', 'yellow · voices']),
  choice(`part${n}.slot`, 'Slot', ['1', '2', '3', '4', '5', '6', '7', '8']),
  knob(`part${n}.harmonics`, 'Harmonics'),
  knob(`part${n}.timbre`, 'Timbre'),
  knob(`part${n}.morph`, 'Morph'),
  knob(`part${n}.decay`, 'Decay'),
  knob(`part${n}.fold`, 'Fold'),
  knob(`part${n}.detune`, 'Detune'),
  knob(`part${n}.level`, 'Level'),
  knob(`part${n}.pan`, 'Pan', { min: -1, max: 1, step: 0.01 }),
  knob(`part${n}.voices`, 'Voices', { min: 1, max: 4, step: 1 }),
  choice(`part${n}.out`, 'Output', ['1', '2', '3', '4']),
  choice(`part${n}.bank_b`, 'Tween to · bank', ['none', 'green · algorithms', 'red · voices', 'orange · percussion', 'yellow · voices']),
  choice(`part${n}.slot_b`, 'Tween to · slot', ['1', '2', '3', '4', '5', '6', '7', '8']),
  knob(`part${n}.tween`, 'Tween'),
];
firmwares['obsidian-parts'] = {
  title: 'Obsidian parts',
  module: 'Plaits',
  soft: true,
  summary: 'Eight Obsidian patches in one instrument, each played at any pitch by notes addressed to its part: one sound per sequencer head. Up to four voices a part, four stereo outputs.',
  mono: false,
  outputs: 4,
  parts: 8,
  params: [...Array.from({ length: 8 }, (_, i) => partParams(i + 1)).flat(), knob('gain', 'Gain')],
};

// Opal: a string machine for pads, played by notes (wrappers/opal.cc).
firmwares.opal = {
  title: 'Opal',
  module: 'Rings',
  soft: true,
  summary: "A string machine for pads: Rings' divide-down string synth and ensemble, with every note its own voice and envelope. 24 voices, for full chords with long releases.",
  mono: false,
  params: [
    knob('registration', 'Registration'),
    knob('attack', 'Attack · 2 ms–8 s'),
    knob('decay', 'Decay · 2 ms–8 s'),
    knob('sustain', 'Sustain'),
    knob('release', 'Release · 10 ms–20 s'),
    knob('velocity', 'Velocity'),
    knob('detune', 'Detune'),
    knob('width', 'Width'),
    knob('tone', 'Tone'),
    choice('fx', 'FX', ['none', 'ensemble', 'chorus', 'formant']),
    knob('fx_amount', 'FX amount'),
    knob('gain', 'Gain'),
  ],
};

for (const firmware of Object.values(firmwares)) {
  firmware.index = Object.fromEntries(firmware.params.map((p, i) => [p.name, i]));
}
