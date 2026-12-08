const canvas = document.querySelector('#sculpture');
const context = canvas.getContext('2d');
const pause = document.querySelector('.motion-control');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');

if (context) {
  const ringCount = 120;
  const tubeCount = 20;
  const vertices = [];
  const faces = [];
  for (let ring = 0; ring < ringCount; ring++) {
    const angle = ring * Math.PI * 2 / ringCount;
    for (let side = 0; side < tubeCount; side++) {
      const twist = side * Math.PI * 2 / tubeCount + 2 * angle;
      const radius = 1.08 + .33 * Math.cos(twist) + .14 * Math.cos(3 * angle);
      vertices.push([
        radius * Math.cos(angle),
        radius * Math.sin(angle),
        .37 * Math.sin(twist) + .35 * Math.sin(3 * angle),
      ]);
      const next = (ring + 1) % ringCount;
      const outer = (side + 1) % tubeCount;
      faces.push([ring * tubeCount + side, next * tubeCount + side,
        next * tubeCount + outer, ring * tubeCount + outer]);
    }
  }

  let width = 0;
  let height = 0;
  let frame = 0;
  let previous = 0;
  let phase = .4;
  let visible = false;
  let paused = false;
  let targetX = 0;
  let targetY = 0;
  let tiltX = 0;
  let tiltY = 0;

  function draw() {
    const narrow = width <= 760;
    const cx = width * (narrow ? .61 : .73);
    const cy = height * (narrow ? .35 : .49);
    const scale = Math.min(width, height) * (narrow ? .29 : .32);
    const turn = phase * .63 + tiltX;
    const tilt = .54 + .25 * Math.sin(phase) + tiltY;
    const cyaw = Math.cos(turn);
    const syaw = Math.sin(turn);
    const cpitch = Math.cos(tilt);
    const spitch = Math.sin(tilt);
    const points = vertices.map(([x, y, z]) => {
      const rx = x * cyaw + z * syaw;
      const rz = z * cyaw - x * syaw;
      return [rx, y * cpitch - rz * spitch, y * spitch + rz * cpitch];
    });

    context.clearRect(0, 0, width, height);
    context.fillStyle = '#e4ddd33c';
    for (let y = 34; y < height - 22; y += 19) {
      for (let x = 32; x < width - 22; x += 19) context.fillRect(x, y, 1, 1);
    }

    const projected = points.map(([x, y, z]) => {
      const perspective = 4.8 / (4.8 - z);
      return [cx + x * scale * perspective, cy + y * scale * perspective];
    });
    const surfaces = [];
    for (const indices of faces) {
      const [a, b, c] = indices.map(index => points[index]);
      const u = b.map((value, index) => value - a[index]);
      const v = c.map((value, index) => value - a[index]);
      const nx = u[1] * v[2] - u[2] * v[1];
      const ny = u[2] * v[0] - u[0] * v[2];
      const nz = u[0] * v[1] - u[1] * v[0];
      if (nz <= 0) continue;
      const light = Math.max(0, (-.3 * nx - .5 * ny + .8 * nz) / Math.hypot(nx, ny, nz));
      surfaces.push({indices, light, depth: (a[2] + b[2] + c[2]) / 3});
    }
    surfaces.sort((a, b) => a.depth - b.depth).forEach(({indices, light}) => {
      const [first, ...rest] = indices.map(index => projected[index]);
      context.beginPath();
      context.moveTo(...first);
      rest.forEach(point => context.lineTo(...point));
      context.closePath();
      const sheen = Math.pow(light, 4);
      context.fillStyle = 'hsl(28 12% ' + (12 + light * 19 + sheen * 40) + '%)';
      context.strokeStyle = context.fillStyle;
      context.lineWidth = .85;
      context.stroke();
      context.fill();
    });
  }

  function active() {
    return visible && !paused && !reduced.matches && !document.hidden;
  }

  function animate(time) {
    frame = 0;
    phase += previous ? Math.min(time - previous, 35) / 2900 : 0;
    previous = time;
    tiltX += (targetX - tiltX) * .085;
    tiltY += (targetY - tiltY) * .085;
    draw();
    if (active()) frame = requestAnimationFrame(animate);
  }

  function sync() {
    if (active() && !frame) frame = requestAnimationFrame(animate);
    if (!active()) {
      cancelAnimationFrame(frame);
      frame = 0;
      previous = 0;
    }
    pause.hidden = reduced.matches;
    const russian = document.documentElement.lang === 'ru';
    const labels = russian ? ['Приостановить анимацию', 'Включить анимацию'] : ['Анимацияны тоқтату', 'Анимацияны қосу'];
    pause.textContent = labels[Number(paused)];
  }

  new ResizeObserver(() => {
    const bounds = canvas.getBoundingClientRect();
    width = bounds.width;
    height = bounds.height;
    const density = Math.min(devicePixelRatio, 2);
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    context.setTransform(density, 0, 0, density, 0, 0);
    draw();
  }).observe(canvas);

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(canvas);

  canvas.addEventListener('pointermove', event => {
    if (!active() || !finePointer.matches) return;
    const bounds = canvas.getBoundingClientRect();
    targetX = ((event.clientX - bounds.left) / width - .5) * .85;
    targetY = ((event.clientY - bounds.top) / height - .5) * -.72;
  });
  canvas.addEventListener('pointerleave', () => { targetX = targetY = 0; });
  pause.addEventListener('click', () => { paused = !paused; sync(); });
  reduced.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  document.addEventListener('portfolio:language', sync);
}

for (const project of document.querySelectorAll('.project-link')) {
  function resetTilt() {
    project.style.removeProperty('--rx');
    project.style.removeProperty('--ry');
  }
  project.addEventListener('pointermove', event => {
    if (reduced.matches || !finePointer.matches) return;
    const bounds = project.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - .5;
    const y = (event.clientY - bounds.top) / bounds.height - .5;
    project.style.setProperty('--rx', -y * 7 + 'deg');
    project.style.setProperty('--ry', x * 8 + 'deg');
  });
  project.addEventListener('pointerleave', resetTilt);
  reduced.addEventListener('change', resetTilt);
}
