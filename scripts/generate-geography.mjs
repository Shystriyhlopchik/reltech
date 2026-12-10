import fs from 'node:fs';
import {geographyRegions, unlocatedProjects, projectCountLabel} from '../src/content/project-geography.js';
import {projectVoltage, projectTitle} from './project-voltage.mjs';
import {actionIcon} from './action-icons.mjs';

// Lambert conformal conic, parallels 50/70 N, central meridian 100 E.
// Unwrap the antimeridian so Chukotka stays attached to the rest of Russia.
const rad = Math.PI / 180;
const phi1 = 50 * rad, phi2 = 70 * rad;
const n = Math.log(Math.cos(phi1) / Math.cos(phi2)) /
  Math.log(Math.tan(Math.PI / 4 + phi2 / 2) / Math.tan(Math.PI / 4 + phi1 / 2));
const factor = Math.cos(phi1) * Math.tan(Math.PI / 4 + phi1 / 2) ** n / n;
function raw([longitude, latitude]) {
  const lon = longitude < 0 ? longitude + 360 : longitude;
  const rho = factor / Math.tan(Math.PI / 4 + latitude * rad / 2) ** n;
  return [rho * Math.sin(n * (lon - 100) * rad), rho * Math.cos(n * (lon - 100) * rad)];
}
const shape = JSON.parse(fs.readFileSync(new URL('../source-artwork/maps/russia-natural-earth.geojson', import.meta.url), 'utf8'));
const rawRings = shape.geometry.coordinates.flatMap(polygon => polygon.map(ring => ring.map(raw)));
const points = rawRings.flat();
const xs = points.map(p => p[0]), ys = points.map(p => p[1]);
const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
const scale = Math.min(1080 / (maxX - minX), 510 / (maxY - minY));
const offsetX = (1200 - (maxX - minX) * scale) / 2;
const offsetY = (650 - (maxY - minY) * scale) / 2;
const fit = ([x, y]) => [offsetX + (x - minX) * scale, offsetY + (y - minY) * scale];
export const projectCoordinate = coordinate => fit(raw(coordinate));
const pair = point => point.map(v => v.toFixed(1)).join(',');

// Simplify in screen space; the original geographic geometry stays in source-artwork.
function simplify(points, tolerance = .55) {
  if (points.length <= 3) return points;
  const a = points[0], b = points.at(-1);
  let farthest = 0, index = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const p = points[i], dx = b[0] - a[0], dy = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
    const distance = Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
    if (distance > farthest) { farthest = distance; index = i; }
  }
  return farthest > tolerance ? [...simplify(points.slice(0, index + 1), tolerance).slice(0, -1), ...simplify(points.slice(index), tolerance)] : [a, b];
}
const outline = rawRings.map(ring => simplify(ring.map(fit))).filter(ring => ring.length > 3)
  .map(ring => `M${ring.map(pair).join('L')}Z`).join('');
const line = points => `M${points.map(point => pair(projectCoordinate(point))).join('L')}`;
const graticule = [45, 55, 65, 75].map(lat => line(Array.from({length: 171}, (_, i) => [20 + i, lat])))
  .concat([30, 60, 90, 120, 150, 180].map(lon => line(Array.from({length: 45}, (_, i) => [lon, 40 + i])))).join('');
const escape = text => String(text).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const hub = projectCoordinate(geographyRegions.find(region => region.hub).coordinates);

