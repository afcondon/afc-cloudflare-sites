// Copyright 2026 Andrew Condon. MIT licence (see LICENSE).
//
// What a consumer imports. It stays the same from build to build, so a
// cached copy is never wrong: it reads the distribution's current version
// from version.json, never from a cache, and imports the loader at that
// version (loader.js), which loads everything else at it too.
//
//   import { loadFirmware } from '<distribution>/geode.js';

const here = new URL('.', import.meta.url);
let current = '';
try {
  const response = await fetch(new URL('version.json', here), { cache: 'no-cache' });
  if (response.ok) current = (await response.json()).version ?? '';
} catch {
  // No version.json (a bare checkout): load unversioned.
}
const loader = await import(new URL(`loader.js${current ? `?v=${current}` : ''}`, here));

export const loadFirmware = loader.loadFirmware;
export const firmwares = loader.firmwares;
export const version = loader.version;
