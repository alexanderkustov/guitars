import { buildPlaceholder } from './placeholders.js'
import { buildJP7 } from './jp7.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { buildLHM1 } from './lhm1.js'
import { buildRG752M, buildPGM301, buildRG550Genesis, buildS1XXV } from './ibanez.js'
import { buildRC7X } from './rc7x.js'
import { buildCordobaStage } from './cordoba.js'
import { buildCharvel1989 } from './charvel89.js'
import { buildKieselZeus } from './kiesel.js'
import { buildFenderYjmRed, buildFenderYjmWhite } from './fenderYjm.js'
import { buildGodinAcs } from './godinAcs.js'
import { buildLesPaulBfg } from './lesPaulBfg.js'
import { buildRichardsonCutlass } from './richardsonCutlass.js'
import {
  heightCanvasToNormalTexture,
  getLacquerMicroMaps,
  getKnurledMetalNormalMap,
  createLacquerMaterial,
  createMetalMaterial,
  createPlasticMaterial,
  createWoodMaterial,
  createContactShadow,
  mulberry32
} from './materials.js'

export const instruments = [
  {
    id: 'pgm301',
    name: 'Ibanez PGM301',
    brand: 'Ibanez',
    category: '6-string',
    shape: 'rg',
    swatch: 'linear-gradient(135deg, #fafbf8 0%, #e7e9e4 76%, #22242a 100%)',
    tags: ['6-string', 'Hardtail', 'HSH'],
    body: 'rg',
    customBuilder: buildPGM301,
    color: 0xf4f5f2,
    strings: 6,
    reverse: true,
    holes: true,
    coils: 'HSH',
    bridge: 'hardtail',
    hardware: 'cosmo',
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
    shape: 'rg',
    swatch: 'linear-gradient(160deg, #27c258 0%, #117a32 52%, #0a2915 100%)',
    tags: ['6-string', 'Hardtail', 'Fluence'],
    body: 'rg',
    customBuilder: buildLHM1,
    color: 0x118430,
    strings: 6,
    finish: 'green',
    gold: true,
    dark: true,
    coils: 'CC',
    pickupStyle: 'fluence',
    bridge: 'hardtail',
    knobs: 1,
    switchType: 'blade',
    inlayColor: 'gold',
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
    shape: 'rg',
    swatch: 'linear-gradient(135deg, #f5eb16 0%, #e4d600 72%, #17181c 100%)',
    tags: ['6-string', 'Edge trem', 'HSH'],
    body: 'rg',
    customBuilder: buildRG550Genesis,
    color: 0xece200,
    strings: 6,
    guard: true,
    coils: 'HSH',
    bridge: 'floyd',
    hardware: 'black',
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
    shape: 'slim',
    swatch: 'linear-gradient(135deg, #dcff14 0%, #a9df00 72%, #3a4f00 100%)',
    tags: ['6-string', 'ZR trem', 'Holy Divers'],
    customBuilder: buildS1XXV,
    color: 0xd6ef00,
    strings: 6,
    body: 'slim',
    dark: true,
    coils: 'HSH',
    bridge: 'floyd',
    hardware: 'cosmo',
    inlayColor: 'yellow',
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
    shape: 'strat',
    swatch: 'linear-gradient(135deg, #fbf0cf 0%, #ebd8a3 72%, #c9b27a 100%)',
    tags: ['6-string', 'Scalloped', 'SSS'],
    customBuilder: buildFenderYjmWhite,
    color: 0xf1e1b2,
    strings: 6,
    body: 'classic',
    coils: 'SSS',
    bridge: 'trem',
    nutType: 'brass',
    scalloped: true,
    bullet: true,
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
    shape: 'strat',
    swatch: 'linear-gradient(135deg, #de1529 0%, #9c0716 62%, #55030b 100%)',
    tags: ['6-string', 'Scalloped', 'SSS'],
    customBuilder: buildFenderYjmRed,
    color: 0xb8081a,
    strings: 6,
    metallic: 0.42,
    body: 'classic',
    coils: 'SSS',
    bridge: 'trem',
    nutType: 'brass',
    scalloped: true,
    bullet: true,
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
    shape: 'slim',
    swatch: 'linear-gradient(135deg, #ff851b 0%, #e85d00 65%, #993400 100%)',
    tags: ['6-string', 'Scalloped', 'Floyd'],
    customBuilder: buildCharvel1989,
    color: 0xf86a00,
    strings: 6,
    body: 'slim',
    dark: true,
    coils: 'SH',
    slantNeck: true,
    bridge: 'floyd',
    hardware: 'chrome',
    knobs: 1,
    switchType: 'toggle',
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
    shape: 'single',
    swatch: 'linear-gradient(135deg, #df7872 0%, #c6363a 52%, #7c1c20 100%)',
    tags: ['6-string', 'P-90 / Zebra', 'Raw Cherry'],
    customBuilder: buildLesPaulBfg,
    color: 0xc6363a,
    strings: 6,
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
    shape: 'double',
    swatch: 'linear-gradient(135deg, #4b1575 0%, #9b5292 48%, #7a3e3c 76%, #240c36 100%)',
    tags: ['6-string', 'Buckeye Burl', 'Gold Trem'],
    customBuilder: buildRichardsonCutlass,
    color: 0x692da4,
    strings: 6,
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
    shape: 'rg',
    swatch: 'linear-gradient(135deg, #faf014 0%, #e8d300 70%, #8f7e00 100%)',
    tags: ['7-string', 'Lo-Pro Edge 7', 'Desert Yellow'],
    body: 'rg',
    customBuilder: buildRG752M,
    color: 0xf0df00,
    strings: 7,
    bridge: 'floyd',
    coils: 'HH',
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
    shape: 'blade',
    swatch: 'linear-gradient(135deg, #98a2b2 0%, #525968 50%, #1d2028 100%)',
    tags: ['7-string', 'Floyd 7', 'EMG 707'],
    customBuilder: buildRC7X,
    color: 0x5c6270,
    finish: 'etched',
    body: 'blade',
    strings: 7,
    coils: 'CC',
    bridge: 'floyd',
    hardware: 'black',
    knobs: 1,
    switchType: 'blade',
    summary: 'Dean Custom Run · RC7X Lazer',
    details: [
      ['Edition', 'Dean Custom Run (DCR) RC7X Lazer · ~150 made'],
      ['Top & Finish', 'Biomechanical Xenocide laser-etched silver top · Black back'],
      ['Neck & Board', 'Cooley Spec slim Maple · Maple board · Black eclipse inlays'],
      ['Headstock', '7-in-line carved black laser-etched Dean · Grover tuners'],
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
    shape: 'headless',
    swatch: 'linear-gradient(135deg, #ffd41f 0%, #ebb400 68%, #8f6a00 100%)',
    tags: ['7-string', 'Headless', 'Multiscale'],
    customBuilder: buildKieselZeus,
    color: 0xf0be02,
    body: 'compact',
    strings: 7,
    dark: true,
    coils: 'CC',
    pickupStyle: 'fluence',
    bridge: 'headless',
    hardware: 'black',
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
    shape: 'jp',
    swatch: 'linear-gradient(135deg, #00b5b0 0%, #1f4d7a 42%, #6d35ad 78%, #984cd4 100%)',
    tags: ['7-string', 'Piezo', 'Mystic Dream'],
    customBuilder: buildJP7,
    color: 0x5c319c,
    strings: 7,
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
    shape: 'nylon',
    swatch: 'radial-gradient(circle at 48% 58%, #9e2f36 0%, #5d1322 52%, #19050b 100%)',
    tags: ['Nylon', 'Thinline', 'Piezo'],
    customBuilder: buildCordobaStage,
    color: 0x5d1322,
    strings: 6,
    finish: 'wine',
    body: 'nylon',
    dark: true,
    coils: '',
    bridge: 'nylon',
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
    shape: 'nylon',
    swatch: 'linear-gradient(135deg, #e5c388 0%, #cf9f61 68%, #64301f 100%)',
    tags: ['Nylon', 'RMC Piezo', '13-Pin Synth'],
    customBuilder: buildGodinAcs,
    color: 0xd9b177,
    strings: 6,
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

// Millimetres relative to the end of the fretboard.
const outlines = {
  rg: [
    [-28, 88], [27, 50], [28, 40], [35.5, 25.5], [46.5, 15], [55, 11.5], [66, 11.5],
    [83, 18.5], [92, 25], [100, 35], [109.5, 54], [113.2, 71], [114.2, 100], [118.2, 99],
    [125.5, 90], [133.8, 66.5], [134.3, 52.5], [131.7, 33.5], [123.7, 8], [109, -25.5],
    [106.3, -38], [106.3, -53.5], [110.5, -67.5], [134, -115.5], [147.5, -156.5],
    [152, -182], [152, -200], [146, -228], [136.5, -245.5], [124, -259], [114, -266.5],
    [98, -274], [80.5, -278.5], [47.5, -282.5], [0, -283.5], [-23.5, -283.5],
    [-57, -280.5], [-78.5, -275.5], [-103, -265], [-122.5, -250.5], [-139.5, -230.5],
    [-150, -211.5], [-154, -193.5], [-154, -171.5], [-149, -146.5], [-118.5, -68],
    [-110, -35], [-110, -19], [-112.5, -2], [-130, 59], [-135, 89], [-133.8, 116],
    [-129.5, 133], [-122.5, 147.5], [-110.5, 161.5], [-99.5, 161], [-100, 124],
    [-94.5, 95], [-88.5, 81.5], [-82.5, 72], [-70, 60.5], [-56.5, 56.5], [-43.5, 62], [-34, 76]
  ],
  classic: [[-26, 83], [27, 64], [49, 39], [94, 50], [116, 108], [139, 99], [145, 57], [117, -48], [164, -181], [146, -257], [59, -303], [-70, -313], [-145, -282], [-160, -222], [-111, -48], [-149, 91], [-138, 145], [-111, 154], [-90, 100], [-55, 79]],
  blade: [[-28, 53], [28, 38], [47, -3], [87, 1], [123, 48], [135, 95], [143, 52], [114, -65], [169, -227], [135, -288], [-10, -307], [-139, -283], [-165, -220], [-103, -64], [-149, 86], [-127, 148], [-105, 79], [-67, 46]],
  compact: [[-34, 88], [32, 54], [44, 18], [78, 14], [124, 44], [104, -52], [139, -155], [126, -210], [82, -234], [52, -234], [42, -214], [-42, -214], [-52, -234], [-98, -230], [-132, -196], [-140, -126], [-108, -24], [-132, 74], [-96, 126], [-58, 110]],
  offset: [[-30, 78], [30, 43], [62, 8], [99, 27], [124, 76], [109, -40], [148, -193], [120, -275], [0, -300], [-122, -284], [-160, -214], [-102, -12], [-127, 133], [-110, 187], [-96, 123], [-65, 80]],
  nylon: [[-38, 147], [25, 137], [55, 98], [130, 98], [116, 0], [174, -147], [139, -236], [0, -275], [-145, -244], [-176, -171], [-107, -10], [-132, 100]],
  slim: [[-30, 60], [28, 42], [57, 13], [96, 40], [118, 106], [140, 87], [108, -42], [148, -194], [112, -270], [0, -306], [-123, -279], [-154, -211], [-104, -36], [-137, 105], [-109, 148], [-95, 88], [-65, 57]]
}

const ibanezHeadOutline = [
  [-21.5, 0], [-25, 16], [-38, 38], [-8, 165], [16, 174],
  [34, 186], [37, 180], [33.5, 114], [39.5, 48], [25, 24], [21.5, 0]
]

// Shared cached PBR materials from materials.js
const sharedMats = {}
function mats() {
  if (sharedMats.ready) return sharedMats
  const knurlNorm = getKnurledMetalNormalMap()

  sharedMats.chrome = createMetalMaterial('chrome')
  sharedMats.cosmo = createMetalMaterial('cosmo')
  sharedMats.blackMetal = createMetalMaterial('black')
  sharedMats.gold = createMetalMaterial('gold')
  sharedMats.knurledBlack = sharedMats.blackMetal.clone()
  sharedMats.knurledBlack.normalMap = knurlNorm
  sharedMats.knurledBlack.normalScale = new T.Vector2(0.75, 0.75)
  sharedMats.knurledChrome = sharedMats.chrome.clone()
  sharedMats.knurledChrome.normalMap = knurlNorm
  sharedMats.knurledChrome.normalScale = new T.Vector2(0.75, 0.75)
  sharedMats.knurledCosmo = sharedMats.cosmo.clone()
  sharedMats.knurledCosmo.normalMap = knurlNorm
  sharedMats.knurledCosmo.normalScale = new T.Vector2(0.75, 0.75)

  sharedMats.blackPlastic = createPlasticMaterial(0x141519, true)
  sharedMats.glossBlackGuard = createPlasticMaterial(0x111216, false)
  sharedMats.whiteGuard = createPlasticMaterial(0xf3f2ec, false)
  sharedMats.ivoryPlastic = createPlasticMaterial(0xf7e7c0, false)
  sharedMats.bobbinDark = createPlasticMaterial(0x191a20, true)
  sharedMats.neonLimePlastic = createPlasticMaterial(0xc0e400, false)
  sharedMats.darkCavity = new T.MeshStandardMaterial({ color: 0x07080a, roughness: 0.85 })

  sharedMats.mapleNeck = createWoodMaterial('maple', true)
  sharedMats.vintageMaple = createWoodMaterial('vintageMaple', false)
  sharedMats.rosewood = createWoodMaterial('rosewood', true)
  sharedMats.ebony = createWoodMaterial('ebony', true)
  sharedMats.walnut = createWoodMaterial('walnut', true)
  sharedMats.nylonTreble = new T.MeshPhysicalMaterial({ color: 0xf0ede2, roughness: 0.25, clearcoat: 0.6 })
  sharedMats.woundString = new T.MeshStandardMaterial({ color: 0xc8ced7, metalness: 0.92, roughness: 0.30 })
  sharedMats.plainString = new T.MeshStandardMaterial({ color: 0xedf2f8, metalness: 0.98, roughness: 0.14 })

  // Brushed matte-black Fishman Fluence Modern cover with etched S-wave normal map (for Kiesel Zeus!)
  const fCanvas = document.createElement('canvas')
  fCanvas.width = 512; fCanvas.height = 256
  const fCtx = fCanvas.getContext('2d')
  const fhCanvas = document.createElement('canvas')
  fhCanvas.width = 512; fhCanvas.height = 256
  const fhCtx = fhCanvas.getContext('2d')
  const rand = mulberry32(4141)
  fCtx.fillStyle = '#1b1c22'
  fCtx.fillRect(0, 0, 512, 256)
  fhCtx.fillStyle = '#808080'
  fhCtx.fillRect(0, 0, 512, 256)
  for (let y = 0; y < 256; y++) {
    const v = 24 + Math.round(rand() * 10)
    fCtx.fillStyle = `rgb(${v},${v},${v + 4})`
    fCtx.fillRect(0, y, 512, 1)
    const hv = 120 + Math.round(rand() * 16)
    fhCtx.fillStyle = `rgb(${hv},${hv},${hv})`
    fhCtx.fillRect(0, y, 512, 1)
  }
  const traceWave = c => {
    c.beginPath()
    c.moveTo(22, 172)
    c.lineTo(164, 172)
    c.bezierCurveTo(234, 172, 278, 84, 348, 84)
    c.lineTo(490, 84)
  }
  traceWave(fCtx)
  fCtx.strokeStyle = 'rgba(130, 136, 150, 0.55)'
  fCtx.lineWidth = 6
  fCtx.stroke()
  traceWave(fhCtx)
  fhCtx.strokeStyle = '#202020'
  fhCtx.lineWidth = 7
  fhCtx.stroke()
  const fMap = new T.CanvasTexture(fCanvas)
  fMap.colorSpace = T.SRGBColorSpace
  const fNorm = heightCanvasToNormalTexture(fhCanvas, 2.0, false)
  sharedMats.fluenceBlack = new T.MeshPhysicalMaterial({
    map: fMap,
    normalMap: fNorm,
    normalScale: new T.Vector2(0.75, 0.75),
    metalness: 0.35,
    roughness: 0.34,
    clearcoat: 0.25,
    clearcoatRoughness: 0.28
  })

  sharedMats.ready = true
  return sharedMats
}

function finishMaterial({ color, finish, metallic = 0 }) {
  if (!finish) {
    return createLacquerMaterial(color, {
      metallic,
      roughness: metallic ? 0.18 : 0.14
    })
  }
  const micro = getLacquerMicroMaps()
  const size = 512
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')

  const hCanvas = document.createElement('canvas')
  hCanvas.width = hCanvas.height = size
  const hCtx = hCanvas.getContext('2d')
  hCtx.fillStyle = '#808080'
  hCtx.fillRect(0, 0, size, size)

  const gradient = finish === 'wine'
    ? ctx.createRadialGradient(256, 256, 22, 256, 256, 248)
    : ctx.createLinearGradient(0, 0, finish === 'violet' ? 450 : 0, size)
  const colors = {
    violet: ['#00b5b0', '#143f66', '#5c319c', '#984cd4'],
    wine: ['#8c2b30', '#54121b', '#1a060c', '#070305'],
    etched: ['#353a44', '#7e8694', '#464d59', '#252932']
  }[finish]
  colors.forEach((c, i) => gradient.addColorStop(i / (colors.length - 1), c))
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, size, size)

  let normalMap = null
  if (finish === 'etched') {
    // True 3D recessed laser-engraved geometric linework (diffuse + Sobel tangent-space normal map!)
    ctx.strokeStyle = 'rgba(16, 19, 26, 0.78)'
    ctx.lineWidth = 1.8
    hCtx.strokeStyle = '#242424'
    hCtx.lineWidth = 2.4
    for (let i = 0; i < 64; i++) {
      const cx = (i * 173) % size
      const cy = (i * 97) % size
      const r = 14 + (i % 13) * 7
      for (const c of [ctx, hCtx]) {
        c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.stroke()
        if (i % 3 === 0) {
          c.beginPath()
          c.moveTo(cx - r * 1.4, cy); c.lineTo(cx + r * 1.4, cy)
          c.moveTo(cx, cy - r * 1.4); c.lineTo(cx, cy + r * 1.4)
          c.stroke()
        }
      }
    }
    ctx.strokeStyle = 'rgba(218, 228, 244, 0.24)'
    ctx.lineWidth = 1.1
    for (let i = 0; i < 38; i++) {
      const x = (i * 47) % size
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo((x + 180) % size, size); ctx.stroke()
    }
    normalMap = heightCanvasToNormalTexture(hCanvas, 2.2, false)
  } else if (finish === 'wine') {
    const rand = mulberry32(9201)
    for (let i = 0; i < 420; i++) {
      const x = rand() * size
      ctx.strokeStyle = `rgba(18, 4, 6, ${0.06 + rand() * 0.14})`
      ctx.lineWidth = 0.8 + rand() * 1.8
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.bezierCurveTo(x + (rand() - 0.5) * 16, 180, x + (rand() - 0.5) * 16, 360, x, size)
      ctx.stroke()
      hCtx.strokeStyle = `rgba(96,96,96,${0.18 + rand() * 0.2})`
      hCtx.stroke()
    }
    normalMap = heightCanvasToNormalTexture(hCanvas, 0.9, false)
  }

  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8

  return new T.MeshPhysicalMaterial({
    color: 0xffffff,
    map,
    normalMap,
    normalScale: new T.Vector2(0.55, 0.55),
    roughnessMap: micro.roughnessMap,
    metalness: finish === 'violet' ? 0.52 : finish === 'etched' ? 0.42 : 0.02,
    roughness: finish === 'violet' ? 0.20 : finish === 'etched' ? 0.30 : 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: finish === 'etched' ? 0.14 : 0.042,
    clearcoatNormalMap: micro.normalMap,
    clearcoatNormalScale: new T.Vector2(0.16, 0.16),
    iridescence: finish === 'violet' ? 0.85 : 0.0,
    iridescenceIOR: 1.45,
    ior: 1.52
  })
}

export function buildInstrument(spec) {
  if (spec.placeholder) return buildPlaceholder(spec)
  if (spec.customBuilder) return spec.customBuilder(spec)

  const m = mats()
  const {
    brand,
    body = 'rg',
    strings = 6,
    coils = 'HH',
    pickupStyle,
    bridge: bridgeType = 'hardtail',
    dark,
    holes,
    reverse,
    scalloped,
    bullet,
    slantNeck,
    nutType,
    hardware,
    inlayColor,
    switchType
  } = spec

  const isIbanez = brand?.toLowerCase() === 'ibanez'
  const classic = body === 'classic'
  const nylon = body === 'nylon'
  const compact = body === 'compact'
  const isFloyd = bridgeType === 'floyd'
  const isTrem = bridgeType === 'trem'

  const metal = spec.gold || nylon
    ? m.gold
    : hardware === 'cosmo'
      ? m.cosmo
      : hardware === 'black' || compact || spec.guard || body === 'blade'
        ? m.blackMetal
        : m.chrome

  const knurledMetal = metal === m.blackMetal
    ? m.knurledBlack
    : metal === m.cosmo
      ? m.knurledCosmo
      : m.knurledChrome

  const group = new T.Group()
  group.scale.setScalar(0.001)
  group.rotation.set(0.04, -0.18, 0)
  group.position.y = compact ? 0.005 : -0.055

  function add(geo, mat, x = 0, y = 0, z = 0) {
    const mesh = new T.Mesh(geo, mat)
    mesh.position.set(x, y, z)
    mesh.castShadow = true
    mesh.receiveShadow = true
    group.add(mesh)
    return mesh
  }
  const box = (x, y, z, w, h, d, mat, r = 1) => add(new RoundedBoxGeometry(w, h, d, 2, r), mat, x, y, z)
  const disc = (x, y, z, r, d, mat) => add(new T.CylinderGeometry(r, r, d, 24), mat, x, y, z).rotateX(Math.PI / 2)

  function plate(points, mat, z, depth, bevel = 1, smooth = false) {
    const curve = new T.CatmullRomCurve3(points.map(([x, y]) => new T.Vector3(x, y, 0)), true)
    const path = smooth ? curve.getPoints(points.length * 8).slice(0, -1) : curve.points
    const shape = new T.Shape(path.map(p => new T.Vector2(p.x, p.y)))
    const geo = new T.ExtrudeGeometry(shape, { depth, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 5 })
    geo.computeBoundingBox()
    const { min, max } = geo.boundingBox
    const { position, uv } = geo.attributes
    const sx = Math.max(1e-4, max.x - min.x)
    const sy = Math.max(1e-4, max.y - min.y)
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, (position.getX(i) - min.x) / sx, (position.getY(i) - min.y) / sy)
    }
    return add(geo, mat, 0, 0, z - depth - bevel)
  }

  // Body
  const lacquer = finishMaterial(spec)
  const bodyDepth = body === 'slim' ? 24 : nylon ? 46 : body === 'rg' ? 40 : 38
  const bodyBevel = body === 'slim' ? 5 : classic || compact ? 6 : 2.6
  plate(outlines[body], lacquer, 0, bodyDepth, bodyBevel, true)

  // Pickguard (Strat / RG550) with perimeter mounting screws
  if (classic || spec.guard) {
    const guardPts = [
      [-52, 25], [24, 24], [63, 3], [104, 35], [122, 88], [128, 48],
      [103, -50], [144, -167], [124, -185], [67, -158], [-46, -165],
      [-62, -142], [-47, -42]
    ]
    plate(guardPts, classic ? m.whiteGuard : m.glossBlackGuard, 2.2, 1.8, 0.5, true)
    for (const [sx, sy] of [[-46, 14], [114, 72], [102, -46], [134, -165], [68, -150], [-52, -140], [-44, -44]]) {
      disc(sx, sy, 2.6, 1.6, 0.9, classic ? m.chrome : m.blackMetal)
    }
    if (classic) {
      const jack = box(82, -214, 2.5, 62, 24, 6, m.chrome, 3)
      jack.rotation.z = -0.55
      const jackHole = disc(82, -214, 5.2, 5.5, 2, m.darkCavity)
      jackHole.rotation.z = -0.55
    }
  }

  // Painted F-holes (Ibanez PGM301)
  if (holes) {
    for (const side of [-1, 1]) {
      const fPts = [[64, -56], [85, -88], [98, -132], [93, -172], [114, -216]]
      const curve = new T.CatmullRomCurve3(fPts.map(([x, y]) => new T.Vector3(side * x, y, 0.7)))
      const tube = add(new T.TubeGeometry(curve, 36, 5.5, 8), m.glossBlackGuard)
      tube.scale.z = 0.14
      for (const [x, y] of [fPts[0], fPts.at(-1)]) disc(side * x, y, 0.8, 10.5, 1.0, m.glossBlackGuard)
      const notch = box(side * 96, -134, 0.8, 18, 4, 1.0, m.glossBlackGuard, 0.4)
      notch.rotation.z = side * 0.22
    }
  }

  // Neck & Fretboard (authentic PBR wood grain + tangent-space normal maps!)
  const nut = 493
  const width = strings === 7 || nylon ? 50 : classic ? 42 : 43
  const board = dark
    ? (compact || spec.gold ? m.ebony : nylon ? m.walnut : m.rosewood)
    : classic
      ? m.vintageMaple
      : m.mapleNeck
  const end = nylon ? 42 : classic ? 22 : 0
  const neck = [[-width / 2, nut], [width / 2, nut], [width / 2 + 7, end], [-width / 2 - 7, end]]
  plate(neck, nylon ? m.walnut : m.mapleNeck, 0, 17, 2.5)
  plate(neck, board, 7, 6, 0.6)

  const fretCount = nylon ? 19 : classic ? 21 : 24
  const fret = n => nut - 648 * (1 - 2 ** (-n / 12))
  const scallopShade = createWoodMaterial('vintageMaple', true)
  scallopShade.color = new T.Color(0xcfa064)

  for (let n = 1; n <= fretCount; n++) {
    const y = fret(n)
    const prevY = fret(n - 1)
    const wAtFret = width + 13 * (1 - y / nut)
    const fretBar = box(0, y, 7.6, wAtFret, 1.6, 1.5, m.chrome, 0.5)
    fretBar.rotation.z = compact ? (n - 9) * 0.022 : 0

    if (scalloped) {
      const midY = (y + prevY) / 2
      const span = Math.max(4, (prevY - y) * 0.62)
      box(0, midY, 6.85, wAtFret - 3, span, 0.45, scallopShade, 0.2)
    }

    if (!nylon && [3, 5, 7, 9, 12, 15, 17, 19, 21, 24].includes(n)) {
      const marker = inlayColor === 'gold'
        ? m.gold
        : inlayColor === 'lime'
          ? m.neonLimePlastic
          : dark
            ? m.ivoryPlastic
            : m.blackPlastic
      const positions = n % 12 === 0
        ? [-12, 12]
        : [compact || spec.gold ? (n < 12 ? -17 : 17) : 0]
      for (const x of positions) {
        disc(x, (y + prevY) / 2, 7.15, 2.8, 0.28, marker)
      }
    }
  }

  // Nut
  const nutMat = nutType === 'brass'
    ? m.gold
    : nylon
      ? m.ivoryPlastic
      : isFloyd
        ? metal
        : m.blackPlastic
  if (isFloyd) {
    box(0, nut + 2, 8.2, width + 1, 13, 6.5, nutMat, 1)
    for (const cx of [-width * 0.3, 0, width * 0.3]) {
      box(cx, nut + 2, 11.4, 8.5, 8.5, 2.2, m.chrome, 0.6)
    }
    box(0, nut + 22, 5.5, width * 0.72, 3, 4, metal, 0.6)
  } else {
    box(0, nut, 8, width, compact ? 16 : 4.5, 7, nutMat, 0.8)
  }

  if (bullet) {
    const bCap = add(new T.CylinderGeometry(3.2, 4.4, 15, 16), m.chrome, 0, nut + 11, 7.2)
    bCap.rotation.x = 0.14
  }

  // Headstock
  const split = nylon || body === 'offset'
  const side = reverse ? 1 : -1
  if (!compact) {
    const widthScale = strings === 7 ? width / 43 : 1
    let head
    if (isIbanez) {
      head = ibanezHeadOutline.map(([x, y]) => [x * widthScale, y])
    } else if (classic) {
      head = [[-22, 0], [-48, 30], [-14, 184], [8, 212], [44, 206], [50, 170], [26, 140], [49, 50], [25, 26], [22, 0]]
    } else if (split) {
      head = [[-26, 0], [-38, 149], [0, nylon ? 165 : 156], [38, 137], [26, 0]]
    } else {
      head = [[-26, 0], [-43, 24], [-4, 184], [14, 184], [36, 200], [38, 193], [32, 55], [39, 36], [26, 0]]
    }

    const headMat = classic
      ? board
      : nylon
        ? m.walnut
        : split
          ? createLacquerMaterial(0x2e172c, { metallic: 0.35 })
          : lacquer
    plate(head.map(([x, y]) => [reverse ? -x : x, nut + y]), headMat, 3, 16, 1.1, classic)

    if (isIbanez) {
      const trc = [[-13, nut + 4], [13, nut + 4], [7, nut + 44], [0, nut + 50], [-7, nut + 44]]
      plate(trc, m.blackPlastic, 4.4, 1.6, 0.4, false)
    }
    if (nylon) {
      for (const s of [-1, 1]) box(s * 19, 562, 3, 15, 98, 2, m.darkCavity)
    }
  }

  // Bridge + Contact-Shadow AO
  const bridge = compact ? -168 : -155
  const spacing = strings === 7 ? 10.2 : 10.5
  const bridgeW = nylon ? 134 : strings * spacing + 16

  const bridgeAO = createContactShadow(bridgeW + 24, isFloyd ? 76 : 56, 0.48)
  bridgeAO.position.set(0, bridge - 12, 0.4)
  group.add(bridgeAO)

  if (nylon) {
    box(0, bridge - 10, 5, 134, 26, 10, m.walnut, 2)
    box(0, bridge, 11, 72, 4, 5, m.ivoryPlastic, 0.6)
  } else if (isFloyd) {
    box(0, bridge - 16, 4.5, bridgeW + 10, 56, 9, metal, 2)
    for (let i = 0; i < strings; i++) {
      const fx = (i - (strings - 1) / 2) * spacing
      disc(fx, bridge - 36, 10.5, 3.6, 5.5, metal === m.blackMetal ? m.cosmo : metal)
    }
    const armCurve = new T.CatmullRomCurve3([
      new T.Vector3(bridgeW / 2 + 1, bridge - 12, 10),
      new T.Vector3(bridgeW / 2 + 12, bridge - 48, 28),
      new T.Vector3(bridgeW / 2 + 34, bridge - 118, 34)
    ])
    add(new T.TubeGeometry(armCurve, 16, 2.4, 10), metal)
  } else if (isTrem) {
    box(0, bridge - 10, 4.5, bridgeW + 6, 40, 8, m.chrome, 2)
    const armCurve = new T.CatmullRomCurve3([
      new T.Vector3(bridgeW / 2 - 2, bridge - 10, 9),
      new T.Vector3(bridgeW / 2 + 14, bridge - 46, 28),
      new T.Vector3(bridgeW / 2 + 36, bridge - 112, 34)
    ])
    add(new T.TubeGeometry(armCurve, 16, 2.2, 10), m.chrome)
    const tip = add(new T.CylinderGeometry(3.6, 3.2, 22, 14), m.ivoryPlastic, bridgeW / 2 + 39, bridge - 121, 35)
    tip.rotation.z = 0.28
  } else if (compact) {
    const base = box(0, bridge - 16, 5, bridgeW + 6, 52, 10, metal, 2)
    base.rotation.z = 0.19
  } else {
    box(0, bridge - 8, 4.5, bridgeW + 4, 36, 8.5, metal, 2.5)
  }

  // Strings, Saddles & Tuners
  for (let i = 0; i < strings; i++) {
    const offset = i - (strings - 1) / 2
    const x = offset * spacing
    const nx = offset * (strings === 7 ? 6.8 : 7.0)
    const by = bridge + (compact ? x * 0.19 : 0)

    if (!nylon) {
      box(x, by, 10.5, 8, isFloyd ? 28 : 22, 5.5, metal === m.blackMetal ? m.cosmo : metal, 1)
    }
    if (compact) {
      box(x, by - 42, 4.5, 8.5, 42, 12, m.blackMetal, 1.5)
      disc(x, by - 64, 4.5, 4.2, 7, m.cosmo)
    }

    const path = [new T.Vector3(x, by, 13.5), new T.Vector3(nx, nut, 10.8)]
    if (!compact) {
      const s = split ? (i < Math.ceil(strings / 2) ? -1 : 1) : side
      const k = s < 0 ? i : strings - 1 - i
      let tx, ty
      if (isIbanez) {
        const t = k / (strings - 1)
        const wScale = strings === 7 ? width / 43 : 1
        tx = s * ((22 - 34 * t) * wScale)
        ty = nut + 32 + 125 * t
      } else {
        tx = split ? s * 20 : s * (26 - 5.6 * k)
        ty = nut + (split ? 36 + k * 31 : 33 + k * 124 / (strings - 1))
      }
      disc(tx, ty, 6, 5.8, 10, metal)
      box(tx + s * 17, ty, -6, 30, 4, 5, metal)
      box(tx + s * 31, ty, -6, 12, 16, 7, nylon ? m.ivoryPlastic : metal, 3)
      path.push(new T.Vector3(tx, ty, 9.8))
    }

    const stringMat = nylon
      ? (i < 3 ? m.gold : m.nylonTreble)
      : inlayColor === 'lime'
        ? m.neonLimePlastic
        : i < (strings === 7 ? 4 : 3)
          ? m.woundString
          : m.plainString
    for (let j = 1; j < path.length; j++) {
      add(new T.TubeGeometry(new T.LineCurve3(path[j - 1], path[j]), 1, 0.72 - i * 0.075, 6), stringMat)
    }
  }

  // Pickups (with direct-mount dark cavities, brushed Fluence S-wave on Zeus, and contact shadows!)
  const pickupList = [...coils]
  for (const [index, type] of pickupList.entries()) {
    const y = isIbanez
      ? (pickupList.length === 3 ? [-28, -73, -118][index] : [-28, -118][index])
      : (pickupList.length === 3 ? [-23, -68, -114][index] : [-25, -111][index])
    const cover = type === 'C'
    const w = strings * spacing + 6
    const isBridgeSingle = classic && type === 'S' && index === 2
    const isSlantNeck = slantNeck && index === 0
    const angle = compact ? 0.19 : isBridgeSingle ? 0.16 : isSlantNeck ? -0.18 : 0

    const plastic = classic || holes || spec.color === 0xee5c00
      ? m.ivoryPlastic
      : inlayColor === 'lime' && type === 'H'
        ? m.neonLimePlastic
        : m.bobbinDark

    const pickupGroup = new T.Group()
    pickupGroup.position.set(0, y, 0)
    pickupGroup.rotation.z = angle
    group.add(pickupGroup)

    // Subtle dark direct-mount cavity recess beneath pickup
    const cav = new T.Mesh(new RoundedBoxGeometry(w + 5, type === 'S' ? 22 : 41, 1.5, 2, 3), m.darkCavity)
    cav.position.set(0, 0, classic || spec.guard ? 2.4 : 0.4)
    pickupGroup.add(cav)

    if (cover && pickupStyle === 'fluence') {
      const bodyMesh = new T.Mesh(new RoundedBoxGeometry(w + 1, 37, 12, 3, 2.2), m.fluenceBlack)
      bodyMesh.position.set(0, 0, 6)
      bodyMesh.castShadow = true
      bodyMesh.receiveShadow = true
      pickupGroup.add(bodyMesh)
      for (const sx of [-1, 1]) {
        const ear = new T.Mesh(new RoundedBoxGeometry(5, 11, 4, 1, 1), m.darkCavity)
        ear.position.set(sx * (w / 2 + 2.5), 0, 1.2)
        pickupGroup.add(ear)
      }
    } else if (cover) {
      const bodyMesh = new T.Mesh(new RoundedBoxGeometry(w, 36, 12, 3, 2.8), spec.gold ? m.gold : m.blackPlastic)
      bodyMesh.position.set(0, 0, 6)
      bodyMesh.castShadow = true
      bodyMesh.receiveShadow = true
      pickupGroup.add(bodyMesh)
    } else {
      for (const dy of type === 'H' ? [-9, 9] : [0]) {
        const bobbin = new T.Mesh(new RoundedBoxGeometry(w, 17, 11, 2, 4.5), plastic)
        bobbin.position.set(0, dy, 6)
        bobbin.castShadow = true
        bobbin.receiveShadow = true
        pickupGroup.add(bobbin)
        for (let i = 0; i < strings; i++) {
          const pole = new T.Mesh(new T.CylinderGeometry(2.1, 2.1, 1.4, 14), plastic === m.ivoryPlastic ? m.cosmo : m.chrome)
          pole.rotation.x = Math.PI / 2
          pole.position.set((i - (strings - 1) / 2) * spacing, dy, 12)
          pickupGroup.add(pole)
        }
      }
    }
  }

  // Upper-bout EQ sliders for thinline nylon
  if (nylon) {
    for (const i of [-1, 0, 1]) {
      box(-91 + Math.abs(i) * 8, 69 + i * 26, 1, 20, 13, 3, m.blackPlastic).rotation.z = -i * 0.6
    }
  }

  // Controls (knurled metal dome knobs or ivory Strat knobs + contact AO!)
  const knobCount = spec.knobs ?? (classic || split ? 3 : holes || body === 'blade' || coils === 'SH' ? 1 : 2)
  for (let i = 0; i < knobCount; i++) {
    const kx = 59 + i * 30
    const ky = holes ? -211 : -117 - i * (classic ? 19 : 34)
    const knobMat = classic || coils === 'SH' ? m.ivoryPlastic : nylon ? m.walnut : knurledMetal
    const kAO = createContactShadow(28, 28, 0.45)
    kAO.position.set(kx, ky, classic || spec.guard ? 2.5 : 0.4)
    group.add(kAO)
    disc(kx, ky, 10, 10, 18, knobMat)
  }

  if (!nylon) {
    if (switchType === 'toggle') {
      disc(92, -162, 5, 7, 3, metal)
      const tip = add(new T.CylinderGeometry(3.2, 2.4, 16, 14), metal, 92, -162, 13)
      tip.rotation.x = Math.PI / 2 + 0.2
    } else {
      const blade = box(86, -90, 5, 3.0, 36, 7, m.darkCavity)
      blade.rotation.z = 0.65
      const bladeTip = box(92, -98, 12, 6, 11, 9, classic ? m.ivoryPlastic : m.blackPlastic, 2)
      bladeTip.rotation.z = 0.65
    }
  }

  return group
}
