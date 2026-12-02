const fs=require('fs'),vm=require('vm'),assert=require('assert');
const source=fs.readFileSync(__dirname+'/src/app.js','utf8')+'\nglobalThis.__t={state,assemble,cpuStep,cpuRun,resetCPUState,bankerSafety,cycleInGraph,simulatePages,scheduleProcesses,SEQ_SPECS,sequentialRows,qmMinimize,cubeText,applySequential,petersonRequest,petersonRelease,processAction,solveExpression,parseLogicExpression,evalLogicAst,solveKmap,renderKMapHTML};';
const app={innerHTML:''},listeners={};
const document={documentElement:{dataset:{}},querySelector(sel){return sel==='#app'?app:null;},addEventListener(type,fn){listeners[type]=fn;}};
const localStorage={getItem(){return null;},setItem(){}};
const context={document,localStorage,console,Math,Number,String,Object,Array,Set,Map,Error,Date,JSON,parseInt,alert:console.log};
vm.runInNewContext(source,context,{filename:'app.js'});
const t=context.__t;
// CPU 3-address + memory
let c=t.state.cpu;c.source='LOAD R1, #15\nLOAD R2, #24\nADD R3, R1, R2\nSTORE R3, 100\nHALT';c.program=t.assemble(c.source);while(!c.halted&&c.pc<c.program.length){assert(t.cpuStep());}
assert.equal(c.regs.R3,39);assert.equal(c.memory[100],39);assert.equal(c.regs.PC,5);
// CPU addressing modes
c.source='LOAD R1, #200\nLOAD R2, #5\nSTORE R2, 200\nLOAD R3, (R1)\nLOAD R4, 20(R1)\nHALT';c.program=t.assemble(c.source);t.resetCPUState();c.program=t.assemble(c.source);while(!c.halted&&c.pc<c.program.length)assert(t.cpuStep());assert.equal(c.regs.R3,5);assert.equal(c.regs.R4,0);
// CPU textbook effective-address sequence: displacement, MOVE alias, pre-decrement, indirect, post-increment, indexed store
c=t.state.cpu;t.resetCPUState();c.source='LOAD R1, #100\nLOAD R2, #200\nSTORE #2, 100\nSTORE #3, 199\nLOAD 20(R1), R5\nMOVE #3000, R5\nADD -(R2), R5\nSUB (R1), R5\nADD (R2)+, R1\nSTORE R5, 30(R1,R2)\nHALT';c.program=t.assemble(c.source);while(!c.halted&&c.pc<c.program.length)assert(t.cpuStep());assert.equal(c.regs.R2,200);assert.equal(c.regs.R1,103);assert.equal(c.regs.R5,3001);assert.equal(c.memory[333],3001);
// CPU stack
c=t.state.cpu;t.resetCPUState();c.program=t.assemble('PUSH #15\nPUSH #14\nADD\nHALT');while(!c.halted&&c.pc<c.program.length)assert(t.cpuStep());assert.equal(c.regs.ACC,29);assert.deepEqual(Array.from(c.stack),[29]);
// Latch characteristic functions and minimized equations
for(const name of Object.keys(t.SEQ_SPECS)){const rows=t.sequentialRows(name);const mins=rows.filter(x=>x.out===1).map(x=>x.index),dc=rows.filter(x=>x.out===null).map(x=>x.index),groups=t.qmMinimize(mins,dc,t.SEQ_SPECS[name].vars.length);const eq=t.cubeText(groups,t.SEQ_SPECS[name].vars);console.log(name,eq, 'map rows', rows.length);assert(rows.length>=4);}
// POS minimization is checked against the original function for every row (including constants)
for(const expr of ['A + B','A B + C','A + !A','A & !A']){const r=t.solveExpression(expr,'POS');const ast=t.parseLogicExpression(r.equation);for(const row of r.rows)assert.equal(t.evalLogicAst(ast,row.values),row.out,`POS mismatch for ${expr} at ${JSON.stringify(row.values)}: ${r.equation}`);}
// CPU textbook effective-address sequence: displacement, MOVE alias, pre-decrement, indirect, post-increment, indexed store
// gated SR set/hold/reset; T flip flop toggles
let s=t.state.latch;Object.assign(s,{type:'Gated SR',s:1,r:0,e:1,q:0,events:0,log:[]});t.applySequential();assert.equal(s.q,1);Object.assign(s,{s:0,r:0,e:0});t.applySequential();assert.equal(s.q,1);Object.assign(s,{s:0,r:1,e:1});t.applySequential();assert.equal(s.q,0);
Object.assign(s,{type:'T Flip-Flop',t:1,q:0,events:0,log:[]});t.applySequential();assert.equal(s.q,1);t.applySequential();assert.equal(s.q,0);
// Banker's classic example is safe with canonical sequence
const alloc=[[0,1,0],[2,0,0],[3,0,2],[2,1,1],[0,0,2]],max=[[7,5,3],[3,2,2],[9,0,2],[2,2,2],[4,3,3]],avail=[3,3,2];const safe=t.bankerSafety(alloc,max,avail);console.log('Banker',safe.safe,safe.sequence.join('->'));assert(safe.safe);assert.equal(safe.sequence.length,5);
const unsafe=t.bankerSafety(alloc,max,[0,0,0]);assert(!unsafe.safe);
assert.deepEqual(Array.from(t.cycleInGraph([['P0','P1'],['P1','P2'],['P2','P0']])),['P0','P1','P2','P0']);assert.equal(t.cycleInGraph([['P0','P1'],['P1','P2']]),null);
// memory policies
for(const policy of ['FIFO','LRU','Optimal']){const r=t.simulatePages('1 2 3 1 4 2 5 1 2',3,policy);console.log(policy,'faults',r.faults,'hits',r.hits);assert.equal(r.trace.length,9);assert.equal(r.faults+r.hits,9);}
// scheduling sample
for(const alg of ['FCFS','SJF','SRTF','RR','Priority (Non-preemptive)','Priority (Preemptive)']){const r=t.scheduleProcesses([{id:'P1',arrival:0,burst:5,priority:2},{id:'P2',arrival:1,burst:3,priority:1},{id:'P3',arrival:2,burst:4,priority:3}],alg,2);console.log(alg,r.metrics.map(x=>x.ct),r.avgWT.toFixed(2));assert.equal(r.metrics.length,3);assert(r.timeline.length>0);}
console.log('ALL TARGETED TESTS PASSED');

