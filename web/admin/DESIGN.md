# Dashboard design rules

Read this before changing any dashboard page. The base is Google's Material Design 3. Our colours, font and icons sit on top of it. Do not mix in another design system. `DESIGN-wise.md` is only for ideas: where the two differ, this file wins.

## Keep

- The green look, the Bricolage font, the side menu icons and the page icons.
- shadcn/ui components from `src/components/ui`. Do not build a button, switch or menu from nothing.

## Colour

Use the names in `src/styles/index.css`, never a new hex code in a page.

| Name | Use |
|---|---|
| `background` | The page behind the cards |
| `card` | Cards |
| `primary` | The one main button, and the chosen tab |
| `lime` | One highlight card on a page, and the open menu item |
| `brand` | Charts, switches, focus rings |
| `success`, `warning`, `destructive` | Status only, always with a word beside the colour |
| `muted-foreground` | Notes and labels |

- Text on its background is at least 4.5 to 1. Large text (24px and up) is at least 3 to 1.
- Never make text paler with `opacity`.

## Text sizes

Only these. Nothing under 12px.

| Size | Class | Use |
|---|---|---|
| 12 | `text-xs` | Chart labels, small counts |
| 14 | `text-sm` | Labels, notes, tables |
| 16 | `text-base` | Normal text, inputs |
| 18 | `text-lg` | Card titles |
| 22 | `text-[22px]` | Page title on a phone |
| 24 | `text-2xl` | A person's name on a phone |
| 28 | `text-[28px]` | Page title on a laptop, big numbers |
| 36 | `text-4xl` | The most important number on a page |

## Space and corners

- Space goes in steps of 4px: 4, 8, 12, 16, 24, 32.
- Cards have 24px corners, inputs 16px. Buttons, tabs and badges are fully round.

## Touch and keyboard

- On a touch screen everything you press is at least 48px high, with 8px between. With a mouse, 36px is enough.
- Every button and input has a name a screen reader can say.
- The focus ring always shows. Nothing works only on hover.

## Each page

- One main button. One `h1`, then `h2` for each card. Do not skip a level.
- Group settings by what they are for. Each box has a label and a short note.
- Ask before anything that moves money, blocks a person or changes a live setting, and say exactly what will change.
- Show loading, empty and error states.
- It works at 390px wide with no sideways scroll.

## Movement

- 200 to 500ms with `cubic-bezier(.2, 0, 0, 1)`. Move and fade only.
- It stops when the person asks their device for less movement.
