// LOWTIDE tuning: the sea is the clock and the map. Every find drains one
// tide row and uncovers drowned clues; every wrong tap floods time back in
// at an escalating price printed in-world before you click.
export const W = 1280, H = 800;
export const HARBORS = 60;          // 6 coasts x 10 harbors, seeded scenes
export const COASTS = ['Amber Coast','Teal Reach','Violet Sound','Coral Bight','Slate Fjord','Gilded Bay'];
export const RELICS = 36;           // wreck relics buried under the tide rows
export const RELIC_NAMES = ['brass anchor','tide compass','ship bell','rusted key','winch gear','conch shell',
  'pearl oyster','gold doubloon','lodestone','iron trident','amphora','sea chart','astrolabe','coral crown',
  'glass float','whale tooth','copper lantern','signal flag','ivory die','silver sextant','barnacle coin',
  'jade turtle','obsidian knife','amber bead','bronze cannonball','silk sail scrap','opal shell','iron grapnel',
  'ruby ring','driftwood idol','tin whistle','emerald bottle','bone hook','platinum chain','moonstone','captain log'];
export const MEDALS = 24;
export const TIDE_ROWS = 9;         // rows of sea covering the harbor floor
export const WRONG_COSTS = [18, 32, 52, 76, 104]; // seconds, escalating
export const FIND_POINTS = 250;
export const CLUE_POINTS = 120;     // per drowned clue uncovered by a drain
export const HINT_COST = 150;
export const DIFFS_BY_TIER = [8, 10, 12, 12, 14, 14];
export const PAR_SECONDS = 240;

// 12 tide tools: cost in points, hotkey, printed effect. Tools change what
// you can see, never the answer outright — information is the resource.
export const TOOLS = [
  { id:'lens',    name:'Lens',        key:'1', cost:40,  fx:'zoom ring x2, 8s' },
  { id:'sonar',   name:'Sonar Ping',  key:'2', cost:90,  fx:'ping 1 quadrant' },
  { id:'pump',    name:'Drain Pump',  key:'3', cost:160, fx:'drain 1 row now' },
  { id:'freeze',  name:'Freeze Tide', key:'4', cost:120, fx:'wrong free 15s' },
  { id:'lantern', name:'Lantern',     key:'5', cost:60,  fx:'light corners 10s' },
  { id:'echo',    name:'Echo',        key:'6', cost:110, fx:'replay last ripple' },
  { id:'gull',    name:'Gull Scout',  key:'7', cost:140, fx:'gull circles a diff' },
  { id:'anchor',  name:'Anchor Mark', key:'8', cost:30,  fx:'pin suspect spot' },
  { id:'sieve',   name:'Silt Sieve',  key:'9', cost:80,  fx:'sift silt, +2 clues' },
  { id:'bell',    name:'Harbor Bell', key:'0', cost:100, fx:'ring near a diff' },
  { id:'chart',   name:'Old Chart',   key:'Q', cost:70,  fx:'relic row hints' },
  { id:'moon',    name:'Moon Pull',   key:'W', cost:200, fx:'drain 2 rows, +10s' },
];

export const PALETTES = [
  { sky:'#ffd9a0', sky2:'#ff9e7d', sea:'#0e7c86', sea2:'#14a3a8', sand:'#f2d492', roof:'#c1443c', wall:'#fdf3e0', accent:'#ff5964' },
  { sky:'#bfeef2', sky2:'#7fd1d9', sea:'#0b5e6b', sea2:'#12909b', sand:'#efe0b8', roof:'#e07a3f', wall:'#fffaf0', accent:'#ffb703' },
  { sky:'#d9c8ff', sky2:'#9d8bd8', sea:'#27356e', sea2:'#3a4f9e', sand:'#e8dcc0', roof:'#7b2d8b', wall:'#f6efff', accent:'#ffd166' },
  { sky:'#ffe3ec', sky2:'#ffb3c6', sea:'#118ab2', sea2:'#2bb3c0', sand:'#f7e3b0', roof:'#d1495b', wall:'#fff5f7', accent:'#06d6a0' },
  { sky:'#cfd8dc', sky2:'#90a4ae', sea:'#264653', sea2:'#2a9d8f', sand:'#e9e2cf', roof:'#37474f', wall:'#f4f6f7', accent:'#e9c46a' },
  { sky:'#fff3b0', sky2:'#ffd60a', sea:'#0077b6', sea2:'#00b4d8', sand:'#faedcd', roof:'#bc6c25', wall:'#fefae0', accent:'#ef476f' },
];
export const NIGHT = { sky:'#141b3d', sky2:'#2b2d5c', sea:'#0a2e4f', sea2:'#12507e', sand:'#8d8577', roof:'#3d348b', wall:'#d9d4e8', accent:'#ffd166' };
