# Neon-Maze

A pac-man style maze chase. Eat every dot, dodge the ghosts, grab power pellets to turn the tables.

## Play
Open `index.html` in any browser.

## Controls
| Input | Action |
|---|---|
| Arrow keys / W A S D | Steer (the turn is queued until the next junction) |
| Swipe on the board (touch) | Steer |
| On-screen arrow pad (touch) | Steer |
| P or Space | Pause / resume |

## Rules
- 15 x 15 maze. Three layouts that cycle as you level up.
- Dot = 10 points, power pellet = 50, ghost = 100 and doubling for each ghost in a row (100, 200, 400).
- 3 lives. Touching a ghost costs a life unless it is frightened.
- **Levels are endless.** Clear every dot to go to the next level:
  - ghosts: 2 on level 1, 3 on level 2, 4 from level 3
  - ghost speed: `min(5, 3.4 + 0.35 x (level - 1))` tiles per second (you move at 5.4)
  - power pellet time: `max(2600, 6500 - 700 x (level - 1))` ms, frightened ghosts move at 2.5 tiles per second
- Best score is saved in your browser.

## Sound
Dot chomp, power pellet, ghost eaten, death and level-up. Toggle with the **Sound** button.
