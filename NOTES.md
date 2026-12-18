# Lanternfall Duel

A lantern-lit duelling card game for desktop Chrome, played offline against an AI keeper. Both duelists begin at 20 life and race to burn the other's lantern out first.

## How to Play
- Each turn you draw 1 card; your mana refills and grows by 1 (cap 8), and your hand holds up to 7 cards.
- Cards are split between **creatures** (cost / attack / health, one of four elements) and **spells** (damage, heal, draw, buff).
- Play a creature onto your board row (max 5). Creatures are sleepy on the turn they arrive ("zzz", dimmed) and cannot attack until your next turn — unless they have **Swift**.
- To attack, click one of your ready creatures, then click an enemy creature or the enemy portrait. Damage is simultaneous, so a creature that deals damage also takes it.
- Keywords: **Guard** (must be attacked before other targets), **Swift** (can attack the turn it is played), **Drain** (heals your hero for damage dealt).

## Elements
Four suit-like elements with icon and colour: **Ember** (warm red/orange), **Tide** (blue), **Thorn** (green), **Star** (gold/violet). Element art is drawn with CSS gradients and inline SVG shapes — no external images.

## Deck
About 24 original cards with names, flavour one-liners, big readable cost/attack/health numerals, and element art.

## Turn Flow & AI
- The AI keeper takes a sensible turn — playing affordable cards, attacking with ready creatures and casting spells — with visible step-by-step animation delays.
- Your hand stays face-up and readable; the opponent's hand is shown as face-down card backs with a count.
- Between turns a banner announces whose turn it is; floating damage numbers, a combat log (last few events), mana crystals, deck counts, and life totals keep you informed.

## Feedback & Feel
- Hover lift and a playable glow on cards.
- Floating damage/heal numbers on affected heroes and creatures.
- Combat log showing the last few events.
- WebAudio sounds for drawing, playing, hitting, healing, and win/lose stingers (no audio files; synthesised).
- Progress (wins / losses) is stored in `localStorage` and shown on the title screen.

## Controls
- **Mouse**: click a hand card to select it; click a target (board slot for creatures, or the highlighted target for spells); click your creature then an enemy creature or portrait to attack; click End Turn when done.
- **Space**: end turn.
- **1–7**: select a card in hand.
- **Esc**: cancel targeting/selection.
- **M**: mute/unmute audio.

## Screenshot Modes
Deterministic, seeded, no input required, no overlays blocking the view. Everything fits fully within 1280×800.
- `?shot=title` — title screen with big title, "How to play" summary, Start button, and win/loss record.
- `?shot=play` — mid-game table: both hands visible (opponent backside with count, your hand face-up), 3v3 creatures on the board, life totals, mana, log.
- `?shot=win` — win panel over the table, with stats (turns, damage dealt, cards played) and Play Again.
- `?shot=lose` — loss panel over the table, with stats and Play Again.

## File Layout (all under `game/`)
- `index.html` — page shell and HUD DOM; loads `style.css` and a single module entry `./src/game.js`.
- `style.css` — all styling, system fonts, lantern-night palette, card frames, board, panels; sized for 1280×800.
- `src/audio.js` — WebAudio sound effects, exports an object.
- `src/game.js` — card data, game state, AI, rendering, input handling, and shot modes.

## Run
Open `game/index.html` in desktop Chrome. No build step, no network, no external assets or fonts.
