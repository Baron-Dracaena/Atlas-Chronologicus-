/* Geographic poles. Floating sea ice is deliberately not a historical land layer. */
IMP.Poles=(()=>{
  const stories={
    north:{
      title:'North Pole',lat:90,
      lead:'At 90° N, the ocean lies under moving sea ice. The colours in the water trace the continental shelf and the deep Arctic basin.',
      history:'Around 1000, ancestors of today’s Inuit developed the culture archaeologists call Thule in northern Alaska. Travelling east along Arctic shores, they reached Greenland around 1200. Families hunted seals, and larger groups worked together to hunt whales and caribou.',
      passage:'On 12 May 1926 the airship Norge flew over the pole on its journey from Svalbard to Alaska.',
      sources:[['National Museum of Denmark','https://natmus.dk/organisation/forskning-og-kulturarv/nyere-tid-og-verdens-kulturer/etnografisk-samling/arktisk-forskning/prehistory-of-greenland/thule/'],['Fram Museum','https://frammuseum.no/en/polar-history/expeditions/the-norge-flight-1926/']],
      year:1300,action:'Explore the Thule region in 1300'
    },
    south:{
      title:'South Pole',lat:-90,
      lead:'At 90° S, a thick ice sheet rests on the Antarctic continent. Along the coast, broad shelves of ice float out over the Southern Ocean.',
      history:'On 14 December 1911, Roald Amundsen and four companions reached the geographic South Pole using skis and dog sledges. Robert Falcon Scott’s party arrived 34 days later. All five members of Scott’s polar party died on their return journey.',
      passage:'The Ross and Filchner–Ronne ice shelves extend into two great bays on opposite sides of the continent.',
      sources:[['British Antarctic Survey','https://www.bas.ac.uk/news/south-pole-conquered-100-years-ago-today/']],
      year:1911,action:'View Antarctica in 1911'
    }
  };
  function open(id){
    const story=stories[id],dialog=document.getElementById('polarNotes');
    if(IMP.App.state.playing)IMP.App.togglePlay();
    const sources=[...story.sources,['National Snow and Ice Data Center','https://nsidc.org/learn/ask-scientist/how-does-antarctic-sea-ice-differ-arctic-sea-ice']];
    dialog.querySelector('article').innerHTML=`<h2>${story.title}</h2><p>${story.lead}</p>
      <h3>Across the centuries</h3><p>${story.history}</p><p>${story.passage}</p>
      <small>Ice and seafloor contours show modern physical geography. Seasonal sea ice varies and is omitted.</small>
      <p>${sources.map(([label,url])=>`<a href="${url}" target="_blank" rel="noopener">${label}</a>`).join(' · ')}</p>
      <button class="btn-wide">${story.action} →</button>`;
    dialog.querySelector('article button').onclick=()=>{
      dialog.close();
      const app=IMP.App;
      app.state.terrain=true;app.state.spinning=false;app.state.areas=true;
      app.setTime(IMP.Chronos.sampleOfYear(story.year));
      if(id==='north')app.select({type:'polity',id:'inuit_thule'},{fly:false});
      IMP.Map2D.locate(id==='north'?-92:0,(id==='north'?1:-1)*(app.state.mapMode==='2d'?74:84),app.state.mapMode==='2d'?3:2.2);
    };
    dialog.showModal();dialog.scrollTop=0;
  }
  function draw({ctx,camera,flat,projection,visible,label,hits,circle,paint,stroke,labels}){
    for(const [id,{title,lat}] of Object.entries(stories)){
      const ll=[camera.lon,lat];
      if(!visible(ll)||(!flat&&Math.abs(camera.lat)<24))continue;
      const [x,y]=projection(ll);
      const item={id,n:title,kind:'pole'};
      ctx.save();ctx.translate(x,y);
      paint(circle(0,0,9),'#fff6de');stroke(circle(0,0,9),'#64452e',1.2);
      ctx.rotate(Math.PI/4);
      for(let i=0;i<4;i++){
        const ray=new Path2D();ray.moveTo(0,-8);ray.lineTo(3,0);ray.lineTo(0,2);ray.lineTo(-3,0);ray.closePath();
        paint(ray,i%2?'#9b492b':'#275755');ctx.rotate(Math.PI/2);
      }
      paint(circle(0,0,2),'#fff6de');ctx.restore();
      hits.push({item,dot:true,x,y});
      label(ll,title,item,75,true);
    }
    if(!labels||(!flat&&Math.abs(camera.lat)<35))return;
    for(const [x,y,n,sea] of [[-40,74,'Greenland'],[77,80,'Kara Sea',1],[-128,73,'Beaufort Sea',1],[39,77,'Barents Sea',1],[-72,71,'Baffin Island'],[17,78,'Svalbard'],[120,-77,'East Antarctica'],[-111,-79,'West Antarctica'],[-174,-81,'Ross Ice Shelf'],[-60,-79,'Filchner–Ronne Ice Shelf'],[-37,-69,'Weddell Sea',1],[176,-72,'Ross Sea',1]]){
      label([x,y],n,null,9,false,!!sea);
    }
  }
  return {draw,open};
})();
