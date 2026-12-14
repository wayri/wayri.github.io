(() => {
  'use strict';
  const $ = selector => document.querySelector('#emlab ' + selector);
  const frame = $('#antenna'), results = $('#results'), canvas = $('#fieldplot');
  const ctx = canvas.getContext('2d'), read = $('#readout'), scale = $('#scale');
  const captions = {
    array: $('#caption').textContent,
    'dual-feed': '27 Ã— 27 mm square on a 1 mm substrate. P1 and P2 mark the orthogonal feeds.',
    inset: 'The 22 mm patch selected from five lengths. The two slots are 1.2 mm wide and 7 mm deep.'
  };
  const choice = key => $(' [data-' + key + '][aria-pressed=true]').dataset[key];
  const rad = Math.PI / 180, clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
  let data, loading, study, size, cx, cy, peak, limit, image, scheduled;
  let x = 0, y = 0, angle = 0, yaw = -32, tilt = 22, drag;
  const stops = [[34,21,78],[54,80,150],[16,148,163],[63,203,136],[251,232,79]];
  function color(f) {
    const t = clamp(f,0,1)*4, i = Math.min(3, Math.floor(t));
    return 'rgb(' + stops[i].map((v,j) => Math.round(v+(stops[i+1][j]-v)*(t-i))).join(',') + ')';
  }
  function prepare() {
    const board = choice('board'), mode = choice('mode'), cases = data[board];
    study = board === 'array' ? cases[choice('scan')] : Object.values(cases)[0];
    const field = mode === 'E' || mode === 'H';
    $('#scan').hidden = board !== 'array';
    $('#outlines').hidden = !field;
    $('#az').hidden = mode !== 'cut';
    const freq = study.ghz + ' GHz Â· ';
    if (field) {
      const grid = study[mode], n = grid.length;
      limit = Math.max(...Object.values(cases).flatMap(d => d[mode].flat()));
      image = document.createElement('canvas');
      image.width = image.height = n;
      const g = image.getContext('2d');
      grid.forEach((row,j) => row.forEach((value,i) => {
        g.fillStyle = color(value/limit);
        g.fillRect(i,n-1-j,1,1);
      }));
      scale.textContent = freq + 'z = ' + study.z + ' mm Â· ' + n + ' Ã— ' + n + ' samples' +
        (board === 'array' ? ' Â· shared scan scale' : '') + ' Â· +Y up';
    } else {
      peak = Math.max(...study.far.flat());
      const index = study.far.flat().indexOf(peak);
      const theta = 2*Math.floor(index/181);
      scale.textContent = freq + 'relative |E| Â· sampled peak Î¸ ' + theta + 'Â°' +
        (theta ? ' Ï† ' + (index%181*2-180) + 'Â°' : '') + ' Â· normalized per run';
    }
    draw();
  }
  function refresh() {
    const board = choice('board'), view = choice('view'), sim = view === 'results';
    results.hidden = !sim;
    frame.style.display = sim ? 'none' : '';
    $('#caption').textContent = captions[board];
    $('#expand').hidden = sim && !results.requestFullscreen;
    if (!sim) {
      const url = new URL(frame.src);
      url.searchParams.set('src','/assets/demos/quick-emerge/'+board+'.kicad_pcb');
      url.searchParams.set('view',view);
      if (url.href !== frame.src) frame.src = url.href;
      $('#expand').href = url.href;
      return;
    }
    $('#expand').href = '#results';
    $('#caption').textContent = 'Saved FEM simulation Â· ' +
      (board === 'array' ? 'Coupled 2 Ã— 2 array.' : board === 'inset' ? 'Optimized 22 mm patch.' : 'Two ideal probes.') +
      ' Hover or tap to probe. Drag the 3D pattern to rotate. Arrow keys also work. Field coordinates use the board centre. Radiation shows relative field, not gain.';
    if (data) return prepare();
    read.textContent = 'Loading saved fieldsâ€¦';
    if (!loading) loading = fetch('/assets/demos/quick-emerge/fields.json')
      .then(r => { if (!r.ok) throw Error(); return r.json(); })
      .then(d => { data = d; if (!results.hidden) prepare(); })
      .catch(() => { loading = null; read.textContent = 'Could not load samples. Reopen Simulation to retry or download the data below.'; });
  }
  function path(points, stroke, fill) {
    ctx.beginPath();
    for (const p of points) ctx.lineTo(p[0],p[1]);
    if (fill) { ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); }
  }
  function label(text, px, py) {
    ctx.fillStyle = '#e3f1fc';
    ctx.fillText(text, px, py);
  }
  function dot(px, py) {
    ctx.beginPath(); ctx.arc(px,py,5,0,2*Math.PI);
    ctx.fillStyle = 'white'; ctx.fill(); ctx.strokeStyle = '#091523'; ctx.stroke();
  }
  function fieldMap(mode) {
    const grid = study[mode], n = grid.length-1, unit = mode === 'E' ? 'V/m' : 'A/m';
    const px = cx-size/2, py = cy-size/2, step = size/n;
    ctx.save(); ctx.beginPath(); ctx.rect(px,py,size,size); ctx.clip();
    ctx.drawImage(image,px-step/2,py-step/2,size+step,size+step);
    if ($('#outlines input').checked) for (const polygon of study.copper) {
      const points = [...polygon,polygon[0]].map(([u,v]) => [cx+size*u/study.span, cy-size*v/study.span]);
      ctx.lineWidth = 3; path(points,'#071328a0');
      ctx.lineWidth = 1.4; path(points,'#fff');
    }
    ctx.restore();
    const i = Math.round((x+.5)*n), j = Math.round((y+.5)*n);
    dot(px+i*step,py+(n-j)*step);
    const legend = ctx.createLinearGradient(px,0,px+size,0);
    stops.forEach((_,k) => legend.addColorStop(k/4,color(k/4)));
    ctx.fillStyle = legend; ctx.fillRect(px,py+size+14,size,8);
    ctx.textAlign = 'left'; label('0',px,py+size+39);
    ctx.textAlign = 'right'; label(limit.toPrecision(4)+' '+unit,px+size,py+size+39);
    const mm = k => ((k/n-.5)*study.span).toFixed(2);
    read.textContent = 'x '+mm(i)+' Â· y '+mm(j)+' mm   |'+mode+'| '+grid[j][i].toPrecision(5)+' '+unit;
  }
  function cut() {
    const phi = Number($('#az input').value);
    $('#az span').textContent = phi+'Â°';
    const radius = size/2;
    for (let i=1;i<=4;i++) {
      ctx.beginPath(); ctx.arc(cx,cy,radius*i/4,0,2*Math.PI);
      ctx.strokeStyle = '#405975'; ctx.stroke();
    }
    for (const a of [0,45,90,135]) {
      const dx = radius*Math.sin(a*rad), dy = radius*Math.cos(a*rad);
      path([[cx-dx,cy+dy],[cx+dx,cy-dy]],'#405975');
    }
    label('0Â°  +Z',cx,cy-radius-8); label('180Â°',cx,cy+radius+17);
    label('âˆ’90Â°',cx-radius-18,cy+4); label('90Â°',cx+radius+16,cy+4);
    const sample = a => study.far[Math.abs(a)/2][phi/2+(a<0?0:90)]/peak;
    function project(a) {
      const r = radius*sample(a);
      return [cx+r*Math.sin(a*rad),cy-r*Math.cos(a*rad)];
    }
    path(Array.from({length:181},(_,i)=>project(i*2-180)),'#5ee7d2','#4bd1bb33');
    dot(...project(angle));
    const value = sample(angle);
    read.textContent = 'Î¸ '+Math.abs(angle)+'Â° Â· Ï† '+(phi-(angle<0?180:0))+'Â° Â· '+value.toFixed(3)+
      ' of peak Â· '+(value ? (20*Math.log10(value)).toFixed(2) : 'âˆ’âˆž')+' dB';
  }
  function surface() {
    const a = yaw*rad, b = tilt*rad, r = size*.48;
    const project = (u,v,w) => {
      const h = Math.cos(a)*u-Math.sin(a)*v, d = Math.sin(a)*u+Math.cos(a)*v;
      return [cx+r*h,cy-r*(w*Math.cos(b)+d*Math.sin(b)),w*Math.sin(b)-d*Math.cos(b)];
    };
    for (const [axis,xyz] of [['X',[1,0,0]],['Y',[0,1,0]],['Z',[0,0,1]]]) {
      const p = project(...xyz);
      path([[cx,cy],p],'#748ca3'); label(axis,p[0],p[1]-6);
    }
    const faces = [];
    let last;
    for (let i=0;i<=90;i+=2) {
      const row = [], t = i*2*rad;
      for (let j=0;j<=180;j+=2) {
        const p = (j*2-180)*rad, v = study.far[i][j]/peak;
        const point = project(v*Math.sin(t)*Math.cos(p),v*Math.sin(t)*Math.sin(p),v*Math.cos(t));
        row.push(point);
        const k = j/2;
        if (last && k) {
          const quad = [last[k-1],last[k],point,row[k-1]];
          faces.push([quad.reduce((s,q)=>s+q[2],0),quad,v]);
        }
      }
      last = row;
    }
    ctx.lineWidth = .65;
    for (const [,quad,v] of faces.sort((a,b)=>a[0]-b[0])) path(quad,'#09152366',color(v));
    read.textContent = 'Drag to rotate Â· Radius and colour show relative |E| Â· violet 0 to yellow 1';
  }
  function draw() {
    if (!study || results.hidden) return;
    const ratio = Math.min(devicePixelRatio,2), w = canvas.clientWidth, h = canvas.clientHeight;
    canvas.width = Math.round(w*ratio); canvas.height = Math.round(h*ratio);
    ctx.scale(ratio,ratio); ctx.font = '13px system-ui'; ctx.textAlign = 'center';
    const mode = choice('mode');
    size = Math.min(w-(mode==='cut'?74:16), h-64);
    cx = w/2; cy = h/2-(mode==='E'||mode==='H'?20:0);
    if (mode==='surface') surface();
    else if (mode==='cut') cut();
    else fieldMap(mode);
  }
  function schedule() {
    if (!scheduled) scheduled = requestAnimationFrame(()=>{scheduled = null; draw();});
  }
  function probe(event) {
    if (!study) return;
    const box = canvas.getBoundingClientRect(), dx = event.clientX-box.left-cx, dy = event.clientY-box.top-cy;
    if (choice('mode')==='surface') {
      if (!drag) return;
      yaw += (dx-drag[0])*.5; tilt = clamp(tilt+(dy-drag[1])*.5,-90,90);
      drag = [dx,dy];
    } else if (choice('mode')==='cut') angle = 2*Math.round(Math.atan2(dx,-dy)/rad/2);
    else {
      if (Math.max(Math.abs(dx),Math.abs(dy)) > size/2) return;
      x = dx/size; y = -dy/size;
    }
    schedule();
  }
  canvas.onpointerdown = e => {
    canvas.setPointerCapture(e.pointerId);
    const box = canvas.getBoundingClientRect();
    drag = [e.clientX-box.left-cx,e.clientY-box.top-cy]; probe(e);
  };
  canvas.onlostpointercapture = () => {drag = null;};
  canvas.onpointermove = probe;
  canvas.onkeydown = e => {
    if (!study || !e.key.startsWith('Arrow')) return;
    e.preventDefault();
    const u = Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft');
    const v = Number(e.key==='ArrowUp')-Number(e.key==='ArrowDown');
    const n = study.E.length-1;
    if (choice('mode')==='surface') {yaw += u*5; tilt = clamp(tilt+v*5,-90,90);}
    else if (choice('mode')==='cut') angle = clamp(angle+(u-v)*2,-180,180);
    else { x = clamp(x+u/n,-.5,.5); y = clamp(y+v/n,-.5,.5); }
    schedule();
  };
  $('#reset').onclick = () => {
    x = y = angle = 0; yaw = -32; tilt = 22; $('#az input').value = 0; schedule();
  };
  $('#az input').oninput = $('#outlines input').onchange = schedule;
  $('#expand').onclick = event => {
    if (!results.hidden) {event.preventDefault(); results.requestFullscreen();}
  };
  document.querySelectorAll('#emlab button[aria-pressed]').forEach(button => {
    button.onclick = () => {
      button.parentNode.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed',String(b===button)));
      if (button.dataset.board) {x = y = angle = 0;}
      refresh();
    };
  });
  if (location.hash === '#simulation') $('[data-view="results"]').click();
  new ResizeObserver(schedule).observe(canvas);
})();
