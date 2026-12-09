// Keep mobile browsers from zooming the page while playing. The viewport meta asks for no scaling
// and CSS sets touch-action: none, but iOS Safari ignores user-scalable=no and only partly honours
// touch-action, so holding a direction with one thumb and tapping jump with the other reads as a
// pinch, and two quick jumps read as a double-tap zoom. Stop those gestures at the document.

/** Elements whose touches drive the game through pointer events (they never need a click). */
const PLAY_SURFACE = 'canvas, [data-key], .touch';

export function preventZoom(doc: Document = document): void {
  const opts = { passive: false } as const;
  // Safari's own pinch gesture events
  for (const type of ['gesturestart', 'gesturechange', 'gestureend']) doc.addEventListener(type, (e) => e.preventDefault(), opts);
  // any touch with a second finger down is never a page gesture here
  const multi = (e: TouchEvent) => {
    if (e.touches.length > 1) e.preventDefault();
  };
  doc.addEventListener('touchstart', multi, opts);
  doc.addEventListener('touchmove', multi, opts);
  // a quick second tap on the controls or the game view would zoom in: cancel the tap's default
  // there (the controls read pointer events, so nothing is lost); menu buttons keep their clicks
  doc.addEventListener(
    'touchend',
    (e) => {
      const t = e.target as Element | null;
      if (t && typeof t.closest === 'function' && t.closest(PLAY_SURFACE)) e.preventDefault();
    },
    opts,
  );
  doc.addEventListener('dblclick', (e) => e.preventDefault(), opts);
}
