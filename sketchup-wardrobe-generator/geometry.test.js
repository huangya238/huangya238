'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {defaults, validate, getMetrics, generate} = require('./geometry.js');

test('默认模型与 Python 发布样例逐个部件相同', () => {
  assert.deepEqual(generate(), require('./wardrobe.json'));
  assert.deepEqual(getMetrics(), {
    end: 420, pitch: 495, doorWidth: 491, low: 843, high: 1786
  });
});

test('按 Python 的偶数舍入规则计算开放格标高', () => {
  assert.equal(getMetrics({...defaults, height: 1825}).low, 620);
  assert.equal(getMetrics({...defaults, height: 1875}).low, 638);
});

test('允许门扇占宽恰好为 260 或 720 毫米，越界时提示调整方向', () => {
  assert.equal(getMetrics({...defaults, width: 1200, doors: 3}).pitch, 260);
  assert.equal(getMetrics({...defaults, width: 1860, doors: 2}).pitch, 720);
  assert.throws(() => generate({...defaults, width: 1200, doors: 4}), /减少门扇数量/);
  assert.throws(() => generate({...defaults, width: 1861, doors: 2}), /增加门扇数量/);
});

test('拒绝缺失参数、非整数、字符串和超界尺寸', () => {
  for (const bad of [null, {}, [], '2400']) assert.throws(() => validate(bad), /柜宽/);
  for (const change of [
    {width: 1199}, {width: 4201}, {height: 1799}, {height: 3001}, {height: '2480'},
    {depth: 449}, {depth: 801}, {radius: 89}, {radius: 351}, {radius: NaN},
    {doors: 1}, {doors: 9}, {doors: 3.5}, {doors: true}
  ]) {
    assert.throws(() => validate({...defaults, ...change}), /整数/);
  }
});

test('检查轮廓方向、尺寸边界、门缝与群组名', () => {
  for (const size of [
    {width: 1200, height: 1800, depth: 450, radius: 90, doors: 2},
    {width: 4200, height: 3000, depth: 800, radius: 350, doors: 8},
    {width: 3202, height: 2567, depth: 555, radius: 325, doors: 7}
  ]) {
    assert.equal(validate(size), true);
    const {parts} = generate(size);
    assert.equal(parts.length, 11 + size.doors * 2);
    assert.equal(new Set(parts.map(p => p.name)).size, parts.length);
    const doors = parts.filter(p => p.name.startsWith('Door '));
    assert.equal(doors.length, size.doors);
    for (let i = 1; i < doors.length; i++) {
      const gap = doors[i].xy[0][0] - doors[i - 1].xy[1][0];
      assert.ok(Math.abs(gap - 4) < 1e-8);
    }
    for (const {z, height, xy} of parts) {
      assert.ok(z >= 0 && height > 0 && z + height <= size.height);
      let twiceArea = 0;
      xy.forEach(([x, y], i) => {
        assert.ok(x >= 0 && x <= size.width && y >= -20 && y <= size.depth);
        const [nx, ny] = xy[(i + 1) % xy.length];
        twiceArea += x * ny - nx * y;
      });
      assert.ok(twiceArea > 0);
    }
  }
});
