import { segment } from './segment.js';
import { dominantColors } from './colors.js';

/** job: {img, mode: 'auto' | 'lasso' | 'brush' | 'colors', hint, start, mask} */
export function analyse({ img, mode, hint, start, mask }) {
  let unsure = false;
  if (mode === 'auto') ({ mask, unsure } = segment(img));
  else if (mode === 'brush') ({ mask } = segment(img, hint, start, true));
  else if (mode === 'lasso') {
    ({ mask } = segment(img, hint, start));
    // Hebt sich die Kleidung farblich nicht ab, gilt exakt der gezeichnete Umriss.
    let a = 0, b = 0; for (let i = 0; i < mask.length; i++) { a += mask[i]; b += start[i]; }
    if (a < b * 0.7) mask = start;
  }
  return { mask, unsure, colors: dominantColors(img, mask) };
}
