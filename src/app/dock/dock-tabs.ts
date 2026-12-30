import type { PageId } from '../app-texts';

export interface DockTab {
  /** Router path, such as '/engine' */
  readonly path: string;
  readonly id: PageId;
  /** One SVG path on a 24 x 24 grid, drawn as a line */
  readonly icon: string;
}

/** The dock adapts to this list: a new tab is one entry here plus its route. */
export const DOCK_TABS: readonly DockTab[] = [
  {
    path: '/',
    id: 'car',
    icon: 'M4.75 17H3.25a1 1 0 0 1-1-1v-2.1a2 2 0 0 1 1.55-1.95L7.5 11l3-3.9a2 2 0 0 1 1.6-.8h5.1a2 2 0 0 1 1.85 1.25l1.85 4.05a4 4 0 0 1 .35 1.6V16a1 1 0 0 1-1 1h-1M9.25 17h5.5M7.5 11h13M14 6.3V11M4.75 17a2.25 2.25 0 1 0 4.5 0a2.25 2.25 0 1 0-4.5 0M14.75 17a2.25 2.25 0 1 0 4.5 0a2.25 2.25 0 1 0-4.5 0',
  },
  {
    path: '/engine',
    id: 'engine',
    icon: 'M9 4.75h5M11.5 4.75V7.5M6.5 7.5h8.25L17 10.25h1.25v-1.5h2.5v8.5h-2.5v-1.5H17l-2 2.75H9.5l-3-3zM6.5 11.75H3.25M3.25 9v5.5',
  },
  {
    path: '/gearbox',
    id: 'gearbox',
    icon: 'M5 7.25v9.5M12 7.25v9.5M19 7.25v9.5M5 12h14M3.25 5.5a1.75 1.75 0 1 0 3.5 0a1.75 1.75 0 1 0-3.5 0M10.25 5.5a1.75 1.75 0 1 0 3.5 0a1.75 1.75 0 1 0-3.5 0M17.25 5.5a1.75 1.75 0 1 0 3.5 0a1.75 1.75 0 1 0-3.5 0M3.25 18.5a1.75 1.75 0 1 0 3.5 0a1.75 1.75 0 1 0-3.5 0M10.25 18.5a1.75 1.75 0 1 0 3.5 0a1.75 1.75 0 1 0-3.5 0M17.25 18.5a1.75 1.75 0 1 0 3.5 0a1.75 1.75 0 1 0-3.5 0',
  },
];
