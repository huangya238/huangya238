const test = require('node:test');
const assert = require('node:assert/strict');
const { measure, limits } = require('./geometry.js');

test('chairs tucked in, half out and fully pulled out', () => {
  for (const [pull, a, b] of [[0, 1000, 1380], [300, 700, 1080], [600, 400, 780]]) {
    assert.equal(measure('A', pull).clear, a);
    assert.equal(measure('B', pull).clear, b);
  }
});

test('the sofa moves by 380 mm while the room stays fixed', () => {
  for (let i = limits.min; i <= limits.max; i += limits.step) {
    const a = measure('A', i);
    const b = measure('B', i);
    assert.equal(b.clear - a.clear, 380);
    assert.equal(a.lounge - b.lounge, 380);
    assert.equal(a.clear + a.lounge + i, 3020);
    assert.equal(a.chair + a.clear, a.sofa);
    assert.equal(b.chair + b.clear, b.sofa);
  }
});

test('drag bounds, snapping and invalid inputs', () => {
  assert.equal(measure('A', -99).pull, 0);
  assert.equal(measure('B', 6040).pull, 600);
  assert.equal(measure('B', 196).pull, 200);
  assert.throws(() => measure('C', 0), RangeError);
  assert.throws(() => measure('A', NaN), TypeError);
});
