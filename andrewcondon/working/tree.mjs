#!/usr/bin/env node
// Prototype the "Minard for Marginalia" data contract (Marginalia #235) WITHOUT
// touching the Marginalia server: bake a static tree.json from the two existing
// read endpoints. If the treemap likes this shape, it gets promoted verbatim to
// a real GET /api/tree on the server later.
//
//     node working/tree.mjs                 # full forest under a synthetic root
//     MARGINALIA_ROOT=125 node working/tree.mjs   # root at one project (Hylograph)
//
// Reads Marginalia 2 (live since 2026-12-09):
//   GET /api/projects      -> bare array of {id,name,domain,status,parentId,tags,
//                             tagline,coverAttachmentId,...}
//   GET /api/dependencies  -> bare array of {from,to,kind}; for `blocks`, from blocks to
//   GET /api/projects/:id  -> {project:{repo,sourceUrl,humanSummary,claudeSummary,...},...}
//                             one per emitted node, for the repo link and the summary
//
// Contract written (matches the eventual /api/tree response):
//   { generatedAt, root, nodes: <recursive {id,name,domain,status,value,children}>,
//     edges: [ { source, target, type } ] }
//
// value = subtree leaf-count (leaf -> 1, internal -> sum of children). A squarified
// treemap partitions a container's area exactly among its children, so only leaves
// carry intrinsic area; containers are the bounding box of what they hold.
//
// No `slug`: Marginalia retired the four-word NATO callsigns on 2026-09-13
// (#237) and the viewer decodes `id` instead. Emitting one here would be worse
// than useless -- until that date MM.Types decoded `slug` as a REQUIRED field,
// so the deployed viewer and the exported data had to change together or the
// map died on "Could not load tree.json". Marginalia 2 has no /api/tree yet
// (the tree is its Phase 8), so this file is the only producer of the contract.
//
// Tailnet only (reads the canonical MacMini). Never part of the CF Pages remote build.
// Override the API base with MARGINALIA_API.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const API = (process.env.MARGINALIA_API || 'http://andrews-mac-mini:3100').replace(/\/$/, '');
// Cover screenshots are served by attachment id, at /api/attachments/:id/file. The
// frontend proxies /api, so the default stays the origin the viewer already talks to.
const ATTACHMENTS_BASE = (process.env.MARGINALIA_ATTACHMENTS_BASE || 'http://andrews-mac-mini:3101').replace(/\/$/, '');
const ROOT_ID = process.env.MARGINALIA_ROOT ? Number(process.env.MARGINALIA_ROOT) : null;
// MARGINALIA_GROUP=domain injects six synthetic domain super-nodes (negative ids)
// between the root and the top-level projects, grouping roots by domain. This is a
// VIEW concern for the andrewcondon shingle; Marginalia's own embed can omit it.
const GROUP = process.env.MARGINALIA_GROUP || null;
// MARGINALIA_TAG=flagship emits a flat CURATED tree: a synthetic root whose children
// are exactly the projects carrying that semantic tag (each with its real subtree).
// This is the SELECTION seam -- inclusion is a tag-query on Marginalia (the eventual
// /api/tree?tag=... ); viewers do their own last-mile exclusion. One rectangle tier,
// contents as bubbles. No id-lists, no colour -- the tree stays semantic.
const TAG = process.env.MARGINALIA_TAG || null;
// GitHub owner for composing repo URLs from a bare `repo` name. Everything in the
// showcase categories is the owner's own work; override only for a future ports umbrella.
const GH_OWNER = process.env.MARGINALIA_GH_OWNER || 'afcondon';

async function getJSON(p) {
  const res = await fetch(`${API}${p}`);
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${p}`);
  return res.json();
}

// The Cmd-click target for github-mode viewers. `repo`/`sourceUrl` live only on the
// DETAIL endpoint, so we fetch details for the emitted ids (below). Prefer an explicit
// sourceUrl; else compose github.com/<owner>/<repo>; else no link.
function repoUrlOf(project) {
  const s = project.sourceUrl;
  if (s && /^https?:\/\//.test(s)) return s;
  const r = project.repo;
  if (!r) return null;
  if (/^https?:\/\//.test(r)) return r;
  if (r.includes('/')) return `https://github.com/${r}`;
  return `https://github.com/${GH_OWNER}/${r}`;
}

