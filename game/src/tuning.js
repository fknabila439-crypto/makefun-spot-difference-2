// LOWTIDE numbers. The sea is clock, map and score at once: a find drains
// one of nine tide rows and uncovers whatever relics slept under it, while
// a wrong tap buys the water back at a price that climbs every mistake.
// Every price below is printed on screen before the player commits.
export const VIEW_W = 1280;
export const VIEW_H = 800;

export const HARBOR_TOTAL = 60;                    // six coasts, ten harbors each
export const COAST_NAMES = ['Amber Coast', 'Teal Reach', 'Violet Sound',
  'Coral Bight', 'Slate Fjord', 'Gilded Bay'];
export const DIFFS_PER_COAST = [8, 10, 12, 12, 14, 14];

export const TIDE_ROWS = 9;
export const PAR_SECONDS = 240;
export const FLOOD_PRICES = [18, 32, 52, 76, 104]; // seconds per wrong tap, climbing
export const POINTS_PER_FIND = 250;
export const POINTS_PER_CLUE = 120;
export const STREAK_STEP = 40;                      // combo per chained find
export const STREAK_WINDOW_MS = 12000;
export const HINT_PRICE = 150;
export const SURGE_EVERY = 4;                       // finds between tide surges

export const RELIC_TOTAL = 36;
export const RELIC_NAMES = [
  'brass anchor', 'tide compass', 'ship bell', 'rusted key', 'winch gear',
  'conch shell', 'pearl oyster', 'gold doubloon', 'lodestone', 'iron trident',
  'amphora', 'sea chart', 'astrolabe', 'coral crown', 'glass float',
  'whale tooth', 'copper lantern', 'signal flag', 'ivory die', 'silver sextant',
  'barnacle coin', 'jade turtle', 'obsidian knife', 'amber bead',
  'bronze cannonball', 'silk sail scrap', 'opal shell', 'iron grapnel',
  'ruby ring', 'driftwood idol', 'tin whistle', 'emerald bottle', 'bone hook',
  'platinum chain', 'moonstone', 'captain log',
];
// Short codex names, printed under each recovered relic in the atlas.
export const RELIC_SHORT = [
  'anchor', 'compass', 'bell', 'key', 'gear', 'conch', 'oyster', 'doubloon',
  'lodestone', 'trident', 'amphora', 'chart', 'astrolabe', 'crown', 'float',
  'tooth', 'lantern', 'flag', 'die', 'sextant', 'coin', 'turtle', 'knife',
  'bead', 'cannonball', 'sail scrap', 'opal', 'grapnel', 'ring', 'idol',
  'whistle', 'bottle', 'hook', 'chain', 'moonstone', 'log',
];
export const MEDAL_TOTAL = 24;
// Every medal named with its condition; the atlas shelf prints the two
// most recent and the next two so the meta ladder is readable proof.
export const MEDALS = [
  { name: 'First Drain', cond: 'clear 1 harbor' },
  { name: 'Twin Eyes', cond: 'find 25 differences' },
  { name: 'Low Water', cond: 'drain a harbor to row 0' },
  { name: 'Relic Hunter', cond: 'recover 6 relics' },
  { name: 'Steady Hand', cond: 'clear at 90% accuracy' },
  { name: 'Flawless', cond: 'clear with 0 wrong taps' },
  { name: 'Coast Walker', cond: 'clear the Amber Coast' },
  { name: 'Streak x5', cond: '5 finds in a row' },
  { name: 'Sonar Ace', cond: 'use Sonar Ping 10 times' },
  { name: 'Chart 25%', cond: 'drain 15 harbors' },
  { name: 'Night Owl', cond: 'clear a night harbor' },
  { name: 'Deep Diver', cond: 'recover 18 relics' },
  { name: 'Gold Rush', cond: 'earn 5 gold medals' },
  { name: 'Stormproof', cond: 'clear a storm harbor' },
  { name: 'Chart 50%', cond: 'drain 30 harbors' },
  { name: 'Relic Master', cond: 'recover 30 relics' },
  { name: 'Speed Tide', cond: 'clear in under 1:30' },
  { name: 'Chart 75%', cond: 'drain 45 harbors' },
  { name: 'No Hints', cond: 'clear without a hint' },
  { name: 'Tool Saver', cond: 'clear using no tools' },
  { name: 'Surge Rider', cond: 'survive 10 surges' },
  { name: 'Full Atlas', cond: 'drain all 60 harbors' },
  { name: 'Every Relic', cond: 'recover all 36 relics' },
  { name: 'Legend of LOWTIDE', cond: 'gold on all 60 harbors' },
];

