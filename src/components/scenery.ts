/** Pozadí obrazovek kreslená jako SVG (vlastní styl, žádné obrázky zvenku) */

const svg = (w: number, h: number, body: string) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${w} ${h}' preserveAspectRatio='xMidYMax slice' width='${w}' height='${h}'>${body}</svg>`)}")`;

/** krajina: nebe, mraky, dvě pásma hor, kopce s lesem */
const LANDSCAPE = svg(
  1600,
  900,
  `<defs>
    <linearGradient id='s' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#5d7f9e'/><stop offset='0.55' stop-color='#a9b9b8'/><stop offset='1' stop-color='#c9c3a8'/></linearGradient>
    <linearGradient id='m1' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#7d8a99'/><stop offset='1' stop-color='#93a0a6'/></linearGradient>
    <linearGradient id='m2' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#566373'/><stop offset='1' stop-color='#6c7a80'/></linearGradient>
    <linearGradient id='h1' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#4f6b3c'/><stop offset='1' stop-color='#34482a'/></linearGradient>
    <linearGradient id='h2' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#3b5230'/><stop offset='1' stop-color='#1f2b1a'/></linearGradient>
  </defs>
  <rect width='1600' height='900' fill='url(#s)'/>
  <g fill='#eef0ea' opacity='0.55'>
    <ellipse cx='260' cy='150' rx='130' ry='22'/><ellipse cx='330' cy='135' rx='80' ry='24'/>
    <ellipse cx='1120' cy='110' rx='160' ry='20'/><ellipse cx='1200' cy='96' rx='90' ry='22'/>
    <ellipse cx='760' cy='210' rx='110' ry='14'/>
  </g>
  <path d='M0 520 L120 400 L210 460 L330 300 L430 420 L520 360 L640 470 L760 330 L880 450 L990 290 L1120 430 L1230 350 L1350 460 L1470 340 L1600 430 L1600 900 L0 900Z' fill='url(#m1)'/>
  <path d='M330 300 L370 345 L350 340 L330 355 L305 330Z M990 290 L1030 335 L1005 330 L985 345 L960 325Z M760 330 L790 362 L770 360 L748 348Z M1470 340 L1500 372 L1478 368 L1458 356Z' fill='#f4f4ef' opacity='0.8'/>
  <path d='M0 600 L150 500 L280 560 L420 470 L560 570 L700 500 L840 590 L980 480 L1120 580 L1260 510 L1400 590 L1600 520 L1600 900 L0 900Z' fill='url(#m2)'/>
  <path d='M0 690 Q200 610 420 660 T860 650 T1300 640 T1600 650 L1600 900 L0 900Z' fill='url(#h1)'/>
  <g fill='#2c3d24'>
    ${Array.from({ length: 34 }, (_, i) => {
      const x = i * 49 + (i % 3) * 11;
      const y = 655 + ((i * 37) % 30);
      const s = 0.8 + ((i * 13) % 7) / 10;
      return `<path d='M${x} ${y - 46 * s} L${x + 15 * s} ${y} L${x - 15 * s} ${y}Z'/>`;
    }).join('')}
  </g>
  <path d='M0 770 Q300 720 640 760 T1250 750 T1600 760 L1600 900 L0 900Z' fill='url(#h2)'/>`,
);

/** dřevěná zadní stěna obchodu: svislá prkna s letokruhy, teplé světlo lucerny */
const WALL = svg(
  240,
  240,
  `<rect width='240' height='240' fill='#3a2818'/>
  ${[0, 48, 96, 144, 192]
    .map(
      (x, i) =>
        `<rect x='${x}' width='48' height='240' fill='${['#3d2a19', '#38261a', '#402c1b', '#36251a', '#3b2919'][i]}'/><rect x='${x + 46}' width='2' height='240' fill='#21150c'/><rect x='${x}' width='1' height='240' fill='#5a4028' opacity='0.5'/>
        <path d='M${x + 12} 0 Q${x + 18} 60 ${x + 10} 120 T${x + 14} 240' stroke='#2c1e12' stroke-width='1' fill='none' opacity='0.6'/>
        <path d='M${x + 30} 0 Q${x + 36} 80 ${x + 28} 160 T${x + 33} 240' stroke='#4a341f' stroke-width='1' fill='none' opacity='0.5'/>
        <circle cx='${x + 24}' cy='${(i * 71) % 220 + 10}' r='3' fill='#2a1b10' opacity='0.7'/>`,
    )
    .join('')}`,
);