// Fetch project details for a set of ids (positive only -- synthetic root/domain nodes
// have none), in small concurrent batches, returning Map<id, project>. A failed fetch
// is reported and that node goes without its link and summary.
async function fetchDetails(ids) {
  const real = ids.filter((id) => id > 0);
  const out = new Map();
  const batch = 12;
  for (let i = 0; i < real.length; i += batch) {
    const slice = real.slice(i, i + batch);
    const details = await Promise.all(slice.map(async (id) => {
      try { return [id, (await getJSON(`/api/projects/${id}`)).project]; }
      catch (err) { console.warn(`  ⚠ #${id}: ${err.message}`); return [id, null]; }
    }));
    for (const [id, project] of details) if (project) out.set(id, project);
  }
  return out;
}

// The words shown for a project: Andrew's summary if he has written one, else Claude's.
// (Marginalia 1 had a single `description`; Marginalia 2 keeps the two apart.)
const summaryOf = (project) => (project.humanSummary || project.claudeSummary || '').trim();

// Second pass: attach repoUrl and description onto every node from the prefetched
// details (semantic data, viewer-independent -- the link POLICY lives in the host
// page, not here). Returns how many nodes got a repo link.
function attachDetails(node, details) {
  const project = details.get(node.id);
  let linked = 0;
  if (project) {
    const url = repoUrlOf(project);
    if (url) { node.repoUrl = url; linked = 1; }
    const description = summaryOf(project);
    if (description) node.description = description;
  }
  for (const c of node.children) linked += attachDetails(c, details);
  return linked;
}

// Build a recursive node. Children sorted largest-first (conventional squarify input).
function buildNode(p, childrenOf) {
  const kids = (childrenOf.get(p.id) || [])
    .map((c) => buildNode(c, childrenOf))
    .sort((a, b) => b.value - a.value || a.name.localeCompare(b.name));
  const value = kids.length ? kids.reduce((s, k) => s + k.value, 0) : 1;
  // Semantic attributes only -- tags/domain/status/tagline. Themes (viewer-side) map
  // these to colour; nothing here is presentational.
  const node = {
    id: p.id, name: p.name,
    domain: p.domain, status: p.status,
    tags: p.tags || [],
    value, children: kids,
  };
  if (p.tagline) node.tagline = p.tagline;
  // absolute URL so the viewer's tooltip <img> resolves off the Marginalia frontend (tailnet).
  if (p.coverAttachmentId != null) node.cover = `${ATTACHMENTS_BASE}/api/attachments/${p.coverAttachmentId}/file`;
  return node;
}

function collectIds(node, into) {
  into.add(node.id);
  for (const c of node.children) collectIds(c, into);
  return into;
}

function maxDepth(node, d = 0) {
  return node.children.length ? Math.max(...node.children.map((c) => maxDepth(c, d + 1))) : d;
}

