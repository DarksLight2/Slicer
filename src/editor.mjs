import {bands,layout,minimum,nineSlice,normalizeRect,anchorPosition,safeName} from './slices.mjs';
import {exportComponent} from './export.mjs';
const $=id=>document.getElementById(id);
const source=$('source'),preview=$('preview'),ctx=source.getContext('2d'),pctx=preview.getContext('2d');
const project={version:1,components:[]};
let index=-1,decorIndex=-1,mode='x',drag=null,zoom=1,revision=0;
const images=new Map();
const current=()=>project.components[index];
function status(s){$('status').textContent=s}
function report(e){status(e?.message||String(e))}
async function decode(src){
  if(typeof src!=='string'||!/^data:image\/(?:png|webp|jpeg);base64,[A-Za-z0-9+/=]+$/.test(src)||src.length>48*1024*1024)throw Error('Invalid raster image');
  if(images.has(src))return images.get(src);
  const im=new Image();im.src=src;await im.decode();
  if(im.naturalWidth>4096||im.naturalHeight>4096||!im.naturalWidth||!im.naturalHeight)throw Error('Images must be at most 4096 × 4096');
  images.set(src,im);return im;
}
function readFile(f){return new Promise((resolve,reject)=>{if(!f||f.size>32*1024*1024||!['image/png','image/webp','image/jpeg'].includes(f.type)){reject(Error('Choose a PNG, WebP or JPEG under 32 MB'));return}const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(f)})}
function image(){return images.get(current()?.image)}
function clamp(n,lo,hi){return Math.max(lo,Math.min(hi,Math.round(Number(n)||0)))}
function setMode(m){mode=m;drag=null;document.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('selected',b.dataset.mode===m));$('hint').textContent=m==='x'?'Drag to select an X stretch band.':m==='y'?'Drag to select a Y stretch band.':'Drag a rectangle to copy an independent decoration.';drawSource()}
function list(container,items,active,onSelect){const node=$(container);node.replaceChildren();items.forEach((d,i)=>{const b=document.createElement('button');b.className='entry'+(i===active?' active':'');const im=document.createElement('img');im.src=d.image;im.alt='';const span=document.createElement('span');span.textContent=d.name;b.append(im,span);b.onclick=()=>onSelect(i);node.append(b)})}
function select(i){index=i;decorIndex=-1;drag=null;const im=image();if(im){$('previewW').value=Math.min(4096,Math.max(im.naturalWidth,400));$('previewH').value=Math.min(4096,Math.max(im.naturalHeight,180))}refresh()}
function zoneEditor(axis){
  const c=current(),node=$(axis==='x'?'zonesX':'zonesY');node.replaceChildren();if(!c)return;
  const size=axis==='x'?image().naturalWidth:image().naturalHeight;
  c[axis].forEach((z,i)=>{const row=document.createElement('div');row.className='zone';for(let j=0;j<2;j++){const input=document.createElement('input');input.type='number';input.min=0;input.max=size;input.value=z[j];input.title=j?'End (exclusive)':'Start';input.setAttribute('aria-label',axis+' zone '+(i+1)+(j?' end':' start'));input.onchange=()=>{const v=clamp(input.value,0,size);z[j]=j?Math.max(z[0]+1,v):Math.min(z[1]-1,v);refresh()};row.append(input)}const b=document.createElement('button');b.textContent='×';b.setAttribute('aria-label','Remove zone');b.onclick=()=>{c[axis].splice(i,1);refresh()};row.append(b);node.append(row)})
}
function refresh(){
  const c=current(),im=image(),d=c?.decor[decorIndex];
  list('components',project.components,index,select);
  list('decorations',c?.decor||[],decorIndex,i=>{decorIndex=i;refresh()});
  $('empty').hidden=!!im;source.hidden=!im;$('decorProps').hidden=!d;
  for(const id of ['save','export','removeComponent','importDecor','name','addX','addY','clear'])$(id).disabled=!c;
  $('name').value=c?.name||'';$('dimensions').textContent=im?im.naturalWidth+' × '+im.naturalHeight+' px':'No component selected';
  if(d){$('anchorX').value=d.anchorX;$('anchorY').value=d.anchorY;$('offsetX').value=d.offsetX;$('offsetY').value=d.offsetY}
  document.querySelectorAll('[data-pad]').forEach(el=>{el.disabled=!c;el.value=c?.padding[Number(el.dataset.pad)]??0});
  zoneEditor('x');zoneEditor('y');drawSource();drawPreview();
}
function drawSource(){
  const c=current(),im=image();if(!im)return;
  const w=im.naturalWidth,h=im.naturalHeight;
  if(source.width!==w||source.height!==h){source.width=w;source.height=h}
  source.style.width=w*zoom+'px';source.style.height=h*zoom+'px';
  ctx.clearRect(0,0,w,h);ctx.drawImage(im,0,0);
  const line=Math.max(.5,1/zoom);
  function stripe(axis,a,b){ctx.fillStyle=axis==='x'?'#43a5ff55':'#f3ac4255';ctx.strokeStyle=axis==='x'?'#74c5ff':'#ffd18b';ctx.lineWidth=line;const r=axis==='x'?[a,0,b-a,h]:[0,a,w,b-a];ctx.fillRect(...r);ctx.strokeRect(...r)}
  for(const z of c.x)stripe('x',...z);for(const z of c.y)stripe('y',...z);
  if(drag){const r=normalizeRect(drag.a,drag.b,w,h);if(mode==='x')stripe('x',r.x,r.x+r.w);else if(mode==='y')stripe('y',r.y,r.y+r.h);else{ctx.fillStyle='#b88cff44';ctx.strokeStyle='#d2b2ff';ctx.lineWidth=line;ctx.fillRect(r.x,r.y,r.w,r.h);ctx.strokeRect(r.x,r.y,r.w,r.h)}}
}
function drawPreview(){
  const c=current(),im=image();if(!im){preview.width=1;preview.height=1;$('minimum').textContent='';$('sliceType').textContent='';return}
  const x=layout(im.naturalWidth,c.x,clamp($('previewW').value,1,4096)),y=layout(im.naturalHeight,c.y,clamp($('previewH').value,1,4096));
  preview.width=x.size;preview.height=y.size;
  pctx.imageSmoothingEnabled=true;
  for(const a of x.bands)for(const b of y.bands)if(a.render&&b.render)pctx.drawImage(im,a.start,b.start,a.length,b.length,a.dest,b.dest,a.render,b.render);
  for(const d of c.decor){const i=images.get(d.image);if(i)pctx.drawImage(i,anchorPosition(d.anchorX,d.offsetX,x.size,i.naturalWidth),anchorPosition(d.anchorY,d.offsetY,y.size,i.naturalHeight))}
  $('minimum').textContent='Minimum size: '+x.min+' × '+y.min+' px · Preview: '+x.size+' × '+y.size+' px';
  $('sliceType').textContent=nineSlice(im.naturalWidth,im.naturalHeight,c.x,c.y)?'9-slice compatible · CSS border-image available':'Multi-band CSS grid export';
}
function point(e){const r=source.getBoundingClientRect();return {x:(e.clientX-r.left)*source.width/r.width,y:(e.clientY-r.top)*source.height/r.height}}
source.onpointerdown=e=>{if(e.button!==0||!current())return;source.setPointerCapture(e.pointerId);drag={a:point(e),b:point(e)};drawSource()};
source.onpointermove=e=>{const p=point(e);$('coordinates').textContent='X '+Math.floor(p.x)+' · Y '+Math.floor(p.y);if(drag){drag.b=p;drawSource()}};
source.onpointercancel=()=>{drag=null;drawSource()};
function addZone(c,axis,a,b){const size=axis==='x'?image().naturalWidth:image().naturalHeight;const merged=bands(size,[...c[axis],[a,b]]).filter(s=>s.stretch).map(s=>[s.start,s.start+s.length]);c[axis]=merged}
source.onpointerup=async e=>{if(!drag)return;const c=current(),im=image(),r=normalizeRect(drag.a,point(e),im.naturalWidth,im.naturalHeight);drag=null;try{
  if(mode==='x'&&r.w)addZone(c,'x',r.x,r.x+r.w);
  if(mode==='y'&&r.h)addZone(c,'y',r.y,r.y+r.h);
  if(mode==='decor'&&r.w&&r.h){const cn=document.createElement('canvas');cn.width=r.w;cn.height=r.h;cn.getContext('2d').drawImage(im,r.x,r.y,r.w,r.h,0,0,r.w,r.h);const data=cn.toDataURL('image/png');await decode(data);c.decor.push({name:'Decoration '+(c.decor.length+1),image:data,anchorX:'start',anchorY:'start',offsetX:r.x,offsetY:r.y});if(current()===c)decorIndex=c.decor.length-1;status('Decoration copied. Import a clean base if it should be removed from the original.')}
  refresh()
}catch(err){report(err);drawSource()}};
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));
$('zoom').oninput=()=>{zoom=Number($('zoom').value)/100;$('zoomValue').textContent=$('zoom').value+'%';drawSource()};
$('import').onclick=$('emptyImport').onclick=()=>$('imageFile').click();
$('imageFile').onchange=async e=>{try{const f=e.target.files[0];if(!f)return;const src=await readFile(f);await decode(src);project.components.push({name:safeName(f.name.replace(/\.[^.]+$/,'')),image:src,x:[],y:[],padding:[0,0,0,0],decor:[]});select(project.components.length-1);status('Image imported')}catch(err){report(err)}finally{e.target.value=''}};
$('importDecor').onclick=()=>$('decorFile').click();
$('decorFile').onchange=async e=>{const c=current();try{const f=e.target.files[0];if(!c||!f)return;const src=await readFile(f);await decode(src);c.decor.push({name:safeName(f.name.replace(/\.[^.]+$/,'')),image:src,anchorX:'start',anchorY:'start',offsetX:0,offsetY:0});if(current()===c)decorIndex=c.decor.length-1;refresh()}catch(err){report(err)}finally{e.target.value=''}};
$('name').onchange=()=>{if(current()){current().name=safeName($('name').value);refresh()}};
$('removeComponent').onclick=()=>{if(current()&&confirm('Remove this component from the project?')){project.components.splice(index,1);select(Math.min(index,project.components.length-1))}};
$('removeDecor').onclick=()=>{if(current()?.decor[decorIndex]){current().decor.splice(decorIndex,1);decorIndex=-1;refresh()}};
for(const id of ['anchorX','anchorY','offsetX','offsetY'])$(id).onchange=()=>{const d=current()?.decor[decorIndex];if(d){d[id]=id.startsWith('offset')?clamp($(id).value,-4096,4096):$(id).value;refresh()}};
for(const axis of ['x','y'])$(axis==='x'?'addX':'addY').onclick=()=>{try{const c=current(),im=image();if(!c)return;const size=axis==='x'?im.naturalWidth:im.naturalHeight;const fixed=bands(size,c[axis]).filter(s=>!s.stretch).sort((a,b)=>b.length-a.length)[0];if(!fixed)return;const a=fixed.start+Math.floor(fixed.length/2);addZone(c,axis,a,a+1);refresh()}catch(err){report(err)}};
$('clear').onclick=()=>{if(current()){current().x=[];current().y=[];refresh()}};
for(const el of document.querySelectorAll('[data-pad]'))el.onchange=()=>{if(current()){current().padding[Number(el.dataset.pad)]=clamp(el.value,0,4096);refresh()}};
$('previewW').oninput=$('previewH').oninput=drawPreview;
async function validate(p){
  if(p?.version!==1||!Array.isArray(p.components)||p.components.length>100)throw Error('Unsupported project');
  for(const c of p.components){
    if(!c||typeof c.name!=='string'||!Array.isArray(c.x)||!Array.isArray(c.y)||!Array.isArray(c.padding)||c.padding.length!==4||!c.padding.every(n=>Number.isInteger(n)&&n>=0&&n<=4096)||!Array.isArray(c.decor)||c.decor.length>100)throw Error('Invalid component');
    const im=await decode(c.image);bands(im.naturalWidth,c.x);bands(im.naturalHeight,c.y);c.name=safeName(c.name);
    for(const d of c.decor){if(!d||typeof d.name!=='string'||!['start','center','end'].includes(d.anchorX)||!['start','center','end'].includes(d.anchorY)||![d.offsetX,d.offsetY].every(n=>Number.isInteger(n)&&Math.abs(n)<=4096))throw Error('Invalid decoration');await decode(d.image)}
  }
}
$('save').onclick=async()=>{try{if(await window.slicer.save(JSON.stringify(project,null,2)))status('Project saved')}catch(e){report(e)}};
$('open').onclick=async()=>{if(project.components.length&&!confirm('Open another project? Unsaved edits will be replaced.'))return;try{const n=++revision,data=await window.slicer.open();if(!data)return;const p=JSON.parse(data);await validate(p);if(n!==revision)return;project.components=p.components;select(p.components.length?0:-1);status('Project opened')}catch(e){report(e)}};
$('export').onclick=async()=>{try{const c=current();if(!c)return;const files=exportComponent(c,image(),c.decor.map(d=>images.get(d.image)));const dir=await window.slicer.export(files);if(dir)status('Exported to '+dir)}catch(e){report(e)}};
refresh();
