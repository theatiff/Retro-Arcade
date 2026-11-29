# Pixel Rush

A one-button runner (think Geometry Dash). Jump spikes, blocks and gaps. Every level is its own track and faster than the last.

## Play
Open `index.html` in any browser.

## Controls
| Input | Action |
|---|---|
| Space / Up arrow / W | Jump (hold to keep jumping) |
| Click or tap the board | Jump |
| JUMP button (touch) | Jump |
| P | Pause / resume |

## Rules
- Obstacles: spikes (1 to 3 in a row), blocks (28 and 56 high), gaps, stairs and bridges.
- 6 level styles, each with its own colour theme and obstacle mix. The pattern of every level is generated from a fixed seed, so level N is always the same level.
- Speed: `min(420, 245 + 14 x (level - 1) + style bonus)` px per second.
- Obstacle spacing never drops below `max(165, speed x 0.62)` px, so every level stays fair.
- Crash = retry the same level. Reach the end to unlock the next one.
- Best = highest level reached, saved in your browser.

## Sound
Jump, crash and level-clear. Toggle with the **Sound** button.
