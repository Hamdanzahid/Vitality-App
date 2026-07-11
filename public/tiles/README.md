# Tile slots — the connector

Your dashboard has fixed tile **slots**. A slot is empty until a file exists at:

```
public/tiles/<slot>.html
```

When that file exists, its tile on the dashboard becomes "filled" — clicking the
tile opens the file live in a sandboxed frame. When it's missing, clicking the tile
shows the "how to build this" panel instead.

## The slots

| Slot id    | Tile     | File                         |
|------------|----------|------------------------------|
| `overview` | Overview | `public/tiles/overview.html` |
| `weight`   | Weight   | `public/tiles/weight.html`   |
| `calories` | Calories | `public/tiles/calories.html` |
| `activity` | Activity | `public/tiles/activity.html` |
| `hydration`| Hydration| `public/tiles/hydration.html`|
| `steps`    | Steps    | `public/tiles/steps.html`    |

## The tile format

Each slot file is **one self-contained HTML file**: all CSS and JS inline, no
external requests. It runs in a sandboxed frame with `allow-scripts` and no
same-origin access, so it has no network and cannot use localStorage. Match the
look: dark background, mint accent `#6EE7B7`.

### Saving data

A tile persists its data through the host bridge, which the dashboard provides. Do
not use localStorage (it is blocked in the sealed frame). Just call:

```js
// inside your tile
await window.Vitality.save(myData)         // persist
const data = await window.Vitality.load()  // read it back, returns [] when empty
```

By default this saves in the browser. If the dashboard owner has added a Supabase
project (see the main README), the same calls sync across devices with no change to
your tile.

An aggregating tile (like Overview) can also READ another core slot's saved data:

```js
const weightData = await window.Vitality.peek('weight') // read-only, [] when empty
```

Only the core slots (`weight`, `calories`, `activity`) answer; any other slot name
resolves to `[]`, and there is no cross-slot write.

## Two ways to fill a slot

1. **A Patreon episode.** Drop the episode's command into `.claude/commands/` and run
   it in Claude Code (e.g. `/logger`). It writes the exact slot file for you.
2. **Build your own.** Run `/tile <slot>` (see `.claude/commands/tile.md`), or ask
   Claude Code to "build a `<slot>` tile and save it to `public/tiles/<slot>.html`".

Then commit + redeploy (or reload locally) and the tile appears on your dashboard.
