# Tasks — Remove placement drag-and-drop

## 1. Strip drag-and-drop

- [x] 1.1 Remove DnD helpers/constants/state from `runtime-preview.tsx`: `DRAG_BLOCK`, `writeDragId`/`readDragId`, `dragSourceRef`, `dragOverId`, `anchorDropHover`, `handleReorderDrop`.
- [x] 1.2 Remove the draggable "Este bloque" chip and the `onDragStart/onDragEnd/onDragOver/onDragLeave/onDrop` + `draggable` attributes from the position zones.
- [x] 1.3 Remove drag attributes/handlers from the reorder list items and the `GripVertical` drag grip.

## 2. Replace with explicit controls

- [x] 2.1 Keep position assignment via click on the zone chips (already `onClick → assignAnchor`).
- [x] 2.2 Add per-block ↑/↓ buttons in the order list that move the block one step and call `persistOrder`; disable ↑ on the first and ↓ on the last.
- [x] 2.3 Update copy: "Posición · clic o arrastrá…" → "Posición · clic…"; "Orden · arrastrá por el ícono…" → "Orden · usá ↑/↓…".

## 3. Verify

- [x] 3.1 Typecheck dashboard + `next build` clean; no unused-symbol errors from removed DnD code.
- [x] 3.2 In the running app (Contexto PDP): clicking a zone reassigns the anchor, and ↑/↓ reorder + persist. Confirm nothing is draggable.
