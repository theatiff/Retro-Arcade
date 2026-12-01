# Arcade Games

Six neon browser games from the Developer Core side of my portfolio, packaged so each game can be played (and read about) on its own.

| Folder | Game | Idea |
|---|---|---|
<<<<<<< HEAD
| `snake/` | Snake | Square-cell neon snake, 10 levels |
=======
| `snake/` | Snake | Square-cell neon snake |
>>>>>>> d3e710e130e29d257aba161a59059eed36d9fc06
| `space-shooter/` | Space Shooter | Auto-fire dart ship vs falling rocks |
| `memory-match/` | Memory Match | 8 tech pairs, fewest moves wins |
| `neon-maze/` | Neon-Maze | Pac-man style, endless levels |
| `pixel-rush/` | Pixel Rush | One-button runner with levels |
| `dotrix/` | Dotrix | Link coloured dots, 30 levels |

Every game folder has its own `index.html` and `README.md` (controls, rules, scoring).

## Run it
Double-click `index.html` for the game picker, or open any `<game>/index.html` directly. No install, no build, no server needed. (Fonts load from Google Fonts when online and fall back to system fonts offline.)

## Structure
```
Arcade-Games/
  index.html          game picker
  README.md
  shared/
    arcade.js         the engine and all six games
    arcade.css        styles
    page.css          page layout
  snake/              index.html + README.md
  space-shooter/
  memory-match/
  neon-maze/
  pixel-rush/
  dotrix/
```
The game folders are thin: each `index.html` loads `../shared/arcade.js` and launches one game. Keep the `shared/` folder next to the game folders.

## Put the whole arcade on another page
```html
<div id="stage"></div>
<script src="shared/arcade.js"></script>
<script>DCArcade.create(document.getElementById('stage')).open();</script> <!-- menu with all six -->
```
Wrap it in an element with class `ak-back` and include `shared/arcade.css`. Pass `.open('snake')` to start one game directly, or `{ single: true }` as the second argument to `create` to hide Menu / Quit.

## Good to know
- Works with keyboard, mouse and touch. Touch devices get on-screen pads.
- Sound is generated live with the Web Audio API (no audio files). The Sound button in each game remembers your choice.
- Best scores are stored in your browser (`localStorage` keys `dc_arcade_best` and `dc_arcade_mute`). Clear site data to reset them.
- Games pause automatically when you switch tabs or scroll away.

<<<<<<< HEAD
&copy; 2026 Atif Khan. All rights reserved.
=======
 ## License

This project is licensed under the Apache License 2.0. You are free to use, modify, and distribute this project according to the license terms.

See the [LICENSE](LICENSE) and [NOTICE](NOTICE) files for details.

## Author

**Atif Khan**
Specialization in Artificial Intelligence and Machine Learning

## Find Me Online
For questions, suggestions, or feedback, feel free to connect with me.

* **Portfolio:** [Webspace](https://theatif.pages.dev/)
* **GitHub:** [Atif Khan](https://github.com/theatiff/)

## Disclaimer

## Disclaimer

This website is created for entertainment and educational purposes. All games are provided as-is. Game names, trademarks, and third-party assets belong to their respective owners.
>>>>>>> d3e710e130e29d257aba161a59059eed36d9fc06
