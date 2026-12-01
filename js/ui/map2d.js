/* 2D map view. It reads the same state and geometry as the globe so the
   timeline, index, selection and dossier remain in sync across views. */
window.IMP = window.IMP || {};
IMP.Map2D = (function () {
  const NS = 'http://www.w3.org/2000/svg';
  const A = IMP.Atlas, C = IMP.Chronos;
  const W = 1440, H = 740;
  let host, svg, layer, projection, geoPath, tx = 0, ty = 0, scale = 1;
  let dragging = null;

  const el = (name, attrs = {}) => {
    const node = document.createElementNS(NS, name);
    Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
    return node;
  };
  const transform = () => {
    if (!layer) return;
    layer.setAttribute('transform', `translate(${tx} ${ty}) scale(${scale})`);
    layer.querySelectorAll('[data-fixed-scale]').forEach(node => node.setAttribute('transform', `translate(${node.dataset.x} ${node.dataset.y}) scale(${1 / scale})`));
  };
  const applyZoom = (next, px = W / 2, py = H / 2) => {
    const k = Math.max(.8, Math.min(8, next));
    tx = px - (px - tx) * k / scale;
    ty = py - (py - ty) * k / scale;
    scale = k; transform();
  };
  const colorFor = p => p.color || '#d4af37';

  function init(container) {
    host = container;
    svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Historical map of the world' });
    const defs = el('defs'), pattern = el('pattern', { id: 'mapGrid', width: 48, height: 48, patternUnits: 'userSpaceOnUse' });
    pattern.append(el('path', { d: 'M 48 0 L 0 0 0 48', fill: 'none', stroke: 'rgba(131,103,68,.09)', 'stroke-width': '.7' }));
    defs.append(pattern); svg.append(defs);
    svg.append(el('rect', { width: W, height: H, fill: '#e9e3d6' }));
    svg.append(el('rect', { width: W, height: H, fill: 'url(#mapGrid)' }));
    projection = d3.geoEqualEarth().fitExtent([[24, 18], [W - 24, H - 18]], { type: 'Sphere' });
    geoPath = d3.geoPath(projection);
    layer = el('g', { class: 'map-world' }); svg.append(layer);
    host.replaceChildren(svg);

    svg.addEventListener('wheel', e => {
      e.preventDefault(); const p = localPoint(e); applyZoom(scale * (e.deltaY < 0 ? 1.16 : 1 / 1.16), p[0], p[1]);
    }, { passive: false });
    svg.addEventListener('pointerdown', e => {
      if (e.target.closest('[data-map-kind]')) return;
      dragging = { p: localPoint(e), x: tx, y: ty };
      svg.setPointerCapture(e.pointerId); svg.classList.add('dragging');
    });
    svg.addEventListener('pointermove', e => {
      if (!dragging) return;
      const p = localPoint(e); tx = dragging.x + p[0] - dragging.p[0]; ty = dragging.y + p[1] - dragging.p[1]; transform();
    });
    const end = () => { dragging = null; svg.classList.remove('dragging'); };
    svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
    document.getElementById('mapControls').addEventListener('click', e => {
      const b = e.target.closest('[data-map-zoom]');
      if (!b || IMP.App?.state.mapMode !== '2d') return;
      if (b.dataset.mapZoom === 'fit') fit();
      else applyZoom(scale * (b.dataset.mapZoom === 'in' ? 1.35 : 1 / 1.35));
    });
    fit();
  }
  function localPoint(e) {
    const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
    const q = p.matrixTransform(svg.getScreenCTM().inverse()); return [q.x, q.y];
  }
  function fit() { tx = 0; ty = 0; scale = 1; transform(); }
  function zoomTo(lat, lng, factor = 2.25) {
    const p = projection([lng, lat]); if (!p) return;
    tx = W / 2 - p[0] * factor; ty = H / 2 - p[1] * factor; scale = factor; transform();
  }
  function flyToBox(box) {
    let [x0, y0, x1, y1] = box;
    if (x1 < x0) x1 += 360;
    const pts = [[x0, y0], [x0, y1], [x1, y0], [x1, y1]].map(p => projection(p));
    if (pts.some(p => !p || !isFinite(p[0]) || !isFinite(p[1]))) return;
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    const bw = Math.max(1, Math.max(...xs) - Math.min(...xs)), bh = Math.max(1, Math.max(...ys) - Math.min(...ys));
    const k = Math.max(.8, Math.min(8, Math.min(W * .62 / bw, H * .62 / bh)));
    tx = W / 2 - (Math.min(...xs) + Math.max(...xs)) / 2 * k;
    ty = H / 2 - (Math.min(...ys) + Math.max(...ys)) / 2 * k;
    scale = k; transform();
  }

  function mapFeature(f, type, data, attrs = {}) {
    const d = geoPath(f);
    if (!d) return;
    const path = el('path', { d, ...attrs, 'data-map-kind': type, 'data-map-id': data.id || data.__ref?.id || '' });
    const title = el('title'); title.textContent = data.n || data.__ref?.n || data.properties?.name || ''; path.append(title);
    path.addEventListener('click', e => {
      e.stopPropagation();
      if (type === 'polity') IMP.App.select({ type: 'polity', id: data.__ref.id }, { fly: true });
      else if (type === 'territory') IMP.App.select({ type: 'territory', id: data.__key }, { fly: true });
    });
    layer.append(path);
  }
  function routeLine(points) {
    return geoPath({ type: 'LineString', coordinates: points });
  }
  function render() {
    if (!layer || !IMP.App) return;
    const s = IMP.App.state, t = s.t;
    layer.replaceChildren();
    layer.append(el('path', { d: geoPath({ type: 'Sphere' }), fill: '#dcebe7', stroke: '#829d98', 'stroke-width': '1.2' }));
    // Neutral geographic context stays visible in every era; historical fills sit above it.
    IMP.GlobeView.features.forEach(f => mapFeature(f, 'base', f, { fill: '#f2eddf', stroke: '#c7bda8', 'stroke-width': '.55' }));
    const snapshot = IMP.GlobeView.mapLayers();
    snapshot.polygons.forEach(f => {
      const st = snapshot.styles.get(f);
      if (!st) return;
      mapFeature(f, f.__kind === 'ledger' ? 'territory' : 'polity', f,
        { fill: st.cap, stroke: st.stroke, 'stroke-width': f.__ref ? '1.15' : '.9', 'vector-effect': 'non-scaling-stroke', opacity: '.96' });
    });
    if (s.routes) {
      const routes = snapshot.paths;
      routes.forEach(p => {
        if (p.r) {
          const d = routeLine(p.seg); if (!d) return;
          const alpha = p.ghost ? .25 : p.dimmed ? .25 : .92;
          const path = el('path', { d, class: 'map-route' + (p.sel ? ' selected' : ''), stroke: colorFor(p.r), opacity: alpha,
            'stroke-dasharray': p.r.cat === 'slave' ? '5 4' : p.ghost ? '3 5' : '', 'data-map-kind': 'route', 'data-map-id': p.r.id });
          const title = el('title'); title.textContent = `${p.r.n} · ${p.r.s}–${p.r.e}`; path.append(title);
          path.addEventListener('click', e => { e.stopPropagation(); IMP.App.select({ type: 'route', id: p.r.id }, { fly: true }); });
          layer.append(path);
          // Multi-leg routes have a terminus on every leg; label only named
          // destinations, never substitute raw coordinates for place names.
          endpoint(p.r, Number(p.key.split(':').pop()));
        } else if (p.m) {
          const d = routeLine(p.seg); if (d) layer.append(el('path', { d, class: 'map-meridian' }));
        }
      });
    }
    if (scale > 1.75) {
      A.polities.forEach(p => {
        if (!A.polityActive(p, t)) return;
        const pt = projection([p.lbl.lng, p.lbl.lat]); if (!pt) return;
        const g = el('g', { class: 'map-label' + (s.sel?.type === 'polity' && s.sel.id === p.id ? ' selected' : ''), 'data-fixed-scale': '1', 'data-x': pt[0], 'data-y': pt[1] });
        const text = el('text', { 'text-anchor': 'middle', fill: colorFor(p), 'font-size': '10', 'font-family': 'Inter, sans-serif' }); text.textContent = p.n;
        g.append(el('circle', { r: 2.2, fill: colorFor(p), opacity: '.9' }), text);
        text.setAttribute('y', '-6'); g.dataset.mapKind = 'polity'; g.dataset.mapId = p.id;
        g.addEventListener('click', e => { e.stopPropagation(); IMP.App.select({ type: 'polity', id: p.id }, { fly: true }); });
        layer.append(g);
      });
    }
    transform();
  }
  function endpoint(r, index) {
    const segment = r.segs[index] || r.pts, point = segment[segment.length - 1], xy = projection(point);
    if (!xy) return;
    const label = (r.destinations?.[index] || (!r.segs || r.segs.length === 1 ? r.destination : '') || '').replace(/^\s*→\s*/, '').trim();
    const g = el('g', { class: 'route-endpoint', 'data-fixed-scale': '1', 'data-x': xy[0], 'data-y': xy[1], 'data-map-kind': 'route', 'data-map-id': r.id });
    g.append(el('circle', { r: 4.1, class: 'endpoint-dot' }));
    if (label) { const txt = el('text', { x: 8, y: -8 }); txt.textContent = label; g.append(txt); }
    const title = el('title'); title.textContent = label ? `${r.n} · destination: ${label}` : `${r.n} · endpoint shown approximately; destination not recorded`; g.append(title);
    g.setAttribute('aria-label', title.textContent);
    g.addEventListener('click', e => { e.stopPropagation(); IMP.App.select({ type: 'route', id: r.id }, { fly: true }); });
    layer.append(g);
  }
  return { init, render, fit, applyZoom, zoomTo, flyToBox, get scale() { return scale; } };
})();
