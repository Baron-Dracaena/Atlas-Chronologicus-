/* Orthographic sphere and Equal Earth share a geographic camera, layers and hit targets. */
IMP.Map2D = (function(){
  const A=IMP.Atlas, G=IMP.GlobeView, L=IMP.Ledger;
  const sphere={type:'Sphere'}, grid=d3.geoGraticule().step([15,15])();
  const clamp=(x,l,h)=>Math.min(h,Math.max(l,x));
  let canvas,ctx,tip,projection,base,w,h,dpr,s,dirty=false,frame=0,last=0,hits=[],landPath;
  let camera={lon:48,lat:24,z:1};
  const pointers=new Map();
  const coords=e=>{const box=canvas.getBoundingClientRect();return [e.clientX-box.left,e.clientY-box.top]};
  const flat=()=>s.mapMode==='2d';
  function locate(lon,lat,z){
    if(![lon,lat,z].every(Number.isFinite))return;
    camera={lon:((lon+540)%360+360)%360-180,lat:clamp(lat,-90,90),z:clamp(z,.78,18)};
    IMP.App?.cameraChanged();
    render();
  }
  function reset(){locate(flat()?0:48,flat()?0:24,1)}
  function focus(item){
    if(!item)return;
    if(['city','event','people'].includes(item.kind))return locate(item.lng,item.lat,flat()?6:3.4);
    const ref=item.kind==='polity'&&G.reference(item,s.t);
    if(ref?.point)return locate(...ref.center,flat()?6:3.8);
    const box=ref?.feature?IMP.Geo.bboxOfFeature(ref.feature):item.bbox||IMP.Geo.bboxOfFeature(item);
    fitBox(box);
  }
  function fitBox([x,y,X,Y]){
    if(X-x>=350)return reset();
    const mid=(y+Y)/2;
    const width=Math.abs(X-x)*(flat()?1:Math.max(.35,Math.cos(mid*Math.PI/180)));
    const span=Math.max(6,width*Math.min(1,h/w),Math.abs(Y-y)*Math.min(1,w/h));
    if(flat()){
      const fit=d3.geoEqualEarth().fitExtent([[14,36],[w-14,h-36]],sphere).rotate([-(x+X)/2,0]);
      const wide=Math.abs(fit([X,y])[0]-fit([x,y])[0]), high=Math.abs(fit([x,Y])[1]-fit([x,y])[1]);
      return locate((x+X)/2,mid,clamp(Math.min(.77*w/wide,.69*h/high),1,14));
    }
    locate((X+x)/2,mid,clamp(83/span,1,9));
  }
  function render(){
    dirty=true;
    if(!frame) frame=requestAnimationFrame(draw);
  }
  function draw(now){
    frame=0;
    if(s.spinning&&!flat()&&!pointers.size){
      camera.lon=(camera.lon+Math.min(60,now-last)*.0025+540)%360-180;render();
    }
    last=now;
    if(!dirty||!w||!h)return;
    dirty=false; hits=[];
    const {lon,lat,z}=camera, cx=w/2,cy=h/2+3, d=Math.min(w,h);
    const isFlat=flat(), R=Math.max(30,Math.min(w*.455,h*.418))*z;
    if(isFlat){
      base=d3.geoEqualEarth().fitExtent([[14,36],[w-14,h-36]],sphere);
      base.scale(base.scale()*z).rotate([-lon,0]).translate([cx,cy]);
      const py=base([lon,lat])[1];
      // Keep the edge of the flat map near the viewport edge at high latitudes.
      const inset=Math.min(44,h*.09),top=base([lon,90])[1],bottom=base([lon,-90])[1];
      const direction=cy-py;
      const offset=direction>0?Math.min(direction,Math.max(0,inset-top)):Math.max(direction,Math.min(0,h-inset-bottom));
      base.translate([cx,cy+offset]);
    }else base=d3.geoOrthographic().rotate([-lon,-lat]).translate([cx,cy]).scale(R);
    projection=base.precision(.35).clipExtent([[0,0],[w,h]]);
    const shape=geo=>{const p=new Path2D();d3.geoPath(projection,p)(geo);return p};
    const visible=ll=>isFlat||d3.geoDistance(ll,[lon,lat])<1.53;
    const stroke=(path,color,width=1,dash=[])=>{
      ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(dash);ctx.stroke(path);ctx.setLineDash([]);
    };
    const paint=(path,color)=>{ctx.fillStyle=color;ctx.fill(path)};
    const circle=(x,y,r)=>{const p=new Path2D();p.arc(x,y,r,0,2*Math.PI);return p};
    const names=[];
    function label(ll,text,item,priority,point=false,light=false){
      if(!visible(ll))return;
      if(!isFlat&&priority<90&&z<=1.08&&d3.geoDistance(ll,[lon,lat])>1.02)return;
      const [x,y]=projection(ll);names.push({x,y,text,item,priority,point,light});
    }
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);ctx.lineJoin='round';ctx.lineCap='round';
    if(!isFlat&&R<d*.58){
      stroke(circle(cx,cy,R+9),'#54685480');
      stroke(circle(cx,cy,R+15),'#82714b9c',5,[.7,5]);
      stroke(circle(cx,cy,R+21),'#83734b66');
      stroke(circle(cx,cy,R+42),'#83734b30');
    }
    const disc=shape(sphere);
    ctx.save();ctx.shadowColor='#193c394d';ctx.shadowBlur=28*dpr;ctx.shadowOffsetY=13*dpr;
    paint(disc,'#295955');ctx.restore();
    ctx.save();ctx.clip(disc);
    const ocean=ctx.createLinearGradient(0,0,w,h);
    ocean.addColorStop(0,'#78b4ad');ocean.addColorStop(.54,'#40848a');ocean.addColorStop(1,'#185664');
    paint(disc,ocean);
    if(s.terrain&&!pointers.size&&!s.spinning){
      paint(shape(ATLAS_PHYSICAL.slope),'#11516530');
      paint(shape(ATLAS_PHYSICAL.deep),'#052e4936');
    }
    landPath=shape(z>=1.55&&!s.spinning?G.detailedLand:G.land);
    stroke(landPath,'#e8f5d426',11);stroke(landPath,'#f9f6d748',5);
    paint(landPath,'#ecdab2');stroke(landPath,'#665935',.9);
    if(s.terrain){
      ctx.save();ctx.clip(landPath);
      paint(shape(ATLAS_PHYSICAL.ice),'#e7f3f3');
      ctx.restore();
      const shelf=shape(ATLAS_PHYSICAL.shelves);
      paint(shelf,'#bfdee6');stroke(shelf,'#5d95a699',.7);
    }
    if(s.grid)stroke(shape(grid),'#f8f3d84d',.65);
    const selected=p=>s.sel?.id===p.id&&s.sel.type===p.kind;
    const regions=A.polities.filter(p=>(s.settings||!p.context)&&A.polityActive(p,s.t)).map(item=>({item,ref:G.reference(item,s.t)}));
    const markers=[];
    const areaOf=o=>o.ref?.area??o.item.area;
    if(s.areas){
      ctx.save();ctx.clip(landPath);
      if(s.t>=IMP.HANDOFF) for(const f of G.features){
        const st=L.stateAt(f.__key,s.t);if(!st)continue;
        const p=shape(f),emp=IMP.EMPIRES[st.power],sel=s.sel?.type==='territory'&&s.sel.id===f.__key;
        ctx.globalAlpha=s.empire&&s.empire!==st.power? .13 : .64;
        paint(p,st.special==='ghana'||L.isDecolonized(st)?'#f3ab1d':emp?.color||'#afa68a');ctx.globalAlpha=1;
        stroke(p,sel?'#851f10':'#67563b99',sel?2.6:.65);
        const record=L.records[f.__key];
        if((sel||z>1.9) && record.lat!=null) label([record.lng,record.lat],record.name,{kind:'territory',id:f.__key,n:record.name},sel?101:27);
        hits.push({path:p,item:{kind:'territory',id:f.__key,n:L.records[f.__key].name}});
      }
      for(const {item,ref} of regions.sort((a,b)=>Number(!!b.item.context)-Number(!!a.item.context)||Number(selected(a.item))-Number(selected(b.item))||areaOf(b)-areaOf(a))){
        if(ref?.point){
          markers.push({item,ll:ref.center});
          continue;
        }
        const p=shape(ref.display),sel=selected(item),dim=s.empire?item.power!==s.empire:s.sel?.type==='polity'&&!sel;
        ctx.globalAlpha=dim? .11:sel? .85:item.context? .36:ref.soft? .47:.53;
        if(ref.soft){
          paint(p,ref.color);
          ctx.globalAlpha=dim?.12:sel?1:item.context?.32:.68;
          if(!item.context||sel)stroke(p,sel?'#792a19':'#634827',sel?2:.85,[2,3]);
        }else{
          paint(p,ref.color);ctx.globalAlpha=dim? .32:1;
          stroke(p,sel?'#792a19':'#50362199',sel?2.3:.85,item.peoples?[3,3]:[]);
        }
        ctx.globalAlpha=1;hits.push({path:p,item});
        if(item.context&&!sel&&!dim&&z>1.2&&Math.sqrt(ref.area)*projection.scale()>65)
          label(ref.center,item.n,item,4);
        if(!dim&&(!item.context||sel)&&(sel||Math.sqrt(ref?.area||item.area)*projection.scale()>18)){
          const ll=ref.center;
          label(ll,ref.name||G.shortName(item,s.t),item,sel?100:30+Math.min(30,ref.area*250));
        }
      }
      ctx.restore();
    }
    if(s.terrain) IMP.Terrain.draw(ctx,projection,landPath,w,h,[w,h,lon,lat,z,isFlat].join('/'),s.spinning||pointers.size>0);
    if(!isFlat){
      const shade=ctx.createRadialGradient(cx-R*.25,cy-R*.32,R*.14,cx,cy,R);
      shade.addColorStop(0,'#fffbd315');shade.addColorStop(.75,'#362c1a03');shade.addColorStop(.94,'#092a3025');shade.addColorStop(1,'#092e385e');paint(disc,shade);
    }
    const line=points=>shape({type:'LineString',coordinates:points});
    for(const a of G.buildArcs(s))stroke(line([[a.startLng,a.startLat],[a.endLng,a.endLat]]),'#69364699',1.5,[3,4]);
    const dots=[];
    for(const {item,ll} of markers){
      if(s.empire&&item.power!==s.empire)continue;
      if(!visible(ll))continue;
      const [x,y]=projection(ll),sel=selected(item),size=sel?7:z>=1.45?4.5:3.5;
      if(x<0||y<0||x>w||y>h)continue;
      const pin=circle(x,y,size);
      paint(pin,'#fff5d9');stroke(pin,sel?'#ab341d':'#344749',sel?2.6:1.55);
      if(sel)paint(circle(x,y,3),'#ab341d');
      hits.push({x,y,item,dot:true});
      if(sel||z>=1.2||item.area>.008)label(ll,G.shortName(item,s.t),item,sel?100:20+Math.min(9,item.area*500),true);
    }
    function dot(ll,item,text,priority,color){
      if(!visible(ll))return;
      const [x,y]=projection(ll);if(x<0||y<0||x>w||y>h)return;
      dots.push({x,y,item,text,priority,color});
      if(priority>=40||z>1.75||item.kind==="route")label(ll,text,item,priority,true);
    }
    if(s.routes){
      for(const m of A.meridians)if(s.t>=m.s&&s.t<m.e+1){
        stroke(line([[m.lon,-74],[m.lon,74]]),'#efe0b5',1,[2,5]);label([m.lon,-18],m.n,null,15,false,true);
      }
      for(const item of A.routes.filter(r=>A.routeActive(r,s.t)).sort((a,b)=>Number(selected(a))-Number(selected(b)))){
        const sel=selected(item);
        ctx.globalAlpha=s.sel?.type==='route'&&!sel? .32:1;
        for(const seg of item.segs){
          const p=line(seg);stroke(p,'#ffefc3c9',sel?5:2.6);stroke(p,sel?'#902817':item.color,sel?2.7:1.45,item.dash?[4,4]:[]);
          hits.push({line:p,item});
        }
        ctx.globalAlpha=1;
        for(const e of item.ends)dot(e.ll,item,e.name,sel?110:22,'#97381e');
      }
    }
    if(s.cities)for(const c of A.cities)if(A.cityActive(c,s.t))dot([c.lng,c.lat],c,c.n,selected(c)?98:12,'#163d39');
    const chosen=s.sel&&A.byId[s.sel.type+':'+s.sel.id];
    if(['americas','asia'].includes(s.tab))for(const e of A[s.tab]){
      if(e!==chosen&&e.y===IMP.Chronos.yearOf(s.t)&&e.t<=s.t)dot([e.lng,e.lat],e,e.n,88,'#992017');
    }
    if(s.tab==='africa'&&s.areas)for(const p of IMP.Panels.peopleInView(s)){
      if(p!==chosen)dot(p.ll,p,p.n,z>=2.2?48:15,'#4a407f');
    }
    if(chosen&&['event','city','people'].includes(chosen.kind)&&Number.isFinite(chosen.lat))dot([chosen.lng,chosen.lat],chosen,chosen.n,105,'#992017');
    for(const d of dots.sort((a,b)=>a.priority-b.priority)){
      const p=circle(d.x,d.y,d.priority>=90?5.8:d.priority===12?2.4:3.8);
      paint(p,d.color);stroke(p,'#fffae4',1.6);
      if(d.priority>=90)stroke(circle(d.x,d.y,10),'#882100',1.5);
      hits.push({...d,dot:true});
    }
    ctx.restore();
    IMP.Poles.draw({ctx,camera,flat:isFlat,projection,visible,label,hits,circle,paint,stroke,labels:s.labels});
    if(z<=1.02)stroke(disc,'#274d46',1.3);
    if(s.labels)IMP.Labels(ctx,w,h,names,hits,isFlat?null:{cx,cy,R});
  }
  function pick([x,y]){
    ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.lineWidth=10;
    let nearest,dist=6;
    for(const h of hits)if(h.dot){
      const r=Math.hypot(x-h.x,y-h.y);
      if(r<=dist){dist=r;nearest=h}
    }
    const found=nearest || hits.findLast(o=>o.rect?x>=o.rect[0]&&y>=o.rect[1]&&x<=o.rect[2]&&y<=o.rect[3]:
      o.dot?Math.hypot(x-o.x,y-o.y)<10:o.line?ctx.isPointInStroke(o.line,x,y):
      ctx.isPointInPath(landPath,x,y)&&ctx.isPointInPath(o.path,x,y));
    ctx.restore(); return found;
  }
  function zoom(factor,at=[w/2,h/2]){
    if(!projection)return;
    const target=clamp(camera.z*factor,.78,18), point=projection.invert(at);
    if(!point?.every(Number.isFinite))return locate(camera.lon,camera.lat,target);
    const f=1-camera.z/target;
    locate(camera.lon+((point[0]-camera.lon+540)%360-180)*f,camera.lat+(point[1]-camera.lat)*f,target);
  }
  function pan(x,y){
    const k=57.29578/projection.scale();
    locate(camera.lon-x*k/(flat()? .87:Math.max(.35,Math.cos(camera.lat*Math.PI/180))),camera.lat+y*k,camera.z);
  }
  function init(el,state){
    canvas=el;s=state;ctx=el.getContext('2d');tip=document.querySelector('#tip');
    new ResizeObserver(()=>{
      w=el.clientWidth;h=el.clientHeight;dpr=Math.min(2,devicePixelRatio);
      el.width=w*dpr;el.height=h*dpr;render();
    }).observe(el);
    /* Page zoom (the browser's magnifier) is separate from map zoom. While the page is
       magnified, every pinch belongs to the browser, or there is no way back out. */
    const vv=window.visualViewport, root=document.documentElement;
    const pageZoomed=()=>root.classList.contains('page-zoomed');
    const syncPageZoom=()=>{
      const on=vv.scale>1.02; if(on===pageZoomed())return;
      root.classList.toggle('page-zoomed',on);pointers.clear();
    };
    if(vv){vv.addEventListener('resize',syncPageZoom);window.addEventListener('pageshow',syncPageZoom);syncPageZoom()}
    let start,drag=false;
    const gap=()=>{const [a,b]=pointers.values();return Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1]))};
    el.onpointerdown=e=>{
      if(!projection)return;
      el.setPointerCapture(e.pointerId);start=coords(e);pointers.set(e.pointerId,start);
      drag=pointers.size>1;tip.hidden=true;
    };
    el.onpointermove=e=>{
      if(!projection||!landPath||pageZoomed()&&e.pointerType==='touch')return;
      const p=coords(e),a=pointers.get(e.pointerId);
      if(!a){
        if(e.pointerType==='touch')return;
        const hit=pick(p);el.style.cursor=hit?'pointer':'grab';tip.hidden=!hit;
        if(hit){
          tip.textContent=hit.item.kind==='people'?hit.item.n+' · '+(hit.item.dating||hit.item.y):hit.dot&&hit.item.kind==='route'?hit.text+' · '+hit.item.n:hit.item.n;
          tip.style.left=clamp(p[0]+12,4,w-tip.offsetWidth-4)+'px';
          tip.style.top=clamp(p[1]+14,4,h-tip.offsetHeight-4)+'px';
        }
        return;
      }
      if(!drag&&Math.hypot(p[0]-start[0],p[1]-start[1])<4)return;
      drag=true;
      const before=pointers.size===2?gap():0;
      pointers.set(e.pointerId,p);
      if(before)zoom(gap()/before);else pan(p[0]-a[0],p[1]-a[1]);
    };
    el.onpointerleave=()=>tip.hidden=true;
    el.onpointercancel=e=>{drag=true;pointers.delete(e.pointerId)};
    el.onpointerup=e=>{
      render();if(!pointers.delete(e.pointerId)||drag||!landPath)return;
      const hit=pick(coords(e));
      if(hit?.item.kind==='pole'){tip.hidden=true;IMP.Poles.open(hit.item.id);return}
      if(hit)IMP.App.select({type:hit.item.kind,id:hit.item.id},{fly:false});
    };
    el.addEventListener('wheel',e=>{
      if(e.ctrlKey&&pageZoomed())return;
      e.preventDefault();tip.hidden=true;
      zoom(Math.exp(-clamp(e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?h:1),-140,140)*.0019),coords(e));
    },{passive:false});
    el.onkeydown=e=>{
      if(e.key.startsWith('Arrow')){
        e.preventDefault();pan(({ArrowLeft:38,ArrowRight:-38})[e.key]||0,({ArrowDown:-38,ArrowUp:38})[e.key]||0);
      }
    };
  }
  return {init,render,reset,focus,fitBox,zoom,locate,get camera(){return camera}};

})();
