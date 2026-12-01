/* Solver engines are independent of Phaser so their paths can be verified. */
const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
class MinHeap {
    constructor() { this.items = []; }
    push(item) { const a = this.items; a.push(item); let i = a.length - 1; while (i) { const p = (i - 1) >> 1; if (a[p].priority <= item.priority) break; a[i] = a[p]; i = p; } a[i] = item; }
    pop() { const a = this.items, first = a[0], last = a.pop(); if (a.length) { let i = 0; while (i * 2 + 1 < a.length) { let c = i * 2 + 1; if (c + 1 < a.length && a[c + 1].priority < a[c].priority) c++; if (a[c].priority >= last.priority) break; a[i] = a[c]; i = c; } a[i] = last; } return first; }
}
function makeSolver(map, kind) {
    const w = map[0].length, h = map.length, start = w + 1, goal = (h - 1) * w + w - 2;
    const state = { kind, visited: new Set(), frontier: new Set(), removed: new Set(), path: [], current: start, steps: 0, status: 'Ready', known: new Set() };
    const adjacent = id => DIRS.map(([dx, dy]) => [id % w + dx, Math.floor(id / w) + dy]).filter(([x, y]) => x >= 0 && y >= 0 && x < w && y < h).map(([x, y]) => y * w + x);
    const open = id => map[Math.floor(id / w)][id % w] !== 1;
    const neighbors = id => adjacent(id).filter(open);
    const route = (parents, end) => { const p = [end]; while (parents.has(end)) { end = parents.get(end); p.push(end); } return p.reverse(); };
    const finish = path => { state.path = path; state.status = 'Solved'; };
    function* search() {
        const parents = new Map(), cost = new Map([[start, 0]]), heap = new MinHeap(), queue = [start]; let head = 0;
        heap.push({ id: start, priority: 0 }); state.frontier.add(start);
        while (kind === 'BFS' ? head < queue.length : kind === 'DFS' ? queue.length : heap.items.length) {
            const id = kind === 'BFS' ? queue[head++] : kind === 'DFS' ? queue.pop() : heap.pop().id;
            if (state.visited.has(id)) continue;
            state.frontier.delete(id); state.visited.add(id); state.current = id;
            if (id === goal) { finish(route(parents, id)); yield; return; }
            for (const next of neighbors(id)) {
                const g = cost.get(id) + 1;
                if (!cost.has(next) || g < cost.get(next)) {
                    cost.set(next, g); parents.set(next, id); state.frontier.add(next);
                    if (kind === 'BFS' || kind === 'DFS') queue.push(next);
                    else heap.push({ id: next, priority: g + (kind === 'A*' ? Math.abs(next % w - goal % w) + Math.abs(Math.floor(next / w) - Math.floor(goal / w)) : 0) });
                }
            }
            yield;
        }
        state.status = 'No route';
    }
    function* deadEnds() {
        const degree = new Map(), queue = []; let head = 0;
        for (let id = 0; id < w * h; id++)if (open(id)) { degree.set(id, neighbors(id).length); if (id !== start && id !== goal && degree.get(id) <= 1) queue.push(id); }
        state.frontier = new Set(queue);
        while (head < queue.length) {
            const id = queue[head++]; state.frontier.delete(id); if (state.removed.has(id)) continue;
            state.current = id; state.removed.add(id); state.visited.add(id);
            for (const n of neighbors(id)) if (!state.removed.has(n)) { degree.set(n, degree.get(n) - 1); if (n !== start && n !== goal && degree.get(n) === 1) { queue.push(n); state.frontier.add(n); } }
            yield;
        }
        // On a perfect maze the surviving corridor is the unique solution.
        const path = [start]; let previous = -1, id = start;
        while (id !== goal) { const next = neighbors(id).find(n => n !== previous && !state.removed.has(n)); if (next === undefined) { state.status = 'No route'; return; } previous = id; id = next; path.push(id); state.current = id; yield; }
        finish(path);
    }
    function* explorer() {
        let id = start, heading = 2, turns = 0, following = false;
        const path = [start], marks = new Map(), seen = new Set(), blocked = new Set();
        const edge = (a, b) => a < b ? `${a}:${b}` : `${b}:${a}`;
        const stepDir = (p, d) => { const [dx, dy] = DIRS[d], x = p % w + dx, y = Math.floor(p / w) + dy; return x >= 0 && x < w && y >= 0 && y < h ? y * w + x : -1; };
        for (let count = 0; count < w * h * 100; count++) {
            state.current = id; state.visited.add(id); state.known.add(id);
            for (const n of adjacent(id)) { state.known.add(n); if (!open(n)) blocked.add(n); }
            if (id === goal) { finish(path.slice()); yield; return; }
            let next, direction;
            if (kind === 'Flood fill') {
                // Optimistic map: unknown interior cells are traversable until sensed.
                const dist = new Map([[goal, 0]]), queue = [goal];
                for (let i = 0; i < queue.length; i++)for (const n of adjacent(queue[i])) {
                    const boundary = n % w === 0 || n % w === w - 1 || n < w || n >= w * (h - 1);
                    if ((boundary && n !== goal) || blocked.has(n) || dist.has(n)) continue;
                    dist.set(n, dist.get(queue[i]) + 1); queue.push(n);
                }
                next = neighbors(id).filter(n => dist.has(n)).sort((a, b) => dist.get(a) - dist.get(b))[0];
            } else if (kind === 'Trémaux') {
                const options = neighbors(id).filter(n => (marks.get(edge(id, n)) || 0) < 2);
                // Prefer unmarked edges. Otherwise retrace a once-marked edge.
                options.sort((a, b) => (marks.get(edge(id, a)) || 0) - (marks.get(edge(id, b)) || 0));
                next = options[0]; if (next !== undefined) marks.set(edge(id, next), (marks.get(edge(id, next)) || 0) + 1);
            } else {
                const available = d => { const n = stepDir(id, d); return n >= 0 && open(n); };
                if (kind === 'Pledge') {
                    if (following && turns === 0 && heading === 2) following = false;
                    if (!following && available(2)) direction = 2;
                    else {
                        if (!following) { following = true; heading = 2; turns = 0; }
                        const turn = [-1, 0, 1, 2].find(t => available((heading + t + 4) % 4));
                        direction = (heading + turn + 4) % 4; turns += turn;
                    }
                } else {
                    const offsets = kind === 'Left hand' ? [-1, 0, 1, 2] : [1, 0, -1, 2];
                    direction = (heading + offsets.find(t => available((heading + t + 4) % 4)) + 4) % 4;
                }
                const signature = `${id},${heading},${following},${turns}`;
                if (seen.has(signature)) { state.status = 'Loop detected'; return; } seen.add(signature);
                heading = direction; next = stepDir(id, direction);
            }
            if (next === undefined || next < 0) { state.status = 'No route'; return; }
            const index = path.indexOf(next); if (index >= 0) path.splice(index + 1); else path.push(next);
            id = next; state.current = id; yield;
        }
        state.status = 'Step limit';
    }
    const iterator = kind === 'Dead-end filling' ? deadEnds() : ['BFS', 'DFS', 'A*', 'Dijkstra'].includes(kind) ? search() : explorer();
    state.step = () => { if (!['Ready', 'Running'].includes(state.status)) return; state.status = 'Running'; state.steps++; const result = iterator.next(); if (result.done && state.status === 'Running') state.status = 'No route'; };
    return state;
}
if (typeof module !== 'undefined') module.exports = { makeSolver };