async function main() {
  console.log(`Building tree.json from ${API}${ROOT_ID ? ` (root #${ROOT_ID})` : ' (full forest)'} ...`);
  const all = await getJSON('/api/projects');
  const deps = await getJSON('/api/dependencies');
  if (!Array.isArray(all) || !Array.isArray(deps)) {
    throw new Error(`${API} did not answer with Marginalia 2's bare arrays; is MARGINALIA_API pointing at Marginalia 1?`);
  }

  const byId = new Map(all.map((p) => [p.id, p]));
  // A project is a top-level root if it has no parent, or a dangling parent ref.
  const isRoot = (p) => p.parentId == null || !byId.has(p.parentId);

  const childrenOf = new Map();
  for (const p of all) {
    if (isRoot(p)) continue;
    if (!childrenOf.has(p.parentId)) childrenOf.set(p.parentId, []);
    childrenOf.get(p.parentId).push(p);
  }

  let tree;
  if (TAG != null) {
    // Each tagged project appears ONCE, at its highest tagged position. A tagged
    // project that sits under another tagged project is already inside that one's
    // subtree, so emitting it at top level too renders its whole branch twice.
    // Not hypothetical: on 2026-09-13 "The Computing Substrate" (#282) was tagged
    // flagship above Hylograph (#125), which is also flagship, and the export
    // duplicated 96 of 145 nodes.
    const tagged = new Set(all.filter((p) => (p.tags || []).includes(TAG)).map((p) => p.id));
    const hasTaggedAncestor = (p) => {
      for (let q = byId.get(p.parentId); q; q = byId.get(q.parentId)) {
        if (tagged.has(q.id)) return true;
      }
      return false;
    };
    const kids = all
      .filter((p) => tagged.has(p.id) && !hasTaggedAncestor(p))
      .map((p) => buildNode(p, childrenOf))
      .sort((a, b) => b.value - a.value || a.name.localeCompare(b.name));
    if (!kids.length) console.warn(`  ⚠ no projects tagged "${TAG}"`);
    tree = {
      id: 0, name: 'Marginalia',
      domain: null, status: null, tags: [],
      value: kids.reduce((s, k) => s + k.value, 0),
      children: kids,
    };
  } else if (ROOT_ID != null) {
    const rootProj = byId.get(ROOT_ID);
    if (!rootProj) throw new Error(`MARGINALIA_ROOT=${ROOT_ID} not found in tracker`);
    tree = buildNode(rootProj, childrenOf);
  } else {
    const roots = all.filter(isRoot)
      .map((r) => buildNode(r, childrenOf))
      .sort((a, b) => b.value - a.value || a.name.localeCompare(b.name));
    let children = roots;
    if (GROUP === 'domain') {
      const order = ['programming', 'music', 'infrastructure', 'house', 'woodworking', 'garden'];
      const rank = (d) => { const i = order.indexOf(d); return i < 0 ? 99 : i; };
      const byDomain = new Map();
      for (const r of roots) {
        const d = r.domain || 'other';
        if (!byDomain.has(d)) byDomain.set(d, []);
        byDomain.get(d).push(r);
      }
      children = [...byDomain.entries()]
        .sort((a, b) => rank(a[0]) - rank(b[0]) || a[0].localeCompare(b[0]))
        .map(([d, kids], i) => ({
          id: -(i + 1), name: d, domain: d, status: null,
          value: kids.reduce((s, k) => s + k.value, 0), children: kids,
        }));
    }
    tree = {
      id: 0, name: 'Marginalia',
      domain: null, status: null,
      value: children.reduce((s, k) => s + k.value, 0),
      children,
    };
  }

  // Attach github repo URLs and summaries (detail-endpoint only) onto every emitted
  // node. One detail fetch per present project, batched.
  const present = collectIds(tree, new Set());
  const details = await fetchDetails([...present]);
  const linked = attachDetails(tree, details);
  console.log(`  repoUrl: ${linked}/${[...present].filter((id) => id > 0).length} projects have a repo link`);
  const edges = deps
    .filter((e) => present.has(e.from) && present.has(e.to))
    .map((e) => ({ source: e.from, target: e.to, type: e.kind }));

  // rectDepth: how many tiers of rectangles before bubbles take over. Domain-grouped
  // full view has two (domain + umbrella); curated/flat views have one (umbrella).
  const rectDepth = (GROUP === 'domain' && ROOT_ID == null && TAG == null) ? 2 : 1;

  const stamp = new Date().toISOString().slice(0, 10);
  const out = { generatedAt: stamp, root: tree.id, rectDepth, nodes: tree, edges };
  fs.writeFileSync(path.join(SCRIPT_DIR, 'tree.json'), JSON.stringify(out, null, 2));

  const nodeCount = present.size;
  const droppedEdges = deps.length - edges.length;
  console.log(`OK tree.json: ${nodeCount} nodes, depth ${maxDepth(tree)}, value ${tree.value}, ${edges.length} edges` +
    (droppedEdges ? ` (${droppedEdges} edges dropped as out-of-subtree)` : ''));
}

main().catch((err) => { console.error(err); process.exit(1); });
