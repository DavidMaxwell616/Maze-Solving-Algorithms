const definitions = [
    ['BFS', 'Explores in layers. Shortest route on this unweighted grid.'],
    ['A*', 'Prioritizes path cost plus Manhattan distance to the exit.'],
    ['Dijkstra', 'Lowest path cost first. All cells here have equal cost.'],
    ['DFS', 'Explores a branch deeply before trying alternatives.'],
    ['Dead-end filling', 'Prunes dead ends, then traces the surviving corridor.'],
    ['Left hand', 'Follows the wall on its left, starting facing south.'],
    ['Right hand', 'Follows the wall on its right, starting facing south.'],
    ['Pledge', 'Heads south; uses signed turns to leave wall following.'],
    ['Trémaux', 'Marks passages; traverses each at most twice.'],
    ['Flood fill', 'Recomputes goal distances as nearby walls are discovered.']
];

// Logical coordinates fill both viewport axes; small screens scale uniformly.
function computeLayout(width, height) {
    const scale = Math.min(1, width / 900, height / 780);
    const w = width / scale, h = height / scale;
    const leftWidth = w - 296, groupHeight = (h - 226) / 2;
    let columns = 5, best = -Infinity;
    for (let c = 1; c <= 5; c++) {
        const rows = Math.ceil(5 / c);
        const side = Math.min((leftWidth - 12 * (c - 1)) / c - 16,
            (groupHeight - 36 - 12 * (rows - 1)) / rows - 76);
        if (side > best) { best = side; columns = c; }
    }
    const rows = Math.ceil(5 / columns);
    const cardWidth = (leftWidth - 12 * (columns - 1)) / columns;
    const cardHeight = (groupHeight - 36 - 12 * (rows - 1)) / rows;
    const panels = definitions.map((_, i) => ({
        x: 18 + (i % 5 % columns) * (cardWidth + 12),
        y: 204 + Math.floor(i / 5) * groupHeight + Math.floor(i % 5 / columns) * (cardHeight + 12),
        width: cardWidth, height: cardHeight,
        side: Math.min(cardWidth - 16, cardHeight - 76)
    }));
    return { scale, width: w, height: h, groupHeight, panels, leaderboardX: w - 260 };
}