export function generateGeography(projects) {
  const mappedCount = geographyRegions.reduce((total, region) => total + region.projects.length, 0);
  const counts = new Map(geographyRegions.map(region => [region.id, region.projects.length]));
  const markers = geographyRegions.map(region => {
    const [x, y] = projectCoordinate(region.coordinates);
    const initial = region.hub;
    return `<button type="button" class="geo-marker${region.pending ? ' geo-marker-pending' : ''}${initial ? ' is-selected geo-marker-hub' : ''}" data-geo-region="${region.id}" aria-pressed="${initial ? 'true' : 'false'}" aria-controls="geo-detail" aria-label="${escape(region.name)}: ${region.pending ? 'данные об объектах готовятся' : `${projectCountLabel(counts.get(region.id))} в портфолио`}" style="left:${(x / 12).toFixed(3)}%;top:${(y / 6.5).toFixed(3)}%;--label-x:${region.label[0]}px;--label-y:${region.label[1]}px"><span class="geo-marker-ring" aria-hidden="true"></span><span class="geo-marker-core" aria-hidden="true">${region.pending ? '' : counts.get(region.id)}</span><span class="geo-marker-label" aria-hidden="true">${escape(region.name)}${region.hub ? '<small>БАЗА КОМАНДЫ</small>' : ''}</span></button>`;
  }).join('');
  const routes = geographyRegions.filter(region => !region.hub && !region.pending).map((region, i) => {
    const point = projectCoordinate(region.coordinates);
    const control = [(hub[0] + point[0]) / 2, Math.min(hub[1], point[1]) - Math.min(110, Math.abs(point[0] - hub[0]) * .22)];
    return `<g class="geo-route" data-geo-route="${region.id}" style="--route-delay:${i * 90}ms"><path class="geo-route-base" d="M${pair(hub)}Q${pair(control)} ${pair(point)}" pathLength="1"/><path class="geo-route-flow" d="M${pair(hub)}Q${pair(control)} ${pair(point)}" pathLength="1"/></g>`;
  }).join('');
  const selectableRegions = [...geographyRegions, {id: 'unlocated', name: 'География уточняется', projects: unlocatedProjects}];
  const regionOptions = selectableRegions.map(region => `<button type="button" class="geo-region-option" data-geo-option="${region.id}" data-geo-name="${escape(region.name)}"${region.pending ? ' data-geo-pending' : ''} aria-pressed="${Boolean(region.hub)}"><span>${escape(region.name)}</span><span class="geo-option-count" data-geo-option-count>${region.pending ? 'Скоро' : region.projects.length}</span></button>`).join('');
  const initialRegion = geographyRegions.find(region => region.hub);
  const regionPanels = selectableRegions.map(region => {
    const records = region.projects.map(id => projects.find(project => project.id === id));
    return `<div data-geo-panel="${region.id}"${region.hub ? '' : ' hidden'}><p class="geo-panel-kicker">${region.hub ? 'База команды · Поволжье' : region.pending ? 'География расширяется' : region.id === 'unlocated' ? 'Из портфолио команды' : 'Объекты из опыта команды'}</p><h3>${escape(region.name)}</h3><p class="geo-panel-meta">${region.pending ? 'Данные об объектах готовятся к публикации.' : region.id === 'unlocated' ? 'Для этих объектов в портфолио пока указан только регион.' : 'Выберите объект, чтобы посмотреть состав работ.'}</p><div class="geo-project-list">${records.map(project => `<button type="button" class="geo-project" data-project="${project.id}" data-geo-category="${escape(project.category)}"><span class="geo-project-type">${escape(project.category)}<span>${escape(project.years || 'Опыт команды')}</span></span><strong>${escape(projectTitle(project))}</strong><span class="geo-project-voltage"><span>Класс напряжения</span><b>${escape(projectVoltage(project))}</b></span><span class="geo-project-city">${escape(project.location)}<span class="geo-project-more" aria-hidden="true">Подробнее</span></span></button>`).join('')}</div>${region.pending ? '<div class="geo-pending-note"><span aria-hidden="true">＋</span><p>Здесь появятся названия объектов и выполненные работы.</p></div>' : '<p class="geo-empty" data-geo-empty hidden>В этой категории объектов нет. Выберите другую категорию или регион.</p>'}</div>`;
  }).join('');
  return `<section class="geography-section" id="geography" aria-labelledby="geography-title" data-geography-map>
    <div class="shell">
      <div class="geo-heading"><div><p class="eyebrow light"><span class="geo-status-dot" aria-hidden="true"></span>География проектов</p><h2 id="geography-title">Масштаб страны.<br><span>Точность в каждой точке.</span></h2></div><div class="geo-summary"><strong>${projects.length}<span>объектов<br>в портфолио</span></strong><p>От Калининграда до Сахалина.</p></div></div>
      <div class="geo-toolbar"><div class="geo-filters" role="group" aria-label="Объекты на карте по отрасли">${['Все', 'Энергетика', 'Нефтегаз', 'Промышленность', 'Инфраструктура'].map((category, i) => `<button type="button" data-geo-filter="${category}" class="${i ? '' : 'is-active'}" aria-pressed="${!i}">${category}</button>`).join('')}</div><span class="geo-coverage" data-geo-coverage>${projectCountLabel(mappedCount)} на карте</span></div>
      <div class="geo-region-picker" data-geo-picker><span class="geo-picker-label" id="geo-picker-label">Выберите регион</span><button type="button" class="geo-picker-toggle" data-geo-picker-toggle aria-expanded="false" aria-controls="geo-region-options" aria-labelledby="geo-picker-label geo-picker-name geo-picker-count"><span class="geo-picker-name" id="geo-picker-name" data-geo-picker-name>${escape(initialRegion.name)}</span><span class="geo-picker-count" id="geo-picker-count" data-geo-picker-count>${projectCountLabel(initialRegion.projects.length)}</span><span class="geo-picker-chevron" aria-hidden="true"></span></button><div class="geo-region-options" id="geo-region-options" data-geo-options hidden><div class="geo-options-heading"><span>Регионы проектов</span><span data-geo-options-category>Все отрасли</span></div><div class="geo-region-grid" role="group" aria-label="Выбор региона">${regionOptions}</div></div></div>
      <div class="geo-workspace">
        <div class="geo-map-area"><div class="geo-map-topline"><span>РОССИЯ / ГЕОГРАФИЯ ОПЫТА</span><span aria-hidden="true">56°08′ N · 47°15′ E / ЧЕБОКСАРЫ</span></div>
          <div class="geo-map-canvas"><svg class="geo-map-svg" viewBox="0 0 1200 650" role="img" aria-labelledby="geo-map-title geo-map-description"><title id="geo-map-title">Карта России от Калининграда до Сахалина</title><desc id="geo-map-description">Точки объединяют объекты по городам и регионам. Для выбора используйте кнопки на карте или список регионов. Калининград и Сахалин ожидают публикации данных.</desc><defs><path id="geo-land" d="${outline}"/><linearGradient id="geo-land-fill" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#1c4a66"/><stop offset="1" stop-color="#0d293e"/></linearGradient><linearGradient id="geo-edge" x1="0" y1="0" x2="1" y2=".5"><stop stop-color="#5898b6"/><stop offset=".5" stop-color="#9bcdd3"/><stop offset="1" stop-color="#43748c"/></linearGradient><pattern id="geo-dots" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r=".75" fill="#8ac0d3" opacity=".28"/></pattern><clipPath id="geo-clip"><use href="#geo-land"/></clipPath></defs><use class="geo-land-shadow" href="#geo-land" transform="translate(0 9)"/><use href="#geo-land" fill="url(#geo-land-fill)"/><use href="#geo-land" fill="url(#geo-dots)"/><path class="geo-graticule" d="${graticule}" clip-path="url(#geo-clip)"/><use class="geo-land-edge" href="#geo-land" fill="none" stroke="url(#geo-edge)"/><g class="geo-routes" aria-hidden="true">${routes}</g><text class="geo-sea" x="700" y="72">СЕВЕРНЫЙ ЛЕДОВИТЫЙ ОКЕАН</text><text class="geo-sea" x="1050" y="548">ТИХИЙ ОКЕАН</text></svg>${markers}</div>
          <div class="geo-map-bottomline"><div class="geo-legend"><span><i></i>Объекты портфолио</span><span><i class="pending"></i>Данные готовятся</span></div><button type="button" class="geo-unlocated" data-geo-unlocated>${actionIcon('list')}Ещё ${projectCountLabel(unlocatedProjects.length)}</button></div>
        </div>
        <aside class="geo-detail" id="geo-detail" aria-label="Объекты выбранного региона">${regionPanels}<div class="geo-navigation"><button type="button" data-geo-previous aria-label="Предыдущий регион">←</button><button type="button" class="geo-tour" data-geo-tour aria-pressed="false"><span aria-hidden="true">▷</span><span data-geo-tour-label>Обзор карты</span></button><button type="button" data-geo-next aria-label="Следующий регион">→</button></div></aside>
      </div>
      <div class="geo-footnote"><p>Точки обозначают города и регионы. Линии показывают географию работы команды из Чебоксар.</p><span>Картографическая основа: Natural Earth</span></div><p class="sr-only" data-geo-announcement role="status" aria-live="polite"></p>
    </div>
  </section>`;
}
