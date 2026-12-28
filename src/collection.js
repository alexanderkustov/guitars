// Public specifications in display order. Builders stay lazy and code-split.
import { defineInstrument, inches, pickupName } from './specifications.js'

function pickup(manufacturer, model) {
  return { manufacturer, model }
}

export const instruments = [
  {
    id: 'jp7',
    name: 'Music Man JP7 · Mystic Dream',
    manufacturer: 'Music Man',
    category: '7-string',
    strings: 7,
    shape: 'jp',
    finish: 'Mystic Dream',
    swatch: 'linear-gradient(135deg, #00b5b0 0%, #1f4d7a 42%, #6d35ad 78%, #984cd4 100%)',
    tags: ['7-string', 'Piezo', 'Mystic Dream'],
    load: () => import('./guitars/jp7.js').then(m => m.buildJP7()),
    summary: 'John Petrucci · JP7 Piezo',
    year: null,
    country: null,
    factory: {
      scaleLengthMm: 648,
      fretCount: 24,
      materials: { body: 'Basswood', neck: 'Maple', fretboard: 'Rosewood' },
      bridge: { type: 'tremolo', model: 'Music Man floating tremolo' },
      pickups: {
        configuration: 'HH + piezo',
        neck: pickup('DiMarzio', 'LiquiFire 7'),
        bridge: pickup('DiMarzio', 'Crunch Lab 7'),
        piezo: pickup(null, '7 piezo saddles')
      }
    },
    tuning: null,
    modifications: null,
    describe: ({ scaleLengthMm, body, neck, fretboard, fretCount, bridge, pickups }) => [
      ['Body', `${body} · Sculpted arm scoop · Mystic Dream gloss`],
      ['Neck', `Oil-finished ${neck.toLowerCase()} · 5-bolt heel · ${inches(scaleLengthMm)}″ scale`],
      ['Fingerboard', `${fretboard} · 15″ radius · ${fretCount} frets · JP shield inlays`],
      ['Headstock', 'Matching Mystic Dream · 5+2 Schaller locking tuners'],
      ['Bridge', `${bridge.model} · ${pickups.piezo.model}`],
      ['Pickups', `${pickupName(pickups.neck)} (neck) · ${pickups.bridge.model} (bridge)`],
      ['Controls', 'Magnetic volume & tone · Piezo volume · Two 3-way toggles'],
      ['Piezo preamp', '9V · Bass, treble & mix trims · Stereo and mono outputs']
    ]
  },
  {
    id: 'kiesel-zeus',
    name: 'Kiesel Zeus 2 Yellow',
    manufacturer: 'Kiesel',
    category: '7-string',
    strings: 7,
    shape: 'headless',
    finish: 'Golden-Canary Yellow',
    swatch: 'linear-gradient(135deg, #ffd41f 0%, #ebb400 68%, #8f6a00 100%)',
    tags: ['7-string', 'Headless', 'Multiscale'],
    load: () => import('./guitars/kiesel.js').then(m => m.buildKieselZeus()),
    summary: 'Headless · 7-string Multiscale',
    year: null,
    country: 'USA',
    factory: {
      scaleLengthMm: { bass: 673.1, treble: 647.7 },
      fretCount: 24,
      materials: { body: null, neck: 'Maple', fretboard: 'Ebony' },
      bridge: { type: 'fixed', model: 'Kiesel / Hipshot 7-string headless multiscale bridge' },
      pickups: {
        configuration: 'HH',
        neck: pickup('Fishman', 'Fluence Modern 7'),
        bridge: pickup('Fishman', 'Fluence Modern 7')
      }
    },
    tuning: null,
    modifications: null,
    describe: ({ country, scaleLengthMm, neck, fretboard, fretCount, bridge, pickups }) => [
      ['Origin & Model', `Made in ${country} (Escondido, CA) · Kiesel Zeus ZM7`],
      ['Scale & Frets', `${inches(scaleLengthMm.bass)}"–${inches(scaleLengthMm.treble)}" fanned multiscale · ${fretCount} stainless frets`],
      ['Body & Slant', 'Sculpted compact single-cut · Wide bass arm bevel & tuner scoop'],
      ['Finish & Logo', 'Gloss Golden-Canary Yellow · Vertical black KIESEL body logo'],
      ['Neck & Board', `Tung-oil ${neck} · Jet-black ${fretboard} · Staggered offset pearloid dots`],
      ['Bridge', `Slanted ${bridge.model}`],
      ['Pickups', `Slanted direct-mount ${pickupName(pickups.neck)} (N/B) · Black`],
      ['Controls & Back', 'Volume · Tone (push/pull) · Slanted 5-way blade · 5-bolt heel · 9V']
    ]
  },
  {
    id: 'rc7x',
    name: 'Rusty Cooley RC7X · Lazer',
    manufacturer: 'Dean',
    category: '7-string',
    strings: 7,
    shape: 'blade',
    finish: 'Xenocide etched black',
    swatch: 'linear-gradient(135deg, #3c4048 0%, #22252b 52%, #0e0f13 100%)',
    tags: ['7-string', 'Floyd 7', 'EMG 707'],
    load: () => import('./guitars/rc7x.js').then(m => m.buildRC7X()),
    summary: 'Dean Custom Run · RC7X Lazer',
    year: null,
    country: null,
    factory: {
      scaleLengthMm: 648,
      fretCount: 24,
      materials: { body: null, neck: 'Maple', fretboard: 'Maple' },
      bridge: { type: 'locking-tremolo', model: 'Original Floyd Rose 7-string' },
      pickups: {
        configuration: 'HH',
        neck: pickup('EMG', '707'),
        bridge: pickup('EMG', '707')
      }
    },
    tuning: null,
    modifications: null,
    describe: ({ neck, fretboard, bridge, pickups }) => [
      ['Edition', 'Dean Custom Run (DCR) RC7X Lazer · ~150 made'],
      ['Top & Finish', 'Biomechanical Xenocide laser-etched black top · Solid black back'],
      ['Neck & Board', `Cooley Spec slim ${neck} · ${fretboard} board · Black eclipse inlays`],
      ['Headstock', '7-in-line matching laser-etched Dean · Grover tuners'],
      ['Bridge & Nut', `Recessed ${bridge.model} · 48mm locking nut`],
      ['Pickups', `Slanted ${pickupName(pickups.neck)} (N) · Straight ${pickupName(pickups.bridge)} (B) · Active 9V`],
      ['Controls', '1 Black Dome Volume · Angled 3-way blade switch']
    ]
  },
  {
    id: 'rg752m',
    name: 'Ibanez RG752M-DY Prestige',
    manufacturer: 'Ibanez',
    category: '7-string',
    strings: 7,
    shape: 'rg',
    finish: 'Desert Yellow',
    swatch: 'linear-gradient(135deg, #faf014 0%, #e8d300 70%, #8f7e00 100%)',
    tags: ['7-string', 'Lo-Pro Edge 7', 'Desert Yellow'],
    load: () => import('./guitars/ibanez.js').then(m => m.buildRG752M()),
    summary: 'Prestige 7-String · Desert Yellow',
    year: null,
    productionYears: [2019, 2020],
    country: 'Japan',
    factory: {
      scaleLengthMm: 648,
      fretCount: 24,
      materials: { body: 'Basswood', neck: 'Maple/Wenge', fretboard: 'Maple' },
      bridge: { type: 'locking-tremolo', model: 'Lo-Pro Edge 7' },
      pickups: {
        configuration: 'HH',
        neck: pickup('DiMarzio', 'PAF 7'),
        bridge: pickup('DiMarzio', 'PAF 7')
      }
    },
    tuning: null,
    modifications: null,
    describe: ({ country, productionYears, scaleLengthMm, body, neck, fretboard, fretCount, bridge, pickups }) => [
      ['Origin & Line', `Made in ${country} (FujiGen) · Prestige (${productionYears.join('–')})`],
      ['Body & Finish', `Ibanez RG ${body} · Gloss Desert Yellow (DY)`],
      ['Neck & Scale', `5-pc ${neck} Wizard-7 Prestige · ${inches(scaleLengthMm)}" (${scaleLengthMm}mm) · AANJ 4-bolt`],
      ['Fretboard & Nut', `${fretboard} · 430mmR · ${fretCount} jumbo frets (Prestige edge) · 48mm Top-Lok III`],
      ['Headstock', 'Matching DY 7-in-line Prestige · Gotoh SG381 Cosmo Black · Team J. Craft'],
      ['Bridge', `Cosmo Black ${bridge.model} double-locking tremolo`],
      ['Pickups', `Direct-mount ${pickupName(pickups.neck)} (N/B) · Passive/Ceramic · Black`],
      ['Controls', 'Master Volume · Master Tone (Gotoh VK1-19 domes) · 5-way blade']
    ]
  },
  {
    id: 'ict700',
    name: 'Ibanez Iceman ICT700',
    manufacturer: 'Ibanez',
    category: '6-string',
    strings: 6,
    shape: 'iceman',
    finish: 'Gloss White',
    swatch: 'linear-gradient(135deg, #f8f9fb 0%, #e4e6eb 72%, #181a1f 100%)',
    tags: ['6-string', 'C standard', 'Fixed'],
    load: () => import('./guitars/iceman.js').then(m => m.buildIceman()),
    summary: 'C standard · Setup & Specs',
    year: null,
    country: null,
    factory: {
      scaleLengthMm: 648,
      fretCount: 24,
      materials: { body: 'Mahogany', neck: 'Maple/Walnut', fretboard: 'Rosewood' },
      bridge: { type: 'fixed', model: 'Gibraltar Custom fixed' },
      // Original pickups: https://www.sweetwater.com/store/detail/ICT700WH--ibanez-iceman-ict700-white
      pickups: {
        configuration: 'HH',
        neck: pickup('DiMarzio', 'D Activator Neck'),
        bridge: pickup('DiMarzio', 'D Activator Bridge')
      }
    },
    tuning: { name: 'C standard', notes: ['C', 'F', 'B♭', 'E♭', 'G', 'C'] },
    modifications: {
      pickups: {
        bridge: pickup('DiMarzio', 'X2N')
      }
    },
    describe: ({ tuning, body, neck, fretboard, fretCount, bridge, pickups }) => [
      ['Tuning · low to high', tuning.notes.join(' · ')],
      ['String gauge · example', '.012–.060'],
      ['Neck pickup · stock', pickupName(pickups.neck)],
      ['Bridge pickup', pickupName(pickups.bridge)],
      ['Body & Neck', `${body} wings · 5-pc ${neck} neck-through`],
      ['Fretboard', `Bound ${fretboard} · ${fretCount} jumbo frets · Sharktooth inlays`],
      ['Bridge & Hardware', `${bridge.model} · Cosmo Black · Reverse head`]
    ]
  },
  {
    id: 'pgm301',
    name: 'Ibanez PGM301',
    manufacturer: 'Ibanez',
    category: '6-string',
    strings: 6,
    shape: 'rg',
    finish: 'Gloss White',
    swatch: 'linear-gradient(135deg, #fafbf8 0%, #e7e9e4 76%, #22242a 100%)',
    tags: ['6-string', 'Hardtail', 'HSH'],
    load: () => import('./guitars/ibanez.js').then(m => m.buildPGM301()),
    summary: 'Paul Gilbert · PGM301 MIJ',
    year: null,
    productionYears: [2003, 2008],
    country: 'Japan',
    factory: {
      scaleLengthMm: 648,
      fretCount: 24,
      materials: { body: 'Basswood', neck: 'Maple/Walnut', fretboard: 'Maple' },
      bridge: { type: 'fixed', model: 'Gotoh GTC101' },
      pickups: {
        configuration: 'HSH',
        neck: pickup('DiMarzio', 'PAF Pro'),
        middle: pickup('DiMarzio', 'JEM Single'),
        bridge: pickup('DiMarzio', 'PAF Pro')
      }
    },
    tuning: null,
    modifications: null,
    describe: ({ country, productionYears, body, neck, fretboard, fretCount, bridge, pickups }) => [
      ['Origin & Era', `Made in ${country} (FujiGen) · ${productionYears.join('–')}`],
      ['Body', `Ibanez RG ${body} · Gloss White · Painted f-holes`],
      ['Neck & Back', `5-pc ${neck} · AANJ 4-bolt · String-through`],
      ['Fretboard', `${fretboard} · 430mmR · ${fretCount} jumbo frets · Black dots`],
      ['Headstock', 'Reverse matching White · Gotoh SG381 Cosmo Black'],
      ['Bridge', `${bridge.model} fixed hardtail · Cosmo Black`],
      ['Pickups', `${pickupName(pickups.neck)} (N/B) · ${pickups.middle.model} (M) · White`],
      ['Controls', '1 Black Top-Hat Volume · 5-way blade (no tone)']
    ]
  },
  {
    id: 'lhm1',
    name: 'Ibanez LHM1',
    manufacturer: 'Ibanez',
    category: '6-string',
    strings: 6,
    shape: 'rg',
    finish: 'Transparent Green Gradation',
    swatch: 'linear-gradient(160deg, #27c258 0%, #117a32 52%, #0a2915 100%)',
    tags: ['6-string', 'Hardtail', 'Fluence'],
    load: () => import('./guitars/lhm1.js').then(m => m.buildLHM1()),
    summary: 'Luke Hoskin · LHM1',
    year: 2019,
    country: 'Indonesia',
    factory: {
      scaleLengthMm: 648,
      fretCount: 24,
      materials: { body: 'Nyatoh', top: 'Flamed Maple', neck: 'Maple', fretboard: 'Ebony' },
      bridge: { type: 'fixed', model: 'Gibraltar Standard II' },
      pickups: {
        configuration: 'HH',
        neck: pickup('Fishman', 'Fluence Modern Alnico'),
        bridge: pickup('Fishman', 'Fluence Modern Ceramic')
      }
    },
    tuning: null,
    modifications: null,
    describe: ({ year, body, top, neck, fretboard, bridge, pickups }) => [
      ['Artist & Line', `Luke Hoskin (Protest the Hero) · Premium (${year})`],
      ['Top & Finish', `4mm ${top} · Transparent Green Gradation`],
      ['Back & Contours', `Natural Satin ${body} · Belly cut · AANJ 4-bolt`],
      ['Neck & Board', `3-pc ${neck} Wizard · Streaky ${fretboard} · Gold offset dots`],
      ['Headstock', 'Matching reverse-fade · Gotoh SG381 MG-T locking'],
      ['Bridge', `${bridge.model} fixed · Gold string-through`],
      ['Pickups', `${pickupName(pickups.neck)} (N) / Ceramic (B) · Brushed Gold`],
      ['Controls & Back', '1 Volume (push/pull voicing) · 3-way blade · 9V box · Signed plate']
    ]
  },
  {
    id: 'rg550',
    name: 'Ibanez RG550MXX · 20th Anniversary',
    manufacturer: 'Ibanez',
    category: '6-string',
    strings: 6,
    shape: 'rg',
    finish: 'Desert Sun Yellow',
    swatch: 'linear-gradient(135deg, #f5eb16 0%, #e4d600 72%, #17181c 100%)',
    tags: ['6-string', 'Edge trem', 'HSH'],
    load: () => import('./guitars/ibanez.js').then(m => m.buildRG550MXX()),
    summary: 'RG550 20th Anniversary · Desert Sun Yellow',
    year: 2007,
    reissueOf: 1987,
    country: 'Japan',
    factory: {
      scaleLengthMm: 648,
      fretCount: 24,
      materials: { body: 'Basswood', neck: 'Maple/Walnut', fretboard: 'Maple' },
      bridge: { type: 'locking-tremolo', model: 'Ibanez Edge' },
      pickups: {
        configuration: 'HSH',
        neck: pickup('Ibanez', 'V1'),
        middle: pickup('Ibanez', 'S1'),
        bridge: pickup('Ibanez', 'V2')
      }
    },
    tuning: null,
    modifications: null,
    describe: ({ country, year, reissueOf, body, neck, fretboard, fretCount, bridge, pickups }) => [
      ['Origin & Era', `Made in ${country} (FujiGen) · ${year} (${reissueOf} 20th Anniversary reissue)`],
      ['Body', `Ibanez RG ${body} · Desert Sun Yellow · 3-ply guard`],
      ['Neck & Back', `5-pc ${neck} ${reissueOf} Wizard (KTS titanium rods) · Tilt-Joint plate`],
      ['Fretboard', `${fretboard} · 430mmR · ${fretCount} jumbo frets · Black dots`],
      ['Headstock', 'Matching DY · Retro RG Series logo · Black Gotoh'],
      ['Bridge', `Original ${bridge.model} locking tremolo · Top-Lok III`],
      ['Pickups', `${pickupName(pickups.neck)} (N) · ${pickups.middle.model} (M) · ${pickups.bridge.model} (B) · Black`],
      ['Controls', 'Master Volume · Master Tone · 5-way blade']
    ]
  },
  {
    id: 's1xxv',
    name: 'Ibanez S1XXV',
    manufacturer: 'Ibanez',
    category: '6-string',
    strings: 6,
    shape: 'slim',
    finish: 'Fluorescent Green',
    swatch: 'linear-gradient(135deg, #dcff14 0%, #a9df00 72%, #3a4f00 100%)',
    tags: ['6-string', 'ZR trem', 'Holy Divers'],
    load: () => import('./guitars/ibanez.js').then(m => m.buildS1XXV()),
    summary: 'S1XXV · S Series 25th Anniversary',
    year: 2012,
    country: 'Indonesia',
    factory: {
      scaleLengthMm: 648,
      fretCount: 24,
      materials: { body: 'Mahogany', neck: 'Maple', fretboard: 'Rosewood' },
      bridge: { type: 'locking-tremolo', model: 'ZR' },
      // Original pickups: https://www.hoshinogakki.co.jp/pdf/ibanez/catalog/2012NA.pdf#page=3
      pickups: {
        configuration: 'HSH',
        neck: pickup('Ibanez', 'INF1'),
        middle: pickup('Ibanez', 'INFS1'),
        bridge: pickup('Ibanez', 'INF2')
      }
    },
    tuning: null,
    modifications: {
      pickups: {
        neck: pickup('Bare Knuckle', 'Holy Diver'),
        bridge: pickup('Bare Knuckle', 'Holy Diver')
      }
    },
    describe: ({ year, body, neck, fretboard, fretCount, bridge, pickups }) => [
      ['Edition & Year', `Ibanez S1XXV (${year}) · S-Series 25th Anniversary`],
      ['Body', `Double-arched ${body.toLowerCase()} · Fluorescent Green (FGR)`],
      ['Neck & Back', `3-pc ${neck} Wizard III · AANJ · 25th Anniv. ZPS2 plate`],
      ['Fretboard', `${fretboard} · 400mmR · ${fretCount} frets · Yellow dots`],
      ['Headstock', 'Matching FGR Ibanez · Cosmo Black tuners'],
      ['Bridge', `${bridge.model} double-locking tremolo · ZPS2 rear thumbwheel`],
      ['Pickups', `${pickupName(pickups.neck)}s · Neon yellow spiderweb · Black middle single-coil`],
      ['Strings & Controls', 'Steel strings · Vol · Tone · 5-way blade · Recessed front jack']
    ]
  },
  {
    id: 'yjm-white',
    name: 'Fender YJM USA Vintage White',
    manufacturer: 'Fender',
    category: '6-string',
    strings: 6,
    shape: 'strat',
    finish: 'Vintage White',
    swatch: 'linear-gradient(135deg, #fbf0cf 0%, #ebd8a3 72%, #c9b27a 100%)',
    tags: ['6-string', 'Scalloped', 'SSS'],
    load: () => import('./guitars/fenderYjm.js').then(m => m.buildFenderYjmWhite()),
    summary: 'Yngwie Malmsteen · USA',
    year: null,
    country: 'USA',
    factory: {
      scaleLengthMm: 647.7,
      fretCount: 21,
      materials: { body: 'Alder', neck: 'Maple', fretboard: 'Maple' },
      bridge: { type: 'tremolo', model: 'Vintage Synchronized Tremolo' },
      pickups: {
        configuration: 'SSS',
        set: pickup('DiMarzio', 'HS-3 / YJM')
      }
    },
    tuning: null,
    modifications: null,
    describe: ({ country, body, neck, fretCount, bridge, pickups }) => [
      ['Origin & Series', `Made in ${country} (Corona) · Yngwie Malmsteen Stratocaster`],
      ['Body & Guard', `${body} · Warm Vintage White · 3-ply W/B/W 11-screw guard`],
      ['Neck & Board', `${fretCount}-fret 3D Scalloped Flamed Honey ${neck} · Narrow 12th dots · Skunk stripe`],
      ['Nut & Headstock', '42mm Solid Brass nut · Large \'70s CBS · Bullet truss · 1 string tree'],
      ['Bridge & Jack', `Chrome 6-saddle ${bridge.model} · Recessed boat jack`],
      ['Pickups', `3× White ${pickupName(pickups.set)} stacked single-coils (black logos)`],
      ['Controls', 'Off-white Volume · 2 Tone (No-Load) · 3-way blade · Vintage F-tuners']
    ]
  },
  {
    id: 'yjm-red',
    name: 'Fender YJM Japan Candy Apple Red',
    manufacturer: 'Fender',
    category: '6-string',
    strings: 6,
    shape: 'strat',
    finish: 'Candy Apple Red',
    swatch: 'linear-gradient(135deg, #800512 0%, #eb2530 32%, #ad0613 56%, #57030a 100%)',
    tags: ['6-string', 'Scalloped', 'SSS'],
    load: () => import('./guitars/fenderYjm.js').then(m => m.buildFenderYjmRed()),
    summary: 'Yngwie Malmsteen · MIJ',
    year: null,
    country: 'Japan',
    factory: {
      scaleLengthMm: 647.7,
      fretCount: 21,
      materials: { body: 'Alder', neck: 'Maple', fretboard: 'Maple' },
      bridge: { type: 'tremolo', model: 'Vintage Synchronized Tremolo' },
      pickups: {
        configuration: 'SSS',
        set: pickup(null, 'stacked single-coils')
      }
    },
    tuning: null,
    modifications: null,
    describe: ({ country, body, neck, fretCount, bridge, pickups }) => [
      ['Origin & Series', `Crafted in ${country} · ST71-YJM Yngwie Malmsteen Signature`],
      ['Body & Guard', `${body} · Deep Metallic Candy Apple Red · 3-ply W/B/W guard`],
      ['Neck & Board', `${fretCount}-fret 3D Scalloped Amber ${neck} · Wide 12th dots · Skunk stripe`],
      ['Nut & Headstock', '42mm Solid Brass nut · Large \'70s CBS · Bullet truss · 1 string tree'],
      ['Bridge & Jack', `Chrome 6-saddle ${bridge.model} · Recessed boat jack`],
      ['Pickups', `3× Aged-Cream blank ${pickups.set.model} (slanted bridge)`],
      ['Controls', 'Aged-cream Volume · 2 Tone · 3-way blade · Vintage F-tuners']
    ]
  },
  {
    id: 'charvel-1989',
    name: 'Charvel MIJ 1989',
    manufacturer: 'Charvel',
    category: '6-string',
    strings: 6,
    shape: 'slim',
    finish: 'Vintage Tangelo Orange',
    swatch: 'linear-gradient(135deg, #ff851b 0%, #e85d00 65%, #993400 100%)',
    tags: ['6-string', 'Scalloped', 'Floyd'],
    load: () => import('./guitars/charvel89.js').then(m => m.buildCharvel1989()),
    summary: 'Super Dinky · MIJ 1989',
    year: 1989,
    country: 'Japan',
    factory: {
      scaleLengthMm: 648,
      fretCount: 24,
      materials: { body: null, neck: 'Maple', fretboard: 'Rosewood' },
      bridge: { type: 'locking-tremolo', model: 'Floyd Rose' },
      pickups: {
        configuration: 'HS',
        neck: pickup('DiMarzio', 'Invader'),
        bridge: pickup('DiMarzio', 'PAF Pro')
      }
    },
    tuning: null,
    modifications: null,
    describe: ({ country, year, neck, fretboard, fretCount, bridge, pickups }) => [
      ['Origin & Era', `Made in ${country} (Chushin Gakki) · ${year}`],
      ['Body & Aging', 'Vintage Tangelo Orange · Natural 35+ yr play-wear relic'],
      ['Neck & Board', `Honey-aged ${neck} · 3D Scalloped ${fretboard} · ${fretCount} frets`],
      ['Headstock', 'Gloss black pointed headstock · Ivory Charvel script · 6 inline chrome tuners'],
      ['Bridge & Nut', `Chrome/Black ${bridge.model} locking tremolo · Black locking nut`],
      ['Pickups', `Slanted White ${pickupName(pickups.neck)} (N) · White ${pickups.bridge.model} (B) in black ring`],
      ['Controls & Back', 'White skirted Volume · 3-way toggle · Stamped chrome Charvel plate']
    ]
  },
  {
    id: 'les-paul-bfg',
    name: 'Gibson Les Paul BFG',
    manufacturer: 'Gibson',
    category: '6-string',
    strings: 6,
    shape: 'single',
    finish: 'Raw Transparent Cherry',
    swatch: 'linear-gradient(135deg, #df7872 0%, #c6363a 52%, #7c1c20 100%)',
    tags: ['6-string', 'P-90 / Zebra', 'Raw Cherry'],
    load: () => import('./guitars/lesPaulBfg.js').then(m => m.buildLesPaulBfg()),
    summary: 'Les Paul BFG · Transparent Cherry',
    year: null,
    productionYears: [2007, 2008],
    country: 'USA',
    factory: {
      scaleLengthMm: 628.65,
      fretCount: 22,
      materials: { body: 'Mahogany', top: 'Flamed Maple', neck: 'Mahogany', fretboard: 'Rosewood' },
      bridge: { type: 'fixed', model: 'Tune-o-Matic' },
      pickups: {
        configuration: 'H/P-90',
        neck: pickup(null, 'P-90'),
        bridge: pickup('Gibson', 'Burstbucker 3')
      }
    },
    tuning: null,
    modifications: null,
    describe: ({ country, productionYears, scaleLengthMm, body, top, neck, fretboard, fretCount, bridge, pickups }) => [
      ['Origin & Era', `Made in ${country} (Nashville) · ${productionYears.join('–')}`],
      ['Top & Finish', `Unsanded rough-milled ${top} · Raw Transparent Cherry`],
      ['Body & Back', `Chambered ${body} · Natural satin dark brown · Unbound rim`],
      ['Neck & Board', `Set-in ${neck} · ${inches(scaleLengthMm)}" scale · Unbound ${fretboard} · ${fretCount} frets (no inlays)`],
      ['Headstock', 'Matte charcoal open-book · Silver Les Paul BFG script · Grover tuners'],
      ['Bridge', `Distressed satin-chrome ${bridge.model} & Stopbar tailpiece`],
      ['Pickups', `Cream Soapbar ${pickups.neck.model} (N) · Open-coil Zebra ${pickups.bridge.model} (B)`],
      ['Controls', '3 turned dark-wood knobs · Upper Rhythm/Treble + lower killswitch toggle']
    ]
  },
  {
    id: 'richardson-cutlass-6',
    name: 'Music Man Richardson Cutlass 6',
    manufacturer: 'Music Man',
    category: '6-string',
    strings: 6,
    shape: 'double',
    finish: 'Majora Purple',
    swatch: 'linear-gradient(135deg, #1b0724 0%, #5b1d5d 36%, #944f72 62%, #3a0d47 85%, #120418 100%)',
    tags: ['6-string', 'Buckeye Burl', 'Gold Trem'],
    load: () => import('./guitars/richardsonCutlass.js').then(m => m.buildRichardsonCutlass()),
    summary: 'Jason Richardson · Majora Purple',
    year: null,
    country: 'USA',
    factory: {
      scaleLengthMm: 648,
      fretCount: 24,
      materials: { body: 'Alder', top: 'Buckeye Burl', neck: 'Maple', fretboard: 'Maple' },
      bridge: { type: 'tremolo', model: 'Custom Music Man floating tremolo' },
      pickups: {
        configuration: 'HH',
        set: pickup('Music Man', 'Custom Ceramic humbuckers')
      }
    },
    tuning: null,
    modifications: null,
    describe: ({ body, top, neck, fretCount, bridge, pickups }) => [
      ['Artist & Model', 'Ernie Ball Music Man Jason Richardson Signature Cutlass 6'],
      ['Top & Finish', `${top} · Gloss Majora Purple · Natural wood binding`],
      ['Body & Back', `Translucent purple ${body.toLowerCase()} · Contoured forearm & belly cut · 5-bolt black Artist Series plate`],
      ['Neck & Board', `Figured roasted ${neck.toLowerCase()} · Oil & wax · 15"R · ${fretCount} stainless frets · 43mm nut`],
      ['Headstock', '4+2 Figured roasted maple · Cutlass logo · Gold Schaller M6-IND locking'],
      ['Bridge', `Gold-plated ${bridge.model} · Push-in gold arm`],
      ['Pickups', `HH ${pickupName(pickups.set)} · White bobbins · Gold poles`],
      ['Controls', 'Active preamp w/ Silent Circuit · Push/push Vol (+20dB) & Tone (coil split) · 3-way toggle']
    ]
  },
  {
    id: 'cordoba-stage',
    name: 'Córdoba Stage · Edge Burst',
    manufacturer: 'Córdoba',
    category: 'nylon',
    strings: 6,
    shape: 'nylon',
    finish: 'Edge Burst',
    swatch: 'radial-gradient(circle at 48% 58%, #d98546 0%, #aa4827 52%, #210b09 100%)',
    tags: ['Nylon', 'Thinline', 'Piezo'],
    load: () => import('./guitars/cordoba.js').then(m => m.buildCordobaStage()),
    summary: 'Córdoba Stage · Thinline Nylon',
    year: null,
    country: null,
    factory: {
      scaleLengthMm: 650,
      fretCount: 22,
      materials: { body: 'Mahogany', top: 'Solid spruce with flame maple veneer', neck: 'Mahogany', fretboard: 'Pau Ferro' },
      bridge: { type: 'tie-block', model: 'Pau Ferro classical tie-block' },
      pickups: {
        configuration: 'piezo + body sensors',
        piezo: pickup('Fishman', 'Stage Piezo'),
        body: pickup('Fishman', 'Body Sensors')
      }
    },
    tuning: null,
    modifications: null,
    describe: ({ body, top, neck, fretboard, fretCount, bridge, pickups }) => [
      ['Model & Style', 'Córdoba Stage · Chambered thinline nylon hybrid'],
      ['Top & Soundholes', `${top} · Edge Burst · 3 arch sound ports`],
      ['Body & Back', `38mm (1.5") chambered ${body} · Set-in heel · 9V box`],
      ['Neck & Board', `Fusion ${neck} · 16"R ${fretboard} · ${fretCount} frets · 48mm bone nut`],
      ['Headstock', 'Slotted Pau Ferro · Pearloid Arches · Gold/Black tuners'],
      ['Bridge', `${bridge.model} · Bone saddle`],
      ['Electronics', `${pickupName(pickups.piezo)} + ${pickups.body.model} · Vol · EQ · Body Blend`]
    ]
  },
  {
    id: 'godin-acs',
    name: 'Godin Multiac ACS Nylon SA',
    manufacturer: 'Godin',
    category: 'nylon',
    strings: 6,
    shape: 'nylon',
    finish: 'Natural Semi-Gloss',
    swatch: 'linear-gradient(135deg, #e5c388 0%, #cf9f61 68%, #64301f 100%)',
    tags: ['Nylon', 'RMC Piezo', '13-Pin Synth'],
    load: () => import('./guitars/godinAcs.js').then(m => m.buildGodinAcs()),
    summary: 'Godin ACS SA · Natural Semi-Gloss',
    year: 2008,
    country: 'Canada',
    assemblyCountry: 'USA',
    factory: {
      scaleLengthMm: 648,
      fretCount: 22,
      materials: { body: 'Silver Leaf Maple', top: 'Cedar', neck: 'Mahogany', fretboard: 'Richlite' },
      bridge: { type: 'tie-block', model: 'Rosewood tie-block' },
      pickups: {
        configuration: 'piezo',
        piezo: pickup('RMC', 'Polydrive')
      }
    },
    tuning: null,
    modifications: null,
    describe: ({ country, assemblyCountry, year, body, top, neck, fretboard, fretCount, bridge, pickups }) => [
      ['Origin & Year', `Hand-crafted in ${country} · Assembled in ${assemblyCountry} · ${year}`],
      ['Top & Finish', `Solid ${top} · Natural Semi-Gloss · Integrated 10-port control rosette`],
      ['Body & Back', `Chambered ${body} · Dark mahogany stain · Belly cut · 4-bolt heel`],
      ['Neck & Board', `${neck} · ${fretboard} · 16"R · ${fretCount} frets · 47.6mm nut · Bass offset dots`],
      ['Headstock', 'Slotted · Godin script · Brass open-gear tuners · White pearloid buttons'],
      ['Bridge', `${bridge.model} · 6 individual ${pickupName(pickups.piezo)} piezo saddles`],
      ['Electronics', 'Custom RMC preamp · 5 sliders (Vol, Synth, 3-band EQ) · 1/4" & 13-pin Synth']
    ]
  }
].map(defineInstrument)

export async function loadInstrument(spec) {
  if (spec.placeholder) {
    const { buildPlaceholder } = await import('./guitars/placeholders.js')
    return buildPlaceholder(spec)
  }
  const { prewarmInstrumentTextures } = await import('./lib/textureForge.js')
  await prewarmInstrumentTextures(spec.id)
  if (spec.load) return spec.load()
  if (spec.customBuilder) return spec.customBuilder(spec)
  throw new Error(`No builder registered for instrument "${spec.id}"`)
}
