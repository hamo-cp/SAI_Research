'use strict';

const compactMenu = matchMedia('(max-width: 760px)');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const header = document.querySelector('.site-header');
const menuToggle = header?.querySelector('.menu-toggle');
const menu = header?.querySelector('#site-menu');

if (menuToggle && menu) {
  const setMenu = (isOpen) => {
    menu.classList.toggle('is-open', isOpen);
    menuToggle.setAttribute('aria-expanded', String(isOpen));
  };
  header.classList.add('menu-ready');
  menuToggle.addEventListener('click', () => setMenu(!menu.classList.contains('is-open')));
  header.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && compactMenu.matches && menu.classList.contains('is-open')) {
      setMenu(false);
      menuToggle.focus();
    }
  });
  compactMenu.addEventListener('change', () => {
    const menuHadFocus = menu.contains(document.activeElement);
    setMenu(false);
    if (compactMenu.matches && menuHadFocus) menuToggle.focus();
  });
}

function animateOnce(element, className) {
  if (reduceMotion.matches) return;
  element.classList.remove(className);
  requestAnimationFrame(() => requestAnimationFrame(() => element.classList.add(className)));
}

for (const group of document.querySelectorAll('[data-switcher]')) {
  const controls = group.querySelector('[data-switch-controls]');
  if (!controls) continue;
  const buttons = [...controls.querySelectorAll('[data-switch]')];
  const panels = [...group.querySelectorAll('[data-panel]')];
  const board = group.querySelector('[data-board]');
  if (!buttons.length || !panels.length) continue;

  const select = (name, animate) => {
    const target = panels.find((panel) => panel.dataset.panel === name);
    if (!target) return;
    for (const button of buttons) {
      button.setAttribute('aria-pressed', String(button.dataset.switch === name));
    }
    for (const panel of panels) panel.hidden = panel !== target;
    if (board) board.dataset.track = name;
    if (animate) {
      animateOnce(target, 'arriving');
      if (board) animateOnce(board, 'signal-change');
    }
  };
  const showLinkedPanel = () => {
    const match = panels.find((panel) => `#${panel.id}` === location.hash);
    if (!match) return false;
    select(match.dataset.panel, false);
    requestAnimationFrame(() => match.scrollIntoView());
    return true;
  };
  if (!showLinkedPanel()) select(buttons[0].dataset.switch, false);
  window.addEventListener('hashchange', showLinkedPanel);
  group.classList.add('enhanced');
  if (board) animateOnce(board, 'signal-change');
  controls.hidden = false;
  controls.addEventListener('click', (event) => {
    const button = event.target.closest('[data-switch]');
    if (button) select(button.dataset.switch, true);
  });
}

function normalizeSearch(value) {
  return value.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().trim();
}

for (const section of document.querySelectorAll('[data-projects]')) {
  const controls = section.querySelector('[data-filters]');
  const buttons = [...controls.querySelectorAll('[data-filter]')];
  const projects = [...section.querySelectorAll('[data-category]')];
  const count = section.querySelector('[data-count]');
  const search = section.querySelector('[data-project-search]');
  const empty = section.querySelector('[data-project-empty]');
  let activeCategory = 'all';
  const indexedText = new Map(projects.map((project) => [project, normalizeSearch(project.textContent)]));
  const applyFilter = (category, animate = false) => {
    activeCategory = category;
    const terms = normalizeSearch(search?.value || '').split(/\s+/).filter(Boolean);
    let visible = 0;
    for (const button of buttons) {
      button.setAttribute('aria-pressed', String(button.dataset.filter === category));
    }
    for (const project of projects) {
      const show = (category === 'all' || project.dataset.category === category) && terms.every((term) => indexedText.get(project).includes(term));
      const shouldAnimate = show && project.hidden && animate;
      project.hidden = !show;
      if (show) visible += 1;
      if (shouldAnimate) animateOnce(project, 'arriving');
    }
    count.textContent = `${visible} ${visible === 1 ? 'project' : 'projects'}`;
    if (empty) empty.hidden = visible !== 0;
  };
  const revealAnchor = () => {
    const project = projects.find((item) => `#${item.id}` === location.hash);
    if (project?.hidden) {
      if (search) search.value = '';
      applyFilter('all');
      project.scrollIntoView();
    }
  };
  controls.addEventListener('click', (event) => {
    const button = event.target.closest('[data-filter]');
    if (button) applyFilter(button.dataset.filter, true);
  });
  search?.addEventListener('input', () => applyFilter(activeCategory));
  window.addEventListener('hashchange', revealAnchor);
  window.addEventListener('pageshow', revealAnchor);
  applyFilter('all');
  controls.hidden = false;
}

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      if (!reduceMotion.matches) entry.target.classList.add('arriving');
    }
  }, { threshold: .12 });
  for (const element of document.querySelectorAll('[data-reveal]')) observer.observe(element);
}

