# How Life looks and feels

**Color is earned.** The page is calm and neutral. Vivid color belongs to two things only: what was done, and the one main action on the screen. The more is completed, the more the screen lights up. Something completed is never dimmed, struck through or called "past".

The rules live in `src/premium.css` (tokens and shared pieces) and the `src/premium-*.css` files (pages). Older styles sit in the `base` layer through `src/base.css`, so a rule in a premium file always decides, with any specificity. There is one design. Its rules are scoped to `.glow`.

## Tokens
- **Text:** `--t-meta` 13.5, `--t-text` 15, `--t-row` 17, `--t-head` 20, `--t-title` 28 (32 on desktop). Nothing smaller than 13.5. A single number may be larger.
- **Weight:** `--w-text` 460, `--w-strong` 620, `--w-title` 760.
- **Corners:** `--round-s` 12 (inside a control), `--round-m` 16 (buttons, fields, rows), `--round-l` 24 (cards, tiles, windows), and a full circle.
- **Space:** multiples of 4. Inside a row 12, between related things 8 to 12, between sections 28 to 32. Prefer space over a box around things.
- **Height:** `--tall` 44 for every control, `--tall-main` 52 for the main action.
- **Surfaces:** page `--tone-paper`, `--card` (lies on the page, with `--card-edge`), `--well` and `--well-strong` (pressed in: fields, tracks), `--hair` (a thin line between rows). Never tint a surface with the accent.
- **Selected:** `--selected` behind it, or a raised key inside a well. Accent on its icon.

## An activity's color
From `[data-tint]` only: `--c-bright` / `--c-fill` with `--c-fill-ink` on it for done, `--c-soft` with `--c-line` for open, `--c-ink` for small colored text, `--c` for an icon. Gold (`--gold`) only for a full day or a record.

## Keys
- One main action per screen: `.primary`. Accent fill and a 4px lip that disappears when pressed.
- Other actions: `.secondary` or `.soft-button`, neutral, with a thin edge and a 3px lip.
- Quiet actions: `.text-btn`, accent text only. Icon buttons: 44px, no background until hovered or on a picture.

## Behavior
- A tap on a tile marks it. On a finished tile the same tap opens its details, and only the circle takes the mark away.
- Settings are one window with five rows (`src/SettingsMap.tsx`). A new switch needs a very good reason: a good default beats a choice.
- Things open in place, under what was tapped. A window is the last choice.
- One edge per column. No box inside a box. No empty boxes: an empty state is one warm sentence and the action that fills it.
- Press feedback within 100ms, an opening within 260ms, and none of it with reduced motion.
- Hebrew, first person, no gender, no blame, no em dashes.
