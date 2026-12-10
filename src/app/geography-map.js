import {projectCountLabel} from '../content/project-geography.js';

/** The map uses static local SVG geometry; no map service or runtime download. */
export function createGeographyMap(scene) {
  const all = selector => [...scene.querySelectorAll(selector)];
  const find = selector => scene.querySelector(selector);
  const markers = all('[data-geo-region]');
  const panels = all('[data-geo-panel]');
  const filters = all('[data-geo-filter]');
  const routes = all('[data-geo-route]');
  const picker = find('[data-geo-picker]');
  const pickerToggle = find('[data-geo-picker-toggle]');
  const optionsPanel = find('[data-geo-options]');
  const regionOptions = all('[data-geo-option]');
  const tourButton = find('[data-geo-tour]');
  const announcements = find('[data-geo-announcement]');
  const cleanups = [];
  let selected = 'cheboksary', category = 'Все';
  let paused = true, visible = false, touring = false, timer = null, destroyed = false;
  let pointerInCard = false, focusInScene = false, pickerOpen = false;
  const on = (target, event, callback) => {
    target.addEventListener(event, callback);
    cleanups.push(() => target.removeEventListener(event, callback));
  };
  // Dense geographic points become a visual overview on phones; the labelled
  // region picker remains the single, comfortably sized control for every region.
  const phoneLayout = window.matchMedia('(max-width: 520px)');
  const updateMapInteraction = () => {
    for (const marker of markers) marker.inert = phoneLayout.matches;
  };
  on(phoneLayout, 'change', updateMapInteraction);
  updateMapInteraction();
  const matchingProjects = panel => [...panel.querySelectorAll('[data-geo-category]')]
    .filter(project => category === 'Все' || project.dataset.geoCategory === category);
  const eligibleRegions = () => markers.filter(marker => !marker.disabled).map(marker => marker.dataset.geoRegion);

  function scheduleTour() {
    clearTimeout(timer);
    timer = null;
    const active = !paused && visible && !document.hidden;
    scene.classList.toggle('geo-sleeping', !active);
    tourButton.disabled = paused;
    if (!active || !touring || pointerInCard || focusInScene || pickerOpen || destroyed) return;
    timer = setTimeout(() => { step(1, false); scheduleTour(); }, 6000);
  }
  function updateTourButton() {
    tourButton.setAttribute('aria-pressed', String(touring));
    find('[data-geo-tour-label]').textContent = touring ? 'Пауза обзора' : 'Обзор карты';
    tourButton.querySelector('span').textContent = touring ? 'Ⅱ' : '▷';
  }
  function showRegion(id, announce = true) {
    selected = id;
    const option = regionOptions.find(option => option.dataset.geoOption === id);
    const panel = panels.find(panel => panel.dataset.geoPanel === id);
    find('[data-geo-picker-name]').textContent = option.dataset.geoName;
    find('[data-geo-picker-count]').textContent = option.hasAttribute('data-geo-pending')
      ? 'Данные готовятся' : projectCountLabel(matchingProjects(panel).length);
    for (const item of regionOptions) item.setAttribute('aria-pressed', String(item === option));
    for (const panel of panels) panel.hidden = panel.dataset.geoPanel !== id;
    for (const marker of markers) {
      const active = marker.dataset.geoRegion === id;
      marker.classList.toggle('is-selected', active);
      marker.setAttribute('aria-pressed', String(active));
    }
    for (const route of routes) route.classList.toggle('is-selected', route.dataset.geoRoute === id);
    if (announce) {
      announcements.textContent = `${panel.querySelector('h3').textContent}. ${matchingProjects(panel).length ? `Объектов: ${matchingProjects(panel).length}.` : panel.querySelector('.geo-panel-meta').textContent}`;
    }
    scheduleTour();
  }
  function step(direction, announce = true) {
    const available = eligibleRegions();
    if (!available.length) return;
    const index = available.indexOf(selected);
    showRegion(available[(index + direction + available.length) % available.length], announce);
  }
  function setFilter(value) {
    category = value;
    for (const filter of filters) {
      const active = filter.dataset.geoFilter === category;
      filter.classList.toggle('is-active', active);
      filter.setAttribute('aria-pressed', String(active));
    }
    for (const panel of panels) {
      for (const project of panel.querySelectorAll('[data-geo-category]')) project.hidden = category !== 'Все' && project.dataset.geoCategory !== category;
      const empty = panel.querySelector('[data-geo-empty]');
      if (empty) empty.hidden = matchingProjects(panel).length !== 0;
    }
    let total = 0;
    for (const marker of markers) {
      const id = marker.dataset.geoRegion;
      const count = matchingProjects(panels.find(panel => panel.dataset.geoPanel === id)).length;
      const pending = marker.classList.contains('geo-marker-pending');
      const unavailable = pending ? category !== 'Все' : count === 0;
      marker.disabled = unavailable;
      marker.classList.toggle('is-filtered', unavailable);
      if (!pending) {
        marker.querySelector('.geo-marker-core').textContent = String(count);
        const name = marker.querySelector('.geo-marker-label').firstChild.textContent;
        marker.setAttribute('aria-label', `${name}: ${projectCountLabel(count)} в портфолио`);
      }
      total += count;
      const route = routes.find(route => route.dataset.geoRoute === id);
      if (route) route.classList.toggle('is-filtered', unavailable);
    }
    for (const option of regionOptions) {
      const count = matchingProjects(panels.find(panel => panel.dataset.geoPanel === option.dataset.geoOption)).length;
      const pending = option.hasAttribute('data-geo-pending');
      option.hidden = pending ? category !== 'Все' : count === 0;
      if (!pending) option.querySelector('[data-geo-option-count]').textContent = String(count);
    }
    find('[data-geo-options-category]').textContent = category === 'Все' ? 'Все отрасли' : category;
    find('[data-geo-coverage]').textContent = `${projectCountLabel(total)} на карте`;
    const currentMarker = markers.find(marker => marker.dataset.geoRegion === selected);
    const currentOption = regionOptions.find(option => option.dataset.geoOption === selected);
    const nextRegion = currentMarker?.disabled || currentOption.hidden
      ? regionOptions.find(option => !option.hidden)?.dataset.geoOption : selected;
    if (nextRegion) showRegion(nextRegion, false);
    const panel = panels.find(panel => panel.dataset.geoPanel === selected);
    announcements.textContent = `${category}. На карте объектов: ${total}. Выбран регион: ${panel.querySelector('h3').textContent}.`;
    scheduleTour();
  }
  function layoutPicker() {
    const box = picker.getBoundingClientRect();
    const headerHeight = document.querySelector('.site-header')?.getBoundingClientRect().height || 80;
    const below = window.innerHeight - box.bottom - 16;
    const above = box.top - headerHeight - 16;
    const upward = below < 280 && above > below;
    picker.classList.toggle('opens-upward', upward);
    const list = optionsPanel.querySelector('.geo-region-grid');
    const frameHeight = optionsPanel.offsetHeight - list.clientHeight;
    const height = Math.max(96, Math.min(336, (upward ? above : below) - frameHeight - 8));
    optionsPanel.style.setProperty('--geo-options-height', `${height}px`);
  }
  function setPickerOpen(open, returnFocus = false) {
    pickerOpen = open;
    pickerToggle.setAttribute('aria-expanded', String(open));
    optionsPanel.hidden = !open;
    if (open) {
      layoutPicker();
      const option = regionOptions.find(option => option.dataset.geoOption === selected && !option.hidden)
        || regionOptions.find(option => !option.hidden);
      option?.focus();
    } else if (returnFocus) pickerToggle.focus({preventScroll: true});
    scheduleTour();
  }
  const stopTour = () => { touring = false; updateTourButton(); scheduleTour(); };
  on(scene, 'click', event => {
    const button = event.target.closest('button');
    if (!button || !scene.contains(button)) return;
    if (button === pickerToggle) setPickerOpen(!pickerOpen);
    if (button.hasAttribute('data-geo-option')) { stopTour(); showRegion(button.dataset.geoOption); setPickerOpen(false, true); }
    if (button.hasAttribute('data-geo-region')) { stopTour(); showRegion(button.dataset.geoRegion); }
    if (button.hasAttribute('data-geo-filter')) { setPickerOpen(false); stopTour(); setFilter(button.dataset.geoFilter); }
    if (button.hasAttribute('data-geo-previous')) { stopTour(); step(-1); }
    if (button.hasAttribute('data-geo-next')) { stopTour(); step(1); }
    if (button.hasAttribute('data-geo-unlocated')) { stopTour(); showRegion('unlocated'); }
    if (button.hasAttribute('data-project')) stopTour();
    if (button === tourButton) { touring = !touring; updateTourButton(); scheduleTour(); }
  });
  on(document, 'click', event => { if (pickerOpen && !picker.contains(event.target)) setPickerOpen(false); });
  on(window, 'resize', () => { if (pickerOpen) layoutPicker(); });
  on(window, 'scroll', () => { if (pickerOpen) layoutPicker(); });
  on(picker, 'focusout', event => { if (pickerOpen && !picker.contains(event.relatedTarget)) setPickerOpen(false); });
  on(picker, 'keydown', event => {
    if (event.key === 'Escape' && pickerOpen) { event.preventDefault(); setPickerOpen(false, true); return; }
    if (!['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    if (!pickerOpen) { setPickerOpen(true); return; }
    const available = regionOptions.filter(option => !option.hidden);
    const index = available.indexOf(event.target);
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? available.length - 1
      : (index + (['ArrowDown', 'ArrowRight'].includes(event.key) ? 1 : -1) + available.length) % available.length;
    available[next]?.focus();
  });
  for (const list of all('.geo-project-list')) {
    on(list, 'pointerenter', () => { pointerInCard = true; scheduleTour(); });
    on(list, 'pointerleave', () => { pointerInCard = false; scheduleTour(); });
  }
  on(scene, 'focusin', event => { focusInScene = Boolean(event.target.closest('.geo-project-list')); scheduleTour(); });
  on(scene, 'focusout', event => {
    focusInScene = Boolean(event.relatedTarget?.closest('.geo-project-list'));
    scheduleTour();
  });
  on(document, 'visibilitychange', scheduleTour);
  const observer = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    if (visible) scene.classList.add('geo-entered');
    scheduleTour();
  }, {threshold: .12}) : null;
  observer?.observe(scene);
  if (!observer) { visible = true; scene.classList.add('geo-entered'); }
  showRegion(selected, false);
  return {
    setPaused(value) {
      paused = value;
      if (paused) { touring = false; updateTourButton(); }
      scheduleTour();
    },
    destroy() {
      destroyed = true;
      clearTimeout(timer);
      observer?.disconnect();
      cleanups.forEach(cleanup => cleanup());
      optionsPanel.hidden = true;
      pickerToggle.setAttribute('aria-expanded', 'false');
      for (const marker of markers) marker.inert = false;
    }
  };
}
