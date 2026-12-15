import type { NodeIcon } from './types.js';

/**
 * Node icon set: hand-authored 24x24 stroke geometry in the same visual
 * language as the viewer chrome. The canvas and every export read this data,
 * so an icon looks identical on screen and in an SVG or PNG.
 */
export const DIAGRAM_ICONS: Record<NodeIcon, string[]> = {
  user: [
    'M12 4.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z',
    'M5.5 20c0-3.3 2.9-5.5 6.5-5.5s6.5 2.2 6.5 5.5',
  ],
  users: [
    'M9 4.5a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z',
    'M3 20c0-3 2.7-5 6-5s6 2 6 5',
    'M15.5 5a3 3 0 0 1 0 5.6',
    'M17.5 15.2c2.1.6 3.5 2.2 3.5 4.8',
  ],
  globe: [
    'M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17Z',
    'M3.5 12h17',
    'M12 3.5c2.3 2.3 3.6 5.1 3.6 8.5s-1.3 6.2-3.6 8.5c-2.3-2.3-3.6-5.1-3.6-8.5S9.7 5.8 12 3.5Z',
  ],
  browser: [
    'M4.5 5.5h15A1.5 1.5 0 0 1 21 7v10a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17V7a1.5 1.5 0 0 1 1.5-1.5Z',
    'M3 9.5h18',
    'M6 7.5h.01',
    'M9 7.5h.01',
  ],
  mobile: [
    'M8 3.5h8a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2Z',
    'M10.5 18h3',
  ],
  server: [
    'M5 4.5h14A1.5 1.5 0 0 1 20.5 6v3A1.5 1.5 0 0 1 19 10.5H5A1.5 1.5 0 0 1 3.5 9V6A1.5 1.5 0 0 1 5 4.5Z',
    'M5 13.5h14a1.5 1.5 0 0 1 1.5 1.5v3a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 18v-3a1.5 1.5 0 0 1 1.5-1.5Z',
    'M7 7h.01',
    'M7 16h.01',
  ],
  layers: [
    'M12 3.5 3.5 8l8.5 4.5L20.5 8 12 3.5Z',
    'M3.5 12 12 16.5 20.5 12',
    'M3.5 16 12 20.5 20.5 16',
  ],
  package: [
    'M12 3.5 4 7.5v9l8 4 8-4v-9l-8-4Z',
    'M4 7.5l8 4 8-4',
    'M12 11.5v9',
  ],
  function: [
    'M4 7.5c0-2.2 1.6-4 3.8-4H10',
    'M8.5 3.5 5.5 20.5',
    'M4 12h8',
    'M13.5 12H20',
  ],
  code: [
    'M9 7.5 4.5 12 9 16.5',
    'M15 7.5 19.5 12 15 16.5',
  ],
  file: [
    'M13.5 3.5H7.5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V8.5Z',
    'M13.5 3.5v5h5',
  ],
  database: [
    'M4 6.5c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3Z',
    'M4 6.5v11c0 1.7 3.6 3 8 3s8-1.3 8-3v-11',
    'M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3',
  ],
  queue: [
    'M4 6h10',
    'M4 12h10',
    'M4 18h10',
    'M16.5 8.5 20 12l-3.5 3.5',
  ],
  cache: ['M13 3.5 5.5 13H11l-1 7.5L18.5 11H13l1-7.5Z'],
  drive: [
    'M5 6.5h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2Z',
    'M3 14h18',
    'M6.5 16.8h.01',
    'M10 16.8h.01',
  ],
  cloud: ['M7.5 19h9.5a4 4 0 0 0 .6-7.9A6 6 0 0 0 6 12.5 3.7 3.7 0 0 0 7.5 19Z'],
  lock: [
    'M6 10.5h12a1.5 1.5 0 0 1 1.5 1.5v6a1.5 1.5 0 0 1-1.5 1.5H6A1.5 1.5 0 0 1 4.5 18v-6A1.5 1.5 0 0 1 6 10.5Z',
    'M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3',
    'M12 14.5v2',
  ],
  key: [
    'M4.5 15.5a3.5 3.5 0 1 0 7 0 3.5 3.5 0 0 0-7 0Z',
    'M10.5 14 19.5 5',
    'M15.5 4.2 19.8 8.5',
    'M13.2 6.5 16 9.3',
  ],
  mail: [
    'M5 5.5h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2Z',
    'M3.5 7 12 13l8.5-6',
  ],
  search: [
    'M11 4.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13Z',
    'M15.8 15.8 20 20',
  ],
  clock: [
    'M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17Z',
    'M12 7.5V12l3 1.9',
  ],
  chart: [
    'M3.5 20.5h17',
    'M7 20v-6',
    'M12 20V6',
    'M17 20v-9',
  ],
  shield: [
    'M12 3 4.5 6v6c0 4.5 3 7.6 7.5 9 4.5-1.4 7.5-4.5 7.5-9V6L12 3Z',
    'M9 12l2 2 4-4',
  ],
  heartbeat: ['M3 12h4l2-5 3 10 2-5h7'],
  refresh: ['M20 11a8 8 0 1 0-2.3 6', 'M20 5v6h-6'],
  alert: [
    'M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z',
    'M12 9v4',
    'M12 17h.01',
  ],
  branch: [
    'M6 4.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z',
    'M6 17a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z',
    'M18 5.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z',
    'M6 9.5v7.5',
    'M18 10.5V13a4 4 0 0 1-4 4H8',
  ],
  gear: [
    'M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z',
    'M12 2.5v2.2',
    'M12 19.3v2.2',
    'M2.5 12h2.2',
    'M19.3 12h2.2',
    'M5.2 5.2l1.6 1.6',
    'M17.2 17.2l1.6 1.6',
    'M18.8 5.2l-1.6 1.6',
    'M6.8 17.2l-1.6 1.6',
  ],
  note: [
    'M5 4.5h14v11.5l-4 4H5Z',
    'M15 20.5V15.5h4',
    'M8.5 9h7',
    'M8.5 13h4',
  ],
  card: [
    'M4 6.5h16A1.5 1.5 0 0 1 21.5 8v8a1.5 1.5 0 0 1-1.5 1.5H4A1.5 1.5 0 0 1 2.5 16V8A1.5 1.5 0 0 1 4 6.5Z',
    'M2.5 10h19',
    'M6.5 14.5h3',
  ],
  webhook: [
    'M9 3.5v5',
    'M15 3.5v5',
    'M6 8.5h12v3.5a6 6 0 0 1-12 0Z',
    'M12 18v2.5',
  ],
  link: [
    'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7L11.5 6.8',
    'M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7L12.5 17.2',
  ],
};

export const DIAGRAM_ICON_LABELS: Record<NodeIcon, string> = {
  user: 'Person',
  users: 'People',
  globe: 'Internet',
  browser: 'Browser',
  mobile: 'Mobile',
  server: 'Server',
  layers: 'Layers',
  package: 'Package',
  function: 'Function',
  code: 'Code',
  file: 'File',
  database: 'Database',
  queue: 'Queue',
  cache: 'Cache',
  drive: 'Storage',
  cloud: 'Cloud',
  lock: 'Lock',
  key: 'Access key',
  mail: 'Email',
  search: 'Search',
  clock: 'Schedule',
  chart: 'Metrics',
  shield: 'Security',
  heartbeat: 'Health',
  refresh: 'Sync',
  alert: 'Alert',
  branch: 'Branch',
  gear: 'Settings',
  note: 'Note',
  card: 'Window',
  webhook: 'Webhook',
  link: 'Link',
};

export function iconPaths(name: NodeIcon): string[] {
  return DIAGRAM_ICONS[name] ?? [];
}
