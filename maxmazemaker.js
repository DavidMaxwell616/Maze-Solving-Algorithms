/* MAXMAZEMAKER: randomized depth-first carving with an explicit stack.
 * 0 = passage, 1 = wall, 9 = exit. Retains the original call signature. */
function makemaze(y, x, w, h, scale, random = Math.random) {
    if (![w, h].every(n => Number.isInteger(n) && n >= 5 && n % 2 === 1))
        throw new RangeError('Maze dimensions must be odd integers of at least 5.');
    const map = Array.from({ length: h }, () => Array(w).fill(1));
    const stack = [[1, 1]];
    map[1][1] = 0;
    while (stack.length) {
        const [cy, cx] = stack[stack.length - 1];
        const options = [[-2, 0], [0, -2], [2, 0], [0, 2]].filter(([dy, dx]) =>
            cy + dy > 0 && cy + dy < h - 1 && cx + dx > 0 && cx + dx < w - 1 && map[cy + dy][cx + dx] === 1);
        if (!options.length) { stack.pop(); continue; }
        const [dy, dx] = options[Math.floor(random() * options.length)];
        map[cy + dy / 2][cx + dx / 2] = 0;
        map[cy + dy][cx + dx] = 0;
        stack.push([cy + dy, cx + dx]);
    }
    map[h - 1][w - 2] = 9;
    return map;
}
if (typeof module !== 'undefined') module.exports = { makemaze };