/** podlaha inventáře: vodorovná prkna */
const FLOOR = svg(
  320,
  96,
  `<rect width='320' height='96' fill='#6b4a2b'/>
  ${[0, 32, 64]
    .map(
      (y, i) =>
        `<rect y='${y}' width='320' height='32' fill='${['#70502f', '#674628', '#6d4c2c'][i]}'/><rect y='${y + 30}' width='320' height='2' fill='#3f2a17'/><rect y='${y}' width='320' height='1' fill='#8a6640' opacity='0.6'/>
        <rect x='${(i * 113) % 260 + 40}' y='${y}' width='2' height='30' fill='#3f2a17'/>
        <path d='M0 ${y + 12} Q80 ${y + 8} 160 ${y + 14} T320 ${y + 11}' stroke='#5a3c22' fill='none' opacity='0.7'/>
        <path d='M0 ${y + 22} Q90 ${y + 25} 170 ${y + 20} T320 ${y + 23}' stroke='#7c5a37' fill='none' opacity='0.5'/>
        <circle cx='${(i * 97) % 280 + 20}' cy='${y + 16}' r='1.6' fill='#2e1d0f'/>`,
    )
    .join('')}`,
);

/** kamenné zdivo věže */
const STONE = svg(
  120,
  60,
  `<rect width='120' height='60' fill='#77716a'/>
  <g stroke='#4f4a44' stroke-width='2' fill='none'>
    <path d='M0 1H120M0 30H120M0 59H120M30 1V30M90 1V30M0 30V59M60 30V59M120 30V59'/>
  </g>
  <g fill='#857f76'><rect x='3' y='4' width='24' height='23' rx='3'/><rect x='33' y='4' width='54' height='23' rx='3'/><rect x='93' y='4' width='24' height='23' rx='3'/><rect x='3' y='33' width='54' height='23' rx='3'/><rect x='63' y='33' width='54' height='23' rx='3'/></g>
  <g fill='#6a645d' opacity='0.7'><circle cx='50' cy='14' r='2'/><circle cx='20' cy='45' r='1.5'/><circle cx='100' cy='40' r='2'/></g>`,
);

/** pergamen se skvrnami */
const PARCH = svg(
  200,
  200,
  `<rect width='200' height='200' fill='#7a5530'/>
  <g opacity='0.25'><circle cx='40' cy='50' r='30' fill='#5a3c20'/><circle cx='150' cy='130' r='40' fill='#5a3c20'/><circle cx='120' cy='30' r='18' fill='#9a7040'/><circle cx='60' cy='160' r='22' fill='#9a7040'/></g>`,
);

export const SCENE = {
  /** celá obrazovka – krajina, dole ztmavená */
  screen: { background: `linear-gradient(180deg, rgba(20,16,12,0.05) 0%, rgba(20,16,12,0.15) 60%, rgba(20,16,12,0.55) 100%), ${LANDSCAPE} center bottom / cover no-repeat, #3b4a3a` },
  shopWall: {
    background: `radial-gradient(ellipse at 18% 8%, rgba(255,190,90,0.22), transparent 45%), radial-gradient(ellipse at 82% 8%, rgba(255,190,90,0.16), transparent 45%), linear-gradient(180deg, rgba(0,0,0,0.05), rgba(0,0,0,0.35)), ${WALL} 0 0 / 240px 240px repeat`,
  },
  floor: { background: `linear-gradient(180deg, rgba(0,0,0,0.35), rgba(0,0,0,0) 30%), ${FLOOR} 0 0 / 320px 96px repeat` },
  stone: { background: `linear-gradient(180deg, rgba(255,255,255,0.08), rgba(0,0,0,0.25)), ${STONE} 0 0 / 120px 60px repeat` },
  parch: { background: `linear-gradient(180deg, rgba(255,230,180,0.12), rgba(0,0,0,0.2)), ${PARCH} 0 0 / 200px 200px repeat` },
};
