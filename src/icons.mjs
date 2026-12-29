import { TONES } from './network.mjs'
const paths = {
  play: '<path d="M5 4Q5 1 8 3L21 10.4Q23.5 12 21 13.6L8 21Q5 23 5 20Z" fill="currentColor" stroke="none"/>',
  pause:
    '<rect x="4" y="3" width="6" height="18" rx="2" fill="currentColor" stroke="none"/><rect x="14" y="3" width="6" height="18" rx="2" fill="currentColor" stroke="none"/>',
  sound:
    '<path d="M3 9h4l5-4v14l-5-4H3Z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>',
  mute: '<path d="M3 9h4l5-4v14l-5-4H3Z" fill="currentColor"/><path d="m16 9 6 6m0-6-6 6"/>',
  help: '<circle cx="12" cy="12" r="9.5"/><path d="M9 9a3 2.8 0 1 1 4.7 2.15c-1.6.99-1.7 1.15-1.7 2.4"/><circle cx="12" cy="17" r=".45" fill="currentColor"/>',
  expand: '<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
  shrink: '<path d="M9 4v5H4m11-5v5h5m0 6h-5v5M4 15h5v5"/>',
  zoom: '<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5M7 10.5h7m-3.5-3.5v7"/>',
  fit: '<path d="M3 7V3h4m10 0h4v4m0 10v4h-4M7 21H3v-4"/><rect x="7" y="7" width="10" height="10" rx="2"/>',
  flag: '<path d="M5 21V4m0 1c6-6 9 4 16-1v10c-7 5-10-5-16 0" fill="#ffbf27"/>',
  map: '<path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3Z" fill="#fffdf2"/><path d="M9 3v15m6-12v15"/>',
  down: '<path d="m5 9 7 7 7-7" stroke-width="3"/>',
  restart: '<path d="M4 4v6h6M4 10a8.3 8.3 0 1 1 .8 6"/>',
  close: '<path d="m5 5 14 14m0-14L5 19"/>',
  heart:
    '<path d="M12 21S1.6 14.3 1.6 8a5.53 5.53 0 0 1 10.4-2.6A5.53 5.53 0 0 1 22.4 8C22.4 14.3 12 21 12 21Z" stroke="#ad3541" stroke-width="1.15" fill="#fa5b5e"/><path d="M4.6 8q.4-2.4 2.6-2.4" stroke="#ffb5a7" stroke-width="2"/>',
  empty:
    '<path d="M12 21S1.6 14.3 1.6 8a5.53 5.53 0 0 1 10.4-2.6A5.53 5.53 0 0 1 22.4 8C22.4 14.3 12 21 12 21Z" fill="#d2dfdc" stroke="none"/>',
  star: '<path d="m12 1.7 3.28 6.72 7.42 1.09-5.35 5.2 1.25 7.34-6.6-3.47-6.6 3.47 1.25-7.34L1.3 9.5l7.42-1.08Z" fill="currentColor" stroke-width="1.3" stroke="#915225"/>',
  arrow: '<path d="M3.3 12h16.9M13.2 4.9l7.1 7.1-7.1 7.1" stroke-width="3.5"/>',
  pointer:
    '<path d="M7.2 12.6V4a2 2 0 0 1 4 0v6.2-1.9a1.8 1.8 0 0 1 3.6.25v1.93-1.1a1.82 1.82 0 0 1 3.62.14V11a1.75 1.75 0 0 1 3.49.1V15c0 3-1.62 4.19-2.94 6H9.18L3 13q-1.2-3.01 1.97-2.53Z" fill="#fffdef" stroke-width="1.85"/>',
  check: '<path d="m4 12 5 5 11-11" stroke-width="3"/>',
}
export const icon = (name) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round">' +
  paths[name] +
  '</svg>'
export function fillIcons(root) {
  for (const e of root.querySelectorAll('[data-icon]')) e.innerHTML = icon(e.dataset.icon)
}
export const symbols = [
  'M-.596 0a.596 .596 0 1 0 1.192 0a.596 .596 0 1 0 -1.192 0',
  'M0 -.793 .775 0 0 .793 -.775 0Z',
  'M0 -.79 .785 .586 -.785 .586Z',
  'M0 -.83 .252 -.289 .83 -.263 .367 .14 .493 .721 0 .41 -.493 .721 -.367 .14 -.83 -.263 -.252 -.289Z',
  'M-.252 -.73 H.252 V-.25 H.73 V.25 H.252 V.73 H-.252 V.25 H-.73 V-.25 H-.252Z',
]
export const ticket = (i) =>
  i == null
    ? '<span class="ticket empty"></span>'
    : '<span role="img" aria-label="' +
      TONES[i].name +
      '" class="ticket" style="--color:' +
      TONES[i].paint +
      '"><svg viewBox="-1 -1 2 2" aria-hidden="true"><path fill="currentColor" d="' +
      symbols[i] +
      '"/></svg></span>'
