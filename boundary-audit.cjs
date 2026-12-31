// Run with Node from the root of the static atlas. No browser or packages needed.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const c={};c.window=c;
for(const match of fs.readFileSync('index.html','utf8').matchAll(/<script src="([^"?]+)/g)){
  const file=match[1];
  if(/physical|ice\.js/.test(file))continue;
  vm.runInNewContext(fs.readFileSync(file,'utf8'),c,{filename:file});
  if(file==='js/ui/globe.js')break;
}
const {GlobeView:G,Atlas:A}=c.IMP;
const list=[],all=new Set(),missing=[],tallies=[],seen=new Set();
let active=0,old=0,newCount=0;
for(let y=800;y<=1957;y++){
 let interval=0,snapshot=0,point=0;
 for(const p of A.polities.filter(p=>A.polityActive(p,y))){
   active++;
   const base=G.yearAt(y);
   const prior=c.HISTORICAL_EUROPE[base]?.[p.id]||p.id!=='inuit_thule'&&c.HISTORICAL_REGIONS[base]?.[p.id];
   if(prior)old++;
   const row=G.record(p,y);
   if(row){
     newCount++;all.add(p.id);
     if(row.dataset&&row.dataset!=='Historical Basemaps'){interval++;assert(row.from<=y&&row.to>=y)}
     else{snapshot++;assert(base&&base<=y);if(row.dataset)assert.equal(row.from,base)}
     if(!seen.has(row)){
       seen.add(row);const ref=G.reference(p,y);
       assert(ref.center.every(Number.isFinite)&&ref.area>0&&ref.area<2,p.id+' '+y);
       assert(c.d3.geoArea(ref.display)<2);
     }
   }else{
     point++;const alt=G.closestYear(p,y);
     if(alt)assert(G.record(p,alt)&&alt>=p.s&&alt<=p.e);
   }
   if(y===1508&&!prior&&!p.windows){
     if(row)list.push([p.n,row.source,row.from+'–'+row.to]);
     else missing.push([p.n,G.closestYear(p,y)||'—']);
   }
 }
 tallies.push([y,interval,snapshot,point]);
}
console.log({active,old,newCount,mapped:all.size,records:seen.size,recovered:list.length,missing:missing.length});
assert.equal(list.length+missing.length,83);assert.equal(tallies.length,1158);
if(process.argv.includes('--report')){
 const table=rows=>rows.sort((a,b)=>a[0].localeCompare(b[0],'en')).map(r=>'| '+r.join(' | ')+' |').join('\n');
 const md=`# Boundary coverage

The table includes geographic and cultural shading alongside political boundaries. It covers active catalogue entries from 800 to 1957. It counts each active entry once per year. It excludes the separate modern country ledger. These figures measure map availability. Historical accuracy requires individual source review.

Across ${active.toLocaleString('en')} active entry and year combinations, ${newCount.toLocaleString('en')} have mapped regions. ${all.size} of ${A.polities.length} entries have a mapped region for at least one year. [Sources and methods](SOURCES.md) · [Annual counts](coverage.csv)

## The original 83 gaps in 1508

${list.length} now have a mapped match. The layer also covers entries already represented in the previous edition. Castile and Aragon use the common portion of their source intervals.

| Catalogue entry | Source identity | Source years |
|---|---|---|
${table(list)}

## Representative locations in 1508

For ${missing.length} entries, the checked layers lack a suitable outline for 1508. The second column gives a year to visit separately. A dash means there is no accepted outline in the atlas. This makes no claim about the availability of other historical evidence.

| Catalogue entry | Nearest mapped year |
|---|---|
${table(missing)}
`;
 fs.writeFileSync('js/basemaps/COVERAGE.md',md);
 fs.writeFileSync('js/basemaps/coverage.csv','year,cliopatria,historical_basemaps,location_only\n'+tallies.map(r=>r.join(',')).join('\n')+'\n');
}
