import {projectCountLabel} from '../content/project-geography.js';

/** The map uses static local SVG geometry; no map service or runtime download. */
export function createGeographyMap(scene) {
  const all = selector => [...scene.querySelectorAll(selector)];
  const find = selector => scene.querySelector(selector);
  const markers = all('[data-geo-region]');
  const panels = all('[data-geo-panel]');
  const filters = all('[data-geo-filter]');
  const routes = all('[data-geo-route]');
  const select = find('[data-geo-select]');
  const tourButton = find('[data-geo-tour]');
  const announcements = find('[data-geo-announcement]');
  const cleanups = [];
  let selected = 'cheboksary', category = 'Все';
  let paused = true, visible = false, touring = false, timer = null, destroyed = false;
  let pointerInCard = false, focusInScene = false;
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
    if (!active || !touring || pointerInCard || focusInScene || destroyed) return;
    timer = setTimeout(() => { step(1, false); scheduleTour(); }, 6000);
  }
  function updateTourButton() {
    tourButton.setAttribute('aria-pressed', String(touring));
    find('[data-geo-tour-label]').textContent = touring ? 'Пауза обзора' : 'Обзор карты';
    tourButton.querySelector('span').textContent = touring ? 'Ⅱ' : '▷';
  }
  function showRegion(id, announce = true) {
    selected = id;
    select.value = id;
    for (const panel of panels) panel.hidden = panel.dataset.geoPanel !== id;
    for (const marker of markers) {
      const active = marker.dataset.geoRegion === id;
      marker.classList.toggle('is-selected', active);
      marker.setAttribute('aria-pressed', String(active));
    }
    for (const route of routes) route.classList.toggle('is-selected', route.dataset.geoRoute === id);
    const index = markers.findIndex(marker => marker.dataset.geoRegion === id);
    find('[data-geo-index]').textContent = index < 0 ? `— / ${markers.length}` : `${String(index + 1).padStart(2, '0')} / ${markers.length}`;
    if (announce) {
      const panel = panels.find(panel => panel.dataset.geoPanel === id);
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
      const option = [...select.options].find(option => option.value === id);
      option.disabled = unavailable;
      if (!pending) {
        marker.querySelector('.geo-marker-core').textContent = String(count);
        const name = marker.querySelector('.geo-marker-label').firstChild.textContent;
        marker.setAttribute('aria-label', `${name}: ${projectCountLabel(count)} в портфолио`);
        option.textContent = `${name} · ${count}`;
      }
      total += count;
      const route = routes.find(route => route.dataset.geoRoute === id);
      if (route) route.classList.toggle('is-filtered', unavailable);
    }
    find('[data-geo-coverage]').textContent = `${projectCountLabel(total)} на карте`;
    const currentMarker = markers.find(marker => marker.dataset.geoRegion === selected);
    if (currentMarker?.disabled) showRegion(eligibleRegions()[0], false);
    const panel = panels.find(panel => panel.dataset.geoPanel === selected);
    announcements.textContent = `${category}. На карте объектов: ${total}. Выбран регион: ${panel.querySelector('h3').textContent}.`;
    scheduleTour();
  }
  const stopTour = () => { touring = false; updateTourButton(); scheduleTour(); };
  on(scene, 'click', event => {
    const button = event.target.closest('button');
    if (!button || !scene.contains(button)) return;
    if (button.hasAttribute('data-geo-region')) { stopTour(); showRegion(button.dataset.geoRegion); }
    if (button.hasAttribute('data-geo-filter')) { stopTour(); setFilter(button.dataset.geoFilter); }
    if (button.hasAttribute('data-geo-previous')) { stopTour(); step(-1); }
    if (button.hasAttribute('data-geo-next')) { stopTour(); step(1); }
    if (button.hasAttribute('data-geo-unlocated')) { stopTour(); showRegion('unlocated'); }
    if (button.hasAttribute('data-project')) stopTour();
    if (button === tourButton) { touring = !touring; updateTourButton(); scheduleTour(); }
  });
  on(select, 'change', () => { stopTour(); showRegion(select.value); });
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
      for (const marker of markers) marker.inert = false;
    }
  };
}
