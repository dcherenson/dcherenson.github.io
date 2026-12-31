// exp(At) for 2x2 real A. The traceless part N satisfies N² = disc I.
function flow([a,b,c,d], [x,y], t) {
  const h = (a+d)/2, k = (a-d)/2, disc = k*k+b*c;
  const r = Math.sqrt(Math.abs(disc)), e = Math.exp(h*t);
  let u, v;
  if (disc > 0) {
    // Combine exponents before evaluation to avoid overflowing cosh.
    u = (Math.exp((h+r)*t) + Math.exp((h-r)*t))/2;
    v = Math.exp((h-r)*t)*Math.expm1(2*r*t)/(2*r);
  } else {
    u = e*Math.cos(r*t);
    v = e*(r ? Math.sin(r*t)/r : t);
  }
  return [u*x+v*(k*x+b*y), u*y+v*(c*x-k*y)];
}

function tests([a,b,c,d], s) {
  const h = (a+d)/2, k = (a-d)/2;
  const rate = w => h + Math.hypot(k,(b/w+c*w)/2);
  return [h + Math.sqrt(Math.max(0,k*k+b*c)), rate(1), rate(s)];
}

function startLab() {
  const $ = id => document.getElementById(id);
  const blue = '#0645ad', rust = '#a13c09', grid = '#d5dce3';
  const examples = [
    [-1,4,0,-2, 1,1,0,0, 4],
    [-1,0,0,-2, 1,1,-1,0, 1],
    [-1,3,-3,-1, 1,1,-1,0, 1],
    [0.5,0,0,-1, 1,1,-1,1, 1]
  ];
  const inputs = ['A11','A12','A21','A22','P1','P2','Q1','Q2'].map((label,i) => {
    const input = document.createElement('input');
    Object.assign(input, {type:'number',min:-5,max:5,step:'any',required:true});
    input.setAttribute('aria-label',label);
    $(i<4 ? 'matrix' : i<6 ? 'first' : 'second').append(input);
    input.oninput = () => { $('example').selectedIndex = 4; build(); };
    return input;
  });
  const fmt = n => Math.abs(n)<1e-9 ? '0' : Math.abs(n)>=1000 || Math.abs(n)<.01
    ? n.toExponential(1) : n.toFixed(3);
  const line = (x,y,X,Y,color=grid,dash='') =>
    `<line x1="${x}" y1="${y}" x2="${X}" y2="${Y}" stroke="${color}" stroke-dasharray="${dash}"/>`;
  const label = (x,y,t,color='#454e58',anchor='middle') =>
    `<text x="${x}" y="${y}" text-anchor="${anchor}" fill="${color}">${t}</text>`;
  const dot = ([x,y],color) => `<circle cx="${x}" cy="${y}" r="4" fill="${color}" stroke="white"/>`;
  const path = (points,color,dash='') =>
    `<polyline points="${points.join(' ')}" fill="none" stroke="${color}" stroke-width="2" stroke-dasharray="${dash}"/>`;
  let sample, phase, chart, frame, last;
  function stop() {
    cancelAnimationFrame(frame);
    frame = null;
    $('play').textContent = 'Play';
  }
  function draw() {
    const t = +$('time').value;
    const {p,q,u,v} = sample(t);
    const P = phase(p), Q = phase(q);
    $('clock').textContent = t.toFixed(2)+' s';
    $('regular').textContent = fmt(u);
    $('weighted').textContent = fmt(v);
    $('positions').innerHTML = line(...P,...Q,'#242424','4 3') +
      dot(P,blue)+dot(Q,rust)+label(P[0]+9,P[1]-6,'P',blue)+label(Q[0]-9,Q[1]+13,'Q',rust);
    $('marker').innerHTML = line(chart(t,0)[0],15,chart(t,0)[0],232,'#505050','3 3')+
      dot(chart(t,u),blue)+dot(chart(t,v),rust);
  }
  function build() {
    stop();
    const invalid = inputs.some(i => !i.validity.valid);
    $('play').disabled = $('time').disabled = invalid;
    if (invalid) {
      $('diagnosis').textContent = 'Enter a number from −5 to 5 in each field to update the plots.';
      return;
    }
    const A = inputs.slice(0,4).map(i => +i.value);
    const [x,y,X,Y] = inputs.slice(4).map(i => +i.value);
    const s = +$('stretch').value, z = $('transform').checked;
    const [alpha,eu,weighted] = tests(A,s);
    $('scale').textContent = s;
    $('weight').textContent = s*s;
    function status(name, value) {
      const result = document.createElement('span');
      const title = document.createElement('strong');
      title.textContent = name;
      result.append(title, fmt(value) + (value < -1e-9 ? ' (passes)' : ' (fails)'));
      return result;
    }
    const coincident = x===X && y===Y;
    $('diagnosis').replaceChildren(
      status('Stability · max Re λ(A)', alpha),
      status('Euclidean · λmax(S)', eu),
      status('Metric · λmax(sym F)', weighted)
    );
    if (coincident) $('diagnosis').append('States coincide. Both separations are zero.');
    const radius = 42*Math.min(1,s);
    $('ellipse').innerHTML = line(14,48,126,48)+line(70,2,70,94)+
      `<circle cx="70" cy="48" r="${radius}" stroke="${blue}" stroke-width="2" fill="none"/>
       <ellipse cx="70" cy="48" rx="${radius}" ry="${radius/s}" fill="none" stroke="${rust}" stroke-width="2" stroke-dasharray="5 3"/>`+
      label(70,110,'Unit lengths');
    sample = t => {
      const p = flow(A,[x,y],t), q = flow(A,[X,Y],t);
      const [dx,dy] = flow(A,[x-X,y-Y],t);
      const ratio = w => coincident ? 0 : Math.hypot(dx,w*dy)/Math.hypot(x-X,w*(y-Y));
      return {p,q,u:ratio(1),v:ratio(s)};
    };
    const rows = Array.from({length:401},(_,i) => sample(i/100));
    const stretch = z ? s : 1;
    const extent = Math.max(.001,...rows.flatMap(({p,q}) =>
      [Math.abs(p[0]),Math.abs(p[1]*stretch),Math.abs(q[0]),Math.abs(q[1]*stretch)]));
    const high = 1.08*Math.max(1,...rows.flatMap(r => [r.u,r.v]));
    phase = ([a,b]) => [175+106*a/extent,128-106*b*stretch/extent];
    chart = (t,v) => [57+69*t,232-216*v/high];
    $('phase-title').textContent = z ? 'Transformed coordinates' : 'State space';
    const axis = z ? 'z' : 'x';
    $('phase').innerHTML = line(15,128,335,128)+line(175,7,175,247)+
      label(334,120,axis+'₁')+label(191,14,axis+'₂')+label(175,262,'Each axis ±'+fmt(extent)+' at ticks')+
      [69,281].map(x => line(x,124,x,132,'#555')).join('')+
      [22,234].map(y => line(171,y,179,y,'#555')).join('')+
      path(rows.map(r => phase(r.p)),blue)+path(rows.map(r => phase(r.q)),rust)+'<g id="positions"/>';
    $('plot').innerHTML = [0,1,2,3,4].map(t => line(...chart(t,0),...chart(t,high))+
      label(chart(t,0)[0],251,t+' s')).join('')+
      [0,high/2,high].map(v => line(...chart(0,v),...chart(4,v))+
        label(51,chart(0,v)[1]+4,fmt(v),'#454e58','end')).join('')+
      line(...chart(0,1),...chart(4,1),'#555','3 3')+
      path(rows.map((r,i) => chart(i/100,r.u)),blue)+
      path(rows.map((r,i) => chart(i/100,r.v)),rust,'6 4')+'<g id="marker"/>';
    draw();
  }
  function preset(i) {
    $('example').selectedIndex = i;
    inputs.forEach((el,k) => { el.value = examples[i][k]; });
    $('stretch').value = examples[i][8];
    $('time').value = 0;
    $('transform').checked = false;
    $('speed').selectedIndex = 0;
    build();
  }
  function tick(now) {
    const t = Math.min(4,last.time+(now-last.start)*$('speed').value/1000);
    $('time').value = t;
    draw();
    if (t>=4) stop();
    else frame = requestAnimationFrame(tick);
  }
  function play() {
    if (+$('time').value>=4) $('time').value=0;
    last = {time:+$('time').value,start:performance.now()};
    $('play').textContent = 'Pause';
    frame = requestAnimationFrame(tick);
  }
  $('play').onclick = () => frame == null ? play() : stop();
  $('time').oninput = () => { stop(); draw(); };
  $('speed').onchange = () => { if (frame != null) { stop(); play(); } };
  $('example').onchange = () => preset($('example').selectedIndex);
  $('reset').onclick = () => preset(0);
  $('stretch').oninput = $('transform').onchange = build;
  preset(0);
}
if (typeof module !== 'undefined' && module.exports) module.exports = {flow, tests};
else startLab();
