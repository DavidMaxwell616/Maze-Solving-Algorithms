const assert = require('node:assert/strict');
const { makemaze } = require('./maxmazemaker');
const { makeSolver } = require('./solvers');
const kinds = ['BFS', 'A*', 'Dijkstra', 'DFS', 'Dead-end filling', 'Left hand', 'Right hand', 'Pledge', 'Trémaux', 'Flood fill'];
let seed = 17;
function random() { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }
let runs = 0;
for (const [w, h] of [[5, 5], [15, 15], [21, 21], [31, 31], [41, 41], [15, 21]]) {
    for (let sample = 0; sample < 8; sample++) {
        const map = makemaze(w, h, random), snapshot = JSON.stringify(map);
        assert.equal(map.length, h); assert.equal(map[0].length, w); assert.equal(map[h - 1][w - 2], 9);
        let shortest;
        for (const kind of kinds) {
            const s = makeSolver(map, kind); let ticks = 0;
            while (['Ready', 'Running'].includes(s.status) && ticks++ < w * h * 101) s.step();
            assert.equal(s.status, 'Solved', `${kind} ${w}x${h} sample ${sample}: ${s.status}`);
            assert.equal(s.path[0], w + 1); assert.equal(s.path.at(-1), h * w - 2);
            for (let i = 0; i < s.path.length; i++) {
                const id = s.path[i]; assert.notEqual(map[Math.floor(id / w)][id % w], 1);
                if (i) { const prev = s.path[i - 1]; assert.equal(Math.abs(id % w - prev % w) + Math.abs(Math.floor(id / w) - Math.floor(prev / w)), 1); }
            }
            if (kind === 'BFS') shortest = s.path.length;
            assert.equal(s.path.length, shortest, `${kind}: unique perfect-maze route`);
            assert.equal(JSON.stringify(map), snapshot, 'solver mutated the shared maze'); runs++;
        }
    }
}
assert.throws(() => makemaze(10, 10), RangeError);
console.log(`Passed ${runs} solver runs, route validity, shared-map isolation, rectangular generation, and input validation.`);

// Layout must keep every panel square-capable, disjoint, and on screen.
const {computeLayout}=require('./app');
const screens=[[320,568],[390,844],[844,390],[768,1024],[900,780],[1366,768],[1920,1080],[3440,1440],[1080,1920]];
for(const [width,height] of screens){
    const layout=computeLayout(width,height);
    assert.ok(Math.abs(layout.width*layout.scale-width)<0.01);
    assert.ok(Math.abs(layout.height*layout.scale-height)<0.01);
    for(const p of layout.panels){
        assert.ok(p.side>0,`No room for maze at ${width}x${height}`);
        assert.ok(p.x>=0&&p.y>=0);
        assert.ok(p.x+p.width<layout.leaderboardX);
        assert.ok(p.y+p.height<=layout.height-48);
        assert.ok(p.side<=p.width-16&&p.side<=p.height-76);
    }
    for(let i=0;i<10;i++)for(let j=i+1;j<10;j++){
        const a=layout.panels[i],b=layout.panels[j];
        assert.ok(a.x+a.width<=b.x||b.x+b.width<=a.x||a.y+a.height<=b.y||b.y+b.height<=a.y,'Panels overlap');
    }
}
console.log(`Passed layout bounds and overlap checks for ${screens.length} viewport sizes.`);
