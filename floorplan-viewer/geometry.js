// All plan coordinates are in millimetres. North is up, x grows towards the TV.
(function (root) {
  'use strict';
  const table = Object.freeze({ x: 1920, y: 1350, width: 900, height: 2100 });
  const chairDepth = 460;
  const sofaDepth = 920;
  const tvLeft = 7220;
  const limits = Object.freeze({ min: 0, max: 600, step: 10 });
  const layouts = Object.freeze({ A: 4280, B: 4660 });

  function measure(plan, offset) {
    if (!Object.hasOwn(layouts, plan)) throw new RangeError('Unknown plan');
    if (!Number.isFinite(offset)) throw new TypeError('A finite offset is required');
    const rounded = Math.round(offset / limits.step) * limits.step;
    const pull = Math.min(limits.max, Math.max(limits.min, rounded));
    const sofa = layouts[plan];
    const chair = table.x + table.width + chairDepth + pull;
    return { pull, chair, sofa, clear: sofa - chair, lounge: tvLeft - sofa - sofaDepth };
  }

  const api = Object.freeze({ table, limits, chairDepth, sofaDepth, tvLeft, measure });
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Floorplan = api;
})(typeof window === 'undefined' ? null : window);
