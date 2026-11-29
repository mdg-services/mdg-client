/**
 * Which way the page reads. Urdu is right to left: `store/lang.ts` puts `dir="rtl"` on `<html>`
 * with the language, and Tailwind's logical classes (`ms-`, `pe-`, `start-`, `text-start`) and
 * `rtl:` variants follow it by themselves. Code that does its own sums on screen positions
 * (a swipe, a scroll offset, a slide) cannot, so it asks here.
 *
 * Read at the moment of use, never cached: the language can change while the app is open.
 * Where there is no page (a test without a document, server code) the answer is left to right.
 */

/** True while the page reads right to left. */
export function isRtlPage(): boolean {
  try {
    return typeof document !== 'undefined' && document.documentElement.dir === 'rtl';
  } catch {
    return false;
  }
}

/**
 * `1` left to right, `-1` right to left. Multiply a sideways distance in screen terms by this to
 * get the distance in reading terms: a swipe of +60 px (rightwards) is "forwards" in a left to
 * right page and "backwards" in a right to left one.
 */
export function dirSign(): 1 | -1 {
  return isRtlPage() ? -1 : 1;
}
