IMP.App = (function(){
  const A=IMP.Atlas,C=IMP.Chronos,L=IMP.Ledger,M=IMP.Map2D,P=IMP.Panels;
  const $=id=>document.getElementById(id), body=document.body, narrow=matchMedia('(max-width:1150px)');
  const s={t:C.sampleOfYear(800),sel:null,empire:null,view:null,tab:'all',afRegion:'',current:true,query:'',story:0,saved:[],
    mapMode:'3d',playing:false,spinning:false,area:"",areas:true,settings:true,terrain:true,grid:true,routes:true,labels:true,cities:false,arcs:false};
  const storeKey='atlas.saved.v1';
  const key=()=>s.empire?'empire:'+s.empire:s.sel?s.sel.type+':'+s.sel.id:'';
  const has=(type,id)=>!!(type==='territory'?Object.hasOwn(L.records,id):type==='empire'?Object.hasOwn(IMP.EMPIRES,id):A.byId[type+':'+id]);
  try{
    const items=JSON.parse(localStorage.getItem(storeKey));
    if(Array.isArray(items))s.saved=items.filter(x=>typeof x==='string'&&has(...x.split(':')));
  }catch{}
  let timer,playTimer,returnPanels,toastTimer;
  function toast(text){
    $('toast').textContent=text;$('toast').hidden=false;clearTimeout(toastTimer);
    toastTimer=setTimeout(()=>$('toast').hidden=true,2600);
  }
  function url(){
    const h=new URLSearchParams({t:String(s.t),map:s.mapMode,story:s.story});
    if(key())h.set('sel',key());
    if(['africa','americas','asia'].includes(s.tab))h.set('tab',s.tab);
    if(s.tab==='africa'&&s.afRegion)h.set('region',s.afRegion);
    h.set('v','3');if(s.area)h.set('area',s.area);
    h.set('at',Object.values(M.camera).map(v=>v.toFixed(3)).join(','));
    h.set('layers',Array.from(document.querySelectorAll('[data-layer]:checked'),e=>e.dataset.layer).join(','));
    return location.href.split('#')[0]+'#'+h;
  }
  const regionSequences=Object.fromEntries(IMP.AFRICA.regions.map(r=>[r,A.africa.filter(p=>p.region===r)]));
  const sequences={'World':A.events,Asia:A.asia,Americas:A.americas};
  for(const region of ['North America','South America','Europe','Africa','Pacific']){
    const collection=region.endsWith('America')?A.americas:A.events;
    sequences[region]=collection.filter(e=>A.region(e.lng,e.lat)===region);
    if(region==='Africa')sequences.Africa=sequences.Africa.concat(A.africa).sort((a,b)=>a.t-b.t);
  }
  const area=()=>s.area||autoArea();
  function autoArea(){
    const {lon,lat,z}=M.camera;
    return (z<(s.mapMode==='2d'?1.45:1.13)?'World':A.region(lon,lat));
  }
  function chronicle(){
    if(!s.area&&s.tab==='africa')return regionSequences[s.afRegion]||A.africa;
    if(!s.area&&['americas','asia'].includes(s.tab))return A[s.tab];
    return sequences[area()];
  }
  function storyFor(t){
    const scope=s.area||({africa:'Africa',americas:'Americas',asia:'Asia'})[s.tab]||area();
    const available=P.stories.filter(a=>scope==='World'||a[6]===scope||scope==='Americas'&&a[6].endsWith('America'));
    const choices=available.length?available:P.stories;
    return P.stories.indexOf(choices.findLast(a=>a[1]<=t)||choices[0]);
  }
  let moveTimer,prior;
  function cameraChanged(){
    clearTimeout(moveTimer);
    moveTimer=setTimeout(()=>{
      if(s.spinning)return;
      schedule();
    },150);
  }
  let lastSequence;
  function schedule(){
    const y=C.yearOf(s.t), sequence=chronicle(), story=!key()&&!s.view;
    const selected=['event','people'].includes(s.sel?.type) && A.byId[key()];
    if(story&&prior!==undefined&&prior!==area())s.story=storyFor(s.t);
    prior=area();
    $('timelineArea').options[0].text=({africa:s.afRegion||'Africa',asia:'Asia',americas:'Americas'})[s.tab]||(innerWidth<=380?'↻ ':'Auto · ')+autoArea().replace('North America','N. America').replace('South America','S. America');
    $('timelineArea').value=s.area;
    const latest=sequence.findLast(e=>e.t<=s.t);
    const ev=selected && selected.y===y ? selected : latest || sequence[0];
    if(lastSequence!==sequence){
      $('ticks').innerHTML=sequence.map(e=>`<i style="left:${(e.y-800)/1157*100}%"></i>`).join('');
      lastSequence=sequence;
    }
    $('reference').textContent=s.t<IMP.HANDOFF?'Map sources · '+C.yearOf(s.t)+' ⓘ':'Ledger & regions ⓘ';
    $('reference').hidden=!s.areas;
    document.querySelector('.legend').hidden=!s.routes&&!s.areas;
    document.querySelector('.legend span').hidden=!s.areas;
    document.querySelector('.locator').hidden=!s.areas;
    document.querySelectorAll('.legend span:nth-child(n+3):not(.af-key)').forEach(el=>el.hidden=!s.routes);
    document.querySelector('.af-key').hidden=s.tab!=='africa'||!s.areas;
    $('series').textContent=story?'Featured story  ·  '+(s.story+1)+' of '+P.stories.length:'';
    $('art').hidden=$('pages').hidden=!story;$('back').hidden=story;
    $('bookmark').hidden=!key();
    $('bookmark').setAttribute('aria-pressed',s.saved.includes(key()));
    $('bookmark').title=s.saved.includes(key())?'Remove bookmark':'Save entry';
    $('bookmark').setAttribute('aria-label',$('bookmark').title);
    $('saved').setAttribute('aria-pressed',s.tab==='saved'&&!body.classList.contains('noIndex'));
    $('dots').selectedIndex=s.story;
    $('sphere').setAttribute('aria-pressed',s.mapMode==='3d');
    $('flat').setAttribute('aria-pressed',s.mapMode==='2d');
    document.querySelectorAll('[data-layer]').forEach(el=>{el.checked=s[el.dataset.layer];el.disabled=el.dataset.layer==='spinning'&&s.mapMode==='2d'});
    if(document.activeElement!==$('year'))$('year').value=y;
    // Only show as much calendar precision as the selected record supports.
    const stamp=selected && selected.t===s.t ? C.formatBound(selected.d).toUpperCase() : C.formatDate(s.t);
    $('stamp').textContent=stamp.replace(String(y),'');
    $('time').value=y;$('time').style.setProperty('--progress',100*(y-800)/1157+'%');
    $('era').value=A.eraAt(s.t).y;
    if(ev){
      $('moment').innerHTML='<b>'+(ev.t>s.t?'Next · ':'')+P.esc(ev.dating||C.formatBound(ev.d))+'</b>'+P.esc(ev.n);
      $('moment').title=ev.n;$('moment').dataset.id=ev.id;$('moment').dataset.type=ev.kind;
    }
    $('play').querySelector('use').setAttribute('href',s.playing?'#i-pause':'#i-play');
    $('play').title=s.playing?'Pause':'Play timeline';$('play').setAttribute('aria-label',$('play').title);
    P.renderIndex();P.renderDossier();M.render();
    clearTimeout(timer);timer=setTimeout(()=>{try{history.replaceState(null,'',url())}catch{}},250);
  }
  function panel(side,show){
    returnPanels=null;
    body.classList.toggle('no'+side,!show);
    if(show&&narrow.matches)body.classList.add(side==='Reader'?'noIndex':'noReader');
    $('focus').setAttribute('aria-pressed',body.classList.contains('noReader')&&body.classList.contains('noIndex'));
    $('options').hidden=true;
    $('saved').setAttribute('aria-pressed',s.tab==='saved'&&!body.matches('.noIndex'));
  }
  function layout(){panel('Index',!narrow.matches);panel('Reader',!narrow.matches)}
  function full(){
    if(body.matches('.noReader.noIndex')){
      if(returnPanels!==null)body.className=returnPanels;
      else if(narrow.matches)panel('Reader',true);else layout();
      returnPanels=null;
    }else{ returnPanels=body.className;body.classList.add('noReader','noIndex') }
    $('focus').setAttribute('aria-pressed',body.matches('.noReader.noIndex'));
  }
  function pause(){s.playing=false;clearInterval(playTimer)}
  function clear(){s.sel=s.view=s.empire=null;$('reading').scrollTop=0}
  function setTime(t,keep=false){
    if(!Number.isFinite(t))return;
    pause();s.t=Math.min(C.END,Math.max(800,t));if(!keep){clear();s.story=storyFor(s.t)}
    schedule();
  }
  function select(sel,opts={}){
    if(!sel||!has(sel.type,sel.id))return;
    pause();clear();s.spinning=false;
    const {type,id}=sel,p=A.byId[type+':'+id];s.sel=sel;
    if(type==='empire'){
      s.empire=id;s.sel=null;const c=IMP.EMPIRES[id].capital;
      if(opts.fly!==false)M.locate(c.lng,c.lat,1.45);
    }else if(type==='territory'){
      if(!opts.keep&&!L.stateAt(id,s.t))s.t=IMP.HANDOFF;
      s.areas=true;
      const f=IMP.GlobeView.features.find(f=>f.__key===id);
      if(opts.fly!==false&&f)M.focus(f);
    }else{
      if(!opts.keep){
        if(type==='people')s.t=p.t??s.t;
        else if(type==='event')s.t=p.t;
        else if(p.windows&&!A.polityActive(p,s.t))s.t=C.sampleOfYear(IMP.GlobeView.closestYear(p,s.t)??p.s);
        else if(C.yearOf(s.t)<p.s||C.yearOf(s.t)>p.e)s.t=C.sampleOfYear(Math.max(800,p.s));
      }
      if(type==='route')s.routes=true;
      if(p.context)s.settings=true;
      if(type==='polity')s.areas=true;
      if(opts.fly!==false)M.focus(p);
    }
    panel('Reader',true);schedule();
    if((['americas','asia'].includes(s.tab)&&type==='event')||(s.tab==='africa'&&type==='people'))$('results').querySelector('.row.sel')?.scrollIntoView({block:'nearest'});
  }
  function step(dir){
    const list=chronicle(), current=list.indexOf(A.byId[key()]);
    const ev=current>=0?list[current+dir]:dir>0?list.find(e=>e.t>s.t):list.findLast(e=>e.t<s.t);
    // Keep consecutive steps in one sequence when a stop moves the camera.
    if(ev&&list===A.events&&!s.area)s.area='World';
    if(ev)select({type:ev.kind,id:ev.id});else toast(dir>0?'Last event reached':'First event reached');
  }
  function togglePlay(){
    if(s.playing)pause();
    else{
      clear();s.playing=true;if(s.t>=C.END)s.t=800;
      if(narrow.matches)layout();
      playTimer=setInterval(()=>{
        const speed=parseFloat($('speed').value);
        s.t=Math.min(C.END,s.t+(s.t<1899?3:1/6)*speed);
        const i=storyFor(s.t);if(i!==s.story){s.story=i;$('reading').scrollTop=0}
        if(s.t>=C.END)pause();schedule();
      },180);
    }
    schedule();
  }
  function story(i){
    clear();s.story=(i+P.stories.length)%P.stories.length;panel('Reader',true);schedule();
  }
  function filter(tab){
    s.afRegion='';s.area='';s.tab=tab;s.query=$('query').value='';s.current=!['saved','power','americas','asia','africa'].includes(tab);
    if(['africa','americas','asia'].includes(tab))s.story=storyFor(s.t);
    if(tab==='africa'){pause();s.spinning=false;s.areas=true;clear();focusRegion()}
    $('results').scrollTop=0;panel('Index',true);schedule();
  }
  function focusRegion(){
    const p=IMP.AFRICA.regions.indexOf(s.afRegion);
    const [lon,lat,z]=[ [17,26,1.85],[-3,10,2.3],[21,-3,2.15],[34,10,2.25],[35,-3,2.9],[26,-21,2.4],[47,-19,4.6] ][p]||[18,3,1.25];
    M.locate(lon,lat,s.mapMode==='2d'?z*1.7:z);
  }
  function wire(){
    $('timelineArea').add(new Option('Auto',''));
    for(const name of Object.keys(sequences))$('timelineArea').add(new Option(name,name));
    $('timelineArea').onchange=e=>{
      pause();clear();s.area=e.target.value;
      if(['africa','americas','asia'].includes(s.tab)){
        s.tab='all';s.current=true;s.query=$('query').value='';
      }
      s.story=storyFor(s.t);schedule();
    };
    $('afRegion').add(new Option('All African regions',''));
    for(const region of IMP.AFRICA.regions)$('afRegion').add(new Option(region,region));
    $('afRegion').onchange=e=>{
      s.afRegion=e.target.value;s.query=$('query').value='';s.current=false;s.spinning=false;
      pause();clear();focusRegion();$('results').scrollTop=0;schedule();
    };
    $('time').oninput=e=>setTime(C.sampleOfYear(+e.target.value));
    $('year').onchange=e=>{const y=+e.target.value;if(Number.isInteger(y)&&y>=800&&y<=1957)setTime(C.sampleOfYear(y));else e.target.value=C.yearOf(s.t)};
    $('year').onfocus=e=>e.target.select();$('year').onkeydown=e=>{
      if(e.key==='Enter')e.target.blur();
      const move={ArrowUp:1,ArrowDown:-1}[e.key];
      if(move){e.preventDefault();const y=Math.min(1957,Math.max(800,C.yearOf(s.t)+move));setTime(C.sampleOfYear(y));e.target.value=y}
    };
    $('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);$('play').onclick=togglePlay;
    $('moment').onclick=()=>select({type:$('moment').dataset.type,id:$('moment').dataset.id});
    const position=y=>(y-800)/1157*100+'%';

    $('years').innerHTML=Array.from({length:13},(_,i)=>i===12?1957:800+i*100).map(y=>`<span style="left:${position(y)}">${y}</span>`).join('');
    for(const era of A.eras)$('era').add(new Option(era.y+' · '+era.title,era.y));
    $('era').onchange=e=>setTime(C.sampleOfYear(+e.target.value));
    const small=matchMedia('(max-width:380px)');
    $('region').add(new Option(small.matches?'Region':'Go to region',''));
    small.onchange=()=>{$('region').options[0].text=small.matches?'Region':'Go to region';schedule()};
    A.views.forEach((v,i)=>$('region').add(new Option(v.n,i)));
    $('region').add(new Option('Arctic · North Pole','north'));
    $('region').add(new Option('Antarctica · South Pole','south'));
    $('region').onchange=e=>{
      const v=e.target.value;if(v==='')return;
      s.spinning=false;
      if(!s.area&&['africa','americas','asia'].includes(s.tab)){
        s.tab='all';s.current=true;s.query=$('query').value='';
      }
      clear();
      if(v==='north'||v==='south'){
        const north=v==='north';
        M.locate(north?-55:0,(north?1:-1)*(s.mapMode==='2d'?77:90),s.mapMode==='2d'?3.2:2);
      }else M.fitBox(A.views[v].b);
      e.target.value='';schedule();
    };
    $('filter').onchange=e=>filter(e.target.value);
    $('scope').onclick=()=>{if(s.query){s.query=$('query').value='';s.current=true}else s.current=!s.current;$('results').scrollTop=0;schedule()};
    $('query').oninput=e=>{s.query=e.target.value;$('results').scrollTop=0;P.renderIndex();if(s.tab==='africa')M.render()};
    $('saved').onclick=()=>filter(s.tab==='saved'&&!body.matches('.noIndex')?'all':'saved');
    $('bookmark').onclick=()=>{
      const k=key(),saved=s.saved.includes(k);
      if(!k)return;
      s.saved=saved?s.saved.filter(v=>v!==k):[...s.saved,k];
      try{localStorage.setItem(storeKey,JSON.stringify(s.saved));toast(saved?'Bookmark removed':'Saved on this device')}catch{toast('Bookmarks available for this session only')}
      schedule();
    };
    document.querySelectorAll('[data-pole]').forEach(btn=>btn.onclick=()=>{$('help').close();IMP.Poles.open(btn.dataset.pole)});
    $('reference').onclick=$('guide').onclick=()=>$('help').showModal();
    $('audit').onclick=()=>{clear();s.view='audit';panel('Reader',true);schedule()};
    $('share').onclick=async()=>{
      const link=url();
      try{await navigator.clipboard.writeText(link);toast(location.protocol==='file:'?'Local link copied · works on this computer':'Link copied')}catch{prompt('Copy this link',link)}
    };
    $('layers').onclick=()=>$('options').hidden=!$('options').hidden;
    $('options').onchange=e=>{s[e.target.dataset.layer]=e.target.checked;schedule()};
    $('openIndex').onclick=()=>panel('Index',true);$('closeIndex').onclick=()=>panel('Index',false);
    $('closeStory').onclick=()=>panel('Reader',false);$('openStory').onclick=()=>panel('Reader',true);
    $('focus').onclick=full;$('fit').onclick=()=>{s.spinning=false;M.reset();schedule()};
    $('zin').onclick=()=>M.zoom(1.32);$('zout').onclick=()=>M.zoom(1/1.32);
    $('sphere').onclick=()=>{if(s.mapMode==='2d'&&M.camera.z===1&&!key())M.locate(48,24,1);s.mapMode='3d';schedule()};
    $('flat').onclick=()=>{if(s.mapMode==='3d'&&M.camera.z===1&&!key())M.locate(0,0,1);s.mapMode='2d';s.spinning=false;schedule()};
    $('earlier').onclick=()=>story(s.story-1);$('later').onclick=()=>story(s.story+1);$('back').onclick=()=>story(storyFor(s.t));
    P.stories.forEach((a,i)=>$('dots').add(new Option(a[1]+' · '+a[3],i)));
    $('dots').onchange=e=>story(+e.target.value);
    document.addEventListener('click',e=>{
      if(!e.target.closest('#layers,#options'))$('options').hidden=true;
      const b=e.target.closest('[data-act]');if(!b)return;
      const {act,id,type,t}=b.dataset;
      if(act==='sel'||act==='empire')select({type:type||'empire',id});
      if(act==='time')setTime(+t,true);
      if(act==='outline'){
        setTime(C.sampleOfYear(+t));
        select({type:'polity',id},{keep:true});
        if(narrow.matches)panel('Reader',false);
      }
      if(act==='africa')filter('africa');
      if(act==='reset'){filter('all');s.current=false;schedule()}
      if(act==='clear')story(storyFor(s.t));
      if(act==='stories'){$('help').close();story(s.story)}
      if(act==='visit'){
        $('help').close();const a=P.stories[s.story];
        s.t=C.sampleOfYear(a[1]);const [kind,code]=a[5][0].split(':');select({type:kind,id:code},{keep:true});
      }
      if(act==='end'){
        const ll=A.byId[key()].ends[+id].ll;M.locate(...ll,4);
        if(narrow.matches)panel('Reader',false);
      }
    });
    document.onkeydown=e=>{
      if(e.metaKey||e.ctrlKey||e.altKey||document.querySelector('dialog[open]'))return;
      if(e.key==='Escape'){
        if(!$('options').hidden)$('options').hidden=true;
        else if(returnPanels!==null)full();
        else if(narrow.matches)layout();
        else{clear();schedule()}
        return;
      }
      if(e.target.matches('[role=button]')&&['Enter',' '].includes(e.key)){e.preventDefault();e.target.click();return}
      if(e.target.matches('input,select'))return;
      const actions={'/':()=>{panel('Index',true);$('query').focus()},f:full,'0':$('fit').onclick,'+':$('zin').onclick,'=':$('zin').onclick,'-':$('zout').onclick,'?':$('guide').onclick};
      if(actions[e.key]){e.preventDefault();actions[e.key]()}
    };
    narrow.onchange=layout;
  }
  function boot(){
    layout();M.init($('earth'),s);wire();
    IMP.Terrain.load().catch(()=>toast('Relief unavailable · rivers and outlines still work'));
    IMP.App.audit=IMP.Audit(IMP.GlobeView.features);
    const h=new URLSearchParams(location.hash.slice(1)),t=+h.get('t');
    if(t>=800&&t<=C.END)s.t=Number.isInteger(t)&&!h.has('at')?C.sampleOfYear(t):t;
    if(['africa','americas','asia'].includes(h.get('tab'))){
      s.tab=h.get('tab');s.current=false;panel('Index',true);
      if(s.tab==='africa'&&IMP.AFRICA.regions.includes(h.get('region')))s.afRegion=h.get('region');
    }
    if(h.get('map')==='2d')s.mapMode='2d';
    if(s.tab==='africa')focusRegion();
    if(Object.hasOwn(sequences,h.get('area')))s.area=h.get('area');
    const [type,id]=(h.get('sel')||(h.has('emp')?'empire:'+h.get('emp'):'')).split(':');
    if(has(type,id))select({type,id},{keep:h.has('t')||!['event','people'].includes(type)});
    if(h.has('layers'))document.querySelectorAll('[data-layer]').forEach(e=>s[e.dataset.layer]=e.dataset.layer==='settings'&&h.get('v')!=='3'||e.dataset.layer==='terrain'&&!h.has('v')||h.get('layers').split(',').includes(e.dataset.layer));
    if(h.has('at'))M.locate(...h.get('at').split(',').map(Number));
    const storyId=h.get('v')==='3'?+h.get('story'):P.stories.findIndex(a=>a[0]===[0,1,3,4,2,5][+h.get('story')]);
    s.story=h.has('story')&&P.stories[storyId]?storyId:storyFor(s.t);
    schedule();
  }
  addEventListener('DOMContentLoaded',boot);
  return {state:s,select,setTime,togglePlay,schedule,cameraChanged,chronicle,area};
})();
