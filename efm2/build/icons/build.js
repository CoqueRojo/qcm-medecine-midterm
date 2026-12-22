// Builds efm2/icons.js: the icons of the menu and the home page, taken from Phosphor Icons (duotone, MIT licence).
// Run:  npm pack @phosphor-icons/core && tar xzf phosphor-icons-core-*.tgz   then   node build.js package/assets/duotone
const fs = require('fs'), path = require('path');
const SRC = process.argv[2];
const L = {
  // places
  home: 'house', cal: 'calendar-dots', tools: 'squares-four', chart: 'chart-bar', gear: 'gear-six', play: 'play', search: 'magnifying-glass', next: 'caret-right', check: 'check-fat',
  // modules
  anat3: 'brain', vf: 'heartbeat', phy2: 'person-simple-run', sem1: 'stethoscope', bioc: 'flask', hist: 'scroll',
  // parts of the modules
  's-neuro': 'brain', 's-ent': 'ear', 's-mx': 'tooth', 's-vf': 'heartbeat', 's-fa': 'first-aid-kit', 's-ren': 'drop', 's-bio': 'lightning', 's-neu': 'pulse', 's-mus': 'barbell',
  's-res': 'wind', 's-car': 'heart', 's-end': 'syringe', 's-dig': 'bowl-food', 's-bc': 'flask', 's-his': 'books', 's-art': 'palette',
  // tools
  final: 'exam', lab: 'tag', photos: 'image', mark: 'gauge', dates: 'calendar-check', hot: 'fire', eve: 'sun-horizon', mix: 'not-equals', cards: 'cards', star: 'star', sheet: 'function', duel: 'sword', share: 'share-network', whatsapp: 'whatsapp-logo', copy: 'copy',
  // audio lessons
  audio: 'headphones', pause: 'pause', back: 'arrow-counter-clockwise', fwd: 'arrow-clockwise', prev: 'skip-back', skip: 'skip-forward', down: 'download-simple', trash: 'trash', close: 'x',
  // kinds of work
  book: 'book-open-text', prof: 'chalkboard-teacher', ai: 'sparkle', cases: 'user-focus', td: 'clipboard-text',
  // settings
  moon: 'moon', timer: 'timer', words: 'translate',
};
const out = {};
for (const [k, f] of Object.entries(L)) out[k] = fs.readFileSync(path.join(SRC, f + '-duotone.svg'), 'utf8').replace(/^<svg[^>]*>|<\/svg>\s*$/g, '');
fs.writeFileSync(path.join(__dirname, '../../icons.js'), `/* EFM2 · icons of the menu and the home page: Phosphor Icons, duotone (MIT licence, phosphoricons.com). Written by build/icons/build.js */
window.EFM2IC = (P => k => '<svg class="ic" viewBox="0 0 256 256" aria-hidden="true" fill="currentColor">' + (P[k] || '') + '</svg>')(${JSON.stringify(out, null, 1)});
`);
console.log(Object.keys(out).length + ' icons');
