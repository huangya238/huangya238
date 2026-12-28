'use strict';
const { measure, chairDepth, table, sofaDepth } = window.Floorplan;
const byId = id => document.getElementById(id);
const svg = byId('plan');
const slider = byId('slider');
const route = byId('route');
const moving = byId('moving');
const buttons = document.querySelectorAll('[data-plan]');
let plan = 'A';

// Geometry is rendered in model space. Only the SVG viewBox scales with the screen.
function add(parent, tag, attributes) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  parent.append(node);
  return node;
}
function box(parent, x, y, width, height, rx, fill, stroke = 'none') {
  return add(parent, 'rect', { x, y, width, height, rx, fill, stroke, 'stroke-width': 10 });
}
function disc(parent, cx, cy, r, fill, stroke = 'none') {
  return add(parent, 'circle', { cx, cy, r, fill, stroke, 'stroke-width': 10 });
}

const dining = byId('dining');
box(dining, table.x, table.y, table.width, table.height, 105, '#cca679', '#956d48');
box(dining, table.x + 32, table.y + 32, table.width - 64, table.height - 64, 76, '#d6b58d');
for (const cy of [1700, 2400, 3100]) {
  for (const side of [-1, 1]) {
    const right = side === 1;
    const x = right ? table.x + table.width : table.x;
    const chair = add(right ? moving : dining, 'g', { transform: 'translate(' + x + ' ' + cy + ') scale(' + side + ' 1)' });
    box(chair, 0, -235, chairDepth, 470, 108, right ? '#e39961' : '#e3d6be', right ? '#995635' : '#907a63');
    box(chair, chairDepth - 84, -207, 80, 414, 40, right ? '#a95231' : '#a9987a');
    disc(dining, 2370 + side * 245, cy, 135, '#fffaf2', '#bc996e');
    disc(dining, 2370 + side * 245, cy, 95, '#f6ede0', '#dac5a6');
  }
}
disc(dining, 2370, 2400, 83, '#66866c');
const living = byId('living');
box(living, 270, 920, 2230, 2960, 64, '#dfded2', '#cac9b9');
box(living, 345, 995, 2080, 2810, 44, '#e9e7db', '#d2d0c0');
box(living, 0, 1130, sofaDepth, 2540, 110, '#94a79c', '#69847a');
for (const y of [1310, 2040, 2770]) {
  box(living, 136, y, 766, 725, 74, '#b8c6b8', '#8ba091');
  box(living, 40, y, 215, 725, 62, '#a8bbab', '#7d988c');
}
for (const y of [1530, 3250]) {
  const pillow = box(living, 215, y - 165, 330, 330, 60, '#f6eee0', '#a7b1a6');
  pillow.setAttribute('transform', 'rotate(' + (y < 2000 ? 14 : -14) + ' 380 ' + y + ')');
}
disc(living, 1710, 2400, 378, '#b18c65', '#906c49');
disc(living, 1710, 2400, 348, '#ceb392');
box(living, 1580, 2210, 180, 270, 10, '#fffaf1').setAttribute('transform', 'rotate(15 1670 2345)');
disc(living, 1840, 2530, 68, '#f5ece0');
disc(living, 1840, 2530, 47, '#815d42');

function render() {
  const shift = Number(slider.value);
  const { pull, clear, chair, sofa } = measure(plan, shift);
  const mid = (chair + sofa) / 2;
  moving.setAttribute('transform', 'translate(' + pull + ' 0)');
  living.setAttribute('transform', 'translate(' + sofa + ' 0)');
  byId('passage').setAttribute('x', chair);
  byId('passage').setAttribute('width', clear);
  byId('path').setAttribute('d', `M2550 4760 V4440 Q2550 4140 2850 4140 H${mid - 270} Q${mid} 4140 ${mid} 3870 V1020 Q${mid} 720 ${mid-300} 720 H1280 Q1000 720 1000 440 V60`);
  byId('path').style.display = route.checked ? '' : 'none';
  byId('ticks').setAttribute('d', `M${chair} 2120 V1840 M${chair} 1980 H${sofa} M${sofa} 2120 V1840`);
  byId('chip').setAttribute('transform', 'translate(' + mid + ' 1630)');
  byId('distance').textContent = clear;
  byId('clear').textContent = clear;
  byId('pull').textContent = pull + ' mm';
  slider.setAttribute('aria-valuetext', pull + ' 毫米');
  for (const button of buttons) {
    const id = button.dataset.plan;
    const selected = id === plan;
    button.setAttribute('aria-pressed', selected);
    const metrics = measure(id, shift);
    const row = byId('row' + id);
    row.classList.toggle('active', selected);
    row.cells[1].textContent = metrics.clear;
    row.cells[2].textContent = metrics.lounge;
  }
}
for (const button of buttons) button.onclick = () => { plan = button.dataset.plan; render(); };
slider.oninput = route.onchange = render;
byId('reset').onclick = () => { plan = 'A'; slider.value = 300; route.checked = true; render(); };

let drag = null;
function modelX(e) {
  return new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()).x;
}
moving.onpointerdown = e => {
  if (drag || e.button !== 0) return;
  moving.setPointerCapture(e.pointerId);
  drag = { id: e.pointerId, start: modelX(e), pull: Number(slider.value) };
};
moving.onpointermove = e => {
  if (drag && drag.id === e.pointerId) {
    slider.value = measure(plan, drag.pull + modelX(e) - drag.start).pull;
    render();
  }
};
moving.onlostpointercapture = () => { drag = null; };
render();
