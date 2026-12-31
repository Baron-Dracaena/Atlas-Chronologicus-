/* ============================================================
   PANELS — the Index (left) and the Dossier (right).
   Markup is rendered from state; every interactive element
   carries data-act/… attributes handled by one delegated
   listener in app.js, so re-rendering never leaks handlers.
   ============================================================ */
window.IMP = window.IMP || {};
IMP.Panels = (function () {
  const A = IMP.Atlas, L = IMP.Ledger, C = IMP.Chronos, E = IMP.EMPIRES;
  const HANDOFF = IMP.HANDOFF;
  const $ = s => document.querySelector(s);
  const esc = s => String(s === undefined || s === null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  /* Only touch the DOM when the markup actually changed. During playback the
     panels are asked to render every few frames; rebuilding identical rows
     would swap nodes under the pointer and swallow clicks (the Atlas.js
     'no DOM churn' rule). */
  function setHTML(el, html) { if (el._html !== html) { el._html = html; el.innerHTML = html; } }
  const GROUP_ORDER = ['sahel', 'forest', 'central', 'east', 'south', 'nafrica', 'europe', 'steppe', 'easia', 'sasia', 'samerica','pacific','colonial','settings'];

  /* ---------- shared formatters ---------- */
  function yrs(p) {
    const a = p.s <= 800 ? 'by 800' : 'c. ' + p.s;
    const b = p.e >= 1957 ? '1957' : (p.extended ? p.e : 'c. ' + p.e);
    return `${a} – ${b}`;
  }
  const empPill = id => `<span class="pill" style="background:${E[id].color}">${esc(E[id].shortName.toUpperCase())}</span>`;
  function powerPill(st) {
    if (!st) return '<span class="pill grey">NO RECORD</span>';
    if (st.special === 'ghana') return '<span class="pill amber">★ INDEPENDENT GHANA</span>';
    if (L.isDecolonized(st)) return `<span class="pill soft">NEWLY SOVEREIGN · ${esc(C.formatBound(st.indep || st.from))}</span>`;
    if (st.power === 'SOVEREIGN') return `<span class="pill grey">${st.postEmpire ? 'EMPIRE STRIPPED' : 'SOVEREIGN'}</span>`;
    if (st.power === 'POST_EMPIRE') return '<span class="pill grey">ALLIED OCCUPATION</span>';
    if (st.power === 'OTHER') return `<span class="pill grey">${esc((st.by || 'OTHER').toUpperCase())}</span>`;
    return st.kind === 'war' ? `<span class="pill war">${esc(E[st.power].shortName.toUpperCase())} · WAR</span>` : empPill(st.power);
  }
  const fmtNow = t => C.formatDate(t).toUpperCase();
  const q = () => (IMP.App.state.query || '').trim().toLowerCase();
  const fold = s => String(s).normalize('NFD').replace(/[\u0300-\u036f’']/g,'').toLowerCase();
  const match = s => !q() || fold(s).includes(fold(q()));

  /* Does a route pass near a polity's bounding box? (Atlas focus logic) */
  function routeTouches(r, p) {
    if (!p) return false;
    const ref=IMP.GlobeView.reference(p,IMP.App.state.t);
    return r.raw.some(ll=>d3.geoDistance(ll,ref.center)<.06||(ref.feature&&d3.geoContains(ref.feature,ll)));
  }

  /* Ledger polygon containing a point (for nested polities). */
  function territoryAt(lat, lng) {
    const f = IMP.GlobeView.features.find(f => d3.geoContains(f, [lng, lat]));
    return f ? f.__key : null;
  }

  /* ---------- INDEX ---------- */
  function row({ act, type, id, t, sw, swCls = '', nm, sub, yrsTxt, yrsCls = '', cls = '', ph }) {
    const data = act === 'time' ? `data-act="time" data-t="${t}"` : `data-act="${act}" data-type="${type || ''}" data-id="${esc(id)}"`;
    return `<button class="row ${cls}" tabindex="0" ${data}>
      ${sw ? `<span class="sw ${swCls}" style="background:${sw};border-color:${sw}"></span>` : ''}
      <span class="nm">${esc(nm)}${ph ? `<span class="ph">P${ph}</span>` : ''}${sub ? `<span class="sub">${esc(sub)}</span>` : ''}</span>
      ${yrsTxt !== undefined ? `<span class="yrs ${yrsCls}">${esc(yrsTxt)}</span>` : ''}</button>`;
  }

  function empireRows(s, phase) {
    const t = s.t, y = C.yearOf(t), tally = L.tally(t);
    return Object.values(E).filter(emp => (s.tab!=="saved"||s.saved.includes("empire:"+emp.id)) && (phase === 'ALL' || emp.phase === phase) && (match(emp.name) || match(emp.shortName))).map(emp => {
      const active = y >= emp.activeYears[0] && y <= emp.activeYears[1];
      let count, unit;
      if (y >= HANDOFF) { count = tally.perPower[emp.id] || 0; unit = 'held'; }
      else { count = A.polities.filter(p => p.power === emp.id && A.polityActive(p, t)).length; unit = 'on map'; }
      const yrsTxt = y >= HANDOFF ? (active ? `${count} ${unit}` : 'dissolved') : (count ? `${count} ${unit}` : '—');
      return row({ act: 'empire', id: emp.id, sw: emp.color, nm: emp.shortName, ph: emp.phase, sub: 'Capital: ' + emp.capital.name,
        yrsTxt, yrsCls: y >= HANDOFF && !active ? 'dead' : '', cls: s.empire === emp.id ? 'sel' : (y >= HANDOFF && !active ? 'gone' : '') });
    }).join('');
  }

  function polityRows(list, s, showGone) {
    let html = '';
    const {lon,lat}=IMP.Map2D.camera;
    const dist=p=>d3.geoDistance([lon,lat],[p.lbl.lng,p.lbl.lat]);
    const distance=new Map(list.map(p=>[p,dist(p)]));
    const order=Object.fromEntries(GROUP_ORDER.map(cat=>[cat,cat==='settings'?10:Math.min(...list.filter(p=>p.cat===cat).map(p=>distance.get(p)))]));
    GROUP_ORDER.slice().sort((a,b)=>order[a]-order[b]).forEach(cat => {
      const items = list.filter(p => p.cat === cat).sort((a,b)=>distance.get(a)-distance.get(b));
      if (!items.length) return;
      html += `<div class="grp-h"><span>${esc(A.CATN[cat])}</span><span>${items.length}</span></div>`;
      items.forEach(p => {
        const on = A.polityActive(p, s.t), nested = on && A.nestedAt(p, s.t);
        html += row({ act: 'sel', type: 'polity', id: p.id, sw: IMP.GlobeView.reference(p,s.t)?.color || p.color, swCls: p.peoples || nested ? 'ring' : '', nm: p.n,
          sub: nested ? 'overlapping region' : (p.superseded && (showGone || C.yearOf(s.t) >= 1880) ? 'see territorial record from 1899' : ''),
          yrsTxt: p.windows?'Maps · '+p.s+'–'+p.e:p.s<=800 ? (p.e>=1957?'800–1957':'to '+p.e) : `${p.s}–${p.e>=1957?'1957':p.e}`,
          cls: (s.sel && s.sel.type === 'polity' && s.sel.id === p.id ? 'sel ' : '') + (showGone && !on ? 'gone' : '') });
      });
    });
    return html;
  }

  function routeRows(list, s, showGone) {
    if (!list.length) return '';
    return `<div class="grp-h"><span>Routes &amp; voyages</span><span>${list.length}</span></div>` + list.map(r => row({
      act: 'sel', type: 'route', id: r.id, sw: r.color, swCls: 'line', nm: r.n, yrsTxt: r.s,
      cls: (s.sel && s.sel.type === 'route' && s.sel.id === r.id ? 'sel ' : '') + (showGone && !A.routeActive(r, s.t) ? 'gone' : '')
    })).join('');
  }

  function territoryRows(s, all) {
    const t = s.t;
    const recs = Object.values(L.records).filter(r => (s.tab!=="saved"||s.saved.includes("territory:"+r.code)) && match(r.name) && (all || L.stateAt(r.code, t)));
    if (!recs.length) return '';
    return `<div class="grp-h"><span>Territories</span><span>${recs.length}</span></div>` + recs.sort((a, b) => a.name.localeCompare(b.name)).map(r => {
      const st = L.stateAt(r.code, t);
      const sw = !st ? 'rgba(255,255,255,.15)' : E[st.power] ? E[st.power].color : L.isDecolonized(st) ? '#fbbf24' : '#56627a';
      return row({ act: 'sel', type: 'territory', id: r.code, sw, nm: r.name, sub: st ? L.powerLabel(st) : 'no record at this date', cls: !st ? 'gone' : '' });
    }).join('');
  }

  function head(sub, title, badge) { $('#dSub').textContent = sub; $('#dTitle').textContent = title; $('#dBadge').textContent = badge; }

  const originalStories = [
    [0,800,'West Africa','Gold across the Sahara','Salt travelled south by camel. Gold moved north. Between the desert and the goldfields, merchants in Wagadu connected two worlds. Follow the caravan road to see how it shaped the fortunes of successive kingdoms.',['polity:ghana','route:car_w','polity:mali']],
    [1,1000,'North Atlantic','Beyond Greenland','A forge and the remains of timber and sod buildings survive at L’Anse aux Meadows. The archaeology places Norse crews in Newfoundland around the year 1000. The precise track of their voyages remains uncertain.',['event:lanse_aux_meadows','event:norse_1021','route:norse_vinland','polity:norse_greenland']],
    [3,1300,'Indian Ocean','Sailing by the seasons','Seasonal winds set the rhythm of trade on the Swahili coast. Merchants shipped ivory and gold through port towns such as Kilwa. Returning vessels brought cloth, beads and porcelain.',['polity:swahili','route:monsoon']],
    [4,1455,'England','The Wars of the Roses','At St Albans in 1455, an armed struggle over who would govern England erupted into battle. Trace the shifting fortunes of York and Lancaster through the towns where their armies met.',['event:st_albans','route:wars_roses','polity:england']],
    [2,1500,'The Andes','Roads through the clouds','Across the Andes, relay runners carried news between way stations. Suspension bridges linked mountain paths, and knotted cords carried accounts across the Inca road system.',['route:r_qhapaq','polity:inca']],
    [5,1957,'Gulf of Guinea','Independence in Accra','On 6 March 1957 the Gold Coast became independent as Ghana. Open the territorial record to trace changes of government up to the day that closes this atlas.',['territory:288']]
  ];
  const sources=[
    ['The Metropolitan Museum of Art','https://www.metmuseum.org/essays/the-trans-saharan-gold-trade-7th-14th-century'],
    ['Parks Canada','https://parks.canada.ca/lhn-nhs/nl/meadows/info/gestion-management-2019'],
    ['UNESCO · Kilwa and Songo Mnara','https://whc.unesco.org/en/list/144/'],
    ['St Albans Museums','https://www.stalbansmuseums.org.uk/node/996'],
    ['UNESCO · Andean Road System','https://whc.unesco.org/en/list/1459/'],
    ['Ghana Independence Act 1957','https://www.legislation.gov.uk/ukpga/Eliz2/5-6/6/enacted'],
    ['Nature · Tree-ring dating','https://www.nature.com/articles/s41586-021-03972-8'],
    ['Cambridge · Leo III and Charlemagne','https://www.cambridge.org/core/books/abs/rome-in-the-eighth-century/leo-iii-and-charlemagne/1EDE30D7E0C9692921A84429065FEA19']
  ];
  const features=[
    [6,'java','Central Java','A pilgrimage in stone',['prambanan','laguna']],
    [7,'am_cahokia','Mississippi Valley','Building a city from earth',['am_hidatsa']],
    [8,'house','Baghdad','The algebra of everyday life',['sama','silk']],
    [9,'quanz','Song China','From kiln to quay',['paper','type']],
    [10,'maori','Pacific Ocean','Landfall in Aotearoa',['nan','waitangi']],
    [11,'edo','Japan','One country, two capitals',['himeji','dejima']],
    [12,'taj','Mughal India','A garden beside the Yamuna',['humay','lahore']],
    [13,'am_rail','Mexico','From the plateau to the Gulf',['am_mexico_independence']]
  ];
  const stories=originalStories.map((a,i)=>[...a,['Africa','North America','Africa','Europe','South America','Africa'][i],sources[i]]);
  for(const [art,id,place,title,related] of features){
    const ev=A.byId['event:world_'+id];
    const keys=['event:'+ev.id,...(ev.links||[]).map(k=>'polity:'+k),...related.map(k=>'event:'+(A.byId['event:'+k]?k:'world_'+k))];
    stories.push([art,ev.y,place,title,ev.note,keys,A.region(ev.lng,ev.lat),ev.sources[0],ev.dating]);
  }
  stories.sort((a,b)=>a[1]-b[1]);
  function reference(i) {
    const [title,url]=Array.isArray(i)?i:sources[i];
    return '<a class="source" href="'+url+'" target="_blank" rel="noopener noreferrer">'+title+' ↗</a>';
  }
  function links(keys) {
    return keys.map(key=>{
      const [kind,id]=key.split(':');
      const name=A.byId[key]?.n || (kind==='territory' && L.records[id]?.name);
      return name ? `<button class="related" data-act="sel" data-type="${kind}" data-id="${id}">${esc(name)}</button>`:'';
    }).join('');
  }
  function overview(s){
    const [art,y,place,title,note,keys]=stories[s.story];
    head(place, title, stories[s.story][8]||(y===1000?'c. 1000':String(y)));
    $('#art').classList.toggle('world',art>=6);
    $('#art').style.cssText=`--x:${art%2*100}%;--y:${art>=6?Math.floor((art-6)/2)*100/3:Math.floor(art/2)*50}%`;
    $('#art').setAttribute('aria-label','Illustration for '+title);
    return `<p class="note">${note}</p><button class="btn-wide brass" data-act="visit">Explore in ${y} →</button><div><div class="lbl-k">In this story</div>${links(keys)}</div>`;
  }
  function city(c){
    head('Place',c.n,'');
    const nearby=A.polities.filter(p=>{
      if(p.s>c.e||p.e<c.s)return false;
      const geometry=IMP.GlobeView.reference(p,IMP.App.state.t).feature;
      return fold(p.cap).includes(fold(c.n)) || (geometry&&d3.geoContains(geometry,[c.lng,c.lat]));
    });
    return `<div class="card">Shown in the atlas from ${c.s} to ${Math.min(1957,c.e)}<br>${Math.abs(c.lat)}°${c.lat<0?'S':'N'} · ${Math.abs(c.lng)}°${c.lng<0?'W':'E'}</div>${nearby.length?'<div><div class="lbl-k">Related regions over time</div>'+links(nearby.map(p=>'polity:'+p.id))+'</div>':''}`;
  }
  function peopleInView(s){
    const year=C.yearOf(s.t);
    return A.people.filter(p=>(s.tab!=='africa'||!s.afRegion||s.afRegion===p.region)&&(s.tab!=='saved'||s.saved.includes('people:'+p.id)) &&
      (!s.current||s.tab==='saved'||q()||p.y===year) &&
      (!q()||[p.n,p.alias,p.title,p.place,p.region,p.y,p.dating,p.note,p.earlier].some(v=>v&&match(v))));
  }
  function peopleDossier(p){
    head(p.region,p.n,p.dating||p.y);
    const linked=(p.links||[]).map(id=>'polity:'+id);
    const aliases=p.alias.split(', ').filter(a=>fold(a)!==fold(p.n));
    const peers=A.people.filter(x=>x.region===p.region&&x!==p)
      .sort((a,b)=>d3.geoDistance(p.ll,a.ll)-d3.geoDistance(p.ll,b.ll)).slice(0,3);
    return `<div class="af-place">Map reference · ${esc(p.place)}</div>
      <h2 class="af-title">${esc(p.title)}</h2>
      ${p.earlier?'<p class="note">'+esc(p.earlier)+'</p>':''}
      <p class="note">${esc(p.note)}</p>
      ${p.dating?'<div class="meta">'+(p.y?'The timeline uses '+p.y+' to locate this period.':'No secure year. The map keeps your selected date.')+'</div>':''}
      ${aliases.length?'<div class="meta">Related names · '+esc(aliases.join(', '))+'</div>':''}
      <div class="event-sources"><div class="lbl-k">Sources for this history</div>
      ${p.sources.map(([label,url])=>`<a target="_blank" rel="noopener noreferrer" href="${esc(url)}">${esc(label)} ↗</a>`).join('')}</div>
      ${linked.length?'<div class="lbl-k">Related states</div>'+links(linked):''}
      <div class="lbl-k">Nearby histories across time</div>${links(peers.map(a=>'people:'+a.id))}
      <button class="btn-wide" data-act="africa">Browse the peoples of Africa</button>`;
  }
  function renderIndex(){
    const s=IMP.App.state, t=s.t,y=C.yearOf(t), filter=s.tab, saved=filter==='saved', all=!s.current||saved||!!q();
    const show=k=>filter==='all'||filter===k||saved;
    const keep=p=>!saved||s.saved.includes(p.kind+':'+p.id);
    const indexed=p=>keep(p)&&[p.n,p.cap,p.y,p.arrow,p.place,p.dating,p.kind==="event"&&p.note,p.kind==="polity"&&IMP.GlobeView.record(p,t)?.name,p.kind==="polity"&&IMP.GlobeView.record(p,t)?.source,...(p.ends||[]).map(e=>e.name)].filter(Boolean).some(match);
    const section=(title,items)=>items.length?`<div class="grp-h"><span>${title}</span><span>${items.length}</span></div>`+items.map(p=>row({act:'sel',type:p.kind,id:p.id,nm:p.n,sub:p.place,yrsTxt:p.dating||p.y,cls:s.sel?.type===p.kind&&s.sel.id===p.id?'sel':''})).join(''):'';
    let html='';
    if(!all&&filter==='all'&&IMP.App.area()==='World'){
      // Give each part of the world a way in, even when it is behind the globe.
      const active=A.polities.filter(p=>!p.context&&A.polityActive(p,t));
      const visits=['North America','South America','Asia','Europe','Africa','Pacific'].map(region=>{
        const within=active.filter(p=>(p.cat==='pacific'?'Pacific':A.region(p.lbl.lng,p.lbl.lat))===region);
        if(!within.length)return '';
        const item=within[Math.floor((y-800)/20)%within.length];
        return item?row({act:'sel',type:'polity',id:item.id,nm:IMP.GlobeView.shortName(item,t),sub:region,sw:IMP.GlobeView.reference(item,t).color||item.color}):'';
      }).join('');
      if(visits)html+='<div class="grp-h"><span>Across the world · '+y+'</span></div>'+visits;
    }
    if(filter==='africa'||show('polity')&&(saved||q())){
      const people=peopleInView(s);
      if(filter==='africa'&&people.length){
        html+='<div class="af-intro">Dates refer to each story. '+(s.areas?'Violet pins mark places across '+(all?'all years.':'the selected year.'):'Turn on Peoples &amp; states to see history pins.')+'</div>';
        for(const region of IMP.AFRICA.regions)html+=section(region,people.filter(p=>p.region===region));
      }else html+=section('Peoples of Africa',people);
    }

    if(show('polity')) html+=polityRows(A.polities.filter(p=>(all||!p.context||s.settings)&&(all||A.polityActive(p,t))&&indexed(p)),s,all);
    if(show('route')) html+=routeRows(A.routes.filter(p=>(all||A.routeActive(p,t))&&indexed(p)),s,all);
    if(filter==='asia') html+=section('Asia',A.asia.filter(p=>(all||p.y===y)&&indexed(p)));
    if(filter==='americas') html+=section('Americas',A.americas.filter(p=>(all||p.y===y)&&indexed(p)));
    if(show('event')) html+=section('Chronicle',A.events.filter(p=>(all||p.y===y)&&indexed(p)));
    if(show('polity')&&all&&!saved&&!q())html+=section('Peoples of Africa',peopleInView(s));
    if(show('city')) html+=section('Places',A.cities.filter(p=>(all||A.cityActive(p,t))&&indexed(p)));
    if(show('territory')&&(all||y>=HANDOFF)) html+=territoryRows(s,all);
    if(show('power')&&(filter!=='all'||all)) html+=empireRows(s,'ALL');
    const list=$('#results');
    setHTML(list,html||`<div class="empty">${saved&&!q()?'Use the bookmark in a record to save it here.':'No matches in this selection.'}<button data-act="reset" class="btn-wide">Browse all entries</button></div>`);
    $('#count').textContent=new Set(Array.from(list.querySelectorAll('.row'),el=>el.dataset.type+':'+el.dataset.id)).size+' entries';
    $('#scope').textContent=all?'All years':'In '+y;
    $('#scope').setAttribute('aria-pressed',String(!all));
    $('#scope').title=all?'Show entries for '+y:'Include all years';
    $('#scope').disabled=saved;
    $('#query').placeholder=filter==='africa'?'Name or place':'Search all of history';
    $('#filter').value=filter;
    $('#afRegion').hidden=filter!=='africa';$('#afRegion').value=s.afRegion;
  }
  function polityDossier(p, s) {
    const t = s.t, on = A.polityActive(p, t), nested = on && A.nestedAt(p, t);
    if(p.windows){
      const active=IMP.GlobeView.record(p,t),ref=on?IMP.GlobeView.reference(p,t):null;
      head(p.context?'Regional geography':A.CATN[p.cat],p.n,on?'Mapped':'Other dates');
      const nearest=ref&&A.events.filter(e=>Number.isFinite(e.lng))
        .map(e=>[e,d3.geoDistance(ref.center,[e.lng,e.lat])]).filter(([,d])=>d<.34)
        .sort(([a,x],[b,y])=>x-y+.002*(Math.abs(a.y-t)-Math.abs(b.y-t))).slice(0,3).map(([e])=>'event:'+e.id);
      const note=p.context?'A broad geographic grouping. Many communities lived here, with different languages and political ties. The shaded edge is only a guide to the region.':
        p.peoples?'The shading suggests a wider area associated with these communities. Its edges are approximate.':
        'A reconstruction of political extent. Authority could vary considerably within this outline.';
      return '<p class="note">'+note+'</p>'+
        (active?'<div class="meta">'+esc(active.dataset)+' · '+(active.dataset==='Historical Basemaps'?'snapshot of '+active.from:active.from+'–'+active.to)+' · '+esc(active.source)+'</div>':'')+
        '<div class="lbl-k">Available maps</div><div class="chips">'+p.windows.map(r=>'<button data-act="outline" data-id="'+p.id+'" data-t="'+r.from+'">'+r.from+(r.to!==r.from?'–'+r.to:'')+'</button>').join('')+'</div>'+
        '<div class="meta">Dates show map coverage. They do not establish when a society began or ended.</div>'+
        (nearest?.length?'<div class="lbl-k">Nearby histories across time</div>'+links(nearest):'')+
        '<a class="source" target="_blank" rel="noopener" href="https://github.com/'+(p.windows[0].dataset==='Cliopatria'?'Seshat-Global-History-Databank/cliopatria':'aourednik/historical-basemaps')+'">'+p.windows[0].dataset+' ↗</a>';
    }
    head(`${(A.CATN[p.cat] || '').toUpperCase()} · ${p.overlay ? 'LEDGER OVERLAY' : 'ATLAS CHRONOLOGICUS'}`, p.n, on ? (nested ? 'NESTED' : 'ON MAP') : 'NOT IN ' + C.yearOf(t));
    let h = `<div class="card dark"><div class="lbl-k"><span>${esc(yrs(p))}</span>${p.power ? empPill(p.power) : ''}</div>
      ${p.cap ? `<div class="meta">Capital · ${esc(p.cap)}</div>` : ''}</div>`;
    h += `<p class="note">${esc(p.note)}</p>`;
    if(p.id==='rapa_nui')h+=reference(['Hunt & Lipo · Radiocarbon evidence','https://pubmed.ncbi.nlm.nih.gov/16527931/'])+reference(['ICOMOS · Rapa Nui','https://whc.unesco.org/archive/advisory_body_evaluation/715.pdf']);
    const relatedPeople=A.people.filter(x=>x.links?.includes(p.id));
    if(relatedPeople.length)h+='<div class="lbl-k">Peoples of Africa</div>'+links(relatedPeople.map(x=>'people:'+x.id));
    const ref=IMP.GlobeView.reference(p,t);
    if(on&&ref)h+='<div class="meta">'+(ref.point?'○ Representative location'+(ref.site?' · '+esc(ref.site):'')+'. No matching outline at this date.':(ref.soft?'Approximate region':'Boundary reference')+' · '+(ref.dataset?ref.dataset+' '+ref.from+'–'+ref.to:'Historical Basemaps '+IMP.GlobeView.yearAt(t))+(ref.source||ref.name?' · '+esc(ref.source||ref.name):''))+'</div>';
    if(on&&ref.point){
      const y=IMP.GlobeView.closestYear(p,t);
      if(y)h+='<button class="btn-wide" data-act="outline" data-id="'+esc(p.id)+'" data-t="'+y+'">View mapped region in '+y+' →</button>';
    }
    if (on) {
      const rel = A.routes.filter(r => A.routeActive(r, t) && routeTouches(r, p));

      const near = A.polities.filter(q => q !== p && A.polityActive(q, t))
        .map(q => [d3.geoDistance(ref.center,IMP.GlobeView.reference(q,t).center), q])
        .sort((a, b) => a[0] - b[0]).slice(0, 4).map(x => x[1]);
      if (rel.length) h += `<div><div class="lbl-k ivory">ROUTES NEARBY</div><div class="chips">${rel.map(r => `<button data-act="sel" data-type="route" data-id="${r.id}">${esc(r.n)}</button>`).join('')}</div></div>`;
      if (near.length) h += `<div><div class="lbl-k ivory">NEARBY IN ${C.yearOf(t)}</div><div class="chips">${near.map(q => `<button data-act="sel" data-type="polity" data-id="${q.id}">${esc(q.n)}</button>`).join('')}</div></div>`;
    }
    if (p.superseded) {
      h += `<div class="card brass"><div class="lbl-k">AT THE 1899 HANDOFF</div><p style="font-size:14px">From 1 Jan 1899 the ledger shows ${p.power ? esc(E[p.power].shortName) : 'this state'} with dated changes of rule on modern reference outlines.</p>
        ${p.power ? `<div class="chips" style="margin-top:6px"><button data-act="empire" data-id="${p.power}">Open the ${esc(E[p.power].shortName)} dossier →</button></div>` : ''}</div>`;
    } else if (nested) {
      const key = territoryAt(ref.center[1], ref.center[0]), st = key && L.stateAt(key, t);
      h += `<div class="card"><div class="lbl-k ivory">WITHIN THE LEDGER</div><p style="font-size:14px">${key && st
        ? `Persists inside <b>${esc(L.records[key].name)}</b>, held on ${C.formatDate(t)} by ${esc(L.powerLabel(st))} (${esc(L.KIND_LABEL[st.kind] || st.kind)}).`
        : 'Also shown as an approximate historical region.'}${p.extended ? ` The Atlas file stops at 1914 by scope; this polity is carried to ${p.e} because it endured.` : ''}</p>
        ${key ? `<div class="chips" style="margin-top:6px"><button data-act="sel" data-type="territory" data-id="${esc(key)}">Open ${esc(L.records[key].name)} →</button></div>` : ''}</div>`;
    } else if (!on) {
      h += `<div class="chips"><button data-act="time" data-t="${C.sampleOfYear(Math.min(p.e, Math.max(p.s, p.s + 1)))}">Travel to ${Math.min(p.e, p.s + 1)} →</button></div>`;
    }
    if(!ref) h += `<div class="meta" style="text-transform:uppercase;letter-spacing:.1em;font-size:10px">${p.peoples ? 'Peoples / decentralized' : 'Extent approximate (peak)'} · ${esc(A.CATN[p.cat] || '')}</div>`;
    h += `<button class="btn-wide" data-act="clear">← Return to stories</button>`;
    return h;
  }

  function routeDossier(r, s) {
    const t = s.t, on = A.routeActive(r, t);
    head(`${(A.RCATN[r.cat] || '').toUpperCase()} · ROUTE`, r.n, on ? 'ACTIVE' : 'INACTIVE');
    const touch = A.polities.filter(p => A.polityActive(p, t) && routeTouches(r, p)).slice(0, 12);
    let h = `<div class="card dark"><div class="lbl-k"><span>${r.s}${r.e > r.s ? ' – ' + r.e : ''}</span><span class="pill" style="background:${r.color};color:#08090c">${esc((A.RCATN[r.cat] || '').toUpperCase())}</span></div></div>
      <p class="note">${esc(r.note)}</p>`;
    h += '<div><div class="lbl-k">Mapped ends · schematic</div>' + r.ends.map((e,i) => '<button class="related" data-act="end" data-id="'+i+'">'+esc(e.name)+'</button>').join('')+'</div>';
    if (touch.length) h += `<div><div class="lbl-k ivory">NEAR THE DRAWN ROUTE (${C.yearOf(t)})</div><div class="chips">${touch.map(p => `<button data-act="sel" data-type="polity" data-id="${p.id}">${esc(p.n)}</button>`).join('')}</div></div>`;
    if (!on) h += `<div class="chips"><button data-act="time" data-t="${C.sampleOfYear(r.s)}">Travel to ${r.s} →</button></div>`;
    h += `<button class="btn-wide" data-act="clear">← Return to stories</button>`;
    return h;
  }

  function eventDossier(ev, s) {
    const isCurrent = C.yearOf(s.t) === ev.y;
    const regional = A.americas.includes(ev);
    head(regional ? 'AMERICAS · CHRONICLE' : A.asia.includes(ev)?'ASIA · CHRONICLE': `${ev.src === 'ledger' ? 'LEDGER' : 'ATLAS'} · CHRONICLE EVENT`, ev.n, ev.dating || C.formatBound(ev.d));
    let h = '';
    if (ev.place) h += '<div class="meta">Map reference · '+esc(ev.place)+'</div>';
    if(ev.dating&&ev.id.startsWith('world_'))h+='<div class="meta">The timeline uses '+ev.y+' to locate this period.</div>';
    if (ev.note) h += '<p class="note">'+esc(ev.note)+'</p>';
    if (ev.sources?.length) h += `<div class="event-sources"><div class="lbl-k">Sources</div>${ev.sources.map(([label,url])=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)} ↗</a>`).join('')}</div>`;
    const linked = (ev.links || []).map(id => A.byId['polity:' + id]).filter(Boolean);
    if (linked.length) h += `<div><div class="lbl-k ivory">PEOPLES & PLACES IN THIS STORY</div><div class="chips">${linked.map(p => `<button data-act="sel" data-type="polity" data-id="${p.id}">${esc(p.n)}</button>`).join('')}</div></div>`;
    const current=IMP.App.chronicle();
    const sequence=current.includes(ev)?current:A.events;
    const pos=sequence.indexOf(ev);
    h+='<div class="lbl-k">Also in the chronicle</div><div>'+links([sequence[pos-1],sequence[pos+1]].filter(Boolean).map(x=>'event:'+x.id))+'</div>';
    if (!isCurrent) h += `<div class="chips"><button data-act="time" data-t="${ev.t}">Travel to ${esc(ev.dating || C.formatBound(ev.d))} →</button></div>`;
    h += `<button class="btn-wide" data-act="clear">← Return to the atlas</button>`;
    return h;
  }

  function territoryDossier(code, s) {
    const t = s.t, rec = L.records[code], st = L.stateAt(code, t);
    const f = IMP.GlobeView.featByKey(code), name = rec ? rec.name : (f ? f.properties.name : code);
    head('A PLACE THROUGH TIME', name, fmtNow(t));
    if (!rec) return `<div class="card"><p>No ledger record for this polygon.</p></div><button class="btn-wide" data-act="clear">← Return to stories</button>`;
    let h = `<div class="card ${st && st.kind === 'war' ? 'war' : 'dark'}"><div class="lbl-k"><span>STATUS ON ${fmtNow(t)}</span>${powerPill(st)}</div>
      <p>${st ? esc(st.role) : (C.yearOf(t) < HANDOFF ? 'The ledger opens on 1 Jan 1899. Earlier layers show historical regions and representative locations.' : 'No record at this date.')}</p>
      ${st ? `<div class="meta" style="margin-top:5px">${esc(L.KIND_LABEL[st.kind] || st.kind)} · since ${esc(C.formatBound(st.from))}${st.co ? ' · jointly with ' + esc(E[st.co].shortName) : ''}</div>` : ''}</div>`;
    const nestedHere = A.polities.filter(p => A.polityActive(p, t) && A.nestedAt(p, t) && f && d3.geoContains(f, IMP.GlobeView.reference(p,t).center));
    if (nestedHere.length) h += `<div><div class="lbl-k ivory">POLITIES PERSISTING WITHIN</div><div class="chips">${nestedHere.map(p => `<button data-act="sel" data-type="polity" data-id="${p.id}">${esc(p.n)}</button>`).join('')}</div></div>`;
    h += `<div><div class="lbl-k ivory">SOVEREIGNTY LOG (1899 → 6 MAR 1957)</div><div class="log">${rec.spans.map(sp => {
      const now = t >= sp.start && t < sp.end;
      const who = E[sp.power] ? E[sp.power].shortName : L.powerLabel(sp);
      const toTxt = !sp.openEnd ? C.formatBound(sp.to)
        : sp.end === Infinity ? '6 Mar 1957'
        : C.formatDate(sp.end - 0.5 / 365).replace(/ (\w)(\w+) /, (m, a, b) => ` ${a}${b.toLowerCase()} `);
      return `<div tabindex="0" role="button" class="card ${now ? 'now' : ''}" data-act="time" data-t="${Math.max(sp.start + 0.001, Math.min(C.END, sp.end - 0.002))}" style="cursor:pointer">
        <div class="log-h"><b>${esc(C.formatBound(sp.from))} – ${esc(toTxt)}</b><span>${esc(who)}</span></div>
        <div class="k">${esc(L.KIND_LABEL[sp.kind] || sp.kind)}</div><div style="font-size:14px;margin-top:2px">${esc(sp.role)}</div></div>`;
    }).join('')}</div></div>`;
    h += '<div class="btn-row">';
    if (st && E[st.power]) h += `<button class="btn-wide brass" data-act="empire" data-id="${st.power}">Inspect governing power: ${esc(E[st.power].shortName)} →</button>`;
    else if (st && st.prev) h += `<button class="btn-wide" data-act="empire" data-id="${st.prev}">Former ruler: ${esc(E[st.prev].shortName)} →</button>`;
    h += `<button class="btn-wide" data-act="clear">← Return to stories</button></div>`;
    return h;
  }

  function empireDossier(emp, s) {
    const t = s.t, y = C.yearOf(t);
    head(emp.phaseLabel.toUpperCase(), emp.name, 'PHASE ' + emp.phase);
    const held = [], freed = [];
    Object.values(L.records).forEach(r => {
      const st = L.stateAt(r.code, t);
      if (!st) return;
      if (st.power === emp.id && st.kind !== 'metropole') held.push({ r, st });
      else if (st.power === 'SOVEREIGN' && st.prev === emp.id) freed.push({ r, st });
    });
    const preds = (emp.atlas || []).map(id => A.byId['polity:' + id]).filter(Boolean);
    let h = `<div class="card dark" style="display:flex;justify-content:space-between;gap:10px">
      <div style="display:flex;gap:9px;align-items:center"><span class="sw" style="width:15px;height:15px;border-radius:3px;background:${emp.color};display:inline-block"></span>
      <div><div class="meta">METROPOLE CAPITAL</div><div style="font:700 12px var(--mono)">${esc(emp.capital.name)} (${emp.capital.lat.toFixed(1)}°, ${emp.capital.lng.toFixed(1)}°)</div></div></div>
      <div style="text-align:right"><div class="meta">PEAK EXTENT</div><div style="font:600 11px var(--mono);color:var(--brass)">${esc(emp.peakArea)}</div></div></div>`;
    h += `<div><div class="lbl-k">IMPERIAL ARCHITECTURE (1899–1957)</div><p>${esc(emp.summary)}</p></div>`;
    h += `<div class="card brass"><div class="lbl-k">STATUS ON 6 MARCH 1957</div><p style="font-size:14px">${esc(emp.status1957)}</p></div>`;
    h += `<div><div class="lbl-k rose">MAJOR COLONIAL WARS & SUPPRESSIONS</div><ul class="list">${emp.conflicts.map(c => `<li>${esc(c)}</li>`).join('')}</ul></div>`;
    if (y >= HANDOFF) {
      h += `<div><div class="lbl-k ivory"><span>HELD ON ${fmtNow(t)} (${held.length})</span><span>click to fly</span></div>${held.length
        ? `<div class="chips">${held.map(x => `<button data-act="sel" data-type="territory" data-id="${esc(x.r.code)}" title="${esc(L.KIND_LABEL[x.st.kind])}">${esc(x.r.name)}</button>`).join('')}</div>`
        : `<p class="meta" style="font-style:italic">No holdings in the ledger at this date.</p>`}</div>`;
      if (freed.length) h += `<div><div class="lbl-k amber">INDEPENDENT FROM ${esc(emp.shortName.toUpperCase())} BY ${fmtNow(t)}</div><div class="chips">${freed.map(x =>
        `<button class="amber" data-act="sel" data-type="territory" data-id="${esc(x.r.code)}">★ ${esc(x.r.name)} (${esc(C.formatBound(x.st.indep || x.st.from))})</button>`).join('')}</div></div>`;
    } else {
      h += `<div class="card"><div class="lbl-k ivory">BEFORE THE LEDGER</div><p style="font-size:14px">Precise holdings begin on 1 Jan 1899. <button class="chip-btn" data-act="time" data-t="${C.sampleOfYear(1899)}">Go to 1899 →</button></p></div>`;
    }
    if (preds.length) h += `<div><div class="lbl-k ivory">ATLAS-ERA PREDECESSORS</div><div class="chips">${preds.map(p =>
      `<button class="${A.polityActive(p, t) ? '' : 'dim'}" data-act="sel" data-type="polity" data-id="${p.id}">${esc(p.n)} · ${p.s <= 800 ? '800' : p.s}–${p.e}</button>`).join('')}</div></div>`;
    h += `<button class="btn-wide" data-act="clear">← Return to stories</button>`;
    return h;
  }

  function auditDossier() {
    const list = IMP.App.audit || [];
    head('RECORDS CHECK · ATLAS NOTES', 'Data notes', `${list.filter(x => x.level === 'error').length} ERR`);
    const by = lv => list.filter(x => x.level === lv);
    const sec = (lv, title, cls) => by(lv).length ? `<div><div class="lbl-k ${cls}">${title} (${by(lv).length})</div><ul class="list audit-list">${by(lv).map(x => `<li class="${lv}">${esc(x.msg)}</li>`).join('')}</ul></div>` : '';
    return `<p style="font-size:14px">Checks run on every load: overlapping or inverted spans, unknown powers, gaps inside a record, dead links between the Atlas and the ledger, malformed rings, and polygons with no record.</p>`
      + (sec('error', 'ERRORS', 'rose') + sec('warn', 'WARNINGS', 'amber') + sec('info', 'KNOWN LIMITS', 'ivory') || '<div class="card"><p>No findings.</p></div>')
      + `<button class="btn-wide" data-act="clear">← Return to stories</button>`;
  }

  function renderDossier() {
    const s = IMP.App.state, body = $('#dBody');
    let h;
    if (s.view === 'audit') h = auditDossier();
    else if (s.sel?.type === 'people') h = peopleDossier(A.byId['people:'+s.sel.id]);
    else if (s.sel && s.sel.type === 'polity') h = polityDossier(A.byId['polity:' + s.sel.id], s);
    else if (s.sel && s.sel.type === 'route') h = routeDossier(A.byId['route:' + s.sel.id], s);
    else if (s.sel && s.sel.type === 'event') h = eventDossier(A.byId['event:' + s.sel.id], s);
    else if (s.sel && s.sel.type === 'territory') h = territoryDossier(s.sel.id, s);
    else if (s.empire) h = empireDossier(E[s.empire], s);
    else if (s.sel?.type==='city') h=city(A.byId['city:'+s.sel.id]);
    else h = overview(s);
    const ref={'event:norse_1021':6,'event:rome_800':7,'event:st_albans':3,'event:lanse_aux_meadows':1,'route:r_qhapaq':4,'territory:288':5}[s.sel?.type+':'+s.sel?.id];
    if(ref!=null) h+=reference(ref);
    if(!s.sel&&!s.empire&&!s.view) h+=reference(stories[s.story][7]);
    setHTML(body, h);
  }

  return { renderIndex, peopleInView, stories, renderDossier, yrs, empPill, powerPill, routeTouches, territoryAt, esc };
})();
