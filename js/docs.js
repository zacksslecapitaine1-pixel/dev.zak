/* ═══════════════════════════════════════════════════════════════
   DEV.ZAK — Pages de documentation (sommaire + progression)
   La navigation, le menu mobile et la langue sont gérés par main.js
   ═══════════════════════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', () => {
  'use strict';

  /* Barre de progression de lecture */
  const bar = document.querySelector('.docs-progress-bar');
  if (bar) {
    let ticking = false;
    const update = () => {
      const doc = document.documentElement;
      const total = doc.scrollHeight - doc.clientHeight;
      bar.style.width = (total > 0 ? (doc.scrollTop / total) * 100 : 0) + '%';
      ticking = false;
    };
    window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    update();
  }

  /* Lien actif du sommaire selon la section visible */
  const links = Array.from(document.querySelectorAll('.docs-nav-link[data-section]'));
  const sections = Array.from(document.querySelectorAll('.docs-section[id]'));
  if ('IntersectionObserver' in window && sections.length) {
    const obs = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        links.forEach(l => {
          const on = l.getAttribute('data-section') === entry.target.id;
          l.classList.toggle('active', on);
          if (on && window.matchMedia('(max-width: 768px)').matches) {
            const side = l.closest('.docs-sidebar');
            if (side) side.scrollTo({ left: l.offsetLeft - 16, behavior: 'smooth' });
          }
        });
      });
    }, { rootMargin: '-20% 0px -70% 0px' });
    sections.forEach(s => obs.observe(s));
  }

  /* Les pages historiques utilisent des <div data-section> : défilement fluide au clic */
  links.forEach(link => {
    if (link.tagName === 'A') return;
    link.addEventListener('click', () => {
      const target = document.getElementById(link.getAttribute('data-section'));
      if (target) target.scrollIntoView({ behavior: 'smooth' });
    });
  });
});
