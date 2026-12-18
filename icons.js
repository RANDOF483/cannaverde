// Hand-drawn line icons. All coordinates use the same 24 x 24 grid.
const paths = {
  search:'M20 20l-5-5 M17.5 10a7.5 7.5 0 1 1-15 0a7.5 7.5 0 1 1 15 0',
  user:'M16 7a4 4 0 1 1-8 0a4 4 0 1 1 8 0M4 21v-1a7 6 0 0 1 7-6h2a7 6 0 0 1 7 6v1',
  heart:'M12 21 3.6 12.5C-1 7.3 5 0 10.5 4.6L12 6l1.5-1.4C19 0 25 7.3 20.4 12.5Z',
  cart:'M1 3h3l3.1 12.1a1.4 1.4 0 0 0 1.5 1H18a2 2 0 0 0 2-1.4L22 7H5M10 20a1.1 1.1 0 1 1-2.2 0 1.1 1.1 0 1 1 2.2 0M19.5 20a1.1 1.1 0 1 1-2.2 0 1.1 1.1 0 1 1 2.2 0',
  shield:'M12 2 3.5 5.6V11Q4 18 12 22q8-4 8.5-11V5.6ZM8 12l2.5 2.5L16 9',
  compare:'M3 7h17l-4-4m5 14H4l4 4M20 7l-4 4M4 17l4-4',
  support:'M3 14v-3a9 9 0 0 1 18 0v6q0 4-5 4h-3M3 12h4v6H5q-2 0-2-2ZM21 12h-4v6h3',
  down:'m6 9 6 6 6-6', next:'m9 5 7 7-7 7',prev:'m15 5-7 7 7 7',
  arrow:'M3 12h18m-7-7 7 7-7 7', close:'m5 5 14 14M19 5 5 19',
  menu:'M3 5h18M3 12h18M3 19h18',
  grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  book:'M12 6C9 3 5 3 2 4v15c4-1 7-1 10 1 3-2 6-2 10-1V4c-3-1-7-1-10 2v14',
  camera:'M2 8q0-2 2-2h3l2-3h6l2 3h3q2 0 2 2v10q0 2-2 2H4q-2 0-2-2ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  tag:'M3 3h9l10 10-9 9L3 12ZM9 8a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
  minus:'M5 12h14', plus:'M5 12h14M12 5v14',check:'m4 13 5 5L20 6',
  zoom:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  bin:'M2 6h20M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
  leaf:'M20 2c0 4.5 3.3 12-2.5 16a8 8 0 1 1-9-13C13 3 16 5 20 2ZM2 22 15 9',
  box:'M12 2 2.5 7v10L12 22l9.5-5V7ZM3 7l9 5 9-5M7.5 4.5l9 5M12 12v10',
  flame:'M12 22a8 8 0 0 1-7.5-11c0 0 2 2 3.5 2C6 7 13 6 12 2c6 3 4 8 5.5 9l2-3c4 8-1.5 14-7.5 14Z',
  sort:'M6 4v16m-4-4 4 4 4-4M18 20V4m-4 4 4-4 4 4',
  globe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20Z'
};
function icon(key, size=20) {
  return `<svg aria-hidden="true" class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="${paths[key]}"/></svg>`;
}
