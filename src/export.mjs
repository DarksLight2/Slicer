import {bands,gridTracks,minimum,nineSlice,safeName} from './slices.mjs';
function png(canvas){return canvas.toDataURL('image/png').split(',')[1]}
function canvasOf(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function crop(image,x,y,w,h){const c=canvasOf(w,h);c.getContext('2d').drawImage(image,x,y,w,h,0,0,w,h);return c}
export function exportComponent(component, image, decorImages){
  const name=safeName(component.name),w=image.naturalWidth,h=image.naturalHeight;
  const bx=bands(w,component.x),by=bands(h,component.y);
  const files=[],pieces=[],decorations=[];
  const add=(name,data,binary=false)=>files.push({name,data,binary});
  const base=name+'-base.png';add(base,png(crop(image,0,0,w,h)),true);
  for(let row=0;row<by.length;row++)for(let col=0;col<bx.length;col++){
    const x=bx[col],y=by[row],file=name+'-'+row+'-'+col+'.png';
    add(file,png(crop(image,x.start,y.start,x.length,y.length)),true);
    pieces.push({row,col,file,x:x.start,y:y.start,width:x.length,height:y.length,stretchX:x.stretch,stretchY:y.stretch});
  }
  component.decor.forEach((d,i)=>{const img=decorImages[i];const file=name+'-decor-'+i+'.png';add(file,png(crop(img,0,0,img.naturalWidth,img.naturalHeight)),true);decorations.push({file,width:img.naturalWidth,height:img.naturalHeight,anchorX:d.anchorX,anchorY:d.anchorY,offsetX:d.offsetX,offsetY:d.offsetY})});
  const slice=nineSlice(w,h,component.x,component.y);
  const minW=minimum(w,component.x),minH=minimum(h,component.y);
  add(name+'.json',JSON.stringify({version:1,name,image:base,width:w,height:h,minWidth:minW,minHeight:minH,stretch:{x:component.x,y:component.y},padding:component.padding,nineSlice:slice,pieces,decorations},null,2));
  const root='.'+name, rules=[root+'{position:relative;isolation:isolate;box-sizing:border-box;min-width:'+minW+'px;min-height:'+minH+'px;'+(!bx.some(b=>b.stretch)?'width:'+w+'px;':'')+(!by.some(b=>b.stretch)?'height:'+h+'px;':'')+'}',root+' > .slicer-grid{position:absolute;inset:0;display:grid;grid-template-columns:'+gridTracks(w,component.x)+';grid-template-rows:'+gridTracks(h,component.y)+';pointer-events:none}',root+' > .slicer-grid > img{width:100%;height:100%;min-width:0;min-height:0;display:block}',root+' > .slicer-content{position:relative;box-sizing:border-box;padding:'+component.padding.map(x=>x+'px').join(' ')+';z-index:1}',root+' > .slicer-decoration{position:absolute;z-index:2;pointer-events:none}'];
  const anchor=(a,o,axis)=>a==='end'?(axis==='x'?'right':'bottom')+':'+o+'px;':(axis==='x'?'left':'top')+':'+(a==='center'?'calc(50% + '+o+'px)':o+'px')+';';
  decorations.forEach((d,i)=>rules.push(root+' > .slicer-decoration-'+i+'{width:'+d.width+'px;height:'+d.height+'px;'+anchor(d.anchorX,d.offsetX,'x')+anchor(d.anchorY,d.offsetY,'y')+'transform:translate('+(d.anchorX==='center'?'-50%':'0')+','+(d.anchorY==='center'?'-50%':'0')+')}'));
  if(slice)rules.push('/* Optional border-image alternative when no independent decoration is needed. */',root+'-nine{box-sizing:border-box;border-style:solid;border-color:transparent;border-width:'+slice.map(n=>n+'px').join(' ')+';border-image:url("'+base+'") '+slice.join(' ')+' fill stretch;min-width:'+minW+'px;min-height:'+minH+'px}');
  add(name+'.css',rules.join('\n')+'\n');
  const markup='<div class="'+name+'"><div class="slicer-grid" aria-hidden="true">'+pieces.map(p=>'<img alt="" src="'+p.file+'">').join('')+'</div><div class="slicer-content">Content</div>'+decorations.map((d,i)=>'<img class="slicer-decoration slicer-decoration-'+i+'" alt="" src="'+d.file+'">').join('')+'</div>';
  add(name+'.html','<!doctype html><meta charset="utf-8"><title>'+name+'</title><link rel="stylesheet" href="'+name+'.css"><style>body{background:#252a35;color:white;font:16px system-ui;padding:40px}.'+name+'{width:'+Math.max(w,minW,320)+'px;height:'+Math.max(h,minH,140)+'px}</style>'+markup);
  add(name+'.vue','<template>\n'+markup.replace('>Content<','><slot /><')+'\n</template>\n<style src="./'+name+'.css"></style>\n');
  return files;
}
