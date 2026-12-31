/* Lay type out in CSS pixels. Test the full halo and the farthest corner
   against the limb so that a visible anchor never leaves floating text. */
IMP.Labels=function(ctx,w,h,names,hits,globe){
  const placed=[],dots=hits.filter(o=>o.dot);
  const padLeft=document.body.classList.contains('noIndex')?315:210;
  ctx.textBaseline='middle';ctx.textAlign='center';ctx.lineJoin='round';
  for(const {x,y,text,item,priority,point,light} of names.sort((a,b)=>b.priority-a.priority)){
    const major=priority>=90,regional=item?.kind==='polity',end=item?.kind==='route';
    if(x<0||x>w||y<0||y>h)continue;
    const size=major?16:Math.max(11,Math.min(15,w/72))+(point?-0.5:1);
    ctx.font=item?.context?'italic '+(size+.5)+'px Georgia,serif':regional?(point?'600 ':'bold ')+size+'px Georgia,serif':'600 '+size+'px "Segoe UI",sans-serif';
    const width=ctx.measureText(text).width+10,half=size/2+4;
    const offsets=point?[[0,-17],[0,17],[width/2+6,0],[-width/2-6,0]]:[[0,0],[0,-14],[0,14],[0,24],[0,-24]];
    for(const [dx,dy] of offsets){
      const ax=x+dx,ay=y+dy,l=ax-width/2,r=ax+width/2,t=ay-half,b=ay+half;
      if(l<5||r>w-5||t<5||b>h-5)continue;
      if((t<64&&(l<padLeft||r>w-175))||(b>h-92&&l<192)||(b>h-57&&l<400)||(r>w-68&&b>h-150))continue;
      if(globe&&Math.hypot(Math.abs(ax-globe.cx)+width/2,Math.abs(ay-globe.cy)+half)>globe.R-5)continue;
      if(placed.some(o=>t<o.b+3&&b>o.t-3&&r>o.l-4&&l<o.r+4))continue;
      if(dots.some(o=>o.y>t-4&&o.y<b+4&&o.x>l-3&&o.x<r+3))continue;
      placed.push({l,r,t,b});
      ctx.strokeStyle=item?.context?'#fff5dc9e':light?'#104c54':'rgba(255,249,229,.95)';ctx.lineWidth=3.3;
      ctx.strokeText(text,ax,ay);
      ctx.fillStyle=item?.context?'#55462c':light?'#fff9e6':end?'#6d311e':'#1b3332';ctx.fillText(text,ax,ay);
      if(item)hits.push({item,rect:[l,t,r,b]});
      break;
    }
  }
};
