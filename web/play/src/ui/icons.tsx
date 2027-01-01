/** The little pictures of the game: thin lines in the color of the words beside them, with the same color faintly inside. */
import type { CSSProperties, ReactNode } from 'react'

const dot = (x: number, y: number, r: number, fill: string) => <circle cx={x} cy={y} r={r} fill={fill} stroke="none" />
const line = (d: string) => <path d={d} fill="none" />
/** Full, and faint. */
const [K, F] = ['currentColor', 'color-mix(in srgb, currentColor 16%, transparent)']
const PICTURES = {
  map: <><path d="M2.5 6 8.5 3.5 15.5 6 21.5 3.5V18L15.5 20.5 8.5 18 2.5 20.5Z" fill={F} /><path d="M8.5 3.5 15.5 6V20.5L8.5 18Z" fill={F} />{line('M4.5 12Q7 9 8.5 11T13 13')}<path d="M16.5 15.5C13 11.5 13.5 6.5 17.5 6.5S22 11.5 18.5 15.5Z" fill={F} />{dot(17.5, 10, 1.2, K)}</>,
  stars: <><circle cx={12} cy={12} r={6} fill={F} /><ellipse cx={12} cy={12} rx={10.5} ry={3.2} fill="none" transform="rotate(-20 12 12)" /><path d="M8 7.2A6 6 0 0 1 17 9L7 12.5Z" fill={F} stroke="none" />{dot(20, 4.5, 1.3, K)}{dot(4, 19.5, 1.1, K)}</>,
  jobs: <><path d="M3 7.5 12 3.5 21 7.5V17L12 21.5 3 17Z" fill={F} /><path d="M3 7.5 12 11.5 21 7.5 12 3.5Z" fill={F} />{line('M12 11.5V21.5')}<path d="M7.5 5.5 16.5 9.5V13L14 12V8.5" fill={F} /></>,
  garage: <><path d="M2.5 16V12.5L5 11 7 6.5H16L19.5 11 21.5 12.5V16Z" fill={F} /><path d="M8.3 8.2H11.3V11H6.9ZM13 8.2H15.3L17.2 11H13Z" fill={F} strokeWidth={1.2} />{dot(7, 16.5, 2.6, K)}{dot(17, 16.5, 2.6, K)}{dot(7, 16.5, 0.9, K)}{dot(17, 16.5, 0.9, K)}</>,
  build: <><path d="M4 11V20.5H20V11" fill={F} /><path d="M1.5 12 12 3 22.5 12 20.5 13.8 12 6.6 3.5 13.8Z" fill={F} /><path d="M10 20.5V14.5H14.5V20.5" fill={F} /></>,
  you: <><path d="M4 21.5Q4 14.5 12 14.5T20 21.5Z" fill={F} /><circle cx={12} cy={9} r={5.5} fill={F} /><path d="M6 9Q5 2.5 12 2.5T18 9L15.5 6 13 7.3 10.5 5.5 8.5 7.5Z" fill={F} />{dot(10, 9.8, 0.6, K)}{dot(14, 9.8, 0.6, K)}</>,
  comics: <><path d="M3.5 3.5H8V20.5H3.5Z" fill={F} /><path d="M9.5 3.5H20.5V11.5L9.5 9.5Z" fill={F} /><path d="M9.5 11.3 20.5 13.3V20.5H9.5Z" fill={F} /></>,
  settings: <><path d="M10 2.5H14L14.7 5.3 17 6.6 19.8 5.8 21.8 9.2 19.7 11.2V12.8L21.8 14.8 19.8 18.2 17 17.4 14.7 18.7 14 21.5H10L9.3 18.7 7 17.4 4.2 18.2 2.2 14.8 4.3 12.8V11.2L2.2 9.2 4.2 5.8 7 6.6 9.3 5.3Z" fill={F} /><circle cx={12} cy={12} r={3.5} fill={F} /></>,
  keys: <><path d="M5 7H19Q22.5 7.5 22.5 14T19 19Q17 19 15.5 15.5H8.5Q7 19 5 19T1.5 14 5 7Z" fill={F} />{line('M7.5 9.5V13.5M5.5 11.5H9.5')}{dot(16, 10, 1.2, K)}{dot(18.5, 12.5, 1.2, K)}</>,
  keyboard: <><path d="M1.5 6H22.5V18.5H1.5Z" fill={F} />{line('M8 15.5H16')}{[5, 9.5, 14, 18.5].map((x) => <path key={x} d={`M${x - 1.2} 9.2H${x + 1.2}V11.6H${x - 1.2}Z`} fill={K} stroke="none" />)}</>,
  coin: <><circle cx={12} cy={12} r={9.5} fill={F} /><circle cx={12} cy={12} r={6.5} fill={F} strokeWidth={1.2} />{line('M14.5 9.5Q12 7.8 10.2 9.3T12 12 13.8 14.8 9.5 14.5M12 7V17')}</>,
  play: <path d="M6 3.5 20.5 12 6 20.5Z" fill={F} />,
  home: <><path d="M4 11V20.5H20V11" fill={F} /><path d="M1.5 12 12 3 22.5 12 20.5 13.8 12 6.6 3.5 13.8Z" fill={F} /><path d="M10 20.5V14.5H14.5V20.5" fill={F} /></>,
  portal: <><ellipse cx={12} cy={12} rx={8} ry={10} fill={F} /><ellipse cx={12} cy={12} rx={5} ry={6.8} fill={F} strokeWidth={1.2} />{line('M12 8Q15 9.5 14 13T10.5 14.5 11 11')}</>,
  rocket: <><path d="M12 1.5Q17 6 16.5 15.5H7.5Q7 6 12 1.5Z" fill={F} /><path d="M7.6 11 3.8 16.5V19L7.8 16.8ZM16.4 11 20.2 16.5V19L16.2 16.8Z" fill={F} />{dot(12, 8.5, 1.9, K)}{line('M9.5 18.5V20.5M12 18.5V22.5M14.5 18.5V20.5')}</>,
  ship: <><path d="M7 11Q7 4.5 12 4.5T17 11Z" fill={F} /><path d="M1.5 13Q2 10 12 10T22.5 13Q21 17.5 12 17.5T1.5 13Z" fill={F} />{dot(6, 13.5, 1.1, K)}{dot(12, 14.5, 1.1, K)}{dot(18, 13.5, 1.1, K)}{line('M8 17.5 7 20.5M16 17.5 17 20.5')}</>,
  friend: <><circle cx={8.5} cy={9} r={4} fill={F} /><circle cx={16.5} cy={10.5} r={3.3} fill={F} /><path d="M12.5 20.5Q12.5 15.5 16.5 15.5T22 20.5Z" fill={F} /><path d="M2 20.5Q2 14.5 8.5 14.5T15 20.5Z" fill={F} /></>,
  pin: <><path d="M12 22C3.5 13 5 2.5 12 2.5S20.5 13 12 22Z" fill={F} />{dot(12, 9.5, 2.8, K)}</>,
  earth: <><circle cx={12} cy={12} r={9.5} fill={F} /><path d="M5 5.5 11 4 12.5 7 9.5 9.5 10.5 12.5 7.5 15 3 13Z M14 12 19.5 10 21 13.5 17 19.5 14 17Z" fill={F} strokeWidth={1.2} /></>,
  moon: <><circle cx={12} cy={12} r={9.5} fill={F} />{dot(8.5, 9, 2.2, K)}{dot(15, 14.5, 2.8, K)}{dot(15.5, 7, 1.2, K)}</>,
  taxi: <><path d="M9 5.5V3.5H15V5.5" fill={F} /><path d="M2.5 16.5V12.5L5 11 7 6H17L19 11 21.5 12.5V16.5Z" fill={F} /><path d="M8.3 7.7H15.7L17 11H7Z" fill={F} strokeWidth={1.2} />{line('M3 14H21')}{dot(7, 17, 2.5, K)}{dot(17, 17, 2.5, K)}</>,
  race: <><path d="M5 2.5V21.5" fill="none" strokeWidth={2.6} /><path d="M5 3.5Q9 1.5 13 3.5T21 3.5V13.5Q17 15.5 13 13.5T5 13.5Z" fill={F} /><path d="M5 3.5Q7 2.5 9 2.6V8H5ZM13 3.5Q15 4.5 17 4.5V8.5H13ZM9 8H13V13.5Q11 12.6 9 12.6ZM17 8.5H21V13.5Q19 14.5 17 14.5Z" fill={K} stroke="none" /></>,
  jetpack: <><path d="M4 9Q4 3 7.25 3T10.5 9V16H4ZM13.5 9Q13.5 3 16.75 3T20 9V16H13.5Z" fill={F} /><path d="M4 9H10.5M13.5 9H20M10.5 7.5H13.5V13H10.5Z" fill="none" /><path d="M6 16H8.5L10 21H4.5ZM15.5 16H18L19.5 21H14Z" fill={F} /></>,
  full: <>{line('M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15')}</>,
  door: <><path d="M5 21.5V2.5H17V21.5Z" fill={F} />{dot(14, 12.5, 1.1, K)}{line('M2 21.5H22')}</>,
  sofa: <><path d="M4.5 11V7Q4.5 4.5 7 4.5H17Q19.5 4.5 19.5 7V11" fill={F} /><path d="M2 11.5Q2 9.5 4 9.5T6 11.5V14H18V11.5Q18 9.5 20 9.5T22 11.5V18.5H2Z" fill={F} />{line('M5 18.5V21M19 18.5V21M6 14V18.5M18 14V18.5')}</>,
  hammer: <><path d="M10.5 9.5 14 12 7 21.5 3.5 19Z" fill={F} /><path d="M6.5 6.5 12 2.5 20.5 8.5 18.5 11.5 15.5 11 14 13.5 9 10Z" fill={F} /></>,
  sound: <><path d="M3 9H7L12.5 4.5V19.5L7 15H3Z" fill={F} />{line('M15.5 9Q17.5 12 15.5 15M18.5 6.5Q22 12 18.5 17.5')}</>,
  lips: <><path d="M1.5 12Q5 6 9 6Q11 6 12 7.5Q13 6 15 6Q19 6 22.5 12Q18 19 12 19T1.5 12Z" fill={F} />{line('M3 12Q8 10.5 12 12T21 12')}</>,
  beard: <><path d="M4 4V11C4 17 8 21.5 12 21.5S20 17 20 11V4L17.5 10H14Q12 8.5 10 10H6.5Z" fill={F} />{line('M9.5 14H14.5')}</>,
  hat: <><path d="M6 15.5V9Q6 4 12 4T18 9V15.5" fill={F} /><path d="M1.5 15.5H22.5Q21 19.5 12 19.5T1.5 15.5Z" fill={F} />{line('M6 12.5H18')}</>,
  shirt: <><path d="M8 3 2 6.5 4.5 12 7 11V21H17V11L19.5 12 22 6.5 16 3Q12 7 8 3Z" fill={F} /></>,
  trousers: <><path d="M5.5 2.5H18.5L20 21.5H14L12 10 10 21.5H4Z" fill={F} />{line('M5.5 6H18.5')}</>,
  glasses: <><path d="M2 8.5H22M10.5 12Q12 10.5 13.5 12" fill="none" /><path d="M2.5 8.5H10.5V12.5A4 4 0 0 1 2.5 12.5ZM13.5 8.5H21.5V12.5A4 4 0 0 1 13.5 12.5Z" fill={F} /></>,
  eye: <><path d="M1.5 12Q6 5 12 5T22.5 12Q18 19 12 19T1.5 12Z" fill={F} />{dot(12, 12, 4, K)}{dot(12, 12, 1.5, K)}</>,
  screen: <><path d="M2.5 4H21.5V16.5H2.5Z" fill={F} />{line('M8 20.5H16M12 16.5V20.5')}<path d="M5 13.5 10 8 13 11.5 15 9.5 19 13.5Z" fill={F} strokeWidth={1.2} /></>,
  palette: <><path d="M12 2.5C5.5 2.5 2 7 2 12S6 21.5 11.5 21.5C14 21.5 13.5 19 13 18S13 15 15.5 15H18.5Q22 15 22 11C22 6 17.5 2.5 12 2.5Z" fill={F} />{dot(7, 10, 1.6, K)}{dot(11, 6.5, 1.6, K)}{dot(16, 7.5, 1.6, K)}{dot(7.5, 15, 1.6, K)}</>,
  bed: <><path d="M2.5 13H21.5V20.5H2.5Z" fill={F} /><path d="M4 13Q5 10.5 7.5 11.5 9 9.5 12 11 14.5 9.5 16.5 11.5 19 10.5 20 13Z" fill={F} /><path d="M12 11V6M12 7.5Q7.5 7.5 7.5 3 12 3 12 7.5ZM12 6.5Q16.5 6.5 16.5 2.5 12 2.5 12 6.5Z" fill={F} /></>,
  water: <><path d="M12 2.5Q19 11 19 15A7 7 0 0 1 5 15Q5 11 12 2.5Z" fill={F} />{line('M8.5 15.5Q9 18 11.5 18.5')}</>,
  trowel: <><path d="M13 7 17 11 11 20.5 3.5 20.5V13Z" fill={F} transform="rotate(8 12 12)" /><path d="M14.5 9.5 19.5 4.5" fill="none" strokeWidth={4.5} />{line('M14.5 9.5 19 5')}</>,
  hand: <path d="M7 12V6Q7 4.5 8.3 4.5T9.7 6V4Q9.7 2.5 11 2.5T12.4 4V5Q12.4 3.6 13.7 3.6T15 5V7Q15 5.8 16.3 5.8T17.6 7.2V15Q17.6 21.5 12 21.5 8.5 21.5 6.5 18L3.5 13.5Q3.2 12 4.7 11.8T7 13.5Z" fill={F} />,
  bowl: <><path d="M3 11.5H21Q20.5 18 15.5 19.5V21H8.5V19.5Q3.5 18 3 11.5Z" fill={F} />{line('M2.5 11.5H21.5M9 8.5Q7.5 7 9 5.5T9 2.5M14 8.5Q12.5 7 14 5.5T14 2.5')}</>,
  basket: <><path d="M3 10.5H21L18.5 20.5H5.5Z" fill={F} />{dot(8.5, 8, 2.8, K)}{dot(15, 7.5, 3, K)}<path d="M3 10.5H21V13H3Z" fill={F} />{line('M9 13V20.5M15 13V20.5')}</>,
  turn: <>{line('M19.5 12A7.5 7.5 0 1 1 16.5 6')}<path d="M14 2.5 21 5 16 10Z" fill={F} /></>,
  back: <>{line('M20 18Q20 9 10 9')}<path d="M11 3.5V14.5L3 9Z" fill={F} /></>,
  sun: <>{line('M12 1.5V4M12 20V22.5M1.5 12H4M20 12H22.5M4.6 4.6 6.3 6.3M17.7 17.7 19.4 19.4M4.6 19.4 6.3 17.7M17.7 6.3 19.4 4.6')}{dot(12, 12, 5, K)}</>,
  night: <path d="M20 14.5A9 9 0 1 1 9.5 3.5 7 7 0 0 0 20 14.5Z" fill={F} />,
  cloud: <path d="M6.5 18.5A4.5 4.5 0 0 1 6 9.5 6 6 0 0 1 17.5 9 4.8 4.8 0 0 1 17.5 18.5Z" fill={F} />,
  fog: <><path d="M6.5 13.5A3.8 3.8 0 0 1 6 6.5 6 6 0 0 1 17.5 6 3.8 3.8 0 0 1 17.5 13.5Z" fill={F} />{line('M3 17H18M6 20.5H21')}</>,
  rain: <><path d="M6.5 14.5A4.2 4.2 0 0 1 6 6.5 6 6 0 0 1 17.5 6 4.3 4.3 0 0 1 17.5 14.5Z" fill={F} /><path d="M8 17 7 21M12.5 17 11.5 21M17 17 16 21" fill="none" strokeWidth={2.4} /></>,
  snow: <><path d="M6.5 14.5A4.2 4.2 0 0 1 6 6.5 6 6 0 0 1 17.5 6 4.3 4.3 0 0 1 17.5 14.5Z" fill={F} />{dot(7.5, 18.5, 1.3, K)}{dot(12, 20.5, 1.3, K)}{dot(16.5, 18.5, 1.3, K)}</>,
  cutter: <><path d="M12.500 14.500V19Q12.500 21.800 15.500 21.800H18.500Q21 21.800 21 19V14.500" fill="none" strokeWidth={2.4} /><path d="M10.500 6H22.500V15H10.500Z" fill={F} /><path d="M13 6H15.500V15H13Z" fill={K} stroke="none" />{dot(19, 10.5, 1.9, K)}<path d="M8 5.500H10.500V15.500H8ZM5.500 6.800H8V14.200H5.500Z" fill={F} />{line('M4 10.500H.8M3.600 7.800 1.600 6.300M3.600 13.200 1.600 14.700')}</>,
  portalgun: <><path d="M9.5 11H16.5L19 9.5Q21.5 9 21 12T18 15.5L20 21.5H15.5L14.5 15.5H9.5Z" fill={F} /><path d="M10.5 11Q11 6.500 15 6.500T19.500 9.500" fill="none" /><path d="M11.500 11.500H16.500V14H11.500Z" fill={K} stroke="none" /><path d="M9.500 10.500Q7.500 5 2 8.500 6 8.500 7.500 12M9.500 15Q7.500 20.500 2 17 6 17 7.500 13.500" fill={F} />{line('M3 10.800V14.700')}</>,
  chalk: <><path d="M3 17.5 13.5 7 17 10.5 6.5 21Z" fill={F} />{line('M13.5 7Q16.5 6 17 10.5M14 3H21V10')}{dot(4, 21, 0.9, K)}{dot(9, 21.5, 0.7, K)}</>,
  blaster: <><path d="M8 7.500H18Q21.500 8 21 11.500T17.500 14.500L19.500 21.500H15L13.500 14.500H8Z" fill={F} /><path d="M8 7 2.500 8.500 3.500 10.500H8ZM8 15 2.500 13.500 3.500 11.500H8Z" fill={F} />{line('M11 7.500V5M13.500 7.500V5M16 7.500V5')}<path d="M10.500 10H16.500V12.500H10.500Z" fill={K} stroke="none" /></>,
  club: <><path d="M18.5 2.5 9.5 17.5" fill="none" strokeWidth={2.2} /><path d="M10.8 15.5 9 20.5 3 21.5Q1.8 19 3.5 17.8L8.5 15Z" fill={F} />{dot(17.5, 19.5, 2, K)}</>,
  ball: <><circle cx={12} cy={12} r={8.5} fill={F} />{line('M5.5 7Q10 12 5.5 17M18.5 7Q14 12 18.5 17')}</>,
  light: <><path d="M2.5 9.5H12L16 6.5V17.5L12 14.5H2.5Z" fill={F} />{line('M19 12H22.5M18.5 7.5 21 5.5M18.5 16.5 21 18.5M6 9.5V14.5')}</>,
  fob: <><path d="M8 9.500H16Q18.500 9.500 18.500 12V19Q18.500 22 15.500 22H8.500Q5.500 22 5.500 19V12Q5.500 9.500 8 9.500Z" fill={F} />{line('M12 9.500V6.500M7.500 6Q12 1.500 16.500 6M4.500 3.500Q12 -2.500 19.500 3.500')}{dot(12, 14, 2.2, K)}{line('M9.500 18.800H14.500')}</>,
  moonjar: <><path d="M7.5 6.5H16.5L18.5 10V19.5Q18.5 21.5 16.5 21.5H7.5Q5.5 21.5 5.5 19.5V10Z" fill={F} /><path d="M7 2.5H17V6.5H7Z" fill={F} /><path d="M14.8 17A4 4 0 1 1 11.5 10.8 3.4 3.4 0 0 0 14.8 17Z" fill={K} stroke="none" /></>,
  tuesday: <><path d="M2.5 14H21.5V20.5H2.5Z" fill={F} /><path d="M6 14V11.5Q6 7 12 7T18 11.5V14Z" fill={F} />{line('M8 3.5 9 5M12 2.5V4.5M16 3.5 15 5')}</>,
  story: <><path d="M12 6Q8 3.5 2.5 4.5V18.5Q8 17.5 12 20.5 16 17.5 21.5 18.5V4.5Q16 3.5 12 6Z" fill={F} />{line('M12 6V20.5M5.5 8.5 9 9M5.5 12 9 12.5M15 9 18.5 8.5M15 12.5 18.5 12')}</>,
  bag: <><path d="M5 9.5Q5 5.5 12 5.5T19 9.5V21.5H5Z" fill={F} /><path d="M8 14H16V21.5H8Z" fill={F} />{line('M9 5.5V4Q9 2.5 12 2.5T15 4V5.5M10.5 17H13.5')}</>,
  box: <><path d="M3 8H21V20.5H3Z" fill={F} /><path d="M4.5 3.5H19.5L21 8H3Z" fill={F} />{line('M9.5 12H14.5')}</>,
  bench: <><path d="M1.5 10H22.5V13H1.5Z" fill={F} />{line('M4 13V21M20 13V21M4 17.5H20')}<path d="M5 6.5H9.5V10H5ZM14 3 17.5 3 17 7H18.5L15 10 15.5 7H13.5Z" fill={F} /></>,
  lock: <><path d="M4.5 10.5H19.5V21H4.5Z" fill={F} />{line('M7.5 10.5V7.5Q7.5 3 12 3T16.5 7.5V10.5')}{dot(12, 15.5, 1.6, K)}</>,
  mug: <><path d="M4 6H16V18Q16 20.5 13.5 20.5H6.5Q4 20.5 4 18Z" fill={F} />{line('M16 9H18.5Q21 9 21 12T18.5 15H16M7.5 3Q9 2 7.5 .8M12 3Q13.5 2 12 .8')}</>,
  dish: <><path d="M1.500 17.500H22.500Q21 21.500 17 21.500H7Q3 21.500 1.500 17.500Z" fill={F} /><path d="M3.500 12.500H20.500Q19.500 17.500 16 17.500H8Q4.500 17.500 3.500 12.500Z" fill={F} /><path d="M7 4H14V12.500H7Z" fill={F} />{line('M14 6H16Q17.500 6 17.500 8T16 10H14M20.500 3V9.500M19.200 3V6H21.800V3')}</>,
  rake: <>{line('M12 1.5V15M4 15H20M4 15V21M8 15V21.5M12 15V21.5M16 15V21.5M20 15V21')}<path d="M10.6 1.5H13.4V9H10.6Z" fill={F} /></>,
  laundry: <><path d="M3 20.5Q1.5 14 7 12 8 6 13 7.5 19 6 19 12 23 14.5 21 20.5Z" fill={F} />{line('M7 12Q11 13 12 16.5M13 7.5Q13 11 16.5 13M4.5 17H9.5')}</>,
  wet: <><path d="M3 17.5Q1.5 11 7 9 8 3 13 4.5 19 3 19 9 23 11.5 21 17.5Z" fill={F} />{line('M7 9Q11 10 12 13.5M6 20V22.5M12 20V22.5M18 20V22.5')}</>,
  trash: <><path d="M9 7Q2 11 3 18 4 21.5 12 21.5T21 18Q22 11 15 7Z" fill={F} />{line('M9 7Q6 3 10 4.5 12 1 14 4.5 18 3 15 7Z')}</>,
  piece: <><path d="M4 20.5 9 4.5Q10 2.5 13 3L20 5.5Q21.5 6.500 21 8L16.5 20.5Z" fill={F} />{line('M8 14.5 18.5 15M12 3.5 9.5 11')}{dot(15.5, 8.5, 1.3, K)}</>,
  junk: <><path d="M5.500 8.500H18.500L17 21H7Z" fill={F} />{line('M4 8.500H20M9 5.500H15V8.500M9.500 11.500 10 18.500M14.500 11.500 14 18.500')}</>,
  hubcap: <><circle cx={12} cy={12} r={9.5} fill={F} /><circle cx={12} cy={12} r={3} fill={F} />{line('M12 2.5V9M12 15V21.5M2.5 12H9M15 12H21.5M5.300 5.300 9.800 9.800M14.200 14.200 18.700 18.700M18.700 5.300 14.200 9.800M9.800 14.200 5.300 18.700')}</>,
  cup: <><path d="M6.5 3H17.5V9.5Q17.500 14.500 12 14.500T6.500 9.500Z" fill={F} />{line('M6.500 5H3V7.500Q3 10.500 7 11M17.500 5H21V7.500Q21 10.500 17 11M12 14.500V18')}<path d="M7.500 18H16.500V21.500H7.500Z" fill={F} /></>,
  done: <>{line('M4 12.5 9.5 18 20.5 5.5')}</>,
} satisfies Record<string, ReactNode>
export type Picture = keyof typeof PICTURES

export const Icon = ({ of, size = 26 }: { of: Picture; size?: number }) => (
  <svg className="icon" viewBox="0 0 24 24" width={size} height={size} stroke="currentColor" strokeWidth={1.6} strokeLinecap="square" strokeLinejoin="miter" aria-hidden>{PICTURES[of]}</svg>
)
/** What the sky does, as a picture. */
export const skyOf = (sky: string, night: boolean): Picture => (sky === 'clear' ? (night ? 'night' : 'sun') : sky === 'fog' || sky === 'rain' || sky === 'snow' ? sky : 'cloud')

/** One of them large and in color, cut out like a sticker that somebody put on the lab's equipment. */
export const Sticker = ({ of, size = 64, color = '#8dfc5a' }: { of: Picture; size?: number; color?: string }) => (
  <svg className="sticker" viewBox="0 0 24 24" width={size} height={size} style={{ '--of': color } as CSSProperties} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden>{PICTURES[of]}</svg>
)
