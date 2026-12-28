/* Millimetre geometry shared by the browser demo and Node. See wardrobe.py. */
(function () {
  'use strict';

  const defaults = Object.freeze({
    width: 2400, height: 2480, depth: 600, radius: 200, doors: 4
  });
  const limits = {
    width:  ['柜宽', 1200, 4200],
    height: ['柜高', 1800, 3000],
    depth:  ['进深', 450, 800],
    radius: ['圆弧半径', 90, 350],
    doors:  ['门扇数量', 2, 8]
  };

  // Python round() resolves exact half-integer heights towards the even integer.
  function roundHeight(n) {
    const below = Math.floor(n);
    return n - below === 0.5 ? below + below % 2 : Math.round(n);
  }

  function getMetrics(params = defaults) {
    if (!params || typeof params !== 'object' || Array.isArray(params)) {
      throw new TypeError('请提供柜宽、柜高、进深、圆弧半径和门扇数量。');
    }
    for (const [key, [name, min, max]] of Object.entries(limits)) {
      const value = params[key];
      if (!Number.isInteger(value) || value < min || value > max) {
        const unit = key === 'doors' ? '扇' : '毫米';
        throw new RangeError(`${name}应为 ${min}–${max} ${unit}，请填写整数。`);
      }
    }
    const {width, height, radius, doors} = params;
    const end = Math.max(420, radius + 100);
    const pitch = (width - end) / doors;
    if (pitch < 260 || pitch > 720) {
      const tip = pitch < 260 ? '减少门扇数量或增加柜宽' : '增加门扇数量或减小柜宽';
      throw new RangeError(`每扇门占宽应为 260–720 毫米，请${tip}。`);
    }
    return {
      end, pitch, doorWidth: pitch - 4,
      low: roundHeight(height * 0.34), high: roundHeight(height * 0.72)
    };
  }

  function validate(params = defaults) {
    getMetrics(params);
    return true;
  }

  // Offsets use concentric arcs, preserving the curved front's 20 mm thickness.
  function arc(radius, inset = 0) {
    const r = radius - inset;
    return Array.from({length: 25}, (_, i) => {
      const angle = i * Math.PI / 48;
      return [radius - r * Math.cos(angle), radius - r * Math.sin(angle)];
    });
  }

  function generate(params = defaults) {
    const {end, pitch, low, high} = getMetrics(params);
    const {width, height, depth, radius, doors} = params;
    const parameters = {width, height, depth, radius, doors};
    const parts = [];

    function add(name, finish, z, height, points) {
      const xy = points.map(([x, y]) => [Number(x.toFixed(3)), Number(y.toFixed(3))]);
      parts.push({name, finish, z, height, xy});
    }
    function box(name, finish, x1, y1, x2, y2, z, height) {
      add(name, finish, z, height, [[x1, y1], [x2, y1], [x2, y2], [x1, y2]]);
    }
    function curved(x, inset = 0, back = depth) {
      return [[inset, back], ...arc(radius, inset), [x, inset], [x, back]];
    }

    add('Plinth', 'base', 0, 75, curved(width - 20, 35));
    add('Cap', 'ivory', height - 30, 30, curved(width));
    for (const [label, bottom, top] of [['Lower', 75, low], ['Upper', high, height - 30]]) {
      add(label + ' core', 'oak', bottom, top - bottom, curved(end - 2, 22));
      const shell = [
        [0, depth], ...arc(radius), [end - 2, 0], [end - 2, 20],
        ...arc(radius, 20).reverse(), [20, depth]
      ];
      add(label + ' curved front', 'ivory', bottom + 2, top - bottom - 4, shell);
    }
    box('Niche back', 'oak', 0, depth - 18, end, depth, low + 20, high - low - 40);
    add('Niche sill', 'oak', low, 20, curved(end));
    add('Niche head', 'oak', high - 20, 20, curved(end));
    add('Niche shelf', 'oak', Math.floor((low + high) / 2) - 10, 20, curved(end, 0, depth - 18));
    box('Body', 'base', end, 22, width, depth, 75, height - 105);
    for (let i = 0; i < doors; i++) {
      const x1 = end + i * pitch + 2;
      const x2 = end + (i + 1) * pitch - 2;
      box('Door ' + (i + 1), 'ivory', x1, 0, x2, 20, 77, height - 109);
      const x = i % 2 ? x1 + 32 : x2 - 32;
      box('Pull ' + (i + 1), 'brass', x - 6, -20, x + 6, 0, 950, 220);
    }
    return {schema: 'wardrobe-1', unit: 'mm', parameters, parts};
  }

  const api = Object.freeze({defaults, validate, getMetrics, generate});
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.Wardrobe = api;
})();
