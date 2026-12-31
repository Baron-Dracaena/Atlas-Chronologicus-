/* ============================================================
   ATLAS ADAPTER — turns the Atlas Chronologicus arrays (globals
   POLITIES, ROUTES, CITIES, EVENTS, ERAS, VIEWS, CAT, RCAT) and
   the IMPERIUM epochs into one normalized catalogue the globe,
   panels and audit all read. Nothing downstream touches the raw
   arrays, so the data files stay exactly as editable as before.
   ============================================================ */
window.IMP = window.IMP || {};
IMP.Atlas = (function () {
  const C = IMP.Chronos, G = IMP.Geo;
  const HANDOFF = IMP.HANDOFF;

  /* Atlas colours were mixed for parchment; these are the same
     families lifted for an obsidian ground. Keys are Atlas's. */
  const CAT_DARK = {
    sahel: '#e0a336', forest: '#5fb35a', central: '#9a7ad6', east: '#2fb3a3', south: '#d46aa0',
    nafrica: '#b8b84a', europe: '#6f97e3', samerica: '#e0703d', easia: '#e2566e', steppe: '#9cc43a',
    sasia: '#b867c4', colonial: '#a89d88'
  };
  const RCAT_DARK = { conflict: '#983c3c', explore: '#b35a23', slave: '#c4553a', caravan: '#a5501a', monsoon: '#0e676d', steam: '#3a5888' };

  /* Atlas id → ledger power, from each empire's `atlas` list (plus overlay `power`). */
  const POWER_OF = {};
  Object.values(IMP.EMPIRES).forEach(emp => (emp.atlas || []).forEach(id => { POWER_OF[id] = emp.id; }));

  const SUPERSEDED = new Set(IMP.ATLAS_SUPERSEDED);
  const EXTEND = IMP.ATLAS_EXTEND;

  function normPolity(p, overlay) {
    const power = p.power || POWER_OF[p.id] || null;
    const start = p.s2 || p.s;
    let end = p.e, superseded = false, extended = false;
    if (SUPERSEDED.has(p.id) && p.e >= HANDOFF) { end = HANDOFF - 1; superseded = true; }
    else if (EXTEND[p.id] && p.e === 1914) { end = EXTEND[p.id]; extended = true; }
    const geometry = G.multiFromRings(p.poly);
    const feature = { type: 'Feature', geometry, properties: { id: p.id } };
    const area = d3.geoArea(feature);
    const color = power ? IMP.EMPIRES[power].color : (p.col || CAT_DARK[p.cat] || '#a89d88');
    const bbox = G.bboxOfFeature(feature);
    const lbl = p.lbl ? { lng: p.lbl[0], lat: p.lbl[1] } : G.featureCenter(feature);
    return {
      kind: 'polity', id: p.id, n: p.n, cat: p.cat, s: start, e: end, rawE: p.e, cap: p.cap, note: p.note,
      peoples: !!p.peoples, power, color, overlay: !!overlay, superseded, extended,
      horizon: !superseded && !extended && p.e === 1914,
      feature, area, bbox, lbl, lz: p.lz || 1, pz: p.pz || (area < 0.0025 ? 1.25 : 0),
      __kind: 'atlas'
    };
  }

  const polities = POLITIES.map(p => normPolity(p, false)).concat(IMP.LEDGER_OVERLAYS.map(p => normPolity(p, true)));
  // These rows describe dates covered by the maps, not a people's lifespan.
  for(const [id,m] of Object.entries(WORLD_REGIONS.meta)){
    const windows=WORLD_REGIONS.rows[id],first=windows[0],end=windows.at(-1).to;
    const feature={type:'Feature',geometry:{type:'MultiPolygon',coordinates:first.polys},properties:{id}};
    const [lng,lat]=d3.geoCentroid(feature);
    polities.push({...m,id,kind:'polity',s:first.from,e:end,rawE:end,feature,lbl:{lng,lat},
      bbox:G.bboxOfFeature(feature),area:d3.geoArea(feature),windows,peoples:first.soft,color:CAT_DARK[m.cat]||'#73876a'});
  }
  for(const p of polities){
    if(['tonga_empire','rapa_nui','fiji_kingdom','samoa_kingdom','tahiti_kingdom','hawaii'].includes(p.id))p.cat='pacific';
    if(p.id==='abbasid')p.cat='steppe';
  }
  polities.forEach(p => { p.feature.__ref = p; });
  /* Smaller shapes ride higher so a kingdom inside an empire stays visible. */
  const areas = polities.map(p => p.area).sort((a, b) => a - b);
  polities.forEach(p => { p.areaRank = areas.indexOf(p.area) / Math.max(1, areas.length - 1); });

  const routes = ROUTES.map(r => {
    const segs = (r.segs || [r.pts]).map(seg => G.smooth(seg, 8));
    const all = (r.segs || [r.pts]).flat();
    return {
      kind: 'route', id: r.id, n: r.n, cat: r.cat, s: r.s, e: r.e, note: r.note, dash: !!r.dash, arrow: r.arrow,
      ends: (r.segs || [r.pts]).map((seg,i) => ({
        name: IMP.Termini[r.id]?.[i] || r.destination, ll: seg[seg.length-1]
      })).filter(x => x.name),
      color: RCAT_DARK[r.cat] || '#d4af37', segs, bbox: G.bboxOfPoints(all), raw: all
    };
  });

  const slug = name => name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-');
  const cities = CITIES.map(c => ({ kind: 'city', id: c.id || slug(c.n)+'-'+c.s, n: c.n, lng: c.ll[0], lat: c.ll[1], s: c.s, e: c.e, star: !!c.star, cz: c.cz || 0 }));

  const events = EVENTS.concat(IMP.AMERICAS_EVENTS,WORLD_EVENTS).map(ev => ({ kind: "event", id: ev.id || ev.y+"-"+slug(ev.n), y: ev.y, t: C.bound(ev.d || ev.y, 'start'), d: ev.d || String(ev.y), dating: ev.dating, place: ev.place, sources: ev.sources, n: ev.n, lng: ev.ll && ev.ll[0], lat: ev.ll && ev.ll[1], note: ev.note, links: ev.links, src: ev.y >= HANDOFF ? 'ledger' : 'atlas' }))
    .concat(IMP.EVENTS_MODERN.map(ev => ({ kind: "event", id: ev.id || ev.d+"-"+slug(ev.n), y: C.yearOf(C.bound(ev.d, 'start')), t: C.bound(ev.d, 'start'), d: ev.d, n: ev.n, lng: ev.ll[0], lat: ev.ll[1], note: ev.note, links: ev.links, src: 'ledger' })))
    .sort((a, b) => a.t - b.t);

  for(const ev of events){
    if(!Object.hasOwn(WORLD_CAPTIONS,ev.id))continue;
    const [caption,source]=WORLD_CAPTIONS[ev.id];
    ev.n=caption;
    if(source)ev.sources=[source];
  }
  const regionIds = new Set([...IMP.AMERICAS_EXISTING, ...IMP.AMERICAS_EVENTS.map(e => e.id)]);
  const americas = events.filter(e => regionIds.has(e.id)||e.id.startsWith('world_am_'));
  function region(lon,lat){
    if(!Number.isFinite(lon)||!Number.isFinite(lat)||lat < -58 || lat>78)return 'World';
    if((lon>109&&lat< -10)||((lon< -125&&lat<26||lon< -100&&lat< -15))||lon>157&&lat<26)return 'Pacific';
    if(lon < -30)return (lat<8||lat<12&&lon> -74)&&lon> -82?'South America':'North America';
    if(lon>=42&&(lat>=13||lon>=54)||lon>=34.5&&lat>29&&lat<42)return 'Asia';
    if(lat>=36&&lon<35||lat>=42)return 'Europe';
    return 'Africa';
  }
  const asia=events.filter(e=>region(e.lng,e.lat)==='Asia');

  /* Treaty meridians — Tordesillas (Atlas) and its Pacific twin Zaragoza. */
  const meridians = [
    { n: 'Tordesillas · 1494', lon: TORDESILLAS.lon, s: TORDESILLAS.s, e: TORDESILLAS.e },
    { n: 'Zaragoza · 1529', lon: 142.5, s: 1529, e: 1750 }
  ];

  const chapters=[[800,'Cities & sacred landscapes'],[950,'Courts & trade routes'],[1050,'New urban centres'],[1206,'Mongol expansion'],[1250,'Ocean connections'],[1350,'Plague & renewal'],[1450,'Print & navigation'],[1492,'Atlantic encounters'],[1520,'Conquest & resistance'],[1600,'Merchants & empires'],[1700,'Global trade & forced labour'],[1770,'Revolutions'],[1820,'Independence & industry'],[1880,'Imperial expansion'],[1900,'Reform & revolution'],[1914,'World War I'],[1919,'Mandates & movements'],[1937,'War across continents'],[1945,'Independence & partition'],[1951,'Cold War & decolonisation'],[1957,'March 1957']];
  const eras=chapters.map(([y,n])=>({y,t:y,n,title:n,badge:String(y)}));
  const views = VIEWS.map(v => ({ n: v.n.replace('⤢ ', ''), b: v.b }));

  views.push({n:'Central Asia',b:[48,25,95,54]},{n:'West Asia',b:[32,13,65,43]},
    {n:'Pacific islands',b:[145,-37,225,24]},{n:'Mesoamerica',b:[-110,7,-77,26]},
    {n:'Amazon basin',b:[-79,-20,-46,7]},{n:'Central Andes',b:[-84,-27,-63,-3]});
  // A focus year anchors one episode. It never defines a community's lifespan.
  const people = IMP.AFRICA.people.map(p=>({
    ...p, kind:'people', lng:p.ll[0], lat:p.ll[1],
    t:p.y ?? null, d:p.y ? String(p.y) : null,
    sources:p.refs.map(id=>IMP.AFRICA.sources[id])
  }));
  const africa = people.filter(p=>p.y).sort((a,b)=>a.t-b.t);
  const byId = Object.create(null);
  for (const item of [...events,...cities,...people]) {
    const id = item.id;
    let suffix = 1;
    while (byId[item.kind+':'+item.id]) item.id = id + '-' + (++suffix);
    byId[item.kind+':'+item.id] = item;
  }
  polities.forEach(p => { byId['polity:' + p.id] = p; });
  routes.forEach(r => { byId['route:' + r.id] = r; });

  const yearOfT = t => C.yearOf(t);
  const polityActive = (p, t) => { const y = yearOfT(t); return p.windows ? p.windows.some(r=>r.from<=y&&y<=r.to) : y >= p.s && y <= p.e; };
  const routeActive = (r, t) => { const y = yearOfT(t); return y >= r.s && y <= r.e; };
  const routeGhost = (r, t) => { const y = yearOfT(t); return y > r.e && y <= r.e + 40; };
  const cityActive = (c, t) => { const y = yearOfT(t); return y >= c.s && y <= c.e; };
  const nestedAt = (p, t) => p.overlay || yearOfT(t) >= HANDOFF;

  function eraAt(t) {
    let era = eras[0];
    for (const e of eras) if (t >= e.t) era = e;
    return era;
  }
  function lastEventBefore(t) {
    let best = null;
    for (const ev of events) { if (ev.t <= t) best = ev; else break; }
    return best;
  }

  const CATN = Object.fromEntries(Object.entries(CAT).map(([k, v]) => [k, v.n]));
  Object.assign(CATN,{pacific:'Pacific islands',settings:'Geographic regions',samerica:'Americas',steppe:'Central & West Asia · Steppe'});
  const RCATN = Object.fromEntries(Object.entries(RCAT).map(([k, v]) => [k, v.n]));

  Object.assign(RCATN, { caravan:"Overland routes", explore:"Voyages & expeditions", monsoon:"Maritime networks", steam:"Transport networks" });
  return {
    polities, routes, cities, events, americas, asia, region, people, africa, meridians, eras, views, byId, POWER_OF,
    CAT_DARK, RCAT_DARK, CATN, RCATN,
    polityActive, routeActive, routeGhost, cityActive, nestedAt, eraAt, lastEventBefore
  };
})();
