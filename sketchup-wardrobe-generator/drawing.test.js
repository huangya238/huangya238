const {test} = require('node:test');
const assert = require('node:assert/strict');
const {generate, getMetrics, defaults} = require('./geometry.js');
const draw = require('./drawing.js');

test('Render finite, self-contained SVG for every mode and size preset', () => {
  for (const size of [
    defaults,
    {width:2100,height:2250,depth:550,radius:180,doors:3},
    {width:3200,height:2600,depth:650,radius:300,doors:5},
    {width:4200,height:1800,depth:450,radius:90,doors:8},
    {width:1200,height:3000,depth:800,radius:350,doors:2}
  ]) {
    const model=generate(size), before=JSON.stringify(model);
    for (const [kind,angle] of [['iso',0],['iso',26],['iso',78],['front',0],['plan',0]]) {
      const file=draw(model,getMetrics(size),kind,angle);
      assert.match(file,/^<svg .*<polygon .*<\/svg>$/s);
      assert.doesNotMatch(file,/NaN|Infinity|undefined|<script|href=/);
      assert.ok(file.includes(size.width+' × '+size.height+' × '+size.depth));
      for(const [,id] of file.matchAll(/url\(#([a-z]+)\)/gi)) assert.ok(file.includes('id="'+id+'"'));
    }
    assert.equal(JSON.stringify(model),before);
  }
});

test('Elevation reports pitch and plan reports radius and depth', () => {
  const model=generate(), m=getMetrics();
  const elevation=draw(model,m,'front',0), plan=draw(model,m,'plan',0);
  assert.ok(elevation.includes('>495</text>') && elevation.includes('>2480</text>'));
  assert.ok(plan.includes('>R 200</text>') && plan.includes('>600</text>'));
});
