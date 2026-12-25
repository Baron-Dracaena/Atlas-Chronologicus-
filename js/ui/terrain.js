/* Reproject the Natural Earth relief grid onto either view. Cache by camera.
   Work on a coarse inverse grid, then interpolate to screen pixels. */
IMP.Terrain=(()=>{
  const canvas=document.createElement('canvas');
  let samples,last;
  async function load(){
    if(!window.DecompressionStream)return;
    const bytes=Uint8Array.from(atob(ATLAS_RELIEF),c=>c.charCodeAt(0));
    const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    samples=new Uint8Array(await new Response(stream).arrayBuffer());
    IMP.Map2D.render();
  }
  function tile(projection,w,h,key){
    if(key===last)return canvas;
    last=key;
    const scale=Math.min(1,1600/Math.max(w,h));
    const W=canvas.width=Math.round(w*scale),H=canvas.height=Math.round(h*scale);
    const surface=canvas.getContext('2d'),img=surface.createImageData(W,H);
    const out=new Uint32Array(img.data.buffer);
    const colors=Uint32Array.from({length:256},(_,i)=>{
      const alpha=Math.min(110,Math.abs(i-206)*1.95);
      return (alpha<<24)|(i>=206?0xf1fcff:0x15374b);
    });
    const step=8;
    const row=y=>Array.from({length:Math.ceil(W/step)+1},(_,i)=>projection.invert([i*step/scale,y/scale]));
    let top=row(0);
    for(let y=0;y<H;y+=step){
      const bottom=row(y+step);
      for(let x=0,i=0;x<W;x+=step,i++){
        const a=top[i],b=top[i+1],c=bottom[i],d=bottom[i+1];
        if(Math.max(a[0],b[0],c[0],d[0])-Math.min(a[0],b[0],c[0],d[0])>60)continue;
        for(let v=0;v<step&&y+v<H;v++){
          const f=v/step;
          const west=a[0]+(c[0]-a[0])*f,north=a[1]+(c[1]-a[1])*f;
          const dx=(b[0]+(d[0]-b[0])*f-west)*10/step;
          const dy=(north-b[1]-(d[1]-b[1])*f)*10/step;
          let u=(west+180)*10,l=(90-north)*10,index=(y+v)*W+x;
          for(let k=0;k<step&&x+k<W;k++,u+=dx,l+=dy){
            const xi=Math.min(3598,u|0), yi=Math.min(1798,l|0), idx=yi*3600+xi;
            const fx=Math.min(1,u-xi),fy=Math.min(1,l-yi);
            const upper=samples[idx]*(1-fx)+samples[idx+1]*fx;
            const lower=samples[idx+3600]*(1-fx)+samples[idx+3601]*fx;
            out[index++]=colors[Math.round(upper*(1-fy)+lower*fy)];
          }
        }
      }
      top=bottom;
    }
    surface.putImageData(img,0,0);
    return canvas;
  }
  function draw(ctx,projection,land,w,h,key,moving){
    ctx.save();ctx.clip(land);
    if(samples&&!moving)ctx.drawImage(tile(projection,w,h,key),0,0,w,h);
    ctx.beginPath();d3.geoPath(projection,ctx)(ATLAS_RIVERS);
    ctx.strokeStyle='#337e8a92';ctx.lineWidth=Math.min(1.3,projection.scale()/1350+.35);
    ctx.setLineDash([]);ctx.stroke();
    ctx.restore();
  }
  return {load,draw};
})();
