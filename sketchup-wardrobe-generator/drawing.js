/* The same millimetre outlines drive every view. No external 3D engine is needed. */
(function () {
  'use strict';
  const fix = n => +n.toFixed(2);
  const defs = `<defs>
    <linearGradient id="porcelain" x2=".95" y2=".75"><stop stop-color="#fffaf0"/><stop offset=".5" stop-color="#eee3d2"/><stop offset="1" stop-color="#d5c5ae"/></linearGradient>
    <linearGradient id="walnut" x2="0" y2="1"><stop stop-color="#775039"/><stop offset=".28" stop-color="#bc8954"/><stop offset=".58" stop-color="#92613e"/><stop offset="1" stop-color="#b7804f"/></linearGradient>
    <linearGradient id="handle"><stop stop-color="#815128"/><stop offset=".45" stop-color="#f9d492"/><stop offset="1" stop-color="#946537"/></linearGradient>
    <radialGradient id="floor"><stop stop-color="#4a3923" stop-opacity=".26"/><stop offset="1" stop-color="#6a4f2b" stop-opacity="0"/></radialGradient>
    <pattern id="grain" width="8" height="120" patternUnits="userSpaceOnUse"><path d="M2 0Q4 48 2 120M6 0Q4 69 6 120" stroke="#3b271c" stroke-opacity=".13" fill="none" stroke-width=".9"/></pattern>
  </defs>`;
  const poly = (points, fill, stroke = 'none', thickness = .65) =>
    '<polygon points="' + points.map(p => p.map(fix).join(',')).join(' ') +
    '" fill="' + fill + '" stroke="' + stroke + '" stroke-linejoin="round" stroke-width="' + thickness + '"/>';
  function rule(x1,y1,x2,y2,stroke='#75847a',width=1) {
    return `<line x1="${fix(x1)}" y1="${fix(y1)}" x2="${fix(x2)}" y2="${fix(y2)}" stroke="${stroke}" stroke-width="${width}"/>`;
  }
  const label = (x,y,t,size=22) => `<text x="${fix(x)}" y="${fix(y)}" text-anchor="middle" fill="#264d43" font-size="${size}" font-weight="600">${t}</text>`;
  function measure(x,y,len,caption,vertical=false) {
    return `<g transform="translate(${fix(x)} ${fix(y)}) rotate(${vertical?-90:0})">` +
      rule(0,0,len,0) + rule(0,-7,0,7) + rule(len,-7,len,7) +
      rule(-4,4,4,-4) + rule(len-4,4,len+4,-4) + label(len/2,-10,caption,vertical?23:Math.min(23,(len-5)/(.57*String(caption).length))) + '</g>';
  }
  function draw(model,metrics,view,angle) {
    const {parameters:s,parts} = model;
    const {width:w,depth:d,height:h,radius:r} = s;
    const flat=view==='plan', iso=view==='iso';
    const yaw=(iso?angle:0)*Math.PI/180, tilt=(iso?14:0)*Math.PI/180;
    const cos=Math.cos(yaw),sin=Math.sin(yaw),up=Math.sin(tilt),across=Math.cos(tilt);
    const span=flat?w:w*cos+d*sin;
    const rise=flat?d:h*across+(d*cos+w*sin)*up;
    const k=Math.min(650/span,(flat?300:378)/rise);
    const left=410-span*k/2, top=245-rise*k/2;
    function map([x,y],z=0) {
      if (flat) return [left+x*k,top+(d-y)*k];
      return [left+(x*cos+(d-y)*sin)*k,top+((h-z)*across+((w-x)*sin+(d-y)*cos)*up)*k];
    }
    const canvas = flat ? 840 : Math.max(460, Math.ceil(span*k+182));
    const markup = [`<svg xmlns="http://www.w3.org/2000/svg" width="${canvas}" height="500" viewBox="${420-canvas/2} 0 ${canvas} 500" font-family="Arial,Microsoft YaHei,sans-serif" role="img" aria-label="圆弧衣柜${flat?'俯视':iso?'立体':'正面'}示意，柜宽 ${w} 毫米，${s.doors} 扇平开门"><title>圆弧衣柜 · ${w} × ${h} × ${d} mm · R${r}</title>`, defs];
    const push = (...shapes) => markup.push(...shapes);
    if(flat) {
      const cap=parts.find(p=>p.name==='Cap').xy;
      push(poly(cap.map(p=>map(p)),'#eadbc4','#6f614e',1.6));
      for(const p of parts.filter(p=>/^(Body|Upper curved|Door|Pull)/.test(p.name))) {
        push(poly(p.xy.map(pt=>map(pt)),{base:'#d5ddd1',ivory:'#fff9ed',brass:'#b88642'}[p.finish],'#766752',.85));
      }
      const [cx,cy]=map([r,r]),[ax,ay]=map([r-r/Math.SQRT2,r-r/Math.SQRT2]);
      push(rule(cx,cy,ax,ay,'#a64d25',1.6),rule(ax,ay,left-6,top+d*k+39,'#a64d25',1.6),
        label(left,top+d*k+63,'R '+r),label(left+k*(w+metrics.end)/2,top+d*k/2+6,s.doors+' 扇平开门',18));
      push(measure(left,top-26,w*k,w),measure(left+w*k+55,top+d*k,d*k,d,true));
    } else {
      const bottom = top+rise*k;
      push(`<ellipse cx="424" cy="${bottom-5}" rx="${span*k*.67}" ry="30" fill="url(#floor)"/>`);
      if(iso) push(poly([[0,d],[0,0],[w,0],[w,d]].map(p=>map(p)),'#89674318'));
      function renderPart(p) {
        const {name,xy,z,finish}=p, z1=z+p.height;
        const curved=name.includes('curved front');
        const front=finish==='ivory'?'url(#porcelain)':finish==='brass'?'url(#handle)':finish==='oak'?'url(#walnut)':'#7e6851';
        const topColor={oak:'#d4a779',ivory:'#fff9ed',base:'#ab947d',brass:'#d2aa65'}[finish];
        const sideColor={oak:'#7a5031',ivory:'#c9b9a1',base:'#906643',brass:'#926132'}[finish];
        const upper=xy.map(pt=>map(pt,z1));
        for(let i=0;i<xy.length;i++) {
          const j=(i+1)%xy.length, a=xy[i], b=xy[j];
          const dx=b[0]-a[0],dy=b[1]-a[1];
          if(dx*cos-dy*sin<.001) continue;
          if(curved && i>25) continue;
          let paint=dx===0?sideColor:front;
          const edge=[map(a,z),map(b,z),upper[j],upper[i]];
          const round=dy!==0 && dx!==0;
          if(round){
            const f=dx/Math.hypot(dx,dy);
            const light=.81+.18*f+.065*Math.sin(3.85*f);
            const rgb=(curved?[251,239,219]:finish==='oak'?[192,139,95]:[237,225,204]).map(v=>Math.min(255,Math.round(v*light)));
            paint='rgb('+rgb.join(',')+')';
          }
          push(poly(edge, paint, round ? paint : '#756045', round ? .65 : finish==='brass' ? .6 : .46));
          if(finish==='oak'||(name==='Body'&&dx===0)) push(poly(edge,'url(#grain)'));
          if(curved) {
            const n=Math.max(1,Math.round(Math.hypot(dx,dy)/17));
            for(let q=0;q<n;q++) {
              const pt=[a[0]+dx*q/n,a[1]+dy*q/n];
              const [x,y]=map(pt,z);
              push(rule(x,y,x,map(pt,z1)[1],'#6f503135',.9),rule(x+.9,y,x+.9,map(pt,z1)[1],'#fffaf580',.6));
            }
          }
        }
        if(iso) push(poly(upper,topColor,'#837158',.52));
      }
      // Render the body first, then its hardware and the rounded end on the near side.
      const order=['Plinth','Body','Door','Pull','Lower core','Lower curved','Niche back','Niche sill','Niche shelf','Niche head','Upper core','Upper curved','Cap'];
      for(const prefix of order) for(const p of parts.filter(p=>p.name.startsWith(prefix))) renderPart(p);
      if(!iso){
        push(measure(left,top-19,w*k,w),measure(left+w*k+32,bottom,h*k,h,true));
        const unitPitch=k*metrics.pitch;
        push(measure(left,bottom+40,metrics.end*k,metrics.end),measure(left+metrics.end*k,bottom+40,unitPitch,Number(metrics.pitch.toFixed(2))));
      }else{
        const ox=left-45, oy=bottom-18;
        push(rule(ox,oy,ox+29*cos,oy-29*sin*up,'#ac5a2a',2),rule(ox,oy,ox-29*sin,oy-29*cos*up,'#337567',2),rule(ox,oy,ox,oy-30,'#415344',2));
        push(label(420,481,w+' × '+h+' × '+d+' mm   /   R '+r,19));
      }
    }
    push('</svg>');
    return markup.join('');
  }
  if (typeof window!=='undefined') window.drawWardrobe=draw;
  if (typeof module==='object' && module.exports) module.exports=draw;
})();
