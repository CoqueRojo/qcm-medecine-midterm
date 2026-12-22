// node source.js <out dir>: the course summaries (efm2/sum/) as plain text: <out dir>/src/<module>-<part>-<chapter>.txt, to write a lesson from,
// and <out dir>/chapters.json, the titles, for lesson.py.
const fs = require('fs'), path = require('path'), S = path.join(__dirname, '../../sum'), OUT = process.argv[2]; global.window = global;
const list = s => Array.isArray(s) ? s : [s];
const dec = s => s.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&[a-z]+;/g, ' ');
const st = s => dec(String(s == null ? '' : s).replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<sup>([^<]*)<\/sup>/g, '^$1').replace(/<\/t[dh]>\s*<t[dh][^>]*>/g, ' | ').replace(/<\/(li|tr|p|div|h\d|table|ul|ol)>/g, '\n').replace(/<br\s*\/?>/g, '; ').replace(/<[^>]+>/g, '')).replace(/[ \t]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim();
fs.mkdirSync(OUT + '/src', { recursive: true }); const T = {};
for (const f of fs.readdirSync(S).filter(f => /^\w+-\w+-\w+\.js$/.test(f))) {
  let d; global.EFM2 = { sum: x => { d = x; } }; (0, eval)(fs.readFileSync(path.join(S, f), 'utf8')); const k = f.slice(0, -3), o = [`##### ${k} · ${st(d.title)}`];
  T[k] = { title: st(d.title), mod: d.mod, sub: d.sub, code: d.code };
  o.push('RADAR: ' + (d.radar || []).map(r => `${r.n ? r.n + 'x ' : ''}${st(r.t)}`).join(' // '), 'STORY: ' + (d.story || []).map(([t, x]) => `[${st(t)}] ${st(x)}`).join('\n'));
  if (d.picture) o.push('PICTURE: ' + st(d.picture));
  for (const x of d.secs || []) o.push(`S${x.n} ${st(x.title)}: ${st(x.key)}\n${st(x.body)}`);
  for (const x of d.extra || []) o.push('EXTRA: ' + st(x));
  o.push('MEMO: ' + st(d.memo), 'TRAP: ' + st(d.trap)); if ((d.prof_said || []).length) o.push('PROF: ' + list(d.prof_said).map(st).join(' / '));
  fs.writeFileSync(`${OUT}/src/${k}.txt`, o.join('\n'));
}
fs.writeFileSync(OUT + '/chapters.json', JSON.stringify(T)); console.log(Object.keys(T).length + ' chapters');
