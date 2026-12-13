import type { SyntheticEvent } from 'react';

/**
 * Pictures hold a soft placeholder until they have arrived (skeleton.css, img[data-wait]),
 * so a slow picture shows where it will be instead of an empty gap. Called on load, and
 * on error too, so a picture that fails never keeps its placeholder.
 */
export function pictureArrived(event: SyntheticEvent<HTMLImageElement>): void {
  event.currentTarget.dataset.ready = '';
}
