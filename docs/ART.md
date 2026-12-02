# Art: how it is built and how to replace it

All the art in Medina Mysteries is drawn in code: inline SVG and CSS in a flat-illustration style. There are no image files, no downloaded packs and no AI-generated images. Every portrait and every scene is its own React component behind a small registry, so you can swap any of them for a PNG (or WebP/SVG file) without touching the game logic.

To see everything at once, open **`/?gallery`** (for example http://127.0.0.1:5173/?gallery). It shows every portrait in every pose, and every scene.

## Files

| Path | What |
|---|---|
| `frontend/src/art/palette.ts` | Shared colours: `INK` and `PAL` (terracotta, indigo, saffron, madder…) |
| `frontend/src/art/portraits/Face.tsx` | Shared face parts: eyes, brows, nose, mouth, extras (sweat, tear, blush) and age lines |
| `frontend/src/art/portraits/{Tazi,Rachid,Nadia,Driss}.tsx` | One component per suspect: body, clothes, hair or headwear, plus `<Face>` |
| `frontend/src/art/portraits/index.tsx` | The `PORTRAITS` registry, the `Portrait` wrapper (breathing, blinking, pose transition, thought bubble) and `GenericArt` for unknown suspects |
| `frontend/src/art/scenes/*.tsx` | `ShopScene`, `CafeScene`, `DerbScene`, `DyersScene`, `MapScene`, `TitleScene`, `RevealScene`, and `shared.tsx` (zellige, arches, lanterns, rugs, tea) |
| `frontend/src/art/scenes/index.ts` | The `SCENES` registry |
| `frontend/src/game/emotions.ts` | `FACE` table: which eyes, brows, mouth and extra each pose uses |
| `frontend/src/game/locations.ts` | Locations, map marker positions and hotspot positions (in %) |

## Portraits

- Canvas: `viewBox="0 0 400 520"`. The head sits roughly in the box `100 52 200 236`, which is what the evidence-board polaroids crop to (`crop="head"`).
- Poses are `neutral`, `nervous`, `angry`, `sad`, `amused`, `confessing`, and `thinking` (shown while the AI works). The AI chooses an emotion for each reply; `toEmotion()` turns anything unknown into `neutral`.
- A pose swaps face parts only (`FACE[pose] → {eyes, brows, mouth, extra}`). The rest of the body is shared, which keeps each character recognisable.
- The face exposes `data-eyes`, `data-brows` and `data-mouth`, and the svg exposes `data-pose`. The tests use these attributes.

### Replace a portrait with images

The simplest approach is one PNG per pose, at the same 400×520 aspect ratio, with a transparent background. Put them in `frontend/public/art/` (for example `nadia-neutral.png` … `nadia-confessing.png`, plus `nadia-thinking.png`), then register a component:

```tsx
// frontend/src/art/portraits/index.tsx
function NadiaPng({ pose }: { pose: Pose }) {
  return <image href={`/art/nadia-${pose}.png`} x="0" y="0" width="400" height="520" />;
}
// in PORTRAITS, replace  nadia: NadiaArt,  with:
//   nadia: NadiaPng,
```

Because the image is drawn inside the same `<svg viewBox="0 0 400 520">`, the breathing and pose animations, the thought bubble and the head crop keep working. If you only have one image per character, return the same image for every pose: the mood chip in the dialogue box still shows the emotion.

## Scenes

- Every scene is a `viewBox="0 0 1600 900"` (16:9) SVG. On screen, it sits in a "scene box" that covers the stage while keeping 16:9 (a CSS container-query trick in `styles.css`, `.scene-box`). On a phone in investigate mode, the box switches to "contain" so that hotspots near the edges stay visible.
- Hotspots are HTML buttons placed in **percent of the 1600×900 scene** (`x`, `y` in `locations.ts`), so they stay on the right object at any screen size. If you replace a scene, keep it 16:9 and move the hotspots to match the new art.
- To replace a scene with a picture, export it at 1600×900 (or 1920×1080), put it in `frontend/public/art/`, and register a component in `SCENES`:

```tsx
// frontend/src/art/scenes/index.ts
const ShopPng = () => (
  <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" width="100%" height="100%">
    <image href="/art/shop.png" width="1600" height="900" />
  </svg>
);
// in SCENES, replace the shop entry with:  shop: ShopPng,
```

## Hotspot rule

Hotspots give flavour and hints only. **They must never unlock clues.** Clues come only from what suspects say, as judged by the game master. Keep that rule if you add hotspots, so that the conversation with the AI stays the core of the game.

## Style notes

- Flat shapes, a single dark ink outline colour, soft gradients only for light (lanterns, the dawn beam).
- The palette is terracotta, indigo, saffron and madder on warm plaster, with zellige in teal and indigo.
- Characters are drawn with respect: real Fassi clothing (fez, taguia, djellaba, jabador, headscarf), no caricature, distinct silhouettes and skin tones.
- Animations respect `prefers-reduced-motion`: breathing, blinking, typewriter, lantern flicker and travel fades are turned off.
