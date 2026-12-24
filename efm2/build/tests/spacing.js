// One rule for every space (SAM, 24 Dec 2026): each margin, padding and gap of the site is a Fibonacci number (build/spacing.py).
// Run: node spacing.js  (no server needed)
const r = require('child_process').spawnSync('python3', [require('path').join(__dirname, '..', 'spacing.py')], { encoding: 'utf8' });
console.log(r.stdout + r.stderr); console.log((r.status === 0 ? 'PASS' : 'FAIL') + ' every space is on the scale 1 2 3 5 8 13 21 34 55 89');
process.exit(r.status === 0 ? 0 : 1);
