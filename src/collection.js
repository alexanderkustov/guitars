// Unified catalog manifest for all instruments in display order.
// Each guitar module is code-split and loaded lazily on first use.

export const instruments = [
  {
    id: 'ict700',
    name: 'Ibanez Iceman ICT700',
    brand: 'Ibanez',
    category: '6-string',
    strings: 6,
    shape: 'iceman',
    swatch: 'linear-gradient(135deg, #f8f9fb 0%, #e4e6eb 72%, #181a1f 100%)',
    tags: ['6-string', 'C standard', 'Fixed'],
    load: () => import('./guitars/iceman.js').then(m => m.buildIceman()),
    summary: 'C standard · Setup & Specs',
    details: [
      ['Tuning · low to high', 'C · F · B♭ · E♭ · G · C'],
      ['String gauge · example', '.012–.060'],
      ['Neck pickup · stock', 'DiMarzio D Activator Neck'],
      ['Bridge pickup', 'DiMarzio X2N'],
      ['Body & Neck', 'Mahogany wings · 5-pc Maple/Walnut neck-through'],
      ['Fretboard', 'Bound Rosewood · 24 jumbo frets · Sharktooth inlays'],
      ['Bridge & Hardware', 'Gibraltar Custom fixed · Cosmo Black · Reverse head']
    ]
  },
  {
    id: 'pgm301',
    name: 'Ibanez PGM301',
    brand: 'Ibanez',
    category: '6-string',
    strings: 6,
    shape: 'rg',
    swatch: 'linear-gradient(135deg, #fafbf8 0%, #e7e9e4 76%, #22242a 100%)',
    tags: ['6-string', 'Hardtail', 'HSH'],
    load: () => import('./guitars/ibanez.js').then(m => m.buildPGM301()),
    summary: 'Paul Gilbert · PGM301 MIJ',
    details: [
      ['Origin & Era', 'Made in Japan (FujiGen) · 2003–2008'],
      ['Body', 'Ibanez RG Basswood · Gloss White · Painted f-holes'],
      ['Neck & Back', '5-pc Maple/Walnut · AANJ 4-bolt · String-through'],
      ['Fretboard', 'Maple · 430mmR · 24 jumbo frets · Black dots'],
      ['Headstock', 'Reverse matching White · Gotoh SG381 Cosmo Black'],
      ['Bridge', 'Gotoh GTC101 fixed hardtail · Cosmo Black'],
      ['Pickups', 'DiMarzio PAF Pro (N/B) · JEM Single (M) · White'],
      ['Controls', '1 Black Top-Hat Volume · 5-way blade (no tone)']
    ]
  },
  {
    id: 'lhm1',
    name: 'Ibanez LHM1',
    brand: 'Ibanez',
    category: '6-string',
    strings: 6,
    shape: 'rg',
    swatch: 'linear-gradient(160deg, #27c258 0%, #117a32 52%, #0a2915 100%)',
    tags: ['6-string', 'Hardtail', 'Fluence'],
    load: () => import('./guitars/lhm1.js').then(m => m.buildLHM1()),
    summary: 'Luke Hoskin · LHM1',
    details: [
      ['Artist & Line', 'Luke Hoskin (Protest the Hero) · Premium (2019)'],
      ['Top & Finish', '4mm Flamed Maple · Transparent Green Gradation'],
      ['Back & Contours', 'Natural Satin Nyatoh · Belly cut · AANJ 4-bolt'],
      ['Neck & Board', '3-pc Maple Wizard · Streaky Ebony · Gold offset dots'],
      ['Headstock', 'Matching reverse-fade · Gotoh SG381 MG-T locking'],
      ['Bridge', 'Gibraltar Standard II fixed · Gold string-through'],
      ['Pickups', 'Fishman Fluence Modern Alnico (N) / Ceramic (B) · Brushed Gold'],
      ['Controls & Back', '1 Volume (push/pull voicing) · 3-way blade · 9V box · Signed plate']
    ]
  },
  {
    id: 'rg550',
    name: 'Ibanez RG550 Genesis',
    brand: 'Ibanez',
    category: '6-string',
    strings: 6,
    shape: 'rg',
    swatch: 'linear-gradient(135deg, #f5eb16 0%, #e4d600 72%, #17181c 100%)',
    tags: ['6-string', 'Edge trem', 'HSH'],
    load: () => import('./guitars/ibanez.js').then(m => m.buildRG550Genesis()),
    summary: 'Genesis · Desert Sun Yellow',
    details: [
      ['Origin & Era', 'Made in Japan (FujiGen) · 1987 reissue'],
      ['Body', 'Ibanez RG Basswood · Desert Sun Yellow · 3-ply guard'],
      ['Neck & Back', '5-pc Maple/Walnut Super Wizard · 1987 Tilt-Joint plate'],
      ['Fretboard', 'Maple · 430mmR · 24 jumbo frets · Black dots'],
      ['Headstock', 'Matching DY · Retro RG Series logo · Black Gotoh'],
      ['Bridge', 'Original Ibanez Edge locking tremolo · Top-Lok III'],
      ['Pickups', 'Ibanez V7 (N) · S1 (M) · V8 (B) · Black'],
      ['Controls', 'Master Volume · Master Tone · 5-way blade']
    ]
  },
  {
    id: 's1xxv',
    name: 'Ibanez S1XXV',
    brand: 'Ibanez',
    category: '6-string',
    strings: 6,
    shape: 'slim',
    swatch: 'linear-gradient(135deg, #dcff14 0%, #a9df00 72%, #3a4f00 100%)',
    tags: ['6-string', 'ZR trem', 'Holy Divers'],
    load: () => import('./guitars/ibanez.js').then(m => m.buildS1XXV()),
    summary: 'S1XXV · S Series 25th Anniversary',
    details: [
      ['Edition & Year', 'Ibanez S1XXV (2012) · S-Series 25th Anniversary'],
      ['Body', 'Double-arched mahogany · Fluorescent Green (FGR)'],
      ['Neck & Back', '3-pc Maple Wizard III · AANJ · 25th Anniv. ZPS2 plate'],
      ['Fretboard', 'Rosewood · 400mmR · 24 frets · Yellow dots'],
      ['Headstock', 'Matching FGR Ibanez · Cosmo Black tuners'],
      ['Bridge', 'ZR double-locking tremolo · ZPS2 rear thumbwheel'],
      ['Pickups', 'Bare Knuckle Holy Divers · Neon yellow spiderweb · Black middle single-coil'],
      ['Strings & Controls', 'Steel strings · Vol · Tone · 5-way blade · Recessed front jack']
    ]
  },
  {
    id: 'yjm-white',
    name: 'Fender YJM USA Vintage White',
    brand: 'Fender',
    category: '6-string',
    strings: 6,
    shape: 'strat',
    swatch: 'linear-gradient(135deg, #fbf0cf 0%, #ebd8a3 72%, #c9b27a 100%)',
    tags: ['6-string', 'Scalloped', 'SSS'],
    load: () => import('./guitars/fenderYjm.js').then(m => m.buildFenderYjmWhite()),
    summary: 'Yngwie Malmsteen · USA',
    details: [
      ['Origin & Series', 'Made in USA (Corona) · Yngwie Malmsteen Stratocaster'],
      ['Body & Guard', 'Alder · Warm Vintage White · 3-ply W/B/W 11-screw guard'],
      ['Neck & Board', '21-fret 3D Scalloped Flamed Honey Maple · Narrow 12th dots · Skunk stripe'],
      ['Nut & Headstock', '42mm Solid Brass nut · Large \'70s CBS · Bullet truss · 1 string tree'],
      ['Bridge & Jack', 'Chrome 6-saddle Vintage Synchronized Tremolo · Recessed boat jack'],
      ['Pickups', '3× White DiMarzio HS-3 / YJM stacked single-coils (black logos)'],
      ['Controls', 'Off-white Volume · 2 Tone (No-Load) · 3-way blade · Vintage F-tuners']
    ]
  },
  {
    id: 'yjm-red',
    name: 'Fender YJM Japan Candy Apple Red',
    brand: 'Fender',
    category: '6-string',
    strings: 6,
    shape: 'strat',
    swatch: 'linear-gradient(135deg, #de1529 0%, #9c0716 62%, #55030b 100%)',
    tags: ['6-string', 'Scalloped', 'SSS'],
    load: () => import('./guitars/fenderYjm.js').then(m => m.buildFenderYjmRed()),
    summary: 'Yngwie Malmsteen · MIJ',
    details: [
      ['Origin & Series', 'Crafted in Japan · ST71-YJM Yngwie Malmsteen Signature'],
      ['Body & Guard', 'Alder · Deep Metallic Candy Apple Red · 3-ply W/B/W guard'],
      ['Neck & Board', '21-fret 3D Scalloped Amber Maple · Wide 12th dots · Skunk stripe'],
      ['Nut & Headstock', '42mm Solid Brass nut · Large \'70s CBS · Bullet truss · 1 string tree'],
      ['Bridge & Jack', 'Chrome 6-saddle Vintage Synchronized Tremolo · Recessed boat jack'],
      ['Pickups', '3× Aged-Cream blank stacked single-coils (slanted bridge)'],
      ['Controls', 'Aged-cream Volume · 2 Tone · 3-way blade · Vintage F-tuners']
    ]
  },
  {
    id: 'charvel-1989',
    name: 'Charvel MIJ 1989',
    brand: 'Charvel',
    category: '6-string',
    strings: 6,
    shape: 'slim',
    swatch: 'linear-gradient(135deg, #ff851b 0%, #e85d00 65%, #993400 100%)',
    tags: ['6-string', 'Scalloped', 'Floyd'],
    load: () => import('./guitars/charvel89.js').then(m => m.buildCharvel1989()),
    summary: 'Super Dinky · MIJ 1989',
    details: [
      ['Origin & Era', 'Made in Japan (Chushin Gakki) · 1989'],
      ['Body & Aging', 'Vintage Tangelo Orange · Natural 35+ yr play-wear relic'],
      ['Neck & Board', 'Honey-aged Maple · 3D Scalloped Rosewood · 24 frets'],
      ['Headstock', 'Gloss Black pointy · White "Toothpaste" Charvel logo · Chrome'],
      ['Bridge & Nut', 'Chrome/Black Floyd Rose locking tremolo · Black locking nut'],
      ['Pickups', 'Slanted White DiMarzio Invader (N) · White PAF Pro (B) in black ring'],
      ['Controls & Back', 'White skirted Volume · 3-way toggle · Stamped chrome Charvel plate']
    ]
  },
  {
    id: 'les-paul-bfg',
    name: 'Gibson Les Paul BFG',
    brand: 'Gibson',
    category: '6-string',
    strings: 6,
    shape: 'single',
    swatch: 'linear-gradient(135deg, #df7872 0%, #c6363a 52%, #7c1c20 100%)',
    tags: ['6-string', 'P-90 / Zebra', 'Raw Cherry'],
    load: () => import('./guitars/lesPaulBfg.js').then(m => m.buildLesPaulBfg()),
    summary: 'Les Paul BFG · Transparent Cherry',
    details: [
      ['Origin & Era', 'Made in USA (Nashville) · 2007–2008'],
      ['Top & Finish', 'Unsanded rough-milled Flamed Maple · Raw Transparent Cherry'],
      ['Body & Back', 'Chambered Mahogany · Natural satin dark brown · Unbound rim'],
      ['Neck & Board', 'Set-in Mahogany · 24.75" scale · Unbound Rosewood · 22 frets (no inlays)'],
      ['Headstock', 'Matte charcoal open-book · Silver Les Paul BFG script · Grover tuners'],
      ['Bridge', 'Distressed satin-chrome Tune-o-Matic & Stopbar tailpiece'],
      ['Pickups', 'Cream Soapbar P-90 (N) · Open-coil Zebra Burstbucker 3 (B)'],
      ['Controls', '3 turned dark-wood knobs · Upper Rhythm/Treble + lower killswitch toggle']
    ]
  },
  {
    id: 'richardson-cutlass-6',
    name: 'Music Man Richardson Cutlass 6',
    brand: 'Music Man',
    category: '6-string',
    strings: 6,
    shape: 'double',
    swatch: 'linear-gradient(135deg, #4b1575 0%, #9b5292 48%, #7a3e3c 76%, #240c36 100%)',
    tags: ['6-string', 'Buckeye Burl', 'Gold Trem'],
    load: () => import('./guitars/richardsonCutlass.js').then(m => m.buildRichardsonCutlass()),
    summary: 'Jason Richardson · Majora Purple',
    details: [
      ['Artist & Model', 'Ernie Ball Music Man Jason Richardson Signature Cutlass 6'],
      ['Top & Finish', 'Buckeye Burl · Gloss Majora Purple · Natural blonde edge'],
      ['Body & Back', 'Alder · Sculpted lower horn & belly cut · 5-bolt contoured heel'],
      ['Neck & Board', 'Roasted Figured Flamed Maple · 15"R · 24 stainless frets · White dots'],
      ['Headstock', '4+2 Roasted Flamed Maple · Cutlass crest · Gold Schaller locking'],
      ['Bridge', 'Polished Gold Music Man Modern floating tremolo · Push-in gold arm'],
      ['Pickups', 'Custom Music Man 6-string humbuckers · White bobbins · Gold poles'],
      ['Controls', 'Gold 3-way toggle · Knurled Gold Vol (20dB boost) & Tone (coil tap)']
    ]
  },
  {
    id: 'rg752m',
    name: 'Ibanez RG752M-DY Prestige',
    brand: 'Ibanez',
    category: '7-string',
    strings: 7,
    shape: 'rg',
    swatch: 'linear-gradient(135deg, #faf014 0%, #e8d300 70%, #8f7e00 100%)',
    tags: ['7-string', 'Lo-Pro Edge 7', 'Desert Yellow'],
    load: () => import('./guitars/ibanez.js').then(m => m.buildRG752M()),
    summary: 'Prestige 7-String · Desert Yellow',
    details: [
      ['Origin & Line', 'Made in Japan (FujiGen) · Prestige (2019–2020)'],
      ['Body & Finish', 'Ibanez RG Basswood · Gloss Desert Yellow (DY)'],
      ['Neck & Scale', '5-pc Maple/Wenge Wizard-7 Prestige · 25.5" (648mm) · AANJ 4-bolt'],
      ['Fretboard & Nut', 'Maple · 430mmR · 24 jumbo frets (Prestige edge) · 48mm Top-Lok III'],
      ['Headstock', 'Matching DY 7-in-line Prestige · Gotoh SG381 Cosmo Black · Team J. Craft'],
      ['Bridge', 'Cosmo Black Lo-Pro Edge 7 double-locking tremolo'],
      ['Pickups', 'Direct-mount DiMarzio PAF 7 (N/B) · Passive/Ceramic · Black'],
      ['Controls', 'Master Volume · Master Tone (Gotoh VK1-19 domes) · 5-way blade']
    ]
  },
  {
    id: 'rc7x',
    name: 'Rusty Cooley RC7X · Lazer',
    brand: 'Dean',
    category: '7-string',
    strings: 7,
    shape: 'blade',
    swatch: 'linear-gradient(135deg, #98a2b2 0%, #525968 50%, #1d2028 100%)',
    tags: ['7-string', 'Floyd 7', 'EMG 707'],
    load: () => import('./guitars/rc7x.js').then(m => m.buildRC7X()),
    summary: 'Dean Custom Run · RC7X Lazer',
    details: [
      ['Edition', 'Dean Custom Run (DCR) RC7X Lazer · ~150 made'],
      ['Top & Finish', 'Biomechanical Xenocide laser-etched silver top · Black back'],
      ['Neck & Board', 'Cooley Spec slim Maple · Maple board · Black eclipse inlays'],
      ['Headstock', '7-in-line matching laser-etched Dean · Grover tuners'],
      ['Bridge & Nut', 'Recessed Original Floyd Rose 7-string · 48mm locking nut'],
      ['Pickups', 'Slanted EMG 707 (N) · Straight EMG 707 (B) · Active 9V'],
      ['Controls', '1 Black Dome Volume · Angled 3-way blade switch']
    ]
  },
  {
    id: 'kiesel-zeus',
    name: 'Kiesel Zeus 2 Yellow',
    brand: 'Kiesel',
    category: '7-string',
    strings: 7,
    shape: 'headless',
    swatch: 'linear-gradient(135deg, #ffd41f 0%, #ebb400 68%, #8f6a00 100%)',
    tags: ['7-string', 'Headless', 'Multiscale'],
    load: () => import('./guitars/kiesel.js').then(m => m.buildKieselZeus()),
    summary: 'Headless · 7-string Multiscale',
    details: [
      ['Origin & Model', 'Made in USA (Escondido, CA) · Kiesel Zeus ZM7'],
      ['Scale & Frets', '26.5"–25.5" fanned multiscale · 24 stainless frets'],
      ['Body & Slant', 'Sculpted compact single-cut · Wide bass arm bevel & tuner scoop'],
      ['Finish & Logo', 'Gloss Golden-Canary Yellow · Vertical black KIESEL body logo'],
      ['Neck & Board', 'Tung-oil Maple · Jet-black Ebony · Staggered offset pearloid dots'],
      ['Bridge', 'Slanted Kiesel / Hipshot 7-string headless multiscale bridge'],
      ['Pickups', 'Slanted direct-mount Fishman Fluence Modern 7 (N/B) · Black'],
      ['Controls & Back', 'Volume · Tone (push/pull) · Slanted 5-way blade · 5-bolt heel · 9V']
    ]
  },
  {
    id: 'jp7',
    name: 'Music Man JP7 · Mystic Dream',
    brand: 'Music Man',
    category: '7-string',
    strings: 7,
    shape: 'jp',
    swatch: 'linear-gradient(135deg, #00b5b0 0%, #1f4d7a 42%, #6d35ad 78%, #984cd4 100%)',
    tags: ['7-string', 'Piezo', 'Mystic Dream'],
    load: () => import('./guitars/jp7.js').then(m => m.buildJP7()),
    summary: 'John Petrucci · JP7 Piezo',
    details: [
      ['Body', 'Basswood · Sculpted arm scoop · Mystic Dream gloss'],
      ['Neck', 'Oil-finished maple · 5-bolt heel · 25.5″ scale'],
      ['Fingerboard', 'Rosewood · 15″ radius · 24 frets · JP shield inlays'],
      ['Headstock', 'Matching Mystic Dream · 5+2 Schaller locking tuners'],
      ['Bridge', 'Music Man floating tremolo · 7 piezo saddles'],
      ['Pickups', 'DiMarzio LiquiFire 7 (neck) · Crunch Lab 7 (bridge)'],
      ['Controls', 'Magnetic volume & tone · Piezo volume · Two 3-way toggles'],
      ['Piezo preamp', '9V · Bass, treble & mix trims · Stereo and mono outputs']
    ]
  },
  {
    id: 'cordoba-stage',
    name: 'Córdoba Stage · Wine Burst',
    brand: 'Córdoba',
    category: 'nylon',
    strings: 6,
    shape: 'nylon',
    swatch: 'radial-gradient(circle at 48% 58%, #9e2f36 0%, #5d1322 52%, #19050b 100%)',
    tags: ['Nylon', 'Thinline', 'Piezo'],
    load: () => import('./guitars/cordoba.js').then(m => m.buildCordobaStage()),
    summary: 'Córdoba Stage · Thinline Nylon',
    details: [
      ['Model & Style', 'Córdoba Stage · Chambered thinline nylon hybrid'],
      ['Top & Soundholes', 'Spruce + Flamed Maple Garnet Burst · 3 arch sound ports'],
      ['Body & Back', '40mm (1.5") chambered Mahogany · Set-in heel · 9V box'],
      ['Neck & Board', 'Fusion Mahogany · 16"R Pau Ferro · 22 frets · 48mm bone nut'],
      ['Headstock', 'Slotted Pau Ferro · Pearloid Arches · Gold/Black tuners'],
      ['Bridge', 'Pau Ferro classical tie-block · Mosaic strip · Bone saddle'],
      ['Electronics', 'Fishman Stage Piezo + Body Sensors · Vol · EQ · Body Blend']
    ]
  },
  {
    id: 'godin-acs',
    name: 'Godin Multiac ACS Nylon SA',
    brand: 'Godin',
    category: 'nylon',
    strings: 6,
    shape: 'nylon',
    swatch: 'linear-gradient(135deg, #e5c388 0%, #cf9f61 68%, #64301f 100%)',
    tags: ['Nylon', 'RMC Piezo', '13-Pin Synth'],
    load: () => import('./guitars/godinAcs.js').then(m => m.buildGodinAcs()),
    summary: 'Godin ACS SA · Natural Semi-Gloss',
    details: [
      ['Origin & Serial', 'Hand-crafted in Canada · Assembled in USA · 2008 (#08073226)'],
      ['Top & Finish', 'Solid Cedar · Natural Semi-Gloss · Integrated 10-port control rosette'],
      ['Body & Back', 'Chambered Silver Leaf Maple · Dark mahogany stain · Belly cut · 4-bolt heel'],
      ['Neck & Board', 'Mahogany · Richlite · 16"R · 22 frets · 47.6mm nut · Bass offset dots'],
      ['Headstock', 'Slotted · Godin script · Brass open-gear tuners · White pearloid buttons'],
      ['Bridge', 'Rosewood tie-block · 6 individual RMC Polydrive piezo saddles'],
      ['Electronics', 'Custom RMC preamp · 5 sliders (Vol, Synth, 3-band EQ) · 1/4" & 13-pin Synth']
    ]
  }
]

export async function loadInstrument(spec) {
  if (spec.placeholder) {
    const { buildPlaceholder } = await import('./guitars/placeholders.js')
    return buildPlaceholder(spec)
  }
  if (spec.load) return spec.load()
  if (spec.customBuilder) return spec.customBuilder(spec)
  throw new Error(`No builder registered for instrument "${spec.id}"`)
}
