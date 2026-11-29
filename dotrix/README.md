# Dotrix

Connect each pair of matching coloured dots with a path. 30 hand-sized levels, every one guaranteed solvable.

## Play
Open `index.html` in any browser.

## Controls
| Input | Action |
|---|---|
| Press on a dot and drag | Draw its path |
| Touch and drag | Same, with a finger |
| Prev / Reset / Next buttons | Previous level, restart this level, next level (once unlocked) |

## Rules
- Link every colour pair. Paths cannot cross: drawing over another path **cuts** it.
- The board is solved when all pairs are linked (the HUD shows `Level N` and `x/y linked`).
- Levels:
  - 1 to 6: 5 x 5 grid
  - 7 to 14: 6 x 6 grid
  - 15 to 22: 7 x 7 grid
  - 23 to 30: 8 x 8 grid
  - 4 colour pairs on level 1, growing to 8 pairs on the biggest boards
- Puzzles are generated from a fixed seed per level (same level, same puzzle) and built from non-overlapping paths, so a solution always exists.
- Progress (cleared levels) is saved in your browser.

## Change the number of levels
Edit the constant `DOTRIX_LEVELS` near the top of the Dotrix section in `../shared/arcade.js`.

## Sound
Connect, cut and level-clear sounds. Toggle with the **Sound** button.
