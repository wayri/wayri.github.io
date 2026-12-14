const test = require('node:test');
const assert = require('node:assert/strict');
const studies = require('../assets/demos/quick-emerge/fields.json');

test('every antenna has a complete finite field grid and angular sweep', () => {
  for (const [board, cases] of Object.entries({'dual-feed':['paper'], inset:['tune'], array:['0','35']})) {
    for (const key of cases) {
      const d = studies[board][key];
      const n = d.E.length;
      assert.ok(n > 1 && n % 2 === 1 && d.span > 0 && d.ghz > 0);
      for (const [grid,h,w] of [[d.E,n,n],[d.H,n,n],[d.far,91,181]]) {
        assert.equal(grid.length,h);
        assert.ok(grid.every(row => row.length === w && row.every(v => Number.isFinite(v) && v >= 0)));
        assert.ok(Math.max(...grid.flat()) > 0);
      }
      assert.equal(d.copper.length,board === 'array' ? 4 : 1);
    }
  }
});

test('35 degree command peaks at theta 22 and phi 0 on the saved grid', () => {
  const {far} = studies.array['35'];
  assert.equal(far[11][90], Math.max(...far.flat()));
});
