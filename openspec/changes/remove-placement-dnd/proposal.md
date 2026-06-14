# Remove placement drag-and-drop

## Why

The drag-and-drop recently added to the preview editor (`runtime-preview.tsx`) is misimplemented and
brittle (HTML5 DnD across drag chip / drop zones / reorder list, with fragile dataTransfer + ref
state). It also doesn't fit where the product is going: the upcoming editor is a side inspector + live
preview, and a future atomic editor will own interactions. Removing it now leaves a clean, explicit,
click-based preview to build the shell and atomic system on top of. Every action it enables is already
achievable without dragging.

## What Changes

- Remove all drag-and-drop from `runtime-preview.tsx`: the draggable "Este bloque" chip, the
  `onDrop`/`onDragOver` handlers on the position zones, and the drag-to-reorder list — plus their
  helpers/state (`DRAG_BLOCK`, `writeDragId`/`readDragId`, `dragSourceRef`, `dragOverId`,
  `anchorDropHover`, `handleReorderDrop`).
- **Position** stays: the zone chips already assign the anchor on click — keep that.
- **Reorder** becomes explicit **↑/↓ buttons** per block (reuses the existing `persistOrder`).
- Update copy that referenced dragging ("clic o arrastrá…", "arrastrá por el ícono…").
- No contract, DB, or runtime changes; storefront behavior is unaffected.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `dashboard`: placement position/order in the preview is edited via clicks and ↑/↓ buttons (no drag-and-drop).

## Impact

- `apps/dashboard/src/components/editor/runtime-preview.tsx` — remove DnD, add reorder buttons.
- No other files; no API/DB/runtime changes. Purely an editor UX cleanup.