// Karnaugh-map minimization regression tests: exhaustive 2/3-variable maps,
// plus deterministic 4-variable SOP/POS maps including don't-care conditions.
function verifyKmap(n,labels,mins,dont,form){
  Object.assign(t.state.kmap,{n,labels,minterms:mins.join(','),dont:dont.join(','),form});
  const result=t.solveKmap(),ast=t.parseLogicExpression(result.equation);
  for(const row of result.rows){
    if(row.out!==null)assert.equal(t.evalLogicAst(ast,row.values),row.out,`K-map ${form} mismatch n=${n}, minterms=${mins}, dc=${dont}, row=${row.index}, eq=${result.equation}`);
  }
  const required=form==='SOP'?mins:result.zeros;
  const covered=new Set(result.cubes.flatMap(c=>c.cover));
  required.forEach(m=>assert(covered.has(m),`K-map ${form} failed to cover ${m}`));
  result.cubes.forEach(c=>{const size=2**(n-c.literals);assert.equal(c.cover.length,size,'Implicant must be a power-of-two cube');});
  return result;
}
for(let n=2;n<=3;n++){
  for(let mask=0;mask<2**(2**n);mask++){
    const mins=Array.from({length:2**n},(_,i)=>i).filter(i=>(mask>>i)&1);
    verifyKmap(n,'WXYZ'.slice(0,n),mins,[],'SOP');
    verifyKmap(n,'WXYZ'.slice(0,n),mins,[],'POS');
  }
}
let seed=0xC1AC017;function rand(){seed=(seed*1664525+1013904223)>>>0;return seed;}
for(let test=0;test<300;test++){
  const n=4,all=Array.from({length:16},(_,i)=>i),mins=[],dont=[];
  all.forEach(i=>{const x=rand()%10;if(x<4)mins.push(i);else if(x<6)dont.push(i);});
  verifyKmap(n,'WXYZ',mins,dont,'SOP');
  verifyKmap(n,'WXYZ',mins,dont,'POS');
}
// Gray-code display order is canonical for a 4-variable map.
const sample=verifyKmap(4,'WXYZ',[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15],[],'SOP');
assert(t.renderKMapHTML(sample).includes('<b>00</b>'));
console.log('K-MAP EXHAUSTIVE + RANDOMIZED TESTS PASSED');