// Twelve tide tools. Points buy information, never the answer itself:
// each tool shows its price, hotkey and effect on its hotbar card.
export const TOOLS = [
  { id: 'lens',    name: 'Lens',        key: '1', price: 40,  blurb: 'zoom ring x2 · 8s' },
  { id: 'sonar',   name: 'Sonar Ping',  key: '2', price: 90,  blurb: 'ping 1 quadrant' },
  { id: 'pump',    name: 'Drain Pump',  key: '3', price: 160, blurb: 'drain 1 row now' },
  { id: 'freeze',  name: 'Freeze Tide', key: '4', price: 120, blurb: 'wrong free 15s' },
  { id: 'lantern', name: 'Lantern',     key: '5', price: 60,  blurb: 'light corners 10s' },
  { id: 'echo',    name: 'Echo',        key: '6', price: 110, blurb: 'replay last ripple' },
  { id: 'gull',    name: 'Gull Scout',  key: '7', price: 140, blurb: 'gull circles a diff' },
  { id: 'anchor',  name: 'Anchor Mark', key: '8', price: 30,  blurb: 'pin suspect spot' },
  { id: 'sieve',   name: 'Silt Sieve',  key: '9', price: 80,  blurb: 'sift silt · +2 clues' },
  { id: 'bell',    name: 'Harbor Bell', key: '0', price: 100, blurb: 'ring near a diff' },
  { id: 'chart',   name: 'Old Chart',   key: 'Q', price: 70,  blurb: 'relic row hints' },
  { id: 'moon',    name: 'Moon Pull',   key: 'W', price: 200, blurb: 'drain 2 rows · +10s' },
];

// One saturated palette per coast; night harbors share the last one.
export const COAST_ART = [
  { skyTop: '#ffd9a0', skyLow: '#ff9e7d', seaDeep: '#0e7c86', seaLite: '#14a3a8', sand: '#f2d492', roof: '#c1443c', wall: '#fdf3e0', pop: '#ff5964' },
  { skyTop: '#bfeef2', skyLow: '#7fd1d9', seaDeep: '#0b5e6b', seaLite: '#12909b', sand: '#efe0b8', roof: '#e07a3f', wall: '#fffaf0', pop: '#ffb703' },
  { skyTop: '#d9c8ff', skyLow: '#9d8bd8', seaDeep: '#27356e', seaLite: '#3a4f9e', sand: '#e8dcc0', roof: '#7b2d8b', wall: '#f6efff', pop: '#ffd166' },
  { skyTop: '#ffe3ec', skyLow: '#ffb3c6', seaDeep: '#118ab2', seaLite: '#2bb3c0', sand: '#f7e3b0', roof: '#d1495b', wall: '#fff5f7', pop: '#06d6a0' },
  { skyTop: '#cfd8dc', skyLow: '#90a4ae', seaDeep: '#264653', seaLite: '#2a9d8f', sand: '#e9e2cf', roof: '#37474f', wall: '#f4f6f7', pop: '#e9c46a' },
  { skyTop: '#fff3b0', skyLow: '#ffd60a', seaDeep: '#0077b6', seaLite: '#00b4d8', sand: '#faedcd', roof: '#bc6c25', wall: '#fefae0', pop: '#ef476f' },
];
export const NIGHT_ART = { skyTop: '#141b3d', skyLow: '#2b2d5c', seaDeep: '#0a2e4f',
  seaLite: '#12507e', sand: '#8d8577', roof: '#3d348b', wall: '#d9d4e8', pop: '#ffd166' };
