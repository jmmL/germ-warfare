# Germ Warfare

A top-down, vertically scrolling twin-stick shooter set inside the human body.

**Play it: https://jmml.github.io/germ-warfare/**

Fight up through the skin, lungs and gut as an immune cell, clearing swarms of
bacteria, elite strains and boss colonies. Further in you meet viruses, fungi,
a spirochaete and a hookworm, each attacking in its own way. An elite drops a random
mutation to take or leave, you choose an adaptation and a route between levels,
some mutation pairs fuse into combos, a long kill chain fires you up, and every
run earns memory T cells for permanent upgrades. Expect mutant germs and sudden
crises on the way. Pick Hard
(the default) or Easy on the title screen. Each win on your hardest setting opens a Sepsis tier above it.
A run in progress is saved at the start of each level, and you can add the game
to your phone's home screen to play it full screen, with or without a connection. A roguelite with Lymph Notes full of
immunology facts. A game, not medical advice.

## Controls

| Action | Keyboard and mouse | Gamepad | Touch |
|---|---|---|---|
| Move | WASD | Left stick | Left thumb |
| Aim and fire | Hold mouse button, or arrow keys | Right stick | Right thumb |
| Dash | Shift | LB or LT | DASH button |
| Special | Space or right-click | A | Special button (above the right stick) |
| Antibiotic | E | X | ABX button |
| Pause | P or Esc | Start | II button |

## Development

The game is `index.html`, with its pixel art in `art.js` and the special germs
in `germs.js`, boss fights in `bosses.js` (the special demos on the cell select page are in `demo.js`): canvas and plain
JavaScript, with no build step. `sw.js` keeps a copy on the device for offline play, and the
pixel font (Silkscreen, under the Open Font License in `fonts/LICENSE`) is in `fonts/`.
Open it in a browser to play locally. GitHub Pages serves it from the root of
`main`.

### Tests

```
npm install
npx playwright install chromium   # once
npm test
```

The tests play the real game in a browser, on a portrait phone first: a whole
run through all nine levels, every germ, boss and upgrade, the controls, saved
progress, and every screen at four sizes. They run on every pull request, after a quick lint check (`npm run lint`) for mistyped names, in
Chromium and in WebKit (Safari's engine). Set `BROWSER=webkit` to run them that
way yourself. The game itself still has no dependencies.

The files in `tests/fixtures/` are saves as players have them today. If a change
stops them loading, fix the game rather than the files.

Text in the game and the documentation is in British English.
