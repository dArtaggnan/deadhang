const PATHS = {
  back: 'M15 5l-7 7 7 7',
  close: 'M6 6l12 12M18 6L6 18',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  settings: 'M4 7h9M19 7h1M4 17h1M11 17h9M16 4.5v5M8 14.5v5',
  more: 'M12 5v14M5 12h14',
  next: 'M9 5l7 7-7 7',
  pause: 'M8.5 5v14M15.5 5v14',
  play: 'M8 5l11 7-11 7z',
  today: 'M4 6.5h16V20H4zM4 11h16M8 4v4M16 4v4',
  moves: 'M3 9.5v5M6.5 7v10M17.5 7v10M21 9.5v5M6.5 12h11',
  program: 'M5 5.5h3M11 5.5h8M5 12h3M11 12h8M5 18.5h3M11 18.5h8',
  history: 'M5 19.5v-6M12 19.5v-15M19 19.5v-10',
  profile: 'M12 11.5a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20.5c.6-3.8 3.6-6 7.5-6s6.9 2.2 7.5 6',
  // hedef türleri
  water: 'M12 3.5c3.5 4 6 7 6 10.2a6 6 0 0 1-12 0c0-3.2 2.5-6.2 6-10.2z',
  steps: 'M3 17.5v-8l3 1.5 3-4 4.5 5.5 5 1.5c1.6.5 2.5 1.5 2.5 3.5zM11 10.5l1.7-1.2',
  walk: 'M3 17.5v-8l3 1.5 3-4 4.5 5.5 5 1.5c1.6.5 2.5 1.5 2.5 3.5zM11 10.5l1.7-1.2',
  calories: 'M12.5 3c.3 3.8 5 5.6 5 11a5.5 5.5 0 0 1-11 0c0-2.3 1-3.9 2.3-5.2.2 1.7.9 2.5 1.7 2.9-.3-3.2.3-6.2 2-8.7z',
  sleep: 'M19.5 14.5a8 8 0 0 1-10-10 8 8 0 1 0 10 10z',
  movement: 'M3 9.5v5M6.5 7v10M17.5 7v10M21 9.5v5M6.5 12h11',
  custom: 'M6 21V4h12l-2.5 4 2.5 4H6',
}

export const Icon = ({ name }: { name: keyof typeof PATHS }) => (
  <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
    <path d={PATHS[name]} />
  </svg>
)
