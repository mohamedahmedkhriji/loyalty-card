// The card's picture: an original burger drawn in 10 layers, one for each stamp.
import { html, raw } from 'hono/html';

const LAYERS = [
  '<path d="M26 166h148c2 0 4 2 4 5 0 14-10 23-26 23H48c-16 0-26-9-26-23 0-3 2-5 4-5z" fill="#e7a04b"/><path d="M23 178c3 10 12 16 25 16h104c13 0 22-6 25-16-6 4-14 6-25 6H48c-11 0-19-2-25-6z" fill="#c67c2f"/>',
  '<path d="M28 158c0-4 3-6 7-6h130c4 0 7 2 7 6s-3 7-8 7c-6 0-5 9-12 9s-6-9-13-9H71c-6 0-6 13-13 13s-7-13-13-13H36c-5 0-8-3-8-7z" fill="#d9472b"/>',
  '<path d="M18 150c0-8 9-12 17-9 8-5 17-5 24 0 8-5 17-5 25 0 8-5 17-5 25 0 8-5 17-5 25 0 8-5 16-5 23 0 9-4 25-1 25 9 0 8-10 11-17 7-7 6-16 6-23 1-8 5-17 5-25 0-8 5-17 5-25 0-8 5-17 5-25 0-8 5-16 5-23 0-9 4-26 1-26-8z" fill="#6da544"/><path d="M30 150c30-5 110-5 140 0" fill="none" stroke="#a5cf72" stroke-width="3" stroke-linecap="round"/>',
  '<rect x="28" y="131" width="68" height="13" rx="6.500" fill="#e2553d"/><rect x="104" y="131" width="68" height="13" rx="6.500" fill="#e2553d"/><path d="M38 136h46M114 136h46" stroke="#ff9a7f" stroke-width="3" stroke-linecap="round"/>',
  '<rect x="22" y="108" width="156" height="25" rx="12.500" fill="#6b3a24"/><path d="M36 115h34M84 113h20M120 116h40" stroke="#91583a" stroke-width="4" stroke-linecap="round"/>',
  '<path d="M24 101h152c4 0 5 5 1 7l-28 5-16 14c-3 3-6 3-9 0l-15-13H70l-10 8c-3 2-5 2-8 0l-10-8-19-6c-4-2-3-7 1-7z" fill="#ffc83d"/><path d="M34 104h70" stroke="#ffe39a" stroke-width="3" stroke-linecap="round"/>',
  '<g fill="none" stroke="#e8d3ee" stroke-width="6"><path d="M32 98c8-7 38-7 46 0M76 98c8-7 38-7 46 0M122 98c8-7 38-7 46 0"/></g><g fill="none" stroke="#b07bc0" stroke-width="2"><path d="M32 101c8-7 38-7 46 0M76 101c8-7 38-7 46 0M122 101c8-7 38-7 46 0"/></g>',
  '<rect x="36" y="82" width="36" height="10" rx="5" fill="#8a9a2f"/><rect x="82" y="82" width="36" height="10" rx="5" fill="#8a9a2f"/><rect x="128" y="82" width="36" height="10" rx="5" fill="#8a9a2f"/><path d="M43 85h20M89 85h20M135 85h20" stroke="#c5cf6a" stroke-width="2.500" stroke-linecap="round"/>',
  '<path d="M28 80c10-9 20 3 30-3s20 3 30-2 20 4 30-2 20 4 28-1 18-1 26 6" fill="none" stroke="#f08a24" stroke-width="8" stroke-linecap="round"/>',
  '<path d="M20 68C20 34 56 16 100 16s80 18 80 52c0 4-3 6-7 6H27c-4 0-7-2-7-6z" fill="#efae57"/><path d="M20 66c0 5 3 8 7 8h146c4 0 7-3 7-8-14 4-44 5-80 5s-66-1-80-5z" fill="#c67c2f"/><path d="M42 42c8-9 20-14 34-16" fill="none" stroke="#ffd592" stroke-width="6" stroke-linecap="round"/><g fill="#fff3d6"><ellipse cx="96" cy="32" rx="5" ry="3" transform="rotate(-15 96 32)"/><ellipse cx="124" cy="36" rx="5" ry="3" transform="rotate(20 124 36)"/><ellipse cx="74" cy="46" rx="5" ry="3" transform="rotate(-30 74 46)"/><ellipse cx="106" cy="50" rx="5" ry="3"/><ellipse cx="146" cy="52" rx="5" ry="3" transform="rotate(35 146 52)"/></g>',
];
export const burger = on => html`<svg class="burger" viewBox="0 0 200 204" aria-hidden="true">${raw(LAYERS.map((l, i) => `<g class="lay${i < on ? '' : ' off'}">${l}</g>`).join(''))}</svg>`;

