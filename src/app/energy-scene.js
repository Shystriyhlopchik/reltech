// A conceptual oscillogram, not a recording or a protection timing specification.
export function createEnergyScene(canvas) {
  const context = canvas.getContext('2d');
  if (!context) return {setPaused() {}, destroy() {}};
  const scene = canvas.closest('[data-energy-scene]');
  const replay = scene.querySelector('[data-energy-replay]');
  const status = scene.querySelector('[data-energy-status]');
  const steps = [...scene.querySelectorAll('[data-energy-step]')];
  const duration = 7800;
  const cycleDuration = duration + 2200;
  const faultAt = .37;
  const tripAt = .7;
  let width = 1, height = 1, frame = 0, last = null, elapsed = 0;
  let paused = true, visible = false, initialized = false, staticPreview = false;
  let destroyed = false, font = 'sans-serif';
  const clamp = value => Math.max(0, Math.min(1, value));
  const colors = {normal: '#8dbdff', fault: '#f3bc80', trip: '#8bddaa', grid: '#87a9c0', label: '#b9cddd'};

  function signal(position) {
    const amplitude = position < faultAt ? .12 : position < tripAt ? .31 : .05 * Math.exp(-(position - tripAt) * 46);
    return Math.sin(position * 50) * amplitude;
  }
  function stroke(points, color, lineWidth = 1, opacity = 1, dash = []) {
    context.save();
    context.globalAlpha = opacity;
    context.strokeStyle = color;
    context.lineWidth = lineWidth;
    context.setLineDash(dash);
    context.beginPath();
    points.forEach(([x, y], index) => index ? context.lineTo(x, y) : context.moveTo(x, y));
    context.stroke();
    context.restore();
  }
  function dot(x, y, color, radius = 3, glow = false) {
    context.save();
    if (glow) { context.shadowColor = color; context.shadowBlur = 12; }
    context.fillStyle = color;
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }
  function updateLabels(progress) {
    const phase = progress < faultAt ? 0 : progress < tripAt ? 1 : 2;
    scene.dataset.phase = String(phase);
    scene.dataset.playback = paused ? 'paused' : elapsed >= duration ? 'complete' : 'playing';
    for (const [index, step] of steps.entries()) {
      if (index === phase) step.setAttribute('aria-current', 'step');
      else step.removeAttribute('aria-current');
      step.classList.toggle('is-complete', index < phase);
    }
    const message = paused && !staticPreview ? 'Анимация приостановлена' :
      ['Штатный сигнал', 'Защита обнаружила нарушение', 'Отключение · событие записано'][phase];
    if (status.textContent !== message) status.textContent = message;
    replay.disabled = paused;
  }
  function draw() {
    const progress = clamp(elapsed / duration);
    const left = 8, right = Math.max(left + 1, width - 8), top = 27, bottom = Math.max(top + 1, height - 29);
    const span = right - left, mid = (top + bottom) / 2, plotHeight = bottom - top;
    const xAt = position => left + span * position;
    const yAt = position => mid + signal(position) * plotHeight;
    context.clearRect(0, 0, width, height);

    for (let row = 0; row <= 4; row++) {
      const y = top + plotHeight * row / 4;
      stroke([[left, y], [right, y]], colors.grid, 1, row === 2 ? .22 : .1);
    }
    const columns = width < 380 ? 6 : 9;
    for (let column = 0; column <= columns; column++) {
      const x = left + span * column / columns;
      stroke([[x, top], [x, bottom]], colors.grid, 1, .09);
    }
    if (progress > faultAt) {
      context.save();context.globalAlpha = .045;context.fillStyle = colors.fault;
      context.fillRect(xAt(faultAt), top, xAt(Math.min(progress, tripAt)) - xAt(faultAt), plotHeight);
      context.restore();
    }
    const segments = [[0, faultAt, colors.normal], [faultAt, tripAt, colors.fault], [tripAt, 1, colors.trip]];
    for (const [start, end, color] of segments) {
      const path = limit => {
        const points = [];
        const lastPosition = Math.min(end, limit);
        if (lastPosition <= start) return;
        for (let x = xAt(start); x < xAt(lastPosition); x += 1.5) {
          const position = (x - left) / span;
          points.push([x, yAt(position)]);
        }
        points.push([xAt(lastPosition), yAt(lastPosition)]);
        return points;
      };
      stroke(path(end), color, 1.5, .2);
      const active = path(progress);
      if (active) stroke(active, color, 1.9);
    }
    for (const [position, color] of [[faultAt, colors.fault], [tripAt, colors.trip]]) {
      const reached = progress >= position;
      stroke([[xAt(position), top - 3], [xAt(position), bottom + 3]], color, 1, reached ? .65 : .2, [3, 5]);
      if (reached) dot(xAt(position), top - 6, color, 2.5);
    }
    if (elapsed > 0 && elapsed < duration && !staticPreview) {
      const x = xAt(progress);
      const color = progress < faultAt ? colors.normal : progress < tripAt ? colors.fault : colors.trip;
      stroke([[x, top], [x, bottom]], colors.label, 1, .45);
      dot(x, yAt(progress), color, 3.5, !paused);
    }
    context.fillStyle = colors.label;
    context.font = `11px ${font}`;
    context.textAlign = 'left';context.fillText('Сигнал', left, 13);
    context.textAlign = 'right';context.fillText('Время →', right, height - 7);
    updateLabels(progress);
  }
  function tick(time) {
    frame = 0;
    if (destroyed || paused || !visible || document.hidden) return;
    const previousElapsed = elapsed;
    if (last !== null) elapsed = (elapsed + Math.min(time - last, 80)) % cycleDuration;
    last = time;
    // Keep the completed event briefly, then repeat without repainting the hold.
    if (previousElapsed < duration || elapsed < duration) draw();
    frame = requestAnimationFrame(tick);
  }
  function update() {
    cancelAnimationFrame(frame);frame = 0;last = null;
    draw();
    if (!destroyed && initialized && !paused && visible && !document.hidden) frame = requestAnimationFrame(tick);
  }
  function resize() {
    const rect = canvas.getBoundingClientRect();
    width = Math.max(rect.width, 1);height = Math.max(rect.height, 1);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);canvas.height = Math.round(height * dpr);
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    font = getComputedStyle(canvas).fontFamily;
    draw();
  }
  function restart() {
    if (paused || destroyed) return;
    elapsed = 0;staticPreview = false;update();
  }
  const resizeObserver = new ResizeObserver(resize);resizeObserver.observe(canvas);
  const observer = new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting && entries[0].intersectionRatio >= .35;
    update();
  }, {threshold: [0, .35]});
  observer.observe(canvas);
  replay.addEventListener('click', restart);
  document.addEventListener('visibilitychange', update);
  resize();
  return {
    setPaused(value) {
      if (destroyed) return;
      if (!initialized && value) { elapsed = duration;staticPreview = true; }
      if (staticPreview && !value) { elapsed = 0;staticPreview = false; }
      initialized = true;paused = value;update();
    },
    destroy() {
      destroyed = true;cancelAnimationFrame(frame);
      resizeObserver.disconnect();observer.disconnect();
      replay.removeEventListener('click', restart);
      document.removeEventListener('visibilitychange', update);
    }
  };
}
