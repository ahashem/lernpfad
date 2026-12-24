/** Space around the lit part, and between it and the bubble. */
const PAD = 8,
  GAP = 16;

/** The part of the page with this mark, unless it is hidden on this screen. */
export const findPart = (at: string): HTMLElement | undefined =>
  [...document.querySelectorAll<HTMLElement>(`[data-tour="${at}"]`)].find(
    (el) => el.getClientRects().length > 0,
  );

/** Puts the light on the part and the bubble below or above it. A part that leaves no room is lit in part. */
export function place(tour: HTMLElement, bubble: HTMLElement, at: string): void {
  const rect = findPart(at)?.getBoundingClientRect();
  if (!rect) return;
  const { clientWidth: width, clientHeight: height } = document.documentElement,
    room = bubble.offsetHeight + GAP + PAD;
  const top = Math.max(PAD / 2, rect.top - PAD),
    left = Math.max(PAD / 2, rect.left - PAD),
    right = Math.min(width - PAD / 2, rect.right + PAD);
  let bottom = Math.min(height - PAD / 2, rect.bottom + PAD);
  const above = height - bottom < room && top >= room;
  if (!above) bottom = Math.min(bottom, height - room);
  const center = (left + right) / 2,
    side = bubble.offsetWidth / 2 + PAD;
  const values = {
    top,
    left,
    width: right - left,
    height: bottom - top,
    center,
    // Kept inside the screen on both sides.
    bubble: Math.max(side, Math.min(width - side, center)),
    edge: above ? top - GAP : bottom + GAP,
  };
  for (const [name, value] of Object.entries(values))
    tour.style.setProperty(`--${name}`, `${value}px`);
  tour.toggleAttribute('data-above', above);
}
