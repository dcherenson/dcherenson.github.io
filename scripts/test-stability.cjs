// Run with node scripts/test-stability.cjs
const assert = require('node:assert/strict');
const {flow, tests} = require('../assets/notes/stability.js');
function near(values, expected) {
  values.forEach((x,i) => assert.ok(Math.abs(x-expected[i]) < 1e-10, x+' vs '+expected[i]));
}

const A = [-1,4,0,-2];
near(tests(A,4), [-1,(-3+Math.sqrt(17))/2,(-3+Math.sqrt(2))/2]);
near(tests(A,1).slice(1), Array(2).fill((-3+Math.sqrt(17))/2));
const [x,y] = flow(A,[1,1],0.2);
assert.ok(Math.hypot(x,y)>Math.sqrt(2));
assert.ok(Math.hypot(x,4*y)<Math.sqrt(17));

for (const t of [0,.125,.5,1,4]) {
  const e = Math.exp(-t);
  near(flow(A,[1,1],t), [5*e-4*e*e,e*e]);
  near(flow([-1,1,0,-1],[0,1],t), [t*e,e]);
  near(flow([-1,3,-3,-1],[1,0],t), [e*Math.cos(3*t),-e*Math.sin(3*t)]);
  near(flow([.5,0,0,-1],[1,1],t), [Math.exp(.5*t),e]);
}
