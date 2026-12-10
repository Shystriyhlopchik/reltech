import { createEnergyScene } from './energy-scene.js';
import { createGeographyMap } from './geography-map.js';

/** Shared progressive interactions for the Angular view and the dependency-free preview. */
export function mountLanding(root) {
  const cleanups = [];
  const on = (target, event, callback, options) => {
    target.addEventListener(event, callback, options);
    cleanups.push(() => target.removeEventListener(event, callback, options));
  };
  const find = selector => root.querySelector(selector);
  const all = selector => [...root.querySelectorAll(selector)];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const header = find('#site-header');
  const menu = find('#mobile-nav');
  const menuButton = find('#menu-toggle');
  const projectDialog = find('#project-dialog');
  const documentDialog = find('#document-dialog');
  const motionButton = find('#motion-toggle');
  let motionPaused = reducedMotion.matches;
  let motionExplicit = false;
  let activeDocuments = [];
  let activeIndex = 0;
  let returnFocus = null;
  const lockScroll = () => {
    document.body.style.overflow = projectDialog.open || documentDialog.open || !menu.hidden ? 'hidden' : '';
  };
  const closeMenu = () => {
    menu.hidden = true;
    menuButton.setAttribute('aria-expanded', 'false');
    menuButton.setAttribute('aria-label', 'Открыть меню');
    header.classList.remove('menu-open');
    lockScroll();
  };
  const updateHeader = () => header.classList.toggle('is-scrolled', window.scrollY > 30);
  on(window, 'scroll', updateHeader, {passive: true});
  updateHeader();
  const wideScreen = window.matchMedia('(min-width: 1001px)');
  on(wideScreen, 'change', event => { if (event.matches) closeMenu(); });
  const openDialog = (dialog, trigger) => {
    closeMenu();
    if (projectDialog.open) projectDialog.close();
    if (documentDialog.open) documentDialog.close();
    returnFocus = trigger;
    dialog.showModal();
    lockScroll();
  };
  for (const dialog of [projectDialog, documentDialog]) {
    on(dialog, 'close', () => {
      lockScroll();
      if (returnFocus?.isConnected) returnFocus.focus({preventScroll: true});
    });
    on(dialog, 'click', event => {
      const rect = dialog.getBoundingClientRect();
      if (event.target === dialog && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)) dialog.close();
    });
  }
  const showDocument = () => {
    const item = activeDocuments[activeIndex];
    find('#document-dialog-title').textContent = item.title;
    const image = find('#document-dialog-image');
    image.src = item.original;
    image.alt = item.title;
    find('#document-download').href = item.original;
    find('#document-counter').textContent = `${activeIndex + 1} / ${activeDocuments.length}`;
    find('#document-previous').disabled = activeDocuments.length < 2;
    find('#document-next').disabled = activeDocuments.length < 2;
  };
  const stepDocument = step => {
    if (!activeDocuments.length) return;
    activeIndex = (activeIndex + step + activeDocuments.length) % activeDocuments.length;
    showDocument();
  };
  on(documentDialog, 'keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      stepDocument(event.key === 'ArrowLeft' ? -1 : 1);
    }
  });

  // Reveal effects are opt-in: all content remains readable without JavaScript.
  let revealObserver;
  if ('IntersectionObserver' in window && !reducedMotion.matches) {
    revealObserver = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      }
    }, {threshold: 0.08});
    for (const element of all('[data-reveal]')) {
      element.classList.add('reveal-pending');
      revealObserver.observe(element);
    }
  }

  const motionScenes = [
    ...all('[data-energy-canvas]').map(createEnergyScene),
    ...all('[data-geography-map]').map(createGeographyMap)
  ];
  const updateMotion = () => {
    document.body.classList.toggle('motion-paused', motionPaused);
    motionButton.setAttribute('aria-pressed', String(motionPaused));
    motionButton.setAttribute('aria-label', motionPaused ? 'Включить анимации' : 'Приостановить анимации');
    motionButton.querySelector('.pause-icon').textContent = motionPaused ? '▷' : 'Ⅱ';
    motionButton.querySelector('.motion-label').textContent = motionPaused ? 'Анимация выключена' : 'Анимация';
    for (const scene of motionScenes) scene.setPaused(motionPaused);
  };
  on(reducedMotion, 'change', event => {
    if (!motionExplicit) { motionPaused = event.matches; updateMotion(); }
  });
  updateMotion();

  on(root, 'click', event => {
    const button = event.target.closest('button, a');
    if (!button || !root.contains(button)) return;
    if (button === menuButton) {
      menu.hidden = !menu.hidden;
      menuButton.setAttribute('aria-expanded', String(!menu.hidden));
      menuButton.setAttribute('aria-label', menu.hidden ? 'Открыть меню' : 'Закрыть меню');
      header.classList.toggle('menu-open', !menu.hidden);
      lockScroll();
    }
    if (button === motionButton) { motionExplicit = true; motionPaused = !motionPaused; updateMotion(); }
    if (button.hasAttribute('data-close-dialog')) button.closest('dialog').close();
    if (button.hasAttribute('data-article-contact')) projectDialog.close();
    if (button.tagName === 'A' && button.getAttribute('href')?.startsWith('#')) closeMenu();
    if (button.hasAttribute('data-project') || button.hasAttribute('data-article')) {
      const project = button.getAttribute('data-project');
      const article = button.getAttribute('data-article');
      const payload = project ? all('[data-project-details]').find(el => el.dataset.projectDetails === project) : all('[data-article-details]').find(el => el.dataset.articleDetails === article);
      if (!payload) return;
      find('#project-dialog-body').replaceChildren(payload.cloneNode(true));
      projectDialog.setAttribute('aria-label', project ? 'Подробности объекта' : 'Инженерная экспертиза');
      openDialog(projectDialog, button);
      projectDialog.scrollTop = 0;
    }
    if (button.hasAttribute('data-document-group')) {
      activeDocuments = all('[data-document-group]').filter(el => el.dataset.documentGroup === button.dataset.documentGroup).map(el => ({original: el.dataset.original, title: el.dataset.title}));
      activeIndex = Number(button.dataset.documentIndex);
      showDocument();
      openDialog(documentDialog, button);
    }
    if (button.id === 'document-previous') stepDocument(-1);
    if (button.id === 'document-next') stepDocument(1);
    if (button.hasAttribute('data-rail')) {
      const rail = document.getElementById(button.dataset.rail);
      rail?.scrollBy({left: Number(button.dataset.direction) * rail.clientWidth * .8, behavior: motionPaused || reducedMotion.matches ? 'instant' : 'smooth'});
    }
    if (button.hasAttribute('data-project-filter')) {
      const filter = button.dataset.projectFilter;
      for (const control of all('[data-project-filter]')) {
        control.setAttribute('aria-pressed', String(control === button));
        control.classList.toggle('is-active', control === button);
      }
      let count = 0;
      for (const card of all('.catalog-card')) {
        card.hidden = filter !== 'Все' && card.dataset.category !== filter;
        if (!card.hidden) count++;
      }
      find('#filter-result').textContent = `Объектов в выбранной категории: ${count}`;
    }
  });
  on(document, 'keydown', event => {
    if (event.key === 'Escape' && !menu.hidden) {
      closeMenu();
      menuButton.focus();
    }
  });
  on(find('#contact-form'), 'submit', event => {
    event.preventDefault();
    const name = find('#contact-name').value.trim();
    const message = find('#contact-message').value.trim();
    if (!message) {
      find('#contact-message').setCustomValidity('Пожалуйста, кратко опишите вашу задачу.');
      find('#contact-message').reportValidity();
      return;
    }
    const consent = find('#contact-consent');
    if (!consent.checked) {
      consent.reportValidity();
      return;
    }
    const subject = 'Обсуждение проекта — РелТех';
    const body = `${name ? `Имя / компания: ${name}\r\n\r\n` : ''}${message}`;
    const recipient = find('.contact-email').getAttribute('href');
    window.location.href = `${recipient}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  });
  on(find('#contact-message'), 'input', event => event.target.setCustomValidity(''));
  const initialSection = document.getElementById(window.location.hash.slice(1));
  if (initialSection && root.contains(initialSection)) {
    const scrollFrame = requestAnimationFrame(() => {
      initialSection.scrollIntoView({block: 'start', behavior: 'instant'});
    });
    cleanups.push(() => cancelAnimationFrame(scrollFrame));
  }
  return () => {
    cleanups.forEach(dispose => dispose());
    revealObserver?.disconnect();
    motionScenes.forEach(scene => scene.destroy());
    document.body.style.overflow = '';
    document.body.classList.remove('motion-paused');
  };
}
