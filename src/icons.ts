import { Component, Input } from '@angular/core';

const shapes: Record<string, string> = {
  drift: 'M3 21c0-4 9-4 9-7s-8-2-8-6 5-5 10-5m-4 18c0-3 10-3 10-7s-9-4-9-6 3-1 7-1m-2-5 4 4-4 4',
  hop: 'M2 18Q12-9 22 18M7 21h10m-5-2v-8m-3 3 3-3 3 3',
  wheelie:
    'M9.5 17a4 4 0 1 1-8 0 4 4 0 1 1 8 0M22 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M5.5 17l1-8 6 4.5L11 3l-3 1m4.5 9.5-7 3.5M18 8l-7-5',
  stand: 'M18 4a2 2 0 1 1-4 0 2 2 0 1 1 4 0M12 7l-5 5 6 3-1 6M12 7l3 5h5M7 12l-1 5-4 3m0-11 3-4h-3',
  tuck: 'M21 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M18 12h-5l2-4h-5L6 12l6 4-2 5M2 6h4m-5 9h4m-3 4h4',
  volume: 'M3 9h4l5-4v14l-5-4H3z M16 8q4 4 0 8 M19 5q7 7 0 14',
  mute: 'M3 9h4l5-4v14l-5-4H3z M16 10l5 5m0-5-5 5',
  settings:
    'M9 3l.6-1h4.8l.6 2 2 .96 2.1-.54 2.47 4.2L20 10.2v3.6l1.57 1.58-2.47 4.2-2.1-.54-2 .96-.6 2H9.6L9 20l-2-.96-2.1.54-2.47-4.2L4 13.8v-3.6L2.43 8.62l2.47-4.2L7 4.96 9 4z M15.45 12a3.45 3.45 0 1 1-6.9 0 3.45 3.45 0 1 1 6.9 0',
  fullscreen: 'M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5',
  minimize: 'M8 4v5H3m18 0h-5V4M3 15h5v5m8 0v-5h5',
  route:
    'M7.5 6a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0m0 0H18a3 3 0 1 1 0 6H6a3 3 0 0 0 0 6h10.5m5 0a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
  climb: 'M2 19 9 6l4 7 3-5 6 11z M6 12l3 1 2-2',
  pin: 'M20 10c0 5-8 12-8 12s-8-7-8-12a8 8 0 0 1 16 0 M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  bike: 'M8.5 16a3.8 3.8 0 1 1-7.6 0 3.8 3.8 0 1 1 7.6 0m14.6 0a3.8 3.8 0 1 1-7.6 0 3.8 3.8 0 1 1 7.6 0M4.7 16l4.2-7.8h7L12 16H4.7m7.3 0L7.7 6m-1.8 0h4M19.3 16l-4.7-12H18q2 0 1 2',
  map: 'M2 6l7-3 6 3 7-3v15l-7 3-6-3-7 3z M9 3v15M15 6v15',
  trophy: 'M6.5 3H18v6a5.75 5.75 0 0 1-11.5 0V3 M6 5H2q0 7 6 7m10-7h4q0 7-6 7m-4 3v4m-4 2h8m-6 0 2-2 2 2',
  gamepad:
    'M8 6h8c3.5 0 4.3 3.4 5.5 10 .6 3.7-2.5 4.1-4 2L15 15H9l-2.5 3c-1.5 2.1-4.6 1.7-4-2C3.7 9.4 4.5 6 8 6zM6 11h4m-2-2v4m7-1h.1m2.4-2h.1',
  close: 'M6 6l12 12m0-12L6 18',
  arrow: 'M4 12h16m-7-7 7 7-7 7',
  back: 'M20 12H4l7-7m-7 7 7 7',
  pause: 'M8 5h2v14H8zM15 5h2v14h-2z',
  camera: 'M3 7h4l2-3h6l2 3h4v13H3z M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  bolt: 'M13 2 4 14h7l-1 8 10-13h-8z',
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0m-10-6v6l4 2',
  left: 'M15 5l-7 7 7 7',
  right: 'M9 5l7 7-7 7',
  wheel: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 2v20M2 12h20M5 5l14 14m0-14L5 19',
  helmet: 'M3 16C-1 1 22 1 22 14h-9l-4 4z M8 7l3 3m2-4 3 4M8 18l6 3 3-7',
  shirt: 'M8 3q4 5 8 0l6 3-2 6-3-1v10H7V11l-3 1-2-6zM12 6v11',
  shoe: 'M3 9l4 2q3 0 5-4l5 6q7 1 5 6H2z M2 16h20m-9-7-2 2m4 .5-2 2',
  check: 'M4 13l5 5L20 6',
  lock: 'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 4v3',
  rotate: 'M3 12C3 5 19 5 21 11M17 10l4 2 1-4M21 15q-2 5-16 2m2-3-4 2 2 4',
};
@Component({
  selector: 'v-icon',
  template:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path [attr.d]="shapes[name]" /></svg>',
  styles: [':host{display:inline-flex;width:1.35em;height:1.35em;flex:none}svg{width:100%;height:100%}'],
})
export class Icon {
  @Input({ required: true }) name = '';
  shapes = shapes;
}
