// What the mocks share: the data, the three ideas and their marks.
export const { wings, pieces } = await fetch('data.json').then(r => r.json());

// One-line glosses are placeholders cut from Andrew's front-page text (texts/manifesto.md).
export const ideas = [
  { id: 'understandability', name: 'Understandability', line: 'Too complex to grasp whole, so we draw it.',
    mark: '<path d="M2 17c4-9 7-9 10-4s6 4 10-6M2 21c4-7 7-7 10-3s6 3 10-4M2 13c4-9 7-10 10-6s6 3 10-5" fill="none" stroke="currentColor" stroke-width="1.4"/>' },
  { id: 'interchange', name: 'Interchange', line: 'More than one representation, and ways back and forth.',
    mark: '<rect x="2.5" y="2.5" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.4"/><rect x="9.5" y="9.5" width="12" height="12" fill="currentColor" fill-opacity=".85"/>' },
  { id: 'constraint', name: 'Constraint', line: 'Tensegrity for programs.',
    mark: '<path d="M4 20 14 3M9 21 21 9M3 9 20 16" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M4 20 9 21 20 16 21 9 14 3 3 9Z" fill="none" stroke="currentColor" stroke-width=".7"/>' },
];
export const markOf = (id, size = 18) =>
  `<svg class="mark mark-${id}" viewBox="0 0 24 24" width="${size}" height="${size}" aria-label="${id}">${ideas.find(i => i.id === id).mark}</svg>`;

// A piece's close-ups (the whole-window shots look like web pages; the close-ups do not).
export const closeUps = (piece) => piece.captures.filter(c => !c.whole);
export const lead = (piece) => closeUps(piece)[0] ?? piece.captures[0];

export const el = (tag, attrs = {}, ...kids) => {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) if (k === 'class') node.className = v; else if (k === 'html') node.innerHTML = v; else node.setAttribute(k, v);
  node.append(...kids.filter(k => k !== null && k !== ''));
  return node;
};