const icon = x => raw(`<svg viewBox="0 0 40 40" aria-hidden="true">${x}</svg>`);
export const ICONS = [
  '<path d="M5 17h30c0 9-5 14-13 14h-4C10 31 5 26 5 17z" fill="#e7a04b"/><path d="M6 23c2 5 6 8 12 8h4c6 0 10-3 12-8-7 3-21 3-28 0z" fill="#c67c2f"/>',
  '<path d="M20 5c5 8 11 13 11 20a11 11 0 01-22 0c0-7 6-12 11-20z" fill="#d9472b"/><path d="M14 25c0 4 2 6 5 7" fill="none" stroke="#ff9a7f" stroke-width="2.500" stroke-linecap="round"/>',
  '<path d="M7 33C3 17 14 6 34 6c1 20-9 31-24 27z" fill="#6da544"/><path d="M9 34c4-10 10-16 18-21" fill="none" stroke="#cfe8a8" stroke-width="2.500" stroke-linecap="round"/>',
  '<circle cx="20" cy="20" r="14" fill="#e2553d"/><g fill="#ffc2a8"><path d="M20 9c4 0 5 5 0 8-5-3-4-8 0-8zM20 31c4 0 5-5 0-8-5 3-4 8 0 8zM9 20c0-4 5-5 8 0-3 5-8 4-8 0zM31 20c0-4-5-5-8 0 3 5 8 4 8 0z"/></g>',
  '<ellipse cx="20" cy="22" rx="16" ry="11" fill="#4f2917"/><ellipse cx="20" cy="19" rx="16" ry="11" fill="#6b3a24"/><path d="M11 17l8-4M17 22l10-5M24 25l5-3" stroke="#91583a" stroke-width="3" stroke-linecap="round"/>',
  '<path d="M4 25L28 9c5 2 8 8 8 16z" fill="#ffd95e"/><path d="M4 25h32v7H4z" fill="#ffc83d"/><circle cx="25" cy="19" r="3" fill="#e0a01f"/><circle cx="14" cy="28.500" r="2" fill="#e0a01f"/>',
  '<circle cx="20" cy="20" r="14" fill="#ead6f0"/><circle cx="20" cy="20" r="14" fill="none" stroke="#9c63ae" stroke-width="2.500"/><circle cx="20" cy="20" r="8.500" fill="none" stroke="#b07bc0" stroke-width="2.500"/><circle cx="20" cy="20" r="3" fill="#b07bc0"/>',
  '<circle cx="20" cy="20" r="14" fill="#7d8d28"/><circle cx="20" cy="20" r="10.500" fill="#c5cf6a"/><g fill="#7d8d28"><circle cx="20" cy="14" r="1.700"/><circle cx="26" cy="19" r="1.700"/><circle cx="23.500" cy="26" r="1.700"/><circle cx="16" cy="26" r="1.700"/><circle cx="14" cy="19" r="1.700"/></g>',
  '<path d="M9 13c4-4 8-2 11 0 3-2 7-4 11 0 4 5 1 20-6 21-2 0-3-1-5-1s-3 1-5 1C8 33 5 18 9 13z" fill="#f08a24"/><path d="M20 13c0-4 1-6 4-8" fill="none" stroke="#5f8f38" stroke-width="3.500" stroke-linecap="round"/><path d="M12 18c-1 4 0 8 2 11" fill="none" stroke="#ffc58a" stroke-width="2.500" stroke-linecap="round"/>',
  '<path d="M4 27C4 15 11 9 20 9s16 6 16 18c0 2-1 3-3 3H7c-2 0-3-1-3-3z" fill="#efae57"/><path d="M4 26c0 3 1 4 3 4h26c2 0 3-1 3-4-7 2-25 2-32 0z" fill="#c67c2f"/><g fill="#fff3d6"><ellipse cx="15" cy="16" rx="2" ry="1.300"/><ellipse cx="23" cy="14" rx="2" ry="1.300"/><ellipse cx="28" cy="20" rx="2" ry="1.300"/><ellipse cx="19" cy="21" rx="2" ry="1.300"/></g>',
].map(icon);
export const CUP = icon('<path d="M22 3l7-2 1 3-5 1.500-1 4.500h8v4H8v-4h13zM10 16h20l-2.500 21h-15z" fill="currentColor"/>');
export const GIFT = icon('<path d="M4 13h14v7H4zM22 13h14v7H22zM6 23h12v13H6zM22 23h12v13H22zM20 12C10 12 9 3 14 3c4 0 6 6 6 9zm0 0c10 0 11-9 6-9-4 0-6 6-6 9z" fill="currentColor"/>');