const board = document.querySelector('[data-board]');
if (board) {
  let pendingFrame = 0;
  let pendingPointer = null;

  const placeBoardLight = (clientX, clientY) => {
    const rect = board.getBoundingClientRect();
    const x = Math.max(0, Math.min(rect.width, clientX - rect.left));
    const y = Math.max(0, Math.min(rect.height, clientY - rect.top));
    const nx = x / Math.max(rect.width, 1);
    const ny = y / Math.max(rect.height, 1);
    board.style.setProperty('--beam-x', `${x}px`);
    board.style.setProperty('--beam-y', `${y}px`);
    board.style.setProperty('--parallax-x', `${(0.5 - nx) * 11}px`);
    board.style.setProperty('--parallax-y', `${(0.5 - ny) * 8}px`);
    board.style.setProperty('--tap-x', `${x}px`);
    board.style.setProperty('--tap-y', `${y}px`);
  };

  board.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse' || reduceMotion.matches || pendingFrame) return;
    pendingPointer = { x: event.clientX, y: event.clientY };
    pendingFrame = requestAnimationFrame(() => {
      pendingFrame = 0;
      if (pendingPointer) placeBoardLight(pendingPointer.x, pendingPointer.y);
    });
  });

  board.addEventListener('pointerdown', (event) => {
    if (reduceMotion.matches) return;
    placeBoardLight(event.clientX, event.clientY);
    board.classList.remove('is-tapped');
    void board.offsetWidth;
    board.classList.add('is-tapped');
  });

  board.addEventListener('animationend', (event) => {
    if (event.animationName === 'board-ripple') board.classList.remove('is-tapped');
  });

  board.addEventListener('pointerleave', () => {
    cancelAnimationFrame(pendingFrame);
    pendingFrame = 0;
    pendingPointer = null;
    board.style.removeProperty('--beam-x');
    board.style.removeProperty('--beam-y');
    board.style.removeProperty('--parallax-x');
    board.style.removeProperty('--parallax-y');
  });
}

for (const visual of document.querySelectorAll('[data-visual-card]')) {
  let pendingFrame = 0;
  let pendingPointer = null;
  const applyVisualPointer = (clientX, clientY) => {
    const rect = visual.getBoundingClientRect();
    const x = Math.max(0, Math.min(rect.width, clientX - rect.left));
    const y = Math.max(0, Math.min(rect.height, clientY - rect.top));
    const nx = x / Math.max(rect.width, 1);
    const ny = y / Math.max(rect.height, 1);
    visual.style.setProperty('--visual-light-x', `${nx * 100}%`);
    visual.style.setProperty('--visual-light-y', `${ny * 100}%`);
    visual.style.setProperty('--visual-x', `${(nx - 0.5) * 12}px`);
    visual.style.setProperty('--visual-y', `${(ny - 0.5) * 9}px`);
    visual.style.setProperty('--visual-rotation', `${(nx - 0.5) * 4}deg`);
    visual.classList.add('is-interacting');
  };

  visual.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse' || reduceMotion.matches || pendingFrame) return;
    pendingPointer = { x: event.clientX, y: event.clientY };
    pendingFrame = requestAnimationFrame(() => {
      pendingFrame = 0;
      if (pendingPointer) applyVisualPointer(pendingPointer.x, pendingPointer.y);
    });
  });

  visual.addEventListener('pointerdown', (event) => {
    if (reduceMotion.matches) return;
    applyVisualPointer(event.clientX, event.clientY);
    if (event.pointerType !== 'mouse') {
      visual.classList.remove('is-pressed');
      void visual.offsetWidth;
      visual.classList.add('is-pressed');
    }
  });

  visual.addEventListener('animationend', (event) => {
    if (event.animationName === 'visual-tap') visual.classList.remove('is-pressed');
  });

  visual.addEventListener('pointerleave', () => {
    cancelAnimationFrame(pendingFrame);
    pendingFrame = 0;
    pendingPointer = null;
    visual.classList.remove('is-interacting', 'is-pressed');
    for (const property of ['--visual-light-x','--visual-light-y','--visual-x','--visual-y','--visual-rotation']) {
      visual.style.removeProperty(property);
    }
  });
}
