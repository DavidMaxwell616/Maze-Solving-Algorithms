const definitions=[
 ['BFS','Explores in layers. Shortest route on this unweighted grid.'],
 ['A*','Prioritizes path cost plus Manhattan distance to the exit.'],
 ['Dijkstra','Lowest path cost first. All cells here have equal cost.'],
 ['DFS','Explores a branch deeply before trying alternatives.'],
 ['Dead-end filling','Prunes dead ends, then traces the surviving corridor.'],
 ['Left hand','Follows the wall on its left, starting facing south.'],
 ['Right hand','Follows the wall on its right, starting facing south.'],
 ['Pledge','Heads south; uses signed turns to leave wall following.'],
 ['Trémaux','Marks passages; traverses each at most twice.'],
 ['Flood fill','Recomputes goal distances as nearby walls are discovered.']
];
// Fit all ten panels into both screen dimensions as the viewport changes.
const dashboard=document.querySelector('main');
function fitScreen(){
 const screenWidth=document.documentElement.clientWidth;
 const screenHeight=document.documentElement.clientHeight;
 const scale=Math.min(1,screenWidth/800,screenHeight/850);
 dashboard.style.width=`${screenWidth/scale}px`;
 dashboard.style.height=`${screenHeight/scale}px`;
 dashboard.style.transform=`scale(${scale})`;
 dashboard.style.left='0';
 dashboard.style.top='0';
 const area=document.querySelector('.solver-panels');
 let bestColumns=5,bestSize=-Infinity;
 for(let columns=1;columns<=5;columns++){
  const rows=Math.ceil(5/columns);
  const size=Math.min((area.clientWidth-12*(columns-1))/columns,
   (area.clientHeight/2-48-12*(rows-1))/rows-76);
  if(size>bestSize){bestSize=size;bestColumns=columns;}
 }
 dashboard.style.setProperty('--solver-columns',bestColumns);
 dashboard.style.setProperty('--solver-rows',Math.ceil(5/bestColumns));
}
new ResizeObserver(fitScreen).observe(document.querySelector('.race-layout'));
window.addEventListener('resize',fitScreen);
fitScreen();
let map,solvers=[],running=true,accumulator=0;
const panels=[];
const play=document.getElementById('play');
function setRunning(value){running=value;play.textContent=value?'Pause':'Resume';}
function reset(generate){
 if(generate||!map){const size=Number(document.getElementById('size').value);map=makemaze(1,1,size,size,1);}
 solvers=definitions.map(([kind])=>makeSolver(map,kind));accumulator=0;setRunning(true);render();
}
function tick(){solvers.forEach(s=>s.step());if(solvers.every(s=>!['Ready','Running'].includes(s.status)))setRunning(false);render();}
function renderLeaderboard(){
 const ordered=solvers.map((solver,index)=>({solver,index})).sort((a,b)=>{
  const aSolved=a.solver.status==='Solved',bSolved=b.solver.status==='Solved';
  return Number(bSolved)-Number(aSolved)||(aSolved?a.solver.steps-b.solver.steps:0)||a.index-b.index;
 });
 let rank=0,previousSteps=-1;
 document.getElementById('leaderboard-rows').innerHTML=ordered.map(({solver:s},index)=>{
  const solved=s.status==='Solved';
  if(solved&&s.steps!==previousSteps){rank=index+1;previousSteps=s.steps;}
  return `<tr class="${solved?'finished':''}"><td>${solved?rank:'—'}</td><th scope="row">${s.kind}<span class="leaderboard-status">${s.status}</span></th><td>${s.steps.toLocaleString()}</td></tr>`;
 }).join('');
}
function render(){
 if(!map)return;
 const n=map.length,cell=300/n;
 panels.forEach((p,index)=>{
  const s=solvers[index];if(!p.graphics||!s)return;
  const g=p.graphics;g.clear();const path=new Set(s.path),fog=index>=5&&document.getElementById('fog').checked;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const id=y*n+x;let color=map[y][x]===1?0x26364b:0x0a111d;
   if(s.visited.has(id))color=0x3559a8;
   if(s.removed.has(id))color=0x452e46;
   if(s.frontier.has(id))color=0xa19bff;
   if(path.has(id))color=0x39ddbd;
   if(fog&&!s.known.has(id))color=0x111b29;
   if(id===n+1)color=0x39ddbd;
   if(map[y][x]===9)color=0xffbf69;
   g.fillStyle(color).fillRect(x*cell,y*cell,cell+.2,cell+.2);
  }
  g.fillStyle(0xffffff).fillCircle((s.current%n+.5)*cell,(Math.floor(s.current/n)+.5)*cell,cell*.3);
  p.status.textContent=s.status;p.card.classList.toggle('solved',s.status==='Solved');
  p.stats.textContent=`${s.steps.toLocaleString()} steps · ${s.path.length? s.path.length-1+' route':'— route'}`;
 });
 document.getElementById('progress').textContent=`${solvers.filter(s=>s.status==='Solved').length} / 10 solved`;
 renderLeaderboard();
}
if(typeof Phaser!=='undefined'){
 definitions.forEach(([name,description],index)=>{
  const card=document.createElement('article');card.className='card';
  card.innerHTML=`<div class="card-head"><h3 class="algorithm-info"><button class="algorithm-name" aria-describedby="description-${index}">${name}</button><span class="algorithm-tooltip" id="description-${index}" role="tooltip">${description}</span></h3><span class="status">Ready</span></div><div class="viewport" role="img" aria-label="${name} maze visualization"></div><div class="stats"></div>`;
  const info=card.querySelector('.algorithm-info');
  info.addEventListener('keydown',event=>{if(event.key==='Escape')info.classList.add('dismissed');});
  info.addEventListener('mouseleave',()=>info.classList.remove('dismissed'));
  info.addEventListener('focusout',()=>info.classList.remove('dismissed'));
  document.getElementById(index<5?'full':'internal').append(card);
  const p={card,status:card.querySelector('.status'),stats:card.querySelector('.stats')};panels.push(p);
  new Phaser.Game({type:Phaser.CANVAS,width:300,height:300,parent:card.querySelector('.viewport'),backgroundColor:'#101824',banner:false,audio:{noAudio:true},scene:{create(){p.graphics=this.add.graphics();render();}}});
 });
 reset(true);
 let last=performance.now();
 function frame(now){const elapsed=Math.min(now-last,100);last=now;if(running){accumulator+=elapsed;const interval=1000/Number(document.getElementById('speed').value);while(accumulator>=interval&&running){accumulator-=interval;tick();}}requestAnimationFrame(frame);}
 requestAnimationFrame(frame);
 play.onclick=()=>{if(solvers.every(s=>!['Ready','Running'].includes(s.status)))reset(false);else setRunning(!running);};
 document.getElementById('step').onclick=()=>{setRunning(false);tick();};
 document.getElementById('reset').onclick=()=>reset(false);
 document.getElementById('generate').onclick=()=>reset(true);
 document.getElementById('size').onchange=()=>reset(true);
 document.getElementById('speed').oninput=e=>{document.getElementById('rate').value=e.target.value;accumulator=0;};
 document.getElementById('fog').onchange=render;
 document.addEventListener('visibilitychange',()=>{last=performance.now();accumulator=0;});
}
