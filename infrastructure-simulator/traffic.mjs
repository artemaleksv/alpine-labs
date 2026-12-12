const NS = 'http://www.w3.org/2000/svg';
const START = [300, 52];
const VIA = [300, 76];
const END_Y = 110;

export function routePoints(index) {
  if (!Number.isInteger(index) || index < 0) throw new RangeError('Invalid server index');
  const x = 100 + index * 200;
  return [START, VIA, [x, VIA[1]], [x, END_Y]];
}

export function routePath(index) {
  const points = routePoints(index);
  return `M${points[0][0]} ${points[0][1]} V${points[1][1]} H${points[2][0]} V${points[3][1]}`;
}

export function packetPosition(index, progress) {
  if (!Number.isFinite(progress)) throw new RangeError('Invalid progress');
  const points = routePoints(index);
  const distances = points.slice(1).map((point, i) => Math.hypot(point[0] - points[i][0], point[1] - points[i][1]));
  const total = distances.reduce((sum, length) => sum + length, 0);
  let remaining = Math.max(0, Math.min(1, progress)) * total;
  for (let i = 0; i < distances.length; i++) {
    if (remaining <= distances[i] || i === distances.length - 1) {
      const fraction = distances[i] === 0 ? 1 : Math.min(1, remaining / distances[i]);
      return {
        x: points[i][0] + (points[i + 1][0] - points[i][0]) * fraction,
        y: points[i][1] + (points[i + 1][1] - points[i][1]) * fraction
      };
    }
    remaining -= distances[i];
  }
}

export function createTrafficAnimator(svg) {
  let frame = null;
  let marker = null;
  const cancel = () => {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
    marker?.remove();
    marker = null;
  };
  const play = (index) => {
    cancel();
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    marker = document.createElementNS(NS, 'circle');
    marker.setAttribute('r', '5');
    marker.setAttribute('fill', '#739cff');
    marker.setAttribute('stroke', '#fdfdfd');
    marker.setAttribute('stroke-width', '1');
    marker.setAttribute('aria-hidden', 'true');
    svg.append(marker);
    let started = null;
    const tick = (timestamp) => {
      if (started === null) started = timestamp;
      const progress = Math.min(1, (timestamp - started) / 750);
      const point = packetPosition(index, progress);
      marker.setAttribute('cx', String(point.x));
      marker.setAttribute('cy', String(point.y));
      if (progress < 1) frame = requestAnimationFrame(tick);
      else cancel();
    };
    frame = requestAnimationFrame(tick);
  };
  return { play, cancel };
}
