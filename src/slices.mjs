export function bands(size, zones = []) {
  if (!Number.isInteger(size) || size < 1) throw Error('Invalid image size');
  if (!Array.isArray(zones) || zones.length > 12) throw Error('At most 12 stretch zones per axis');
  const sorted = zones.map(z => {
    if (!Array.isArray(z) || z.length !== 2 || !z.every(Number.isInteger) ||
        z[0] < 0 || z[1] > size || z[0] >= z[1]) throw Error('Invalid stretch zone');
    return [...z];
  }).sort((a,b)=>a[0]-b[0]);
  const merged=[];
  for(const z of sorted) {
    const last=merged.at(-1);
    if(last && z[0]<=last[1]) last[1]=Math.max(last[1],z[1]);
    else merged.push(z);
  }
  let pos=0; const result=[];
  for(const [a,b] of merged){
    if(a>pos)result.push({start:pos,length:a-pos,stretch:false});
    result.push({start:a,length:b-a,stretch:true}); pos=b;
  }
  if(pos<size)result.push({start:pos,length:size-pos,stretch:false});
  return result;
}
export function layout(size,zones,target) {
  const segments=bands(size,zones);
  const fixed=segments.reduce((n,s)=>n+(s.stretch?0:s.length),0);
  const flexible=size-fixed;
  const actual=flexible?Math.max(fixed+1,Math.round(Number(target)||size)):size;
  let start=0,consumed=0,allocated=0;
  return {size:actual,min:flexible?fixed+1:size,bands:segments.map(s=>{
    let length=s.length;
    if(s.stretch){consumed+=s.length;const next=Math.round(consumed*(actual-fixed)/flexible);length=next-allocated;allocated=next}
    const result={...s,dest:start,render:length};start+=length;return result;
  })};
}
export function gridTracks(size,zones) {
  return bands(size,zones).map(s=>s.stretch?'minmax(0,'+s.length+'fr)':s.length+'px').join(' ');
}
export function minimum(size,zones) {
  return layout(size,zones,size).min;
}
export function nineSlice(w,h,x,y) {
  const bx=bands(w,x),by=bands(h,y);
  if(bx.filter(s=>s.stretch).length!==1||by.filter(s=>s.stretch).length!==1)return null;
  const sx=bx.find(s=>s.stretch),sy=by.find(s=>s.stretch);
  return [sy.start,w-sx.start-sx.length,h-sy.start-sy.length,sx.start];
}
export function normalizeRect(a,b,w,h){
  const x=Math.max(0,Math.min(w,Math.floor(Math.min(a.x,b.x))));
  const y=Math.max(0,Math.min(h,Math.floor(Math.min(a.y,b.y))));
  return {x,y,w:Math.max(0,Math.min(w,Math.ceil(Math.max(a.x,b.x)))-x),h:Math.max(0,Math.min(h,Math.ceil(Math.max(a.y,b.y)))-y)};
}
export function anchorPosition(anchor,offset,target,length){
  if(anchor==='end')return target-length-offset;
  if(anchor==='center')return (target-length)/2+offset;
  return offset;
}
export function safeName(s){return String(s).toLowerCase().replace(/[^a-z0-9_-]+/g,'-').replace(/^-+|-+$/g,'').slice(0,64)||'component'}
