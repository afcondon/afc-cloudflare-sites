#!/usr/bin/env node
// Generate the "Currently" page for andrewcondon.com from the Marginalia
// project tracker: a scope-weighted Mondrian grid (index.html) plus a
// click-through report page per project (<slug>.html).
//
// Reads manifest.json (curated set + display titles + palette). Pulls the
// project tree from Marginalia over the tailnet, computes per-umbrella scope
// (direct children, total descendants, status mix), and bakes static HTML.
//
// Reads Marginalia 2 (live since 2026-12-09): GET /api/projects is a bare
// array whose rows carry only a 400-character excerpt, so the full summaries
// of the curated projects and their direct children come from
// GET /api/projects/:id ({ project: { humanSummary, claudeSummary, ... } }).
//
//     node working/build.mjs
//     npx wrangler pages deploy . --project-name andrewcondon   # from andrewcondon/
//
// Never part of the Cloudflare Pages remote build — CF has no tailnet access.
// Override the API base with MARGINALIA_API (default = canonical MacMini host).

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const API = (process.env.MARGINALIA_API || 'http://andrews-mac-mini:3100').replace(/\/$/, '');
const manifest = JSON.parse(fs.readFileSync(path.join(SCRIPT_DIR, 'manifest.json'), 'utf8'));

const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const toParagraphs = (text) =>
  String(text).trim().split(/\n\s*\n/)
    .map((p) => `<p>${esc(p.replace(/\s*\n\s*/g, ' ').trim())}</p>`).join('\n      ');

// Status groups for the maturity micro-bar (order = stacking order).
const STATUS_ORDER = ['active', 'done', 'blocked', 'someday', 'idea', 'dormant', 'defunct', 'evolved'];

// Sort order for listing sub-projects: live/working first, finished/parked last.
const STATUS_RANK = ['active', 'blocked', 'someday', 'idea', 'done', 'dormant', 'evolved', 'defunct'];
const rankOf = (s) => { const i = STATUS_RANK.indexOf(s); return i < 0 ? 99 : i; };

async function getJSON(p) {
  const res = await fetch(`${API}${p}`);
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${p}`);
  return res.json();
}

// Full summaries for a set of ids, in small concurrent batches: Map<id, project>.
async function fetchDetails(ids) {
  const out = new Map();
  const batch = 12;
  for (let i = 0; i < ids.length; i += batch) {
    const details = await Promise.all(ids.slice(i, i + batch).map(async (id) =>
      [id, (await getJSON(`/api/projects/${id}`)).project]));
    for (const [id, project] of details) out.set(id, project);
  }
  return out;
}

function buildTree(all) {
  const byParent = new Map();
  for (const p of all) {
    const k = p.parentId ?? null;
    if (!byParent.has(k)) byParent.set(k, []);
    byParent.get(k).push(p);
  }
  return byParent;
}

function descendants(byParent, id) {
  const out = [];
  const stack = [id];
  while (stack.length) {
    for (const c of byParent.get(stack.pop()) || []) { out.push(c); stack.push(c.id); }
  }
  return out;
}

function statusMix(projects) {
  const mix = {};
  for (const p of projects) mix[p.status] = (mix[p.status] || 0) + 1;
  return mix;
}

function statusBar(mix, total) {
  if (!total) return '';
  const segs = STATUS_ORDER.filter((s) => mix[s]).map((s) =>
    `<span class="seg seg-${s}" style="flex:${mix[s]}" title="${mix[s]} ${s}"></span>`).join('');
  const legend = STATUS_ORDER.filter((s) => mix[s])
    .map((s) => `<li><span class="dot seg-${s}"></span>${mix[s]} ${s}</li>`).join('');
  return `<div class="statusbar">${segs}</div>\n      <ul class="legend">${legend}</ul>`;
}

function gridBlock(entry, data) {
  const cls = `block c-${entry.color}${entry.teaser ? ' is-teaser' : ''}`;
  const stat = entry.teaser
    ? `<div class="block-stat"><span class="qmark">?</span></div>`
    : `<div class="block-stat"><span class="stat-num">${data.total}</span><span class="stat-label">sub-projects</span></div>`;
  const summary = entry.teaser
    ? ''
    : `<p class="block-summary">${esc(data.summary || '')}</p>`;
  return `      <a class="${cls}" style="grid-area:${entry.slug}" href="${entry.slug}.html">
        <div class="block-head">
          <p class="block-kicker">${esc(entry.kicker)}</p>
          <h2 class="block-title">${esc(entry.title)}</h2>
        </div>
        ${summary}
        ${stat}
      </a>`;
}

function reportPage(entry, data, stamp) {
  const childList = data.children.length
    ? `<ul class="children">${data.children.map((c) => `
        <li class="child">
          <div class="child-head">
            <span class="child-name">${esc(c.name)}</span>
            ${c.sub ? `<span class="child-sub" title="${c.sub} of its own sub-projects">${c.sub}</span>` : ''}
            <span class="child-status seg-${c.status}">${c.status}</span>
          </div>
          ${c.description ? `<p class="child-desc">${esc(c.description)}</p>` : ''}
        </li>`).join('')}</ul>`
    : `<p class="muted">No sub-projects recorded.</p>`;

  const body = entry.teaser
    ? `<p class="teaser-note">Not yet started — the next thing. ${data.summary ? '' : 'No summary yet.'}</p>
      ${data.summary ? toParagraphs(data.summary) : ''}`
    : (data.summary ? toParagraphs(data.summary) : `<p class="muted">No summary yet.</p>`);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${esc(entry.title)} — currently — andrew condon</title>
  <link rel="stylesheet" href="../shared/fonts.css">
  <link rel="stylesheet" href="style.css">
</head>
<body class="report accent-${entry.color}">
  <main>
    <a class="back" href="./">← currently</a>
    <header class="report-head">
      <p class="report-kicker">${esc(entry.kicker)}</p>
      <h1>${esc(entry.title)}</h1>
    </header>

    <div class="report-grid">
      <section class="report-summary">
      ${body}
      </section>

      <aside class="report-stats">
        <div class="bignum"><span class="n">${data.total}</span><span class="l">sub-projects</span></div>
        <div class="substat">${data.direct} direct${data.total !== data.direct ? `, ${data.total - data.direct} deeper` : ''}</div>
        ${statusBar(data.mix, data.total)}
      </aside>
    </div>

    <section class="report-children">
      <h3>Sub-projects</h3>
      ${childList}
    </section>

    <footer class="colophon"><p>Generated ${stamp} from my project tracker.</p></footer>
  </main>
</body>
</html>
`;
}

