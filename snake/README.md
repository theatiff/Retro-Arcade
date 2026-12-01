# Snake

<<<<<<< HEAD
Classic snake, redrawn as a neon grid of square cells (the same look as the GitHub contribution graph), now with **10 levels**.
=======
Classic snake, redrawn as a neon grid of square cells (the same look as the GitHub contribution graph).
>>>>>>> d3e710e130e29d257aba161a59059eed36d9fc06

## Play
Open `index.html` in any browser.

## Controls
| Input | Action |
|---|---|
| Arrow keys / W A S D | Steer |
| Swipe on the board (touch) | Steer |
| On-screen arrow pad (touch) | Steer |
| P or Space | Pause / resume |
| Esc | Pause |

## Rules
<<<<<<< HEAD
- 20 x 20 grid. Eat the glowing food to grow. +1 point per food.
- **Levels:** clear a level by eating `8 + 2 x level` foods (10 on level 1, 12 on level 2 ... 28 on level 10).
- Level 1 is the open board. Levels 2 to 10 add neon wall blocks in new layouts (corners, bars, pillars, gates, stairs, pegs, L-shapes, a ring). Walls never block the starting lane.
- Each level starts with a fresh 3-square snake and a slightly faster start (130 ms per step on level 1 down to 76 ms on level 10). The snake still speeds up by 3 ms per food, to a minimum of 62 ms.
- Your score carries over between levels.
- Hitting a wall, a block or yourself ends the try. **Retry level** restarts the same level with the score you had when it began.
- Clear level 10 for the **Perfect run!** screen. If the snake ever fills every free square, that level counts as cleared too.
- Best score is saved in your browser.

## Change the levels
In `../shared/arcade.js`, top of the Snake section: `MAXL` (number of levels), `target()` (foods per level), `baseStep()` (start speed) and `layout()` (wall shapes).

## Sound
Eat, turn, level-clear and game-over effects. Use the **Sound** button in the top bar to switch it on or off (remembered).
=======
- 20 x 20 grid. Eat the glowing food to grow.
- +1 point per food.
- The snake starts at one step every 130 ms and gets 3 ms faster with every food, down to a minimum of 62 ms per step.
- Hitting a wall or yourself ends the run.
- Best score is saved in your browser.

## Sound
Eat, turn and game-over effects. Use the **Sound** button in the top bar to switch it on or off (remembered).
>>>>>>> d3e710e130e29d257aba161a59059eed36d9fc06
