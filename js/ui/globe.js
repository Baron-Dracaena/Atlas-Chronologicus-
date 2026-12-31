/* Shared geography and relationship lines for both projections. */
IMP.GlobeView = (function () {
  const A = IMP.Atlas, L = IMP.Ledger, C = IMP.Chronos, E = IMP.EMPIRES, G = IMP.Geo;
  const HANDOFF = IMP.HANDOFF;
  const features = topojson.feature(ATLAS_WORLD, ATLAS_WORLD.objects.countries).features;
  for (const f of features) f.__key = f.id != null ? String(f.id).padStart(3,'0') : 'N:' + f.properties.name;
  const land = topojson.feature(ATLAS_WORLD, ATLAS_WORLD.objects.land);
  function rgba(hex, a) {
    const h = hex.replace('#', '');
    const n = h.length === 3 ? h.split('').map(c => c + c).join('') : h;
    return `rgba(${parseInt(n.slice(0, 2), 16)},${parseInt(n.slice(2, 4), 16)},${parseInt(n.slice(4, 6), 16)},${a})`;
  }

  function buildArcs(s) {
    if (!s.arcs) return [];
    const t = s.t, y = C.yearOf(t), out = [];
    const push = (emp, lat, lng, label, colors) => {
      if (G.distDeg(emp.capital.lat, emp.capital.lng, lat, lng) < 7) return;
      out.push({ startLat: emp.capital.lat, startLng: emp.capital.lng, endLat: lat, endLng: lng, color: colors || [rgba(emp.color, .95), 'rgba(212,175,55,0.85)'], label });
    };
    if (y >= HANDOFF) {
      Object.values(L.records).forEach(rec => {
        if (!rec.key || rec.lat === undefined) return;
        const st = L.stateAt(rec.code, t);
        if (!st) return;
        if (st.special === 'ghana') {
          if (!s.empire || s.empire === 'UK') push(E.UK, rec.lat, rec.lng, 'Sovereignty transfer: London → Accra (6 Mar 1957)', ['#e11d48', '#fbbf24']);
          return;
        }
        if (!L.isColonial(st)) return;
        if (s.empire && st.power !== s.empire) return;
        push(E[st.power], rec.lat, rec.lng, `${E[st.power].shortName} (${E[st.power].capital.name}) → ${rec.name}`);
      });
    }
    A.polities.forEach(p => {
      if (!p.power || !A.polityActive(p, t)) return;
      if (p.cat !== 'colonial' && !p.overlay) return;
      if (s.empire && p.power !== s.empire) return;
      const emp = E[p.power];
      const [lng,lat]=reference(p,t).center;
      push(emp, lat, lng, `${emp.shortName} → ${p.n}`);
    });
    return out;
  }
  const detailedLand=topojson.feature(FINE_LAND,FINE_LAND.objects.land);
  const years=Object.keys(HISTORICAL_EUROPE).map(Number).sort((a,b)=>a-b);
  function yearAt(t){return t<HANDOFF?years.findLast(y=>y<=t):null}
  const snapshots=Object.fromEntries(years.map(y=>[y,{...HISTORICAL_EUROPE[y],...HISTORICAL_REGIONS[y]}]));
  const anchors={
    ghana:'Koumbi Saleh',gzim:'Great Zimbabwe',cahokia:'Cahokia',kongo:'Mbanza Kongo',
    hausa:'Kano',benin:'Benin City',swahili:'Kilwa',inca:'Cusco',songhai:'Gao'
  };
  // Approximate regional locators for entries whose old text anchors sat at sea.
  // These locate a familiar place within the region, never a territorial extent.
  const locators={
    sp_morocco:[-5.37,35.57], oman_ea:[39.32,-6.14], chimu:[-79.07,-8.1], haiti:[-72.3,18.55],
    stdomingue:[-72.21,19.73], haida:[-132.25,53.5], ajuran:[45.31,2.1],
    ternate:[127.35,0.8], sulu:[121,6.02], tlingit:[-134.57,58.39],
    tonga_empire:[-175.14,-21.19], brunei_empire:[114.95,4.88], khoikhoi:[18.9,-32.5],
    inuit_thule:[-106,71], fiji_kingdom:[178.8,-17.68], samoa_kingdom:[-171.77,-13.86],
    tahiti_kingdom:[-149.54,-17.56], meiji:[139.7,35.68], ryukyu:[127.72,26.22],
    champa:[109.04,13.92], majapahit:[112.38,-7.55], aceh:[95.34,5.54],
    hawaii:[-157.85,21.32], spphil:[121,14.6], usphil:[121,14.6],
    vocdei:[106.83,-6.18], brmalaya:[103.82,1.35], mi_kmaq:[-64.9,44.95],
    kalinago:[-61.3,15.5], selknam:[-68.5,-53.6], sweden_kingdom:[16.1,61.3],
    rapa_nui:[-109.35,-27.12], swahili:[39.66,-4.05], mongol:[102.83,47.2]
  };
  function locationOf(item,t,city){
    if(city)return [city.lng,city.lat];
    if(item.id==='brazil_col'&&t<1549)return [-39.05,-16.45]; // Cabral's mapped landfall
    if(item.id==='pt_moz'&&t<1600)return [34.72,-20.15]; // Sofala
    return locators[item.id]||[item.lbl.lng,item.lbl.lat];
  }
  function shortName(item,t){
    const y=C.yearOf(t);
    if(item.id==='france')return y<843?'Francia':y<987?'West Francia':'France';
    if(item.id==='england')return y<1707?'England':y<1801?'Great Britain':'United Kingdom';
    if(item.id==='brazil_col')return y<1822?'Portuguese Brazil':'Empire of Brazil';
    if(item.id==='rusemp')return y<1721?'Tsardom of Russia':'Russian Empire';
    if(item.id==='andalus'&&y>=1238)return 'Granada';
    if(item.id==='brna'&&y>=1867)return 'Canada';
    if(item.id==='argentina_confed'&&y>=1831)return y<1862?'Argentine Confederation':'Argentina';
    if(item.id==='vocdei'&&y>=1800)return 'Dutch East Indies';
    if(item.id==='prussia'&&y>=1871)return 'German Empire';
    if(item.id==='serbia_modern')return 'Serbia';
    if(item.id==='bulgaria_modern')return 'Bulgaria';
    if(item.id==='romania_kingdom')return 'Romania';
    if(item.id==='transylvania_principality'&&y>=1570)return 'Transylvania';
    return item.n.split(/ \(| → /)[0];
  }
  const palette=['#be6646','#739c9e','#e3ae40','#a48ab5','#729665','#de8460','#4f879a','#b3a047'];
  // Round long angular joins lightly for display only. Keep junctions fixed,
  // and treat both sides of a shared border identically. Preserve source coordinates.
  let sharedYear, junctions;
  function displayRing(ring,year){
    if(sharedYear!==year){
      sharedYear=year;
      const edges=new Map();
      for(const row of Object.values(snapshots[year]))for(const poly of row.polys)for(const r of poly){
        for(let i=0;i<r.length-1;i++){
          const k=String(r[i]);
          if(!edges.has(k))edges.set(k,new Set());
          edges.get(k).add(String(r[(i+r.length-2)%(r.length-1)])).add(String(r[i+1]));
        }
      }
      junctions=new Set([...edges].filter(([,v])=>v.size>2).map(([k])=>k));
    }
    let points=ring.slice(0,-1);
    for(const limit of [.24,.09]){
      const result=[];
      points.forEach((p,i)=>{
        const a=points[(i+points.length-1)%points.length],b=points[(i+1)%points.length];
        const length=q=>Math.hypot(q[0]-p[0],q[1]-p[1]);
        if(junctions.has(String(p))||Math.min(length(a),length(b))<.14){result.push(p);return}
        for(const q of [a,b]){
          const f=Math.min(.23,limit/length(q));
          result.push([p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f]);
        }
      });
      points=result;
    }
    return G.closeRing(points);
  }
  // A dated interval has priority over a carried-forward reference map.
  // Never extrapolate an interval into a gap between source observations.
  function record(item,t){
    const year=C.yearOf(t);
    if(year<item.s||year>item.e)return null;
    const period=HISTORICAL_INTERVALS.data[item.id]?.find(r=>r.from<=year&&year<=r.to);
    if(period)return period;
    const extra=WORLD_REGIONS.rows[item.id]?.find(r=>r.from<=year&&year<=r.to);
    return extra?.dataset==='Cliopatria'?extra:snapshots[yearAt(t)]?.[item.id]||extra;
  }
  function closestYear(item,t){
    const y=C.yearOf(t),candidates=years.filter(v=>snapshots[v][item.id]);
    for(const range of (HISTORICAL_INTERVALS.data[item.id]||[]).concat(WORLD_REGIONS.rows[item.id]||[])){
      candidates.push(Math.max(800,item.s,range.from),Math.min(1957,item.e,range.to));
    }
    return candidates.filter(v=>v!==y&&record(item,v)).sort((a,b)=>Math.abs(y-a)-Math.abs(y-b)||a-b)[0];
  }
  function reference(item,t){
    const year=yearAt(t);
    const row=record(item,t);
    if(!row){
      const city=anchors[item.id]&&A.cities.find(c=>c.n===anchors[item.id]&&A.cityActive(c,t));
      return {point:true,center:locationOf(item,t,city),site:city?.n};
    }
    if(!row.feature){
      const polys=row.keys?row.keys.map(k=>HISTORICAL_INTERVALS.pool[k]):row.polys;
      const coordinates=polys.map(poly=>poly.map((r,i)=>{
        const ring=G.closeRing(r);
        const large=d3.geoArea({type:'Polygon',coordinates:[ring]})>2*Math.PI;
        return large===(i===0)?ring.reverse():ring;
      }));
      row.feature={type:'MultiPolygon',coordinates};
      row.display=row.keys||row.dataset?row.feature:{type:'MultiPolygon',coordinates:coordinates.map(poly=>poly.map(r=>displayRing(r,year)))};
      row.area=d3.geoArea(row.feature);
      row.center=d3.geoCentroid(row.feature);
      if(!d3.geoContains(row.feature,row.center)){
        const largest=coordinates.map(poly=>({type:'Polygon',coordinates:poly})).sort((a,b)=>d3.geoArea(b)-d3.geoArea(a))[0];
        row.center=d3.geoCentroid(largest);
        if(!d3.geoContains(largest,row.center))row.center=largest.coordinates[0][0];
      }
      row.color=({ming:'#cd7155',song:'#c77642',liao:'#829e71',goryeo:'#ac6f87',heian:'#c79e4a',ashikaga:'#55918a',khmer:'#8ca65e',daiviet:'#c57250',pala:'#8873a4',chola:'#db9452',inca:'#c66945',maya:'#58a28a',aztec:'#c38b36',songhai:'#bf7948',mali:'#87a060',ghana:'#d59a35',france:'#5489b2',byzantium:'#aa6c94',abbasid:'#76a171',hre:'#e3b04b',england:'#c15e4d',andalus:'#499790',kievrus:'#86a78a'})[item.id]||palette[A.polities.indexOf(item)%palette.length];
    }
    return row;
  }
  return { closestYear,shortName,record,reference,yearAt,detailedLand,featByKey: code => features.find(f=>f.__key===code), features, land, buildArcs };
})();
