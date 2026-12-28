'use strict';
const byId = id => document.getElementById(id);
const presets = {
  compact:{width:2100,height:2250,depth:550,radius:180,doors:3},
  standard:Wardrobe.defaults,
  wide:{width:3200,height:2600,depth:650,radius:300,doors:5}
};
const fields = [
  ['width','柜宽',1200,4200], ['height','柜高',1800,3000],
  ['depth','进深',450,800], ['radius','圆弧半径',90,350]
];
let view='iso', doors=4, model=null, svg='';
const byPreset=document.querySelectorAll('[data-set]');
const byView=document.querySelectorAll('[data-view]');

for (const [key,name,min,max] of fields) {
  const field=document.createElement('div');
  field.className='param';
  field.innerHTML=`<div class="row">
    <label for="${key}">${name}</label>
    <div class="field"><input type="number" id="${key}" aria-label="${name}（毫米）" inputmode="numeric" min="${min}" max="${max}" step="1"><span>mm</span></div>
  </div>
  <input id="slide-${key}" type="range" aria-label="滑动调整${name}" min="${min}" max="${max}" step="1">`;
  byId('params').append(field);
  const box=byId(key), slider=byId('slide-'+key);
  slider.oninput=()=>{box.value=slider.value;render()};
  box.oninput=()=>{if(box.value&&box.validity.valid) slider.value=box.value;render()};
}
function applyPreset(id) {
  const src=presets[id];
  for (const [key] of fields) byId(key).value=byId('slide-'+key).value=src[key];
  doors=src.doors;
  render();
}
function render() {
  const params={doors};
  for(const [key] of fields) params[key]=byId(key).valueAsNumber;
  byId('doors').textContent=doors;
  byId('minus').disabled=doors<=2;
  byId('plus').disabled=doors>=8;
  for (const b of byPreset) b.setAttribute('aria-pressed',String(Object.keys(params).every(k=>params[k]===presets[b.dataset.set][k])));
  for (const b of byView) b.setAttribute('aria-pressed',String(b.dataset.view===view));
  const angle=Number(byId('angle').value);
  byId('degree').textContent=angle+'°';
  byId('rotate').style.display=view==='iso'?'flex':'none';
  try {
    model=Wardrobe.generate(params);
  } catch(e) {
    model=null;
    byId('notice').hidden=false;
    byId('notice').textContent=e.message+' 预览保留上一次有效尺寸。';
    byId('saveSvg').disabled=byId('saveModel').disabled=true;
    return;
  }
  byId('notice').hidden=true;
  byId('saveSvg').disabled=byId('saveModel').disabled=false;
  const metrics=Wardrobe.getMetrics(params);
  byId('end').textContent=metrics.end;
  byId('doorWidth').textContent=Number(metrics.doorWidth.toFixed(2));
  byId('parts').textContent=model.parts.length;
  svg=drawWardrobe(model,metrics,view,angle);
  byId('scene').innerHTML=svg;
}
for (const b of byPreset) b.onclick=()=>applyPreset(b.dataset.set);
for (const b of byView) b.onclick=()=>{view=b.dataset.view;render()};
byId('angle').oninput=render;
byId('plus').onclick=()=>{doors++;render()};
byId('minus').onclick=()=>{doors--;render()};
byId('reset').onclick=()=>{view='iso';byId('angle').value=26;applyPreset('standard')};
function save(text,type,file) {
  if(!model)return;
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([text],{type}));
  a.download=file;
  document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),3000);
}
byId('saveSvg').onclick=()=>save(svg,'image/svg+xml','wardrobe-'+view+'.svg');
byId('saveModel').onclick=()=>save(JSON.stringify(model,null,2),'application/json','wardrobe.json');
applyPreset('standard');
