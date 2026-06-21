/**
 * Grid observer for dynamic listing pages (PLPs).
 *
 * On pages using infinite scroll, AJAX filters, or paginated product grids, new product
 * cards are injected into the DOM after the initial page load. `createGridObserver` wraps
 * a `MutationObserver` that calls `onNewContent` whenever the DOM changes, debounced to
 * avoid re-triggering on every individual node insertion.
 *
 * Pattern inspired by Nubea's product-stickers widget, adapted to NubeWidgets' runtime.
 */

export interface GridObserverOptions {
  /** Milliseconds to wait after the last mutation before firing `onNewContent`. Default: 250. */
  debounceMs?: number;
  /**
   * Milliseconds before the observer disconnects automatically to avoid memory leaks on
   * long-running sessions. Default: 30 000 (30 seconds).
   */
  lifetimeMs?: number;
}

/**
 * Starts observing the document body for DOM mutations (new product cards).
 * Calls `onNewContent` after a debounce period whenever child nodes change.
 *
 * @returns A `disconnect` function that stops observation immediately.
 */
export function createGridObserver(
  onNewContent: () => void,
  options?: GridObserverOptions,
): () => void {
  if (typeof MutationObserver === "undefined") return () => {};

  const debounceMs = options?.debounceMs ?? 250;
  const lifetimeMs = options?.lifetimeMs ?? 30_000;

  let debounceTimer: ReturnType<typeof setTimeout> | null = null;

  const observer = new MutationObserver(() => {
    if (debounceTimer !== null) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(onNewContent, debounceMs);
  });

  observer.observe(document.body, { childList: true, subtree: true });

  const lifetimeTimer = setTimeout(() => {
    observer.disconnect();
  }, lifetimeMs);

  return () => {
    observer.disconnect();
    clearTimeout(lifetimeTimer);
    if (debounceTimer !== null) clearTimeout(debounceTimer);
  };
}