if (typeof Phaser !== 'undefined') {
    class MazeLab extends Phaser.Scene {
        constructor() { super('MazeLab'); }
        create() {
            this.size = 21;
            this.speed = 30;
            this.fog = true;
            this.running = true;
            this.accumulator = 0;
            this.reset(true);
            this.buildUI();
            this.scale.on('resize', this.buildUI, this);
            this.input.keyboard.on('keydown', this.onKey, this);
            this.game.events.on('blur', () => { this.accumulator = 0; });
        }
        reset(generate) {
            if (generate) this.map = makemaze(this.size, this.size);
            this.solvers = definitions.map(([kind]) => makeSolver(this.map, kind));
            this.accumulator = 0;
            this.running = true;
            if (this.root) this.refresh();
        }
        text(x, y, value, size = 14, color = '#edf2ff') {
            const text = this.add.text(x, y, value, { fontFamily: 'Segoe UI, Arial, sans-serif', fontSize: size, color });
            this.root.add(text);
            return text;
        }
        box(x, y, width, height, color = 0x131d2b) {
            const rect = this.add.rectangle(x, y, width, height, color).setOrigin(0).setStrokeStyle(1, 0x2a384e);
            this.root.add(rect);
            return rect;
        }
        focusable(object, action, tip) {
            object.setInteractive({ useHandCursor: true });
            const entry = { object, action, tip };
            this.focusables.push(entry);
            object.on('pointerover', () => { object.setAlpha(.8); if (tip) this.showTip(object, tip); });
            object.on('pointerout', () => { object.setAlpha(1); this.hideTip(); });
            object.on('pointerdown', () => { this.focusIndex = this.focusables.indexOf(entry); this.drawFocus(); action(); });
            return object;
        }
        button(x, y, width, label, action, primary = false) {
            const rect = this.box(x, y, width, 34, primary ? 0x39ddbd : 0x223149);
            const text = this.text(x + width / 2, y + 17, label, 14, primary ? '#071d1b' : '#edf2ff').setOrigin(.5);
            this.focusable(rect, action);
            return text;
        }
        buildUI() {
            if (this.root) this.root.destroy(true);
            this.layout = computeLayout(this.scale.width, this.scale.height);
            const l = this.layout;
            this.root = this.add.container(0, 0).setScale(l.scale);
            this.focusables = [];
            this.focusIndex = -1;
            this.text(18, 12, 'ALGORITHM OBSERVATORY / PHASER', 12, '#39ddbd');
            this.text(18, 32, 'One maze. Ten perspectives.', 28);
            this.text(18, 69, 'One shared maze. Ten independent strategies.', 14, '#a8b5cc');
            this.button(18, 100, 86, 'New maze', () => this.reset(true), true);
            this.button(112, 100, 96, 'Single step', () => { this.running = false; this.tick(); this.refresh(); });
            this.button(216, 100, 80, 'Replay', () => this.reset(false));
            this.playLabel = this.button(304, 100, 100, 'Pause', () => this.toggle());
            this.sizeLabel = this.button(412, 100, 108, '', () => {
                const sizes = [15, 21, 31, 41];
                this.size = sizes[(sizes.indexOf(this.size) + 1) % sizes.length];
                this.reset(true);
            });
            this.button(528, 100, 34, '−', () => this.setSpeed(this.speed - 1));
            this.speedLabel = this.text(626, 117, '', 14).setOrigin(.5);
            this.button(690, 100, 34, '+', () => this.setSpeed(this.speed + 1));
            this.fogLabel = this.button(732, 100, 148, '', () => { this.fog = !this.fog; this.refresh(); });
            // The slider is a Phaser rectangle, including its pointer hit area.
            this.box(532, 144, 188, 4, 0x526786);
            this.sliderKnob = this.box(532, 139, 8, 14, 0x39ddbd);
            const slider = this.add.zone(528, 135, 200, 22).setOrigin(0).setInteractive({ useHandCursor: true });
            this.root.add(slider);
            const slide = pointer => {
                const x = pointer.x / this.layout.scale;
                this.setSpeed(Math.round(1 + (x - 532) / 188 * 119));
            };
            slider.on('pointerdown', slide);
            slider.on('pointermove', pointer => { if (pointer.isDown) slide(pointer); });
            const legend = [['Start / route', 0x39ddbd], ['Goal', 0xffbf69], ['Explored', 0x3559a8], ['Frontier', 0xa19bff], ['Current', 0xffffff]];
            let lx = 18;
            legend.forEach(([label, color]) => {
                this.box(lx, 149, 8, 8, color);
                const t = this.text(lx + 14, 143, label, 12, '#a8b5cc');
                lx += t.width + 30;
            });
            this.text(18, 175, 'Full-view solvers · map known', 16);
            this.text(18, 175 + l.groupHeight, 'Internal explorers · neighboring cells sensed', 16);
            this.panels = l.panels.map((p, i) => {
                this.box(p.x, p.y, p.width, p.height);
                const title = this.text(p.x + 8, p.y + 8, definitions[i][0], 14);
                this.focusable(title, () => this.showTip(title, definitions[i][1]), definitions[i][1]);
                const status = this.text(p.x + 8, p.y + 28, '', 12, '#a8b5cc');
                const graphics = this.add.graphics(); this.root.add(graphics);
                const stats = this.text(p.x + 8, p.y + p.height - 22, '', 12, '#a8b5cc');
                return { ...p, status, graphics, stats };
            });
            const bx = l.leaderboardX;
            this.box(bx, 175, 242, l.height - 223);
            this.text(bx + 12, 187, 'Leaderboard', 19, '#39ddbd');
            this.progress = this.text(bx + 12, 217, '', 14);
            this.text(bx + 12, 241, 'Fewest steps · ties share rank', 12, '#a8b5cc');
            this.leaders = definitions.map((_, i) => {
                const y = 274 + i * Math.min(49, (l.height - 376) / 10);
                return {
                    name: this.text(bx + 12, y, '', 14),
                    steps: this.text(bx + 230, y, '', 14, '#39ddbd').setOrigin(1, 0),
                    status: this.text(bx + 30, y + 18, '', 12, '#8fa1bb')
                };
            });
            this.text(bx + 12, l.height - 92, 'Unfinished solvers are unranked.\nActions, not CPU time.', 12, '#8fa1bb');
            this.text(18, l.height - 38, 'All passages cost 1 · Perfect mazes have one unique route · Pledge targets the southern exit', 12, '#8fa1bb');
            this.text(18, l.height - 20, 'Tab: focus   Enter: activate   Space: pause   Esc: close tooltip   Hover / tap names for descriptions', 12, '#8fa1bb');
            this.focusOutline = this.add.graphics(); this.root.add(this.focusOutline);
            this.tipBox = this.box(0, 0, 320, 80, 0x223149).setVisible(false);
            this.tipText = this.text(0, 0, '', 14).setWordWrapWidth(296).setVisible(false);
            this.refresh();
        }
        showTip(object, description) {
            const x = Phaser.Math.Clamp(object.x, 8, this.layout.width - 328);
            const y = Phaser.Math.Clamp(object.y + 26, 8, this.layout.height - 100);
            this.tipText.setText(description).setPosition(x + 12, y + 10).setVisible(true);
            this.tipBox.setPosition(x, y).setSize(320, this.tipText.height + 20).setVisible(true);
        }
        hideTip() { if (this.tipBox) { this.tipBox.setVisible(false); this.tipText.setVisible(false); } }
        drawFocus() {
            this.focusOutline.clear();
            const entry = this.focusables[this.focusIndex];
            if (!entry) return;
            const o = entry.object;
            this.focusOutline.lineStyle(2, 0xffbf69).strokeRect(o.x - 3, o.y - 3, o.width + 6, o.height + 6);
        }
        onKey(event) {
            if (['Tab', 'Enter', ' ', 'Escape'].includes(event.key)) event.preventDefault();
            if (event.key === 'Tab') {
                this.focusIndex = (this.focusIndex + (event.shiftKey ? -1 : 1) + this.focusables.length) % this.focusables.length;
                this.hideTip(); this.drawFocus();
                const entry = this.focusables[this.focusIndex];
                if (entry.tip) this.showTip(entry.object, entry.tip);
            } else if (event.key === 'Enter') this.focusables[this.focusIndex]?.action();
            else if (event.key === ' ') this.toggle();
            else if (event.key === 'Escape') this.hideTip();
        }
        setSpeed(value) { this.speed = Phaser.Math.Clamp(value, 1, 120); this.accumulator = 0; this.refresh(); }
        toggle() {
            if (this.solvers.every(s => !['Ready', 'Running'].includes(s.status))) this.reset(false);
            else { this.running = !this.running; this.refresh(); }
        }
        tick() {
            this.solvers.forEach(s => s.step());
            if (this.solvers.every(s => !['Ready', 'Running'].includes(s.status))) this.running = false;
        }
        update(time, delta) {
            if (!this.running) return;
            this.accumulator += Math.min(delta, 100);
            const interval = 1000 / this.speed;
            let changed = false;
            while (this.accumulator >= interval && this.running) {
                this.accumulator -= interval; this.tick(); changed = true;
            }
            if (changed) this.refresh();
        }
        refresh() {
            if (!this.panels) return;
            this.playLabel.setText(this.running ? 'Pause' : 'Resume');
            this.sizeLabel.setText(`Grid: ${this.size} × ${this.size}`);
            this.speedLabel.setText(`${this.speed} steps / sec`);
            this.sliderKnob.x = 528 + (this.speed - 1) / 119 * 188;
            this.fogLabel.setText(`Explorer fog: ${this.fog ? 'on' : 'off'}`);
            const n = this.map.length;
            this.panels.forEach((p, index) => {
                const s = this.solvers[index], g = p.graphics, path = new Set(s.path);
                const cell = p.side / n, ox = p.x + (p.width - p.side) / 2, oy = p.y + 48 + (p.height - 76 - p.side) / 2;
                g.clear();
                for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
                    const id = y * n + x;
                    let color = this.map[y][x] === 1 ? 0x26364b : 0x0a111d;
                    if (s.visited.has(id)) color = 0x3559a8;
                    if (s.removed.has(id)) color = 0x452e46;
                    if (s.frontier.has(id)) color = 0xa19bff;
                    if (path.has(id)) color = 0x39ddbd;
                    if (index >= 5 && this.fog && !s.known.has(id)) color = 0x111b29;
                    if (id === n + 1) color = 0x39ddbd;
                    if (this.map[y][x] === 9) color = 0xffbf69;
                    g.fillStyle(color).fillRect(ox + x * cell, oy + y * cell, cell + .1, cell + .1);
                }
                g.fillStyle(0xffffff).fillCircle(ox + (s.current % n + .5) * cell, oy + (Math.floor(s.current / n) + .5) * cell, cell * .3);
                p.status.setText(s.status).setColor(s.status === 'Solved' ? '#39ddbd' : '#a8b5cc');
                p.stats.setText(`${s.steps.toLocaleString()} steps · ${s.path.length ? s.path.length - 1 : '—'} route`);
            });
            const ordered = this.solvers.map((s, index) => ({ s, index })).sort((a, b) =>
                Number(b.s.status === 'Solved') - Number(a.s.status === 'Solved') ||
                (a.s.status === 'Solved' ? a.s.steps - b.s.steps : 0) || a.index - b.index);
            let rank = 0, previous = -1;
            ordered.forEach(({ s }, i) => {
                const solved = s.status === 'Solved';
                if (solved && s.steps !== previous) { rank = i + 1; previous = s.steps; }
                this.leaders[i].name.setText(`${solved ? rank : '—'}  ${s.kind}`);
                this.leaders[i].steps.setText(s.steps.toLocaleString());
                this.leaders[i].status.setText(s.status).setColor(solved ? '#39ddbd' : '#8fa1bb');
            });
            this.progress.setText(`${this.solvers.filter(s => s.status === 'Solved').length} / 10 solved`);
        }
    }
    new Phaser.Game({
        type: Phaser.AUTO, backgroundColor: '#0b1019', banner: false,
        scale: { mode: Phaser.Scale.RESIZE, width: '100%', height: '100%' },
        audio: { noAudio: true }, scene: MazeLab
    });
}
if (typeof module !== 'undefined') module.exports = { computeLayout };