async function main() {
  console.log(`Building Currently page from ${API} …`);
  const all = await getJSON('/api/projects');
  if (!Array.isArray(all)) {
    throw new Error(`${API} did not answer with Marginalia 2's bare array; is MARGINALIA_API pointing at Marginalia 1?`);
  }
  const byId = new Map(all.map((p) => [p.id, p]));
  const byParent = buildTree(all);
  const shown = new Set();
  for (const entry of manifest.projects) {
    if (byId.has(entry.id)) shown.add(entry.id);
    for (const c of byParent.get(entry.id) || []) shown.add(c.id);
  }
  const details = await fetchDetails([...shown]);
  // A child's line: Andrew's summary if he has written one, else Claude's.
  const wordsOf = (id) => {
    const d = details.get(id);
    return ((d && (d.humanSummary || d.claudeSummary)) || '').trim();
  };
  const stamp = new Date().toISOString().slice(0, 10);

  const enriched = manifest.projects.map((entry) => {
    const proj = byId.get(entry.id);
    if (!proj) console.warn(`  ⚠ #${entry.id} ${entry.title}: not found in tracker`);
    const direct = (byParent.get(entry.id) || []).slice()
      .sort((a, b) => rankOf(a.status) - rankOf(b.status) || a.name.localeCompare(b.name));
    const desc = descendants(byParent, entry.id);
    const summary = wordsOf(entry.id);
    if (proj && !details.get(entry.id).humanSummary) console.warn(`  ⚠ #${entry.id} ${entry.title}: no humanSummary (used Claude's summary)`);
    return {
      entry,
      data: {
        summary,
        direct: direct.length,
        total: desc.length,
        mix: statusMix(desc),
        children: direct.map((c) => ({
          name: c.name,
          status: c.status,
          description: wordsOf(c.id),
          sub: descendants(byParent, c.id).length,
        })),
      },
    };
  });

  // Front grid
  const blocks = enriched.map(({ entry, data }) => gridBlock(entry, data)).join('\n');
  const grid = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>currently — andrew condon</title>
  <link rel="stylesheet" href="../shared/fonts.css">
  <link rel="stylesheet" href="style.css">
</head>
<body class="grid-page">
  <main>
    <a class="back" href="../">←</a>
    <header class="masthead">
      <p class="overline">Andrew Condon</p>
      <h1>Currently</h1>
      <p class="intro">${esc(manifest.intro)}</p>
    </header>

    <section class="mondrian">
${blocks}
    </section>

    <footer class="colophon"><p>Generated ${stamp} from my project tracker.</p></footer>
  </main>
</body>
</html>
`;
  fs.writeFileSync(path.join(SCRIPT_DIR, 'index.html'), grid);

  // Report pages
  for (const { entry, data } of enriched) {
    fs.writeFileSync(path.join(SCRIPT_DIR, `${entry.slug}.html`), reportPage(entry, data, stamp));
  }

  console.log(`✓ Wrote index.html + ${enriched.length} report pages (${stamp})`);
  for (const { entry, data } of enriched) {
    console.log(`  ${entry.slug.padEnd(12)} ${String(data.total).padStart(3)} sub-projects (${data.direct} direct)`);
  }
}

main().catch((err) => { console.error(err); process.exit(1); });
