# Project preferences

- Always fit the complete app on screen while expanding horizontally and vertically to use available space. Reflow and resize panels according to the screen's aspect ratio; do not merely shrink a fixed desktop layout. Keep all ten solver panels and the right-hand leaderboard visible, preserve square mazes, and recalculate on resize or orientation changes. Use uniform scaling only as a fallback on small screens. Apply this preference to future UI changes.

- Render all application UI as Phaser game objects in one canvas. Do not use HTML/DOM controls, labels, tooltips, or leaderboard elements. HTML is only the game loader; retain the package-free browser setup.
