import test from 'node:test';
import assert from 'node:assert/strict';
import {bands,layout,gridTracks,minimum,nineSlice,normalizeRect,anchorPosition,safeName} from '../src/slices.mjs';
test('only marked bands stretch',()=>{const l=layout(100,[[48,52]],300);assert.deepEqual(l.bands.map(b=>b.render),[48,204,48]);assert.equal(l.size,300)});
test('multiple bands distribute growth proportionally',()=>{const l=layout(100,[[10,12],[80,86]],180);assert.deepEqual(l.bands.map(b=>b.render),[10,22,68,66,14]);assert.equal(l.bands.reduce((a,b)=>a+b.render,0),180)});
test('fixed size when no bands',()=>assert.equal(layout(80,[],600).size,80));
test('minimum prevents shrinking fixed regions',()=>{assert.equal(minimum(100,[[48,52]]),97);assert.equal(layout(100,[[48,52]],20).size,97)});
test('overlapping and touching bands merge',()=>assert.deepEqual(bands(10,[[4,6],[1,4],[5,7]]),[{start:0,length:1,stretch:false},{start:1,length:6,stretch:true},{start:7,length:3,stretch:false}]));
test('invalid coordinates fail',()=>{for(const z of [[[-1,3]],[[3,3]],[[2,11]],[[1.5,4]]])assert.throws(()=>bands(10,z))});
test('border image order is top right bottom left',()=>{assert.deepEqual(nineSlice(100,80,[[10,90]],[[5,60]]),[5,10,20,10]);assert.equal(nineSlice(100,80,[[10,20],[40,50]],[[5,60]]),null)});
test('grid tracks keep native pixels',()=>assert.equal(gridTracks(100,[[10,12],[80,86]]),'10px minmax(0,2fr) 68px minmax(0,6fr) 14px'));
test('selection normalizes reverse drags',()=>assert.deepEqual(normalizeRect({x:20,y:12},{x:-2,y:3},10,10),{x:0,y:3,w:10,h:7}));
test('anchor positions',()=>{assert.equal(anchorPosition('end',5,100,20),75);assert.equal(anchorPosition('center',3,100,20),43);assert.equal(anchorPosition('start',7,100,20),7)});
test('export names cannot traverse',()=>assert.equal(safeName('../../Panel "A"'),'panel-a'));
test('allocation invariants over many target widths',()=>{for(let n=1;n<1000;n++){const l=layout(100,[[3,5],[21,24],[80,81]],n);assert.equal(l.bands.reduce((a,b)=>a+b.render,0),l.size);assert(l.bands.every(b=>b.render>=0&&(b.stretch||b.render===b.length)))}})
