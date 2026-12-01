const assert=require('node:assert/strict');
const {makemaze}=require('./maxmazemaker');
const {makeSolver}=require('./solvers');
const kinds=['BFS','A*','Dijkstra','DFS','Dead-end filling','Left hand','Right hand','Pledge','Trémaux','Flood fill'];
let seed=17;
function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
let runs=0;
for(const [w,h] of [[5,5],[15,15],[21,21],[31,31],[41,41],[15,21]]){
 for(let sample=0;sample<8;sample++){
  const map=makemaze(1,1,w,h,1,random),snapshot=JSON.stringify(map);
  assert.equal(map.length,h);assert.equal(map[0].length,w);assert.equal(map[h-1][w-2],9);
  let shortest;
  for(const kind of kinds){
   const s=makeSolver(map,kind);let ticks=0;
   while(['Ready','Running'].includes(s.status)&&ticks++<w*h*101)s.step();
   assert.equal(s.status,'Solved',`${kind} ${w}x${h} sample ${sample}: ${s.status}`);
   assert.equal(s.path[0],w+1);assert.equal(s.path.at(-1),h*w-2);
   for(let i=0;i<s.path.length;i++){
    const id=s.path[i];assert.notEqual(map[Math.floor(id/w)][id%w],1);
    if(i){const prev=s.path[i-1];assert.equal(Math.abs(id%w-prev%w)+Math.abs(Math.floor(id/w)-Math.floor(prev/w)),1);}
   }
   if(kind==='BFS')shortest=s.path.length;
   assert.equal(s.path.length,shortest,`${kind}: unique perfect-maze route`);
   assert.equal(JSON.stringify(map),snapshot,'solver mutated the shared maze');runs++;
  }
 }
}
assert.throws(()=>makemaze(1,1,10,10,1),RangeError);
console.log(`Passed ${runs} solver runs, route validity, shared-map isolation, rectangular generation, and input validation.`);
