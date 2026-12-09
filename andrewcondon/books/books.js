/*
 * Books - navigation between spreads
 */

const spreads = Array.from(document.querySelectorAll('.spread'));
const prevBtn = document.querySelector('.prev');
const nextBtn = document.querySelector('.next');
const position = document.querySelector('.position');

let current = 0;

function show(index) {
  // Clamp to valid range
  current = Math.max(0, Math.min(index, spreads.length - 1));

  // Update visibility
  spreads.forEach((spread, i) => {
    spread.classList.toggle('active', i === current);
  });

  // Update nav state
  prevBtn.disabled = current === 0;
  nextBtn.disabled = current === spreads.length - 1;
  position.textContent = `${current + 1} / ${spreads.length}`;
}

// Navigation
prevBtn.addEventListener('click', () => show(current - 1));
nextBtn.addEventListener('click', () => show(current + 1));

// Keyboard navigation
document.addEventListener('keydown', (e) => {
  if (e.code === 'ArrowLeft' || e.code === 'ArrowUp') {
    e.preventDefault();
    show(current - 1);
  } else if (e.code === 'ArrowRight' || e.code === 'ArrowDown' || e.code === 'Space') {
    e.preventDefault();
    show(current + 1);
  }
});

// Click spread to view full book (placeholder - will link to viewer)
spreads.forEach((spread, i) => {
  spread.addEventListener('click', (e) => {
    // Don't trigger on text selection
    if (window.getSelection().toString()) return;

    const bookId = spread.id;
    console.log(`View full book: ${bookId}`);
    // TODO: navigate to full book viewer
    // window.location.href = `viewer.html?book=${bookId}`;
  });
});

// Init
show(0);
