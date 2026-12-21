// Medical words of the site: build/gloss/*.txt -> gloss-data.js      Run: node build/gloss/build.js
// One line per word: keys, separated by commas | simple English | French term : French definition
// Plurals and US / UK spellings are found by gloss.js (base()); other forms (adjective, synonym) are written as extra keys.
// A key with capitals (ACTH, Crohn) must be written with them in the text. Stops on a bad line or a key written twice.
const fs = require('fs'), path = require('path'), G = require('../../gloss.js');
const out = [], seen = new Map(); let bad = 0;
for (const f of fs.readdirSync(__dirname).filter(f => /\.txt$/.test(f)).sort()) fs.readFileSync(path.join(__dirname, f), 'utf8').split('\n').forEach((l, n) => {
  if (!l.trim() || l[0] === '#') return;
  const p = l.split('|').map(x => x.trim()), at = `${f}:${n + 1}`;
  if (p.length !== 3 || p.some(x => !x)) { console.log('BAD LINE', at, l); bad++; return; }
  const keys = [];
  for (const k of p[0].split(',').map(x => x.trim()).filter(Boolean)) {
    const id = G.keyOf(k).map(x => (x.x ? '=' + x.x : x.n)).join(' ');
    if (seen.has(id)) { if (seen.get(id) !== at) { console.log('TWICE', at, k, '<-', seen.get(id)); bad++; } continue; }   // a plural written as a key: already covered
    seen.set(id, at); keys.push(k);
  }
  if (keys.length) out.push([keys.join('|'), p[1], p[2]]);
});
if (bad) { console.log(bad, 'problem(s): gloss-data.js not written'); process.exit(1); }
fs.writeFileSync(path.join(__dirname, '../../gloss-data.js'), '/* medical words, simple English + French: written by build/gloss/build.js from build/gloss/*.txt */\nwindow.EFM2_GLOSS = [\n' + out.map(x => JSON.stringify(x)).join(',\n') + '\n];\n');
console.log(out.length, 'definitions,', seen.size, 'words');
