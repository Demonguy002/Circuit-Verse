'use strict';

/* CIRCUITVERSE v5 — dependency-free, deterministic browser simulations. */
const $ = (selector, root=document) => root.querySelector(selector);
const $$ = (selector, root=document) => [...root.querySelectorAll(selector)];
const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const STORE = {
  get(k, fallback='') { try { return localStorage.getItem(k) ?? fallback; } catch { return fallback; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch {} }
};

const state = {
  page: 'dashboard', theme: STORE.get('cv-theme','light'), student: STORE.get('cv-student',''),
  fundamentals:{value:'42'}, boolean:{expr:"A + B'",form:'SOP',result:null,error:'',inputs:{}}, kmap:{n:4,labels:'ABCD',minterms:'1,3,5,7,9,11,13,15',dont:'',form:'SOP',result:null,error:'',inputs:{}},
  combinational:{type:'Full Adder',a:1,b:1,carry:0,select:0}, registers:{type:'SISO',word:'1011',serial:1,bits:[0,0,0,0],out:[],clock:0}, counters:{type:'Binary Up',value:0,width:4,bits:[1,0,0,0]},
  builder:{parts:[{id:'A',kind:'INPUT',x:25,y:40,value:0},{id:'B',kind:'INPUT',x:25,y:190,value:1},{id:'G1',kind:'AND',x:245,y:110},{id:'Y',kind:'LED',x:485,y:110}],links:[['A','G1','in1'],['B','G1','in2'],['G1','Y','in']],selected:null,drag:null,message:'Connect a component output to a gate or LED input.'},
  cpu: { source:'LOAD R1, #15\nLOAD R2, #24\nADD R3, R1, R2\nSTORE R3, 100\nHALT', program:[], pc:0, regs:null, memory:{}, stack:[], trace:[], cycles:[], phase:'Ready to assemble', error:'', halted:false },
  latch: { type:'Gated SR', s:0, r:0, e:0, d:0, j:0, k:0, t:0, q:0, events:0, log:[], notice:'Select inputs and apply the latch input or rising clock edge.' },
  processes: { rows:[{pid:'P1',state:'New',pc:0,priority:2,registers:'R0=0 · R1=0'},{pid:'P2',state:'New',pc:0,priority:1,registers:'R0=0 · R1=0'}], selected:'P1', owner:null, log:['System initialized. CPU is idle.'], tick:0 },
  scheduling: { alg:'FCFS', quantum:2, rows:[{id:'P1',arrival:0,burst:5,priority:2},{id:'P2',arrival:1,burst:3,priority:1},{id:'P3',arrival:2,burst:4,priority:3},{id:'P4',arrival:3,burst:2,priority:2}], result:null },
  peterson: { flags:[false,false], turn:0, owner:null, waiting:[], log:['Both processes are outside the critical section.'] },
  deadlock: { alloc:[[0,1,0],[2,0,0],[3,0,2],[2,1,1],[0,0,2]], max:[[7,5,3],[3,2,2],[9,0,2],[2,2,2],[4,3,3]], avail:[3,3,2], result:null, request:{pid:1,a:1,b:0,c:2}, edges:[['P0','P1'],['P1','P2']], graphResult:null, note:'' },
  memory: { refs:'1 2 3 1 4 2 5 1 2', frames:3, alg:'LRU', result:null, index:0, pageSize:100, virtualAddress:12345, error:'' }
};

function initialRegs(){ return {R0:0,R1:0,R2:0,R3:0,R4:0,R5:0,R6:0,R7:0,ACC:0,PC:0,IR:'—',MAR:'—',MDR:'—',SP:0,FLAGS:'Z=0 N=0'}; }
function resetCPUState(){ Object.assign(state.cpu,{program:[],pc:0,regs:initialRegs(),memory:{},stack:[],trace:[],cycles:[],phase:'Ready to assemble',error:'',halted:false}); }
resetCPUState();

const navGroups = [
  {label:'WORKSPACE',items:[['dashboard','Overview']]},
  {label:'DIGITAL DESIGN LAB',items:[['fundamentals','Digital Fundamentals'],['builder','Circuit Builder'],['gates','Logic Gates'],['boolean','Boolean Algebra'],['kmap','Karnaugh Maps'],['combinational','Combinational Circuits'],['latches','Latches & Flip-Flops'],['registers','Registers'],['counters','Counters']]},
  {label:'COMPUTER ORGANIZATION',items:[['cpu','Computer Organization']]},
  {label:'OPERATING SYSTEMS',items:[['process','Process Management'],['scheduling','CPU Scheduling'],['peterson','Peterson Mutual Exclusion'],['deadlock','Deadlocks'],['memory','Memory Management']]}
];
const pageNames={dashboard:'Overview',fundamentals:'Digital Fundamentals',builder:'Circuit Builder',gates:'Logic Gates',boolean:'Boolean Algebra',kmap:'Karnaugh Maps',combinational:'Combinational Circuits',latches:'Latches & Flip-Flops',registers:'Registers',counters:'Counters',cpu:'Computer Organization',process:'Process Management',scheduling:'CPU Scheduling',peterson:'Peterson Mutual Exclusion',deadlock:'Deadlocks',memory:'Memory Management'};

function render(){
  document.documentElement.dataset.theme=state.theme;
  const title=pageNames[state.page]||'Overview';
  $('#app').innerHTML=`
    <header class="topbar">
      <button class="brand" data-page="dashboard"><span class="brandmark"><span class="brand-orbit">✳</span></span><span><b>CIRCUIT<span>VERSE</span></b><small>VIRTUAL ENGINEERING LAB</small></span></button>
      <div class="top-actions"><span class="ready-indicator"><i></i> LIVE SIMULATION CORE</span><select id="theme-select" aria-label="Theme"><option value="light" ${state.theme==='light'?'selected':''}>☼ Light</option><option value="dark" ${state.theme==='dark'?'selected':''}>☾ Dark</option><option value="midnight" ${state.theme==='midnight'?'selected':''}>✦ Midnight</option><option value="ocean" ${state.theme==='ocean'?'selected':''}>◉ Ocean</option></select><button class="btn btn-quiet" data-page="dashboard">Dashboard</button></div>
    </header>
    <div class="shell">
      <aside class="sidebar"><div class="sidebar-scroll">${navGroups.map(g=>`<div class="nav-group"><div class="nav-label">${g.label}</div>${g.items.map(([id,name])=>`<button class="nav-item ${state.page===id?'active':''}" data-page="${id}"><span class="nav-icon">${navIcon(id)}</span>${name}</button>`).join('')}</div>`).join('')}</div><div class="student-card"><span class="avatar">${esc((state.student||'S').slice(0,1).toUpperCase())}</span><div><b>${esc(state.student||'Student workspace')}</b><small>Local learning session</small></div></div></aside>
      <main class="main"><div class="page-heading"><div><div class="eyebrow">${['cpu'].includes(state.page)?'COMPUTER ORGANIZATION':['fundamentals','builder','gates','boolean','kmap','combinational','latches','registers','counters'].includes(state.page)?'DIGITAL DESIGN LAB':'OPERATING SYSTEMS LAB'}</div><h1>${title}</h1><p>Interactive learning workspace · Change inputs and inspect calculated results.</p></div></div>${pageContent()}</main>
    </div>`;
}
function navIcon(id){return ({dashboard:'⌂',fundamentals:'01',builder:'▧',gates:'◇',boolean:'ƒ',kmap:'▦',combinational:'⊞',latches:'▤',registers:'▥',counters:'↻',cpu:'▣',process:'⇄',scheduling:'▥',peterson:'⇆',deadlock:'⚯',memory:'▦'})[id]||'•';}
function pageContent(){ switch(state.page){case'fundamentals':return fundamentalsPage();case'builder':return builderPage();case'boolean':return booleanPage();case'kmap':return kmapPage();case'combinational':return combinationalPage();case'registers':return registersPage();case'counters':return countersPage();case'cpu':return cpuPage();case'latches':return latchPage();case'process':return processPage();case'scheduling':return schedulingPage();case'peterson':return petersonPage();case'deadlock':return deadlockPage();case'memory':return memoryPage();case'gates':return gatesPage();default:return dashboardPage();} }
function dashboardPage(){return `<section class="welcome-card"><div><div class="eyebrow">CIRCUITVERSE SIMULATION SUITE</div><h2>Build the logic.<br><em>Watch ideas come alive.</em></h2><p>Explore real gate-level circuits, inspect processor execution and bring operating-system algorithms to life with interactive signals, state changes and detailed traces.</p></div><div class="welcome-chip"><div class="chipline"></div><div class="chipcore">CV</div><small>LIVE LOGIC LAB</small></div></section><div class="section-heading"><div><h2>Choose a laboratory</h2><p>Each workspace contains an interactive simulator and a step-by-step explanation.</p></div></div><div class="lab-grid">${[['fundamentals','01','Digital Fundamentals','Number systems and binary, octal and hexadecimal conversion.'],['builder','02','Circuit Builder','Place, connect and test digital inputs, gates and outputs.'],['gates','03','Logic Gates','Toggle inputs and inspect circuit output and truth table.'],['boolean','04','Boolean Algebra','Evaluate expressions and generate minimized SOP logic.'],['kmap','05','Karnaugh Maps','Generate Gray-code maps, group implicants and minimize functions.'],['combinational','06','Combinational Circuits','Half/full adders, subtractors, multiplexers and decoders.'],['latches','07','Latches & Flip-Flops','Gated SR, D latch, D, JK and T with K-maps and circuit diagrams.'],['registers','08','Registers','SISO, SIPO, PISO and PIPO shift-register experiments.'],['counters','09','Counters','Binary, ring and Johnson counter clock simulations.'],['cpu','10','Computer Organization','Assembler, addressing, ALU, registers, memory and stack execution.'],['process','11','Process Management','New, Ready, Running, Waiting and Terminated transitions.'],['scheduling','12','CPU Scheduling','FCFS, SJF, SRTF, Round Robin and priority scheduling.'],['peterson','13','Peterson Mutual Exclusion','Two-process flags, turn and critical-section ownership.'],['deadlock','14','Deadlock Laboratory','Banker safety, resource requests and wait-for cycle detection.'],['memory','15','Memory Management','FIFO, LRU, Optimal page replacement and address translation.']].map(([id,n,t,d])=>`<button class="lab-card" data-page="${id}"><div class="card-top"><span class="card-number">${n}</span><span class="card-arrow">↗</span></div><h3>${t}</h3><p>${d}</p><b>Open laboratory <span>→</span></b></button>`).join('')}</div>`;}
function panel(title,desc,content,extra=''){return `<section class="panel ${extra}"><div class="panel-heading"><div><h2>${title}</h2>${desc?`<p>${desc}</p>`:''}</div></div>${content}</section>`;}
function badge(text,kind='blue'){return `<span class="badge ${kind}">${text}</span>`;}
function btn(action,label,kind='secondary',extra=''){return `<button class="btn btn-${kind}" data-action="${action}" ${extra}>${label}</button>`;}
function field(label,id,value,type='text',attrs=''){return `<label class="field"><span>${label}</span><input id="${id}" type="${type}" value="${esc(value)}" ${attrs}></label>`;}
function bitButton(name,value,action){return `<div class="bit-control"><span>${name}</span><button class="bit-toggle ${value?'on':''}" data-action="${action}" aria-pressed="${!!value}">${value?'1':'0'}</button><b>${value?'HIGH':'LOW'}</b></div>`;}

// ---------------- Computer Organization: assembler + CPU ----------------
function splitOperands(text){
  const out=[];let depth=0,start=0;
  for(let i=0;i<text.length;i++){if(text[i]==='(')depth++;else if(text[i]===')')depth--;else if(text[i]===','&&depth===0){out.push(text.slice(start,i).trim());start=i+1;}if(depth<0)throw Error('Unexpected closing parenthesis in operand.');}
  if(depth!==0)throw Error('An addressing-mode parenthesis is not closed.');
  if(text.slice(start).trim())out.push(text.slice(start).trim());
  if(out.some(x=>!x))throw Error('Missing operand between commas.');return out;
}
const CPU_ARITY={LOAD:[1,2],MOV:[2],ADD:[0,1,2,3],SUB:[0,1,2,3],MUL:[0,1,2,3],DIV:[0,1,2,3],MOD:[0,1,2,3],AND:[0,1,2,3],OR:[0,1,2,3],XOR:[0,1,2,3],NOT:[1,2],INC:[1],DEC:[1],CMP:[2],STORE:[2],PUSH:[1],POP:[1],HALT:[0]};
function assemble(source){
  const lines=source.split(/\r?\n/).map(x=>x.replace(/;.*/,'').replace(/\/\/.*$/,'').trim()).filter(Boolean);
  if(!lines.length)throw Error('Enter an assembly program first.');
  return lines.map((line,i)=>{
    const m=line.match(/^([A-Za-z]+)\s*(.*)$/);if(!m)throw Error(`Line ${i+1}: invalid instruction syntax.`);
    const rawOp=m[1].toUpperCase(),op=rawOp==='MOVE'?'MOV':rawOp;if(!CPU_ARITY[op])throw Error(`Line ${i+1}: unsupported instruction ${rawOp}.`);
    const args=splitOperands(m[2]);if(!CPU_ARITY[op].includes(args.length))throw Error(`Line ${i+1}: ${op} expects ${CPU_ARITY[op].join(' or ')} operand(s); found ${args.length}.`);
    return {op,args,text:line,line:i+1};
  });
}
function isReg(s){return /^(R[0-7]|ACC)$/i.test(String(s||''));}
function effectiveAddress(token,regs){
  const x=String(token).trim().replace(/^@/,'');let m;
  if((m=x.match(/^\(R([0-7])\)$/i)))return Number(regs['R'+m[1]]);
  if((m=x.match(/^\-\(R([0-7])\)$/i))){const r='R'+m[1];regs[r]=Number(regs[r])-1;return Number(regs[r]);}
  if((m=x.match(/^\(R([0-7])\)\+$/i))){const r='R'+m[1],addr=Number(regs[r]);regs[r]=addr+1;return addr;}
  if((m=x.match(/^(-?\d+)\(R([0-7])(?:\s*,\s*R([0-7]))?\)$/i)))return Number(m[1])+Number(regs['R'+m[2]])+(m[3]?Number(regs['R'+m[3]]):0);
  if(/^-?\d+$/.test(x))return Number(x);
  throw Error(`Invalid effective address "${token}". Use 100, @100, (R1), -(R1), (R1)+, 20(R1), or 30(R1,R2).`);
}
function operandValue(token,regs,memory,{bareNumber='immediate'}={}){
  const x=String(token).trim(),upper=x.toUpperCase();
  if(isReg(upper))return Number(regs[upper])||0;
  if(x.startsWith('#')){const n=Number(x.slice(1));if(!Number.isFinite(n))throw Error(`Invalid immediate constant ${x}.`);return n;}
  if(/^@-?\d+$/.test(x)||/[()]/.test(x)||x.startsWith('-(')){
    const address=effectiveAddress(x,regs);return Number(memory[address]??0);
  }
  if(/^-?\d+$/.test(x)){
    if(bareNumber==='address')return Number(memory[Number(x)]??0);
    return Number(x);
  }
  throw Error(`Unknown operand "${x}". Use R0–R7, ACC, #immediate, a memory address or an indexed operand.`);
}
function updateFlags(regs,value){regs.FLAGS=`Z=${value===0?1:0} N=${value<0?1:0}`;}
function cpuStep(){
  const c=state.cpu;if(!c.program.length||c.halted||c.pc>=c.program.length)return false;
  const ins=c.program[c.pc],regs={...c.regs},memory={...c.memory},stack=[...c.stack],oldPC=regs.PC,cycle=c.cycles.length+1;
  const cycleTrace=[`CYCLE ${cycle} · FETCH: PC=${oldPC}; instruction memory[${c.pc}] → IR = ${ins.text}`];
  try{
    regs.IR=ins.text;regs.MAR=c.pc;regs.MDR=ins.text;
    cycleTrace.push(`DECODE: Control unit identifies ${ins.op}; ${ins.args.length} operand(s).`);
    const [a,b,d]=ins.args;let explanation='',eaText='';
    const read=(x,opts={})=>operandValue(x,regs,memory,opts);
    const write=(name,value)=>{const r=String(name||'').toUpperCase();if(!isReg(r))throw Error(`Invalid destination ${name}. A destination must be R0–R7 or ACC.`);regs[r]=value;updateFlags(regs,value);return r;};
    const binary=(op,x,y)=>{if(['DIV','MOD'].includes(op)&&y===0)throw Error('Division by zero is not allowed.');switch(op){case'ADD':return x+y;case'SUB':return x-y;case'MUL':return x*y;case'DIV':return x/y;case'MOD':return x%y;case'AND':return x&y;case'OR':return x|y;case'XOR':return x^y;default:throw Error('Unknown ALU operation.');}};
    if(ins.op==='HALT'){regs.PC=oldPC+1;c.halted=true;explanation='HALT asserted: control unit stops instruction issue.';cycleTrace.push(`EXECUTE: ${explanation}`);cycleTrace.push('WRITE BACK: processor state retained; run complete.');}
    else if(ins.op==='LOAD'){
      if(ins.args.length===1){const value=read(a,{bareNumber:'address'});regs.ACC=value;updateFlags(regs,value);explanation=`ACC ← Memory[${a}] / immediate = ${value}`;}
      else if(isReg(a)){let value;if(isReg(b)||b.startsWith('#'))value=read(b);else {const addr=effectiveAddress(b,regs);value=Number(memory[addr]??0);eaText=`Effective address: ${b} → ${addr}; Memory[${addr}] = ${value}. `;}write(a,value);explanation=`${a} ← ${value}. ${eaText}`;}
      else if(isReg(b)){const addr=effectiveAddress(a,regs),value=Number(memory[addr]??0);write(b,value);eaText=`Effective address: ${a} → ${addr}; Memory[${addr}] = ${value}. `;explanation=`${b} ← ${value}. ${eaText}`;}
      else throw Error('LOAD format: LOAD R1, #15 or LOAD R5, 20(R1).');
    }
    else if(ins.op==='MOV'){let dest,source;if(isReg(a)){dest=a.toUpperCase();source=b;}else if(isReg(b)){dest=b.toUpperCase();source=a;}else throw Error('MOV/MOVE needs one register destination, e.g. MOV R1, #5 or MOVE #5, R1.');const value=read(source);write(dest,value);explanation=`${dest} ← ${value} from ${source}.`;}
    else if(['ADD','SUB','MUL','DIV','MOD','AND','OR','XOR'].includes(ins.op)){
      let x,y,result,dest;
      if(ins.args.length===0){if(stack.length<2)throw Error(`${ins.op} needs two stack values. PUSH two operands first.`);y=stack.pop();x=stack.pop();result=binary(ins.op,x,y);stack.push(result);regs.ACC=result;updateFlags(regs,result);explanation=`Stack ALU: ${x} ${ins.op} ${y} = ${result}; result pushed back to stack.`;}
      else if(ins.args.length===1){x=regs.ACC;y=read(a);result=binary(ins.op,x,y);regs.ACC=result;updateFlags(regs,result);explanation=`ACC ← ${x} ${ins.op} ${y} = ${result}.`;}
      else if(ins.args.length===2){if(isReg(a)){dest=a.toUpperCase();x=regs[dest];y=read(b);}else if(isReg(b)){dest=b.toUpperCase();x=regs[dest];y=read(a);}else throw Error('Two-operand form requires one register destination, e.g. ADD R1, #5 or ADD (R2)+, R1.');result=binary(ins.op,x,y);write(dest,result);explanation=`${dest} ← ${x} ${ins.op} ${y} = ${result}.`;}
      else {dest=a.toUpperCase();if(!isReg(dest))throw Error('Three-operand form requires a register destination, e.g. ADD R3, R1, R2.');x=read(b);y=read(d);result=binary(ins.op,x,y);write(dest,result);explanation=`${dest} ← ${x} ${ins.op} ${y} = ${result}.`;}
      regs.ACC=ins.args.length===0?regs.ACC:result;
    }
    else if(ins.op==='NOT'){const src=ins.args.length===1?a:b,dest=ins.args.length===1?'ACC':a.toUpperCase(),v=~read(src);if(dest==='ACC'){regs.ACC=v;updateFlags(regs,v);}else write(dest,v);explanation=`${dest} ← NOT ${src} = ${v}.`;}
    else if(ins.op==='INC'||ins.op==='DEC'){const dest=a.toUpperCase();if(!isReg(dest))throw Error(`${ins.op} requires a register operand.`);const v=regs[dest]+(ins.op==='INC'?1:-1);write(dest,v);explanation=`${dest} ← ${v}.`;}
    else if(ins.op==='CMP'){const x=read(a),y=read(b),delta=x-y;regs.ACC=delta;updateFlags(regs,delta);explanation=`Compare ${x} with ${y}: difference=${delta}; ${regs.FLAGS}.`;}
    else if(ins.op==='STORE'){if(!isReg(a)&&!a.startsWith('#'))throw Error('STORE source must be a register or immediate value.');const value=read(a),addr=effectiveAddress(b,regs);memory[addr]=value;regs.MAR=addr;regs.MDR=value;explanation=`Memory[${addr}] ← ${value}. Effective address: ${b} → ${addr}.`;}
    else if(ins.op==='PUSH'){const value=read(a);stack.push(value);explanation=`PUSH ${value}; SP becomes ${stack.length}.`;}
    else if(ins.op==='POP'){if(!stack.length)throw Error('Stack underflow: there is no value to POP.');const value=stack.pop();write(a,value);explanation=`${a} ← ${value}; SP becomes ${stack.length}.`;}
    regs.PC=oldPC+1;regs.SP=stack.length;
    cycleTrace.push(`EXECUTE: ${explanation}`);
    cycleTrace.push(`WRITE BACK: PC=${regs.PC}; ${regs.FLAGS}; ${Object.keys(memory).length} memory cell(s) initialized; SP=${stack.length}.`);
    c.regs=regs;c.memory=memory;c.stack=stack;c.pc++;if(c.pc>=c.program.length&&!c.halted)c.halted=true;c.phase=c.halted?(ins.op==='HALT'?'Program halted':'Program completed · end of instruction stream'):`Cycle ${cycle} complete`;c.trace.push(...cycleTrace);c.cycles.push({instruction:ins.text,regs:{...regs},memory:{...memory},stack:[...stack],trace:[...cycleTrace],halted:c.halted});c.error='';return true;
  }catch(err){c.error=`Instruction ${c.pc+1}: ${err.message}`;c.phase='Execution paused · fix the instruction or reset';c.trace.push(`ERROR: ${c.error}`);return false;}
}
function cpuRun(){let guard=0;while(!state.cpu.halted&&state.cpu.pc<state.cpu.program.length&&guard<1000){if(!cpuStep())break;guard++;}if(guard>=1000)state.cpu.error='Safety stop: 1,000-instruction limit reached.';}
function cpuUndo(){const c=state.cpu;if(!c.cycles.length)return;const last=c.cycles.pop();const prev=c.cycles.at(-1);c.pc=Math.max(0,c.pc-1);c.halted=prev?.halted||false;c.regs=prev?{...prev.regs}:initialRegs();c.memory=prev?{...prev.memory}:{};c.stack=prev?[...prev.stack]:[];c.trace=c.cycles.flatMap(x=>x.trace);c.phase='Previous cycle restored';c.error='';}
function cpuPage(){
 const c=state.cpu;
 const examples=[
  'LOAD R1, #15\nLOAD R2, #24\nADD R3, R1, R2\nSTORE R3, 100\nHALT',
  'LOAD R1, #20\nLOAD R2, #4\nDIV R3, R1, R2\nHALT',
  'LOAD R1, #7\nINC R1\nMUL R2, R1, #3\nHALT',
  'PUSH #15\nPUSH #14\nADD\nHALT',
  'LOAD #15\nADD #14\nHALT',
  'LOAD R1, #200\nLOAD R2, #5\nSTORE R2, 200\nLOAD R3, (R1)\nLOAD R4, 20(R1)\nHALT'
 ];
 const registerTiles=Object.entries(c.regs).map(([k,v])=>`<div class="register-tile"><small>${k}</small><b>${esc(v)}</b></div>`).join('');
 const memEntries=Object.entries(c.memory).sort((a,b)=>+a[0]-+b[0]);
 return `<div class="stack-layout">
 ${panel('Computer organization · CPU execution workbench','A standalone teaching CPU with an assembler, operand validation, register bank, ALU, address calculation, memory, stack and cycle-by-cycle execution.',`
  <div class="cpu-block-title">Assembly program</div><textarea id="cpu-source" class="code-input" spellcheck="false">${esc(c.source)}</textarea>
  <div class="toolbar">${btn('cpu-assemble','Assemble program','primary')}${btn('cpu-natural','Convert natural-language arithmetic')}${btn('cpu-reset','Reset CPU')}${btn('cpu-step','Execute next instruction','primary',!c.program.length||c.halted?'disabled':'')}${btn('cpu-run','Run program','success',!c.program.length||c.halted?'disabled':'')}${btn('cpu-undo','Undo one cycle','',!c.cycles.length?'disabled':'')}</div>
  <div class="example-row">${examples.map((x,i)=>`<button class="btn btn-example" data-action="cpu-example" data-index="${i}">Load & assemble example ${i+1}</button>`).join('')}</div>
  ${c.error?`<div class="notice error-notice" role="status">${esc(c.error)}</div>`:''}
  <div class="cpu-diagram"><div class="cpu-unit"><b>CONTROL UNIT</b><small>Fetch · Decode · Control signals</small></div><div class="cpu-unit"><b>ALU</b><small>Arithmetic · Logic</small></div><div class="cpu-unit"><b>REGISTER BANK</b><small>R0–R7 · ACC · PC · IR</small></div><div class="cpu-unit"><b>MAIN MEMORY</b><small>MAR · MDR · Addressable storage</small></div><div class="data-bus">SYSTEM BUS · Address / Data / Control</div></div>
  <div class="cpu-status"><b>${esc(c.phase)}</b><span>Instruction ${c.pc} / ${c.program.length} · SP ${c.stack.length} · ${c.halted?'HALTED':'READY'}</span></div>
  <div class="cycle-track"><div class="cycle-step ${c.program.length?'current':''}"><small>01</small><b>FETCH</b><span>Read instruction at PC</span></div><div class="cycle-step ${c.cycles.length?'current':''}"><small>02</small><b>DECODE</b><span>Identify opcode + operands</span></div><div class="cycle-step ${c.cycles.length?'current':''}"><small>03</small><b>EXECUTE</b><span>ALU / address / stack</span></div><div class="cycle-step ${c.cycles.length?'current':''}"><small>04</small><b>WRITE BACK</b><span>Commit result to state</span></div></div>
  <div class="cpu-columns"><div><h3>Instruction sequence</h3><div class="instruction-list">${c.program.length?c.program.map((x,i)=>`<div class="instruction-row ${i<c.pc?'done':i===c.pc&&!c.halted?'active':''}"><b>${String(i+1).padStart(2,'0')}</b><code>${esc(x.text)}</code><span>${i<c.pc?'✓ complete':i===c.pc&&!c.halted?'NEXT':'pending'}</span></div>`).join(''):'<p class="muted">Assemble a program to validate instructions and load program memory.</p>'}</div></div><div><h3>CPU execution trace</h3><div class="trace-box">${c.trace.length?c.trace.slice(-32).map(t=>`<div>${esc(t)}</div>`).join(''):'<span class="muted">Fetch / decode / execute / write-back details appear here.</span>'}</div></div></div>
 `)}
 <div class="two-col">${panel('Register bank','Values update after each committed instruction.',`<div class="register-grid">${registerTiles}</div>`)}${panel('Main memory & stack','Uninitialized memory is defined as zero. STORE writes a word at its effective address.',`${memEntries.length?`<div class="memory-table"><table><thead><tr><th>Address</th><th>Value</th></tr></thead><tbody>${memEntries.map(([a,v])=>`<tr><td>${a}</td><td>${v}</td></tr>`).join('')}</tbody></table></div>`:'<p class="muted">No memory cells have been written yet.</p>'}<div class="stack-visual"><b>STACK (top at right)</b><div>${c.stack.length?c.stack.map(v=>`<span>${v}</span>`).join(''):'<em>Empty</em>'}</div></div>` )}</div>
 ${panel('Supported addressing modes','Use these operand forms in the assembler.',`<div class="mode-grid"><article><b>Immediate</b><code>#15</code><p>Operand is the constant 15.</p></article><article><b>Direct</b><code>100</code><p>Memory address 100 (as a LOAD source or STORE destination).</p></article><article><b>Register indirect</b><code>(R1)</code><p>Address is the value currently stored in R1.</p></article><article><b>Pre-decrement</b><code>-(R1)</code><p>Decrement R1, then use the resulting address.</p></article><article><b>Post-increment</b><code>(R1)+</code><p>Use the current R1 address, then increment R1.</p></article><article><b>Indexed / displacement</b><code>20(R1), 30(R1,R2)</code><p>Base register plus displacement and optional index register.</p></article></div><div class="formula-box"><b>Example result:</b> LOAD R1,#15 · LOAD R2,#24 · ADD R3,R1,R2 gives R3=39; STORE R3,100 writes Memory[100]=39.</div>`)}
 </div>`;
}

// ---------------- Sequential logic: latches + flip-flops ----------------
const SEQ_SPECS={
  'SR NOR':{vars:['S','R','Q'],eq:"Q⁺ = S + R′Q",fn:v=>v.S&&v.R?null:v.S?1:v.R?0:v.Q,kind:'Level-sensitive, active-high NOR latch'},
  'SR NAND':{vars:['S̅','R̅','Q'],eq:"Q⁺ = S̅′ + R̅Q",fn:v=>!v['S̅']&&!v['R̅']?null:!v['S̅']?1:!v['R̅']?0:v.Q,kind:'Level-sensitive, active-low NAND latch'},
  'Gated SR':{vars:['E','S','R','Q'],eq:"Q⁺ = ES + (E′ + R′)Q",fn:v=>v.E&&v.S&&v.R?null:!v.E?v.Q:v.S?1:v.R?0:v.Q,kind:'Enable-gated, active-high SR latch'},
  'D Latch':{vars:['E','D','Q'],eq:"Q⁺ = ED + E′Q",fn:v=>v.E?v.D:v.Q,kind:'Level-sensitive, transparent when E=1'},
  'D Flip-Flop':{vars:['D','Q'],eq:'Q⁺ = D',fn:v=>v.D,kind:'Positive-edge-triggered'},
  'JK Flip-Flop':{vars:['J','K','Q'],eq:"Q⁺ = JQ′ + K′Q",fn:v=>v.J?(v.K?1-v.Q:1):(v.K?0:v.Q),kind:'Positive-edge-triggered'},
  'T Flip-Flop':{vars:['T','Q'],eq:'Q⁺ = T ⊕ Q',fn:v=>v.T?1-v.Q:v.Q,kind:'Positive-edge-triggered'}
};
function qmMinimize(minterms,dontcares,n){
  // Quine–McCluskey prime-implicant generation followed by an exact
  // minimum-cover search (Petrick-style branching). The returned cubes
  // cover every required minterm and may additionally cover don't-cares.
  const target=[...new Set(minterms)].sort((a,b)=>a-b);
  const dc=[...new Set(dontcares)].filter(x=>!target.includes(x)).sort((a,b)=>a-b);
  if(!target.length)return [];
  if(!Number.isInteger(n)||n<1||n>8)throw Error('Minimization supports 1–8 variables.');
  const all=[...target,...dc];
  if(all.some(x=>!Number.isInteger(x)||x<0||x>=2**n))throw Error('Minterm outside the selected variable range.');
  let current=all.map(v=>({bits:v.toString(2).padStart(n,'0'),cover:[v]}));
  const primeByBits=new Map();
  while(current.length){
    const used=new Set(),next=new Map();
    for(let i=0;i<current.length;i++)for(let j=i+1;j<current.length;j++){
      const a=current[i],b=current[j];let diff=-1,valid=true;
      for(let k=0;k<n;k++){
        if(a.bits[k]===b.bits[k])continue;
        if(a.bits[k]==='-'||b.bits[k]==='-'||diff!==-1){valid=false;break;}
        diff=k;
      }
      if(!valid||diff===-1)continue;
      used.add(i);used.add(j);
      const bits=a.bits.slice(0,diff)+'-'+a.bits.slice(diff+1);
      const cover=[...new Set([...a.cover,...b.cover])].sort((x,y)=>x-y);
      const previous=next.get(bits);
      if(previous)previous.cover=[...new Set([...previous.cover,...cover])].sort((x,y)=>x-y);
      else next.set(bits,{bits,cover});
    }
    current.forEach((cube,i)=>{if(!used.has(i)){
      const old=primeByBits.get(cube.bits);
      if(old)old.cover=[...new Set([...old.cover,...cube.cover])].sort((a,b)=>a-b);
      else primeByBits.set(cube.bits,{bits:cube.bits,cover:[...cube.cover]});
    }});
    current=[...next.values()];
  }
  const primes=[...primeByBits.values()].map(p=>({...p,cover:p.cover.filter(x=>target.includes(x)||dc.includes(x))}))
    .filter(p=>p.cover.some(x=>target.includes(x)))
    .map(p=>({...p,required:p.cover.filter(x=>target.includes(x)),literals:[...p.bits].filter(x=>x!=='-').length}))
    .sort((a,b)=>a.literals-b.literals||a.bits.localeCompare(b.bits));
  const byMinterm=new Map(target.map(m=>[m,primes.filter(p=>p.required.includes(m))]));
  if([...byMinterm.values()].some(list=>!list.length))throw Error('Unable to form a complete implicant cover for this map.');
  let best=null;
  const chosen=[];
  const covered=new Set();
  let searchNodes=0;
  function search(){
    if(++searchNodes>100000)return;
    if(covered.size===target.length){
      const candidate={cubes:[...chosen],terms:chosen.length,literals:chosen.reduce((sum,p)=>sum+p.literals,0)};
      if(!best||candidate.terms<best.terms||(candidate.terms===best.terms&&candidate.literals<best.literals))best=candidate;
      return;
    }
    if(best&&chosen.length>=best.terms)return;
    let pick=null,options=null;
    for(const m of target){
      if(covered.has(m))continue;
      const available=byMinterm.get(m).filter(p=>!chosen.includes(p));
      if(!options||available.length<options.length){pick=m;options=available;}
      if(options.length<=1)break;
    }
    if(!options||!options.length)return;
    options.sort((a,b)=>b.required.filter(x=>!covered.has(x)).length-a.required.filter(x=>!covered.has(x)).length||a.literals-b.literals);
    for(const cube of options){
      const newly=cube.required.filter(x=>!covered.has(x));
      if(!newly.length)continue;
      chosen.push(cube);newly.forEach(x=>covered.add(x));
      search();
      newly.forEach(x=>covered.delete(x));chosen.pop();
    }
  }
  search();
  // For larger Boolean-algebra truth tables, cap exact-cover exploration and
  // use a deterministic cover fallback. K-maps (2–4 variables) stay exact.
  if(!best){
    const fallback=[],done=new Set();
    while(done.size<target.length){
      const options=primes.filter(p=>!fallback.includes(p));
      options.sort((a,b)=>b.required.filter(x=>!done.has(x)).length-a.required.filter(x=>!done.has(x)).length||a.literals-b.literals);
      const pick=options[0];if(!pick||!pick.required.some(x=>!done.has(x)))throw Error('Could not cover all minterms; check the map inputs.');
      fallback.push(pick);pick.required.forEach(x=>done.add(x));
    }
    best={cubes:fallback};
  }
  return best.cubes.map(p=>({bits:p.bits,cover:p.cover,required:p.required,literals:p.literals}));
}
function cubeText(cubes,vars){if(!cubes.length)return '0';return cubes.map(c=>{const bits=c.bits,terms=[];for(let i=0;i<bits.length;i++)if(bits[i]!=='-')terms.push(vars[i]+(bits[i]==='0'?'′':''));return terms.length?terms.join('·'):'1';}).join(' + ');}
function sequentialRows(type){const spec=SEQ_SPECS[type],n=spec.vars.length;return Array.from({length:2**n},(_,i)=>{const vals=Object.fromEntries(spec.vars.map((v,j)=>[v,(i>>(n-j-1))&1]));return {index:i,values:vals,out:spec.fn(vals)};});}
function latchPage(){
 const s=state.latch,spec=SEQ_SPECS[s.type],rows=sequentialRows(s.type),mins=rows.filter(x=>x.out===1).map(x=>x.index),dc=rows.filter(x=>x.out===null).map(x=>x.index),cubes=qmMinimize(mins,dc,spec.vars.length),eq=cubeText(cubes,spec.vars);
 const map=renderSequentialMap(rows,spec.vars,cubes),table=`<div class="table-scroll"><table><thead><tr>${spec.vars.map(v=>`<th>${v}</th>`).join('')}<th>Q⁺</th><th>Meaning</th></tr></thead><tbody>${rows.map(x=>`<tr><td>${spec.vars.map(v=>x.values[v]).join('</td><td>')}</td><td><b>${x.out===null?'X':x.out}</b></td><td>${x.out===null?'Forbidden input':x.out===1?'Set / High':'Reset / Hold / Low'}</td></tr>`).join('')}</tbody></table></div>`;
 return `<div class="stack-layout">
 ${panel('Interactive latch & flip-flop bench','Latches are level-sensitive; flip-flops capture their inputs only on a manual rising clock edge. Q and Q̅ update from the same Boolean rules used in the truth table.',`
  <div class="toolbar wrap-toolbar"><label class="field select-field"><span>Sequential element</span><select id="seq-type">${Object.keys(SEQ_SPECS).map(t=>`<option ${s.type===t?'selected':''}>${t}</option>`).join('')}</select></label><span class="sim-pill">${spec.kind}</span><span class="sim-pill">Events: ${s.events}</span></div>
  <div class="logic-board"><div class="sequential-inputs">${latchInputs()}</div><div class="device-symbol"><span class="device-kicker">SEQUENTIAL DEVICE</span><b>${s.type}</b><small>${spec.kind}</small><div class="device-clock">${s.type.includes('Flip-Flop')?'CLK ↑':'ENABLE / INPUT'}</div><div class="device-body"><i>Q</i><strong>${s.q}</strong><i>Q̅</i><strong>${1-s.q}</strong></div></div><div class="signal-output"><div class="output-light ${s.q?'high':''}"></div><b>Q = ${s.q}</b><div class="output-light ${1-s.q?'high':''}"></div><b>Q̅ = ${1-s.q}</b></div></div>
  <div class="toolbar">${btn('seq-apply',s.type.includes('Flip-Flop')?'Apply rising clock edge':'Apply input / enable','primary')}${btn('seq-reset','Reset state')}${btn('seq-preset','Preset Q = 1')}</div>
  <div class="notice ${s.notice.startsWith('Invalid')||s.notice.startsWith('Forbidden')?'warn-notice':'info-notice'}">${esc(s.notice)}</div>
  <div class="equation-box"><small>CHARACTERISTIC EQUATION</small><b>${spec.eq}</b><span>Derived next-state form: Q⁺ = ${eq}</span></div>
  <div class="event-log">${s.log.length?s.log.slice(-8).map(v=>`<div>${esc(v)}</div>`).join(''):'<span class="muted">Applied events appear here with the previous and new output states.</span>'}</div>
 `)}
 ${panel('Truth table · '+s.type,'All input combinations are enumerated. Q is the present state and Q⁺ is the next state.',table)}
 ${panel('Next-state Karnaugh map','Gray-code map generated from the same characteristic function. Forbidden SR combinations are shown as X and treated as don’t-cares only for minimization.',`<div class="kmap-heading"><span>ROW / COL</span>${map.colLabels.map(x=>`<b>${x}</b>`).join('')}</div><div class="kmap-wrap"><div class="kmap-row-labels">${map.rowLabels.map(x=>`<b>${x}</b>`).join('')}</div><div class="kmap-cells" style="grid-template-columns:repeat(${map.cols},minmax(54px,1fr))">${map.cells.map(x=>`<div class="kmap-cell ${x.out===1?'one':x.out===null?'dontcare':''}"><small>m${x.index}</small><b>${x.out===null?'X':x.out}</b>${x.groups.length?`<i>${x.groups.map(n=>'G'+n).join(',')}</i>`:''}</div>`).join('')}</div></div><div class="legend-row"><span><i class="legend-one"></i> Q⁺ = 1</span><span><i class="legend-x"></i> Invalid / don’t-care</span><span>Gray-code adjacency is used.</span></div><div class="equation-box"><small>MINIMIZED SOP</small><b>Q⁺ = ${eq}</b><span>Groups selected: ${cubes.length||0} · Minterms: ${mins.join(', ')||'none'} · Don’t-cares: ${dc.join(', ')||'none'}</span></div>`)}
 ${panel('Gate-level circuit schematic','Standard logic symbols and connected signal paths. The diagram implements the same next-state behavior used by the simulator, truth table and K-map.',sequentialCircuitDiagram(s.type))}
 </div>`;
}
function latchInputs(){const s=state.latch,t=s.type;let arr=[];if(t==='SR NOR')arr=[['S',s.s,'seq-s'],['R',s.r,'seq-r']];else if(t==='SR NAND')arr=[['S̅ (active low)',s.s,'seq-s'],['R̅ (active low)',s.r,'seq-r']];else if(t==='Gated SR')arr=[['Enable E',s.e,'seq-e'],['Set S',s.s,'seq-s'],['Reset R',s.r,'seq-r']];else if(t==='D Latch')arr=[['Enable E',s.e,'seq-e'],['Data D',s.d,'seq-d']];else if(t==='D Flip-Flop')arr=[['Data D',s.d,'seq-d']];else if(t==='JK Flip-Flop')arr=[['J',s.j,'seq-j'],['K',s.k,'seq-k']];else arr=[['Toggle T',s.t,'seq-t']];return arr.map(([n,v,a])=>bitButton(n,v,a)).join('');}
function renderSequentialMap(rows,vars,cubes){const n=vars.length,rowBits=n===2?1:n===3?1:2,colBits=n-rowBits,gray=[0,1,3,2],rowCount=2**rowBits,colCount=2**colBits,rowLabels=gray.slice(0,rowCount).map(v=>v.toString(2).padStart(rowBits,'0')),colLabels=gray.slice(0,colCount).map(v=>v.toString(2).padStart(colBits,'0')),cells=[];for(let ri=0;ri<rowCount;ri++)for(let ci=0;ci<colCount;ci++){const idx=(gray[ri]<<colBits)|gray[ci],row=rows[idx];cells.push({...row,groups:cubes.map((c,i)=>c.cover.includes(idx)?i+1:null).filter(Boolean)});}return{rowLabels,colLabels,cells,cols:colCount};}
function gateGlyph(kind,cx,cy,label='',active=false){
 const k=kind.toUpperCase();let body='',out=34;
 if(k==='NOT'){
  body=`<path class="gate-shape" d="M-26 -23 L18 0 L-26 23 Z"/><circle class="gate-bubble" cx="24" cy="0" r="6"/>`;out=34;
 }else if(['AND','NAND'].includes(k)){
  body=`<path class="gate-shape" d="M-30 -25 H-2 A25 25 0 0 1 -2 25 H-30 Z"/>`;
  if(k==='NAND')body+=`<circle class="gate-bubble" cx="29" cy="0" r="6"/>`;
  out=k==='NAND'?38:28;
 }else{
  body=`<path class="gate-shape" d="M-30 -25 C-10 -22 10 -9 31 0 C10 9 -10 22 -30 25 C-17 10 -17 -10 -30 -25 Z"/>`;
  if(['XOR','XNOR'].includes(k))body+=`<path class="gate-aux" d="M-39 -25 C-26 -10 -26 10 -39 25"/>`;
  if(['NOR','XNOR'].includes(k))body+=`<circle class="gate-bubble" cx="37" cy="0" r="6"/>`;
  out=['NOR','XNOR'].includes(k)?46:33;
 }
 const labelMarkup=label?`<text class="gate-label" x="-1" y="4">${esc(label)}</text>`:'';
 return {markup:`<g class="logic-gate-symbol ${active?'active':''}" data-gate="${k}" transform="translate(${cx} ${cy})">${body}${labelMarkup}</g>`,inputX:cx-(k==='NOT'?26:30),outputX:cx+out,inputY1:cy-13,inputY2:cy+13,outputY:cy};
}
function pathWire(d,cls='signal-wire'){return `<path class="${cls}" d="${d}"/>`;}
function expressionCircuitSVG(equation,outputLabel='F',inputValues={}){
 const ast=parseLogicExpression(equation),wires=[],parts=[],inputs=varsInAst(ast),inputNames=inputs.length?inputs:['0'];
 const inputY=new Map(inputNames.map((name,i)=>[name,58+i*104]));let maxX=90;
 inputNames.forEach(name=>parts.push(`<g class="logic-input-node"><circle class="${inputValues[name]?'input-high':''}" cx="72" cy="${inputY.get(name)}" r="7"/><text x="16" y="${inputY.get(name)-12}" class="circuit-label">${esc(name)}</text><text x="16" y="${inputY.get(name)+22}" class="circuit-small">INPUT</text></g>`));
 function build(node){
  if(node.type==='var'||node.type==='const'){
   const name=node.type==='var'?node.name:String(node.value);return{x:84,y:inputY.get(name),value:node.type==='const'?node.value:(inputValues[name]?1:0)};
  }
  if(node.type==='not'){
   const child=build(node.child),cx=child.x+116,cy=child.y,value=1-child.value,g=gateGlyph('NOT',cx,cy,'NOT',!!value);
   wires.push(pathWire(`M${child.x} ${child.y} H${g.inputX}`,child.value?'signal-wire active':'signal-wire'));parts.push(g.markup);maxX=Math.max(maxX,g.outputX);return{x:g.outputX,y:cy,value};
  }
  const left=build(node.left),right=build(node.right),cy=(left.y+right.y)/2,cx=Math.max(left.x,right.x)+116;
  const type=node.type==='and'?'AND':node.type==='or'?'OR':'XOR',value=evalLogicAst(node,inputValues),g=gateGlyph(type,cx,cy,type,!!value);
  const pin1=cy-13,pin2=cy+13,mid1=(left.x+g.inputX)/2,mid2=(right.x+g.inputX)/2;
  wires.push(pathWire(`M${left.x} ${left.y} H${mid1} V${pin1} H${g.inputX}`,left.value?'signal-wire active':'signal-wire'));
  wires.push(pathWire(`M${right.x} ${right.y} H${mid2} V${pin2} H${g.inputX}`,right.value?'signal-wire active':'signal-wire'));
  parts.push(g.markup);maxX=Math.max(maxX,g.outputX);return{x:g.outputX,y:cy,value};
 }
 const root=build(ast),width=Math.max(560,maxX+145),height=Math.max(210,58+Math.max(0,inputNames.length-1)*104+75),outX=root.x+52;
 wires.push(pathWire(`M${root.x} ${root.y} H${outX-16}`,root.value?'signal-wire active':'signal-wire'));
 parts.push(`<g class="logic-output-node"><circle class="${root.value?'high':''}" cx="${outX}" cy="${root.y}" r="13"/><text x="${outX+25}" y="${root.y+5}" class="circuit-label">${esc(outputLabel)}</text><text x="${outX-13}" y="${root.y+34}" class="circuit-small">OUTPUT</text></g>`);
 return `<div class="network-scroll"><svg class="gate-network-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="Gate-level logic circuit implementing ${esc(equation)}">${wires.join('')}${parts.join('')}</svg></div>`;
}
function dFlipFlopSymbol(label='D FLIP-FLOP',q=state.latch.q,d=0,clocked=false){
 const qbar=1-q;
 return `<svg class="storage-symbol-svg" viewBox="0 0 460 220" role="img" aria-label="Positive-edge-triggered D flip-flop with D input ${d}, clock input and complementary outputs Q ${q}, Q bar ${qbar}"><g class="storage-wires"><path class="signal-wire ${d?'active':''}" d="M35 82 H150"/><path class="signal-wire ${clocked?'active':''}" d="M35 155 H150"/><path class="signal-wire ${q?'active':''}" d="M310 82 H420"/><path class="signal-wire ${qbar?'active':''}" d="M310 155 H420"/><rect class="storage-body" x="150" y="34" width="160" height="164" rx="12"/><text class="storage-title" x="230" y="86" text-anchor="middle">${esc(label)}</text><text class="storage-pin" x="165" y="76">D = ${d}</text><text class="storage-pin" x="165" y="149">CLK</text><path class="clock-edge" d="M150 140 L165 155 L150 170"/><text class="storage-pin" x="279" y="76">Q = ${q}</text><text class="storage-pin" x="270" y="149">Q̅ = ${qbar}</text><text class="storage-caption" x="230" y="185" text-anchor="middle">POSITIVE EDGE ↑</text><circle cx="420" cy="82" r="7" class="logic-output-dot ${q?'high':''}"/><circle cx="420" cy="155" r="7" class="logic-output-dot ${qbar?'high':''}"/></g></svg>`;
}
function sequentialCircuitDiagram(type){
 const s=state.latch,top=[];
 const wire=(d,active=false)=>top.push(pathWire(d,active?'signal-wire active':'signal-wire'));
 const gate=(kind,x,y,label,active=false)=>{const g=gateGlyph(kind,x,y,label,active);top.push(g.markup);return g;};
 const outputs=(x,qY=138,qbY=294)=>{
  top.push(`<circle cx="${x}" cy="${qY}" r="7" class="logic-output-dot ${s.q?'high':''}"/><circle cx="${x}" cy="${qbY}" r="7" class="logic-output-dot ${s.q?'':'high'}"/><text x="${x+20}" y="${qY-10}" class="circuit-label">Q=${s.q}</text><text x="${x+20}" y="${qbY-10}" class="circuit-label">Q̅=${1-s.q}</text>`);
 };
 const crossCouple=(qX,qbX,qInputX,qbInputX,qY=138,qbY=294)=>{
  // Q from the upper gate feeds the lower gate's second input; Q-bar feeds the upper gate's second input.
  wire(`M${qX} ${qY} H${qX+36} V${qbY+13} H${qbInputX}`,!!s.q);
  wire(`M${qbX} ${qbY} H${qbX+56} V${qY+13} H${qInputX}`,!s.q);
 };
 if(type==='SR NOR'||type==='SR NAND'){
  const style=type==='SR NOR'?'NOR':'NAND',q=gate(style,520,138,style,!!s.q),qb=gate(style,520,294,style,!s.q);
  const topName=type==='SR NOR'?'R':'S̅',bottomName=type==='SR NOR'?'S':'R̅';
  const topValue=type==='SR NOR'?s.r:s.s,bottomValue=type==='SR NOR'?s.s:s.r;
  top.push(`<text x="20" y="112" class="circuit-label">${topName}=${topValue}</text><text x="20" y="268" class="circuit-label">${bottomName}=${bottomValue}</text>`);
  wire(`M45 125 H${q.inputX}`,!!topValue);wire(`M45 281 H${qb.inputX}`,!!bottomValue);
  wire(`M${q.outputX} 138 H690`,!!s.q);wire(`M${qb.outputX} 294 H690`,!s.q);
  crossCouple(690,690,q.inputX,qb.inputX);
  outputs(690);
  top.push(`<text x="408" y="365" class="circuit-note" text-anchor="middle">Cross-coupled ${style} gates · Q feedback enters the opposite gate.</text>`);
 }else if(type==='Gated SR'){
  const rGate=gate('AND',214,134,'AND',!!(s.r&&s.e)),sGate=gate('AND',214,286,'AND',!!(s.s&&s.e)),q=gate('NOR',520,138,'NOR',!!s.q),qb=gate('NOR',520,294,'NOR',!s.q);
  top.push(`<text x="22" y="111" class="circuit-label">R=${s.r}</text><text x="22" y="266" class="circuit-label">S=${s.s}</text><text x="22" y="193" class="circuit-label">E=${s.e}</text>`);
  wire(`M42 121 H${rGate.inputX}`,!!s.r);wire(`M42 273 H${sGate.inputX}`,!!s.s);
  wire(`M42 194 H95 V147 H${rGate.inputX}`,!!s.e);wire(`M95 194 V299 H${sGate.inputX}`,!!s.e);
  wire(`M${rGate.outputX} 134 H440 V125 H${q.inputX}`,!!(s.r&&s.e));
  wire(`M${sGate.outputX} 286 H455 V281 H${qb.inputX}`,!!(s.s&&s.e));
  wire(`M${q.outputX} 138 H690`,!!s.q);wire(`M${qb.outputX} 294 H690`,!s.q);
  crossCouple(690,690,q.inputX,qb.inputX);
  outputs(690);
  top.push(`<text x="408" y="365" class="circuit-note" text-anchor="middle">R·E and S·E feed the cross-coupled NOR storage pair.</text>`);
 }else if(type==='D Latch'){
  const inv=gate('NOT',130,283,'NOT',!s.d),aSet=gate('AND',300,136,'AND',!!(s.d&&s.e)),aReset=gate('AND',300,286,'AND',!!(!s.d&&s.e)),q=gate('NOR',560,138,'NOR',!!s.q),qb=gate('NOR',560,294,'NOR',!s.q);
  top.push(`<text x="22" y="113" class="circuit-label">D=${s.d}</text><text x="22" y="218" class="circuit-label">E=${s.e}</text>`);
  wire(`M42 123 H${aSet.inputX}`,!!s.d);wire(`M42 123 H75 V283 H${inv.inputX}`,!!s.d);wire(`M${inv.outputX} 283 H230 V273 H${aReset.inputX}`,!!(!s.d));
  wire(`M42 230 H90 V149 H${aSet.inputX}`,!!s.e);wire(`M90 230 V299 H${aReset.inputX}`,!!s.e);
  wire(`M${aReset.outputX} 286 H440 V125 H${q.inputX}`,!!(!s.d&&s.e));
  wire(`M${aSet.outputX} 136 H455 V281 H${qb.inputX}`,!!(s.d&&s.e));
  wire(`M${q.outputX} 138 H728`,!!s.q);wire(`M${qb.outputX} 294 H728`,!s.q);
  crossCouple(728,728,q.inputX,qb.inputX,138,294);
  outputs(728);
  top.push(`<text x="430" y="365" class="circuit-note" text-anchor="middle">D·E and D̅·E drive the cross-coupled NOR latch; E=0 holds the stored state.</text>`);
 }else if(type==='D Flip-Flop'){
  return `<div class="sequential-schematic"><div class="schematic-explainer"><b>Positive-edge D storage element</b><span>D is sampled only at the rising clock edge; Q and Q̅ retain the captured state between edges.</span></div>${dFlipFlopSymbol('D FLIP-FLOP',s.q,s.d,s.events>0)}<div class="diagram-equation"><small>STORAGE RULE</small><b>Q⁺ = D (on CLK ↑)</b><span>Current D=${s.d} · Stored Q=${s.q} · Complement Q̅=${1-s.q}</span></div></div>`;
 }else if(type==='JK Flip-Flop'){
  const next=SEQ_SPECS[type].fn({J:s.j,K:s.k,Q:s.q});
  const network=logicDiagram('JK next-state network',['J','K','Q'],"J·Q′ + K′·Q",'D',{J:s.j,K:s.k,Q:s.q});
  return `<div class="seq-network-pair"><div class="seq-network-source">${network}<div class="seq-connector">D OUTPUT ───────▶ D INPUT</div></div><div class="seq-edge-symbol">${dFlipFlopSymbol('MASTER / SLAVE DFF',s.q,next,s.events>0)}<p class="circuit-note">J and K gates form D = JQ̅ + K̅Q. The edge-triggered storage stage captures the resulting D value on CLK ↑.</p></div></div>`;
 }else if(type==='T Flip-Flop'){
  const next=SEQ_SPECS[type].fn({T:s.t,Q:s.q});
  const network=logicDiagram('T next-state network',['T','Q'],'T ⊕ Q','D',{T:s.t,Q:s.q});
  return `<div class="seq-network-pair"><div class="seq-network-source">${network}<div class="seq-connector">D OUTPUT ───────▶ D INPUT</div></div><div class="seq-edge-symbol">${dFlipFlopSymbol('EDGE-TRIGGERED DFF',s.q,next,s.events>0)}<p class="circuit-note">XOR produces D = T ⊕ Q. T=0 feeds Q back unchanged; T=1 complements Q at each rising edge.</p></div></div>`;
 }
 return `<div class="sequential-schematic"><div class="schematic-explainer"><b>${esc(type)} · gate-level topology</b><span>Standard NOR/NAND/AND symbols connected with correctly cross-coupled feedback paths. Highlighted wires show current signal levels.</span></div><div class="network-scroll"><svg class="gate-network-svg sequential-gates" viewBox="0 0 820 410" role="img" aria-label="${esc(type)} cross-coupled gate circuit">${top.join('')}</svg></div></div>`;
}
function logicDiagram(type,vars,equation,outputLabel='F',inputValues={}){
 let network='';
 try{network=expressionCircuitSVG(equation,outputLabel,inputValues);}catch(error){network=`<div class="notice warn-notice">Could not render the network: ${esc(error.message)}</div>`;}
 return `<div class="logic-diagram"><div class="schematic-explainer"><b>${esc(type)} · gate-level implementation</b><span>Each symbol is a standard AND, OR, XOR or inverter gate. Wires represent the actual Boolean signal connections.</span></div>${network}<div class="diagram-equation"><small>IMPLEMENTED BOOLEAN FUNCTION</small><b>${esc(equation)}</b><span>Inputs: ${vars.map(v=>`${esc(v)}=${inputValues[v]??0}`).join(' · ')} · Output: ${esc(outputLabel)}=${evalLogicAst(parseLogicExpression(equation),inputValues)}</span></div></div>`;
}

function applySequential(){const s=state.latch;let next=s.q,msg='';if(s.type==='SR NOR'){if(s.s&&s.r){s.notice='Invalid: NOR SR latch cannot have S=1 and R=1 at the same time.';return;}next=s.s?1:s.r?0:s.q;msg=s.s?'SET: S=1, R=0.':s.r?'RESET: S=0, R=1.':'HOLD: S=0, R=0.';}
 else if(s.type==='SR NAND'){if(!s.s&&!s.r){s.notice='Invalid: NAND SR latch cannot have S̅=0 and R̅=0 at the same time.';return;}next=!s.s?1:!s.r?0:s.q;msg=!s.s?'SET: S̅=0, R̅=1.':!s.r?'RESET: S̅=1, R̅=0.':'HOLD: S̅=1, R̅=1.';}
 else if(s.type==='Gated SR'){if(!s.e){next=s.q;msg='ENABLE LOW: latch is closed; Q holds its previous state.';}else if(s.s&&s.r){s.notice='Invalid: gated SR with E=1 cannot have S=1 and R=1.';return;}else{next=s.s?1:s.r?0:s.q;msg=s.s?'E=1, S=1: SET.':s.r?'E=1, R=1: RESET.':'E=1, S=0, R=0: HOLD.';}}
 else if(s.type==='D Latch'){next=s.e?s.d:s.q;msg=s.e?`TRANSPARENT: E=1, Q follows D=${s.d}.`:'CLOSED: E=0, Q retains its state.';}
 else if(s.type==='D Flip-Flop'){next=s.d;msg=`RISING EDGE: sample D=${s.d}; Q⁺=${next}.`;}
 else if(s.type==='JK Flip-Flop'){next=s.j?(s.k?1-s.q:1):(s.k?0:s.q);msg=s.j&&s.k?'J=K=1: TOGGLE.':s.j?'J=1,K=0: SET.':s.k?'J=0,K=1: RESET.':'J=K=0: HOLD.';}
 else {next=s.t?1-s.q:s.q;msg=s.t?'T=1: TOGGLE on the rising edge.':'T=0: HOLD on the rising edge.';}
 const old=s.q;s.q=next;s.events++;s.notice=`${msg} Q: ${old} → ${next}; Q̅: ${1-old} → ${1-next}.`;s.log.push(`Event ${s.events}: ${msg} Q ${old} → ${next}; Q̅ ${1-old} → ${1-next}.`);render();}
function resetSequential(preset=false){const s=state.latch;s.q=preset?1:0;s.events=0;s.log=[];s.notice=preset?'Preset applied: Q=1 and Q̅=0.':'Reset complete: Q=0 and Q̅=1.';render();}

// ---------------- Process Management ----------------
function processPage(){const p=state.processes,selected=p.rows.find(x=>x.pid===p.selected),owner=p.owner;return `<div class="stack-layout">
 ${panel('Process management · live state machine','One CPU is modelled. Each control performs a defined OS transition; dispatching a different Ready process saves the current Running process first.',`
  <div class="state-flow"><div>NEW</div><span>→</span><div>READY</div><span>→</span><div class="running-state">RUNNING</div><span>→</span><div class="waiting-state">WAITING</div><span>→</span><div>TERMINATED</div></div>
  <div class="toolbar process-toolbar"><label class="field"><span>Selected process</span><select id="process-select">${p.rows.map(x=>`<option ${x.pid===p.selected?'selected':''}>${x.pid}</option>`).join('')}</select></label>${btn('proc-create','+ Create process','primary')}<span class="sim-pill">CPU owner: <b>${owner||'Idle'}</b></span><span class="sim-pill">Ready queue: ${p.rows.filter(x=>x.state==='Ready').map(x=>x.pid).join(', ')||'Empty'}</span></div>
  <div class="toolbar wrap-toolbar">${btn('proc-admit','Admit to ready queue','primary',selected?.state!=='New'?'disabled':'')}${btn('proc-dispatch','Dispatch to CPU','primary',selected?.state!=='Ready'?'disabled':'')}${btn('proc-io-wait','I/O wait','secondary',selected?.state!=='Running'?'disabled':'')}${btn('proc-io-done','I/O complete','secondary',selected?.state!=='Waiting'?'disabled':'')}${btn('proc-terminate','Terminate','danger',!selected||selected.state==='Terminated'?'disabled':'')}${btn('proc-switch','Context switch','secondary',!p.rows.some(x=>x.state==='Ready')?'disabled':'')}</div>
  <div class="process-cards">${p.rows.map(x=>`<button class="process-card ${x.pid===p.selected?'selected':''} ${x.state.toLowerCase()}" data-action="proc-select" data-pid="${x.pid}"><div><b>${x.pid}</b>${badge(x.state,x.state==='Running'?'green':x.state==='Waiting'?'amber':x.state==='Terminated'?'gray':'blue')}</div><small>PC: ${x.pc} · Priority: ${x.priority}</small><small>${x.registers}</small></button>`).join('')}</div>
  ${selected?`<div class="pcb-panel"><h3>Process Control Block (PCB) · ${selected.pid}</h3><div class="pcb-grid"><div><small>PID</small><b>${selected.pid}</b></div><div><small>STATE</small><b>${selected.state}</b></div><div><small>PROGRAM COUNTER</small><b>${selected.pc}</b></div><div><small>PRIORITY</small><input id="proc-priority" type="number" min="0" value="${selected.priority}" class="small-input"></div><div><small>CPU REGISTERS</small><b>${selected.registers}</b></div><div><small>CPU OWNER</small><b>${owner===selected.pid?'YES':'NO'}</b></div></div></div>`:''}
  <div class="notice info-notice">Selected transition: ${selected?`${selected.pid} is ${selected.state}.`:'No process selected.'} · Simulation clock: ${p.tick}</div>
 `)}
 ${panel('Process state transition log','Every successful action is recorded in execution order.',`<div class="event-log">${p.log.slice(-14).reverse().map(v=>`<div>${esc(v)}</div>`).join('')}</div>`)}
 <section class="panel"><div class="panel-heading"><div><h2>Transition rules</h2><p>These are the legal transitions enforced by the simulator.</p></div></div><div class="guide-grid"><article><b>New → Ready</b><p>Admit the process to the ready queue.</p></article><article><b>Ready → Running</b><p>Dispatch it when the CPU is available; a different running process is context-switched back to Ready.</p></article><article><b>Running → Waiting</b><p>The running process requests I/O and releases the CPU.</p></article><article><b>Waiting → Ready</b><p>I/O completion returns the process to the ready queue.</p></article><article><b>Running / Ready / Waiting → Terminated</b><p>Terminate the selected process and release the CPU if it owns it.</p></article></div></section>
 </div>`;}
function logProcess(text){const p=state.processes;p.tick++;p.log.push(`T${p.tick}: ${text}`);}
function selectedProcess(){return state.processes.rows.find(x=>x.pid===state.processes.selected);}
function processAction(action){const p=state.processes,x=selectedProcess();if(action==='proc-create'){const n=Math.max(0,...p.rows.map(x=>Number(x.pid.slice(1))||0))+1;const row={pid:'P'+n,state:'New',pc:0,priority:2,registers:'R0=0 · R1=0'};p.rows.push(row);p.selected=row.pid;logProcess(`Created ${row.pid} in New state.`);}
 else if(action==='proc-admit'&&x?.state==='New'){x.state='Ready';logProcess(`${x.pid}: New → Ready; admitted to the ready queue.`);}
 else if(action==='proc-dispatch'&&x?.state==='Ready'){
  if(p.owner&&p.owner!==x.pid){const old=p.rows.find(z=>z.pid===p.owner);if(old&&old.state==='Running'){old.state='Ready';old.pc++;logProcess(`Context switch: saved ${old.pid} (PC=${old.pc}) and returned it to Ready.`);}}
  x.state='Running';p.owner=x.pid;logProcess(`Dispatcher loaded ${x.pid} into the CPU. Ready → Running.`);
 }
 else if(action==='proc-io-wait'&&x?.state==='Running'){x.state='Waiting';x.pc++;if(p.owner===x.pid)p.owner=null;logProcess(`${x.pid}: Running → Waiting; I/O request issued and CPU released.`);}
 else if(action==='proc-io-done'&&x?.state==='Waiting'){x.state='Ready';logProcess(`${x.pid}: Waiting → Ready; I/O completed.`);}
 else if(action==='proc-terminate'&&x&&x.state!=='Terminated'){const old=x.state;x.state='Terminated';x.pc++;if(p.owner===x.pid)p.owner=null;logProcess(`${x.pid}: ${old} → Terminated; resources and CPU ownership released.`);}
 else if(action==='proc-switch'){const ready=p.rows.find(z=>z.state==='Ready');if(ready){p.selected=ready.pid;processAction('proc-dispatch');}else logProcess('Context switch requested but there is no Ready process.');}
 render();}

// ---------------- CPU scheduling ----------------
function scheduleProcesses(rows,alg,quantum){
 if(!rows.length)throw Error('Add at least one process.');if(rows.some(x=>!Number.isFinite(+x.arrival)||+x.arrival<0||!Number.isFinite(+x.burst)||+x.burst<=0||!Number.isFinite(+x.priority)||+x.priority<0))throw Error('Arrival must be ≥0, burst must be >0 and priority must be ≥0.');
 const p=rows.map((x,i)=>({id:x.id||`P${i+1}`,arrival:+x.arrival,burst:+x.burst,priority:+x.priority,remaining:+x.burst,first:null,ct:0}));let time=0,done=0,current=null,quantumLeft=quantum,queue=[],added=new Set(),timeline=[];const addArrivals=()=>p.filter(x=>x.arrival<=time&&!added.has(x.id)).sort((a,b)=>a.arrival-b.arrival).forEach(x=>{queue.push(x);added.add(x.id);});const tick=x=>{if(x.first===null)x.first=time;x.remaining--;if(timeline.length&&timeline.at(-1).id===x.id)timeline.at(-1).end=time+1;else timeline.push({id:x.id,start:time,end:time+1});time++;if(x.remaining===0){x.ct=time;if(current===x)current=null;done++;}};
 while(done<p.length&&time<100000){addArrivals();let preemptive=alg==='SRTF'||alg==='Priority (Preemptive)';
  if(alg==='RR'){
   if(!current){addArrivals();current=queue.shift()||null;quantumLeft=quantum;}
  }else if(preemptive){const ready=p.filter(x=>x.arrival<=time&&x.remaining>0).sort((a,b)=>alg==='SRTF'?(a.remaining-b.remaining||a.arrival-b.arrival):(a.priority-b.priority||a.arrival-b.arrival));current=ready[0]||null;}
  else if(!current){const avail=p.filter(x=>x.arrival<=time&&x.remaining>0);if(avail.length){if(alg==='SJF')avail.sort((a,b)=>a.burst-b.burst||a.arrival-b.arrival);else if(alg==='Priority (Non-preemptive)')avail.sort((a,b)=>a.priority-b.priority||a.arrival-b.arrival);else avail.sort((a,b)=>a.arrival-b.arrival);current=avail[0];}}
  if(!current){time++;continue;}const running=current;tick(running);
  if(alg==='RR'&&running.remaining>0){quantumLeft--;if(quantumLeft===0){addArrivals();queue.push(running);current=null;}}
 }
 if(done!==p.length)throw Error('Scheduling simulation exceeded its time safety limit.');
 const metrics=p.map(x=>({id:x.id,at:x.arrival,bt:x.burst,priority:x.priority,ct:x.ct,tat:x.ct-x.arrival,wt:x.ct-x.arrival-x.burst,rt:x.first-x.arrival}));return{timeline,metrics,avgWT:metrics.reduce((a,x)=>a+x.wt,0)/metrics.length,avgTAT:metrics.reduce((a,x)=>a+x.tat,0)/metrics.length};
}
function schedulingPage(){const s=state.scheduling,r=s.result;return `<div class="stack-layout">${panel('CPU scheduling laboratory','Edit the arrival, burst and priority of each process. Lower numeric priority means higher priority. Non-priority algorithms do not use the priority column.',`
  <div class="toolbar wrap-toolbar"><label class="field"><span>Scheduling policy</span><select id="sched-alg">${['FCFS','SJF','SRTF','RR','Priority (Non-preemptive)','Priority (Preemptive)'].map(x=>`<option ${s.alg===x?'selected':''}>${x}</option>`).join('')}</select></label><label class="field"><span>Time quantum (RR)</span><input id="sched-q" type="number" min="1" value="${s.quantum}"></label>${btn('sched-add','+ Add process')}${btn('sched-run','Run scheduling','primary')}</div>
  <div class="table-scroll"><table><thead><tr><th>Process</th><th>Arrival</th><th>Burst</th><th>Priority</th><th></th></tr></thead><tbody>${s.rows.map((x,i)=>`<tr><td><b>${x.id}</b></td><td><input class="tiny-input" type="number" min="0" data-sched="arrival" data-row="${i}" value="${x.arrival}"></td><td><input class="tiny-input" type="number" min="1" data-sched="burst" data-row="${i}" value="${x.burst}"></td><td><input class="tiny-input" type="number" min="0" data-sched="priority" data-row="${i}" value="${x.priority}"></td><td><button class="icon-button" data-action="sched-remove" data-row="${i}">×</button></td></tr>`).join('')}</tbody></table></div>
  ${r?`<div class="section-heading"><h3>Gantt chart</h3><span>${s.alg}</span></div><div class="gantt">${r.timeline.map(x=>`<div style="flex:${x.end-x.start}"><b>${x.id}</b><small>${x.start}–${x.end}</small></div>`).join('')}</div><div class="stat-grid"><div><small>AVERAGE WAITING TIME</small><b>${r.avgWT.toFixed(2)}</b></div><div><small>AVERAGE TURNAROUND TIME</small><b>${r.avgTAT.toFixed(2)}</b></div><div><small>CPU TIME</small><b>${r.timeline.at(-1)?.end||0}</b></div></div><div class="table-scroll"><table><thead><tr><th>Process</th><th>AT</th><th>BT</th><th>CT</th><th>TAT</th><th>WT</th><th>RT</th></tr></thead><tbody>${r.metrics.map(x=>`<tr><td>${x.id}</td><td>${x.at}</td><td>${x.bt}</td><td>${x.ct}</td><td>${x.tat}</td><td>${x.wt}</td><td>${x.rt}</td></tr>`).join('')}</tbody></table></div>`:'<p class="muted">Run scheduling to generate the Gantt chart and timing metrics.</p>'}
 `)}</div>`;}

// ---------------- Peterson two-process mutual exclusion ----------------
function petersonPage(){const p=state.peterson;return `<div class="stack-layout">${panel('Peterson’s mutual-exclusion laboratory','Each process raises its flag and sets turn to the other process. The waiting condition prevents both processes from entering the critical section at once.',`
 <div class="peterson-view"><div class="peterson-proc"><b>PROCESS P0</b><span>flag[0] = ${p.flags[0]}</span><div class="state-node ${p.owner===0?'active':''}">Entry section</div><div class="state-node ${p.owner===0?'critical':''}">Critical section</div><div class="state-node">Exit section</div></div><div class="shared-vars"><b>SHARED VARIABLES</b><span>flag[0] = ${+p.flags[0]}</span><span>flag[1] = ${+p.flags[1]}</span><span>turn = ${p.turn}</span><strong>CRITICAL OWNER</strong><em>${p.owner===null?'None / available':'P'+p.owner}</em></div><div class="peterson-proc"><b>PROCESS P1</b><span>flag[1] = ${p.flags[1]}</span><div class="state-node ${p.owner===1?'active':''}">Entry section</div><div class="state-node ${p.owner===1?'critical':''}">Critical section</div><div class="state-node">Exit section</div></div></div>
 <div class="toolbar wrap-toolbar">${btn('peterson-p0','P0 requests entry','primary',p.flags[0]?'disabled':'')}${btn('peterson-p1','P1 requests entry','primary',p.flags[1]?'disabled':'')}${btn('peterson-release','Release critical section','secondary',p.owner===null?'disabled':'')}${btn('peterson-reset','Reset')}</div>
 <div class="notice ${p.owner===null?'info-notice':'success-notice'}">${p.owner===null?'Critical section is available.':`P${p.owner} exclusively owns the critical section.`} Waiting queue: ${p.waiting.length?p.waiting.map(x=>'P'+x).join(', '):'Empty'}.</div>
 <div class="event-log">${p.log.slice(-10).reverse().map(x=>`<div>${esc(x)}</div>`).join('')}</div>
 `)}${panel('How Peterson’s algorithm works','The algorithm assumes atomic reads/writes and two participating processes.',`<div class="guide-grid"><article><b>1 · Raise intent</b><p>Process Pi sets flag[i] = true to announce it wants to enter.</p></article><article><b>2 · Give priority</b><p>Set turn = j, allowing the other process to go first if both request together.</p></article><article><b>3 · Wait condition</b><p>Wait while flag[j] is true and turn equals j. Only one process can pass.</p></article><article><b>4 · Exit</b><p>Set flag[i] = false when leaving so the waiting process can proceed.</p></article></div>`)} </div>`;}
function petersonRequest(id){const p=state.peterson,other=1-id;p.flags[id]=true;p.turn=other;p.log.push(`P${id}: flag[${id}]=true; turn=${other}.`);if(p.owner===null&&!(p.flags[other]&&p.turn===other)){p.owner=id;p.waiting=p.waiting.filter(x=>x!==id);p.log.push(`P${id} passed the Peterson waiting condition and entered the critical section.`);}else{if(!p.waiting.includes(id))p.waiting.push(id);p.log.push(`P${id} waits because flag[${other}]=${p.flags[other]} and turn=${p.turn}.`);}}
function petersonRelease(){const p=state.peterson;if(p.owner===null)return;const id=p.owner;p.flags[id]=false;p.owner=null;p.waiting=p.waiting.filter(x=>x!==id);p.log.push(`P${id} exited; flag[${id}]=false and critical section is free.`);for(const w of [...p.waiting]){const other=1-w;if(p.flags[w]&&!(p.flags[other]&&p.turn===other)){p.owner=w;p.waiting=p.waiting.filter(x=>x!==w);p.log.push(`P${w} passed the waiting condition and entered the critical section.`);break;}}}

// ---------------- Deadlock avoidance + wait-for graph detection ----------------
function bankerSafety(alloc,max,available){
 const n=alloc.length,m=available.length;if(max.length!==n||alloc.some(r=>r.length!==m)||max.some(r=>r.length!==m))throw Error('Allocation and Max matrices must have the same dimensions.');
 for(let i=0;i<n;i++)for(let j=0;j<m;j++){if(alloc[i][j]<0||max[i][j]<0||available[j]<0)throw Error('Resource counts cannot be negative.');if(alloc[i][j]>max[i][j])throw Error(`P${i}: allocation for resource ${j} exceeds its maximum claim.`);}
 const need=max.map((r,i)=>r.map((v,j)=>v-alloc[i][j]));let work=[...available];const finish=Array(n).fill(false),sequence=[],steps=[];
 let changed=true;while(changed){changed=false;for(let i=0;i<n;i++){if(finish[i])continue;if(need[i].every((v,j)=>v<=work[j])){const before=[...work];work=work.map((v,j)=>v+alloc[i][j]);finish[i]=true;sequence.push('P'+i);steps.push({pid:'P'+i,need:[...need[i]],workBefore:before,workAfter:[...work]});changed=true;}}}
 return{safe:finish.every(Boolean),sequence,need,work,steps,unfinished:finish.map((v,i)=>v?null:'P'+i).filter(Boolean)};
}
function cycleInGraph(edges){const nodes=[...new Set(edges.flat())],adj=new Map(nodes.map(n=>[n,[]]));edges.forEach(([a,b])=>adj.get(a)?.push(b));const visiting=new Set(),visited=new Set(),path=[];let found=null;function dfs(n){if(visiting.has(n)){const i=path.indexOf(n);found=[...path.slice(i),n];return true;}if(visited.has(n))return false;visiting.add(n);path.push(n);for(const next of adj.get(n)||[])if(dfs(next))return true;path.pop();visiting.delete(n);visited.add(n);return false;}for(const n of nodes)if(dfs(n))break;return found;}
function deadlockPage(){const d=state.deadlock,r=d.result,g=d.graphResult;return `<div class="stack-layout">
 ${panel('Banker’s algorithm · resource safety analyzer','Edit Allocation, Max and Available values. The simulator computes Need = Max − Allocation and grants a request only if the resulting system remains in a safe state.',`
  <div class="matrix-block"><div class="matrix-title"><b>ALLOCATION MATRIX</b><span>Resources A · B · C</span></div>${matrixTable(d.alloc,'alloc')}<div class="matrix-title"><b>MAXIMUM CLAIM MATRIX</b><span>Resources A · B · C</span></div>${matrixTable(d.max,'max')}<div class="available-row"><b>AVAILABLE RESOURCES</b>${d.avail.map((v,j)=>`<label>${'ABC'[j]} <input class="tiny-input" type="number" min="0" data-avail="${j}" value="${v}"></label>`).join('')}</div></div>
  <div class="toolbar">${btn('banker-run','Run safety algorithm','primary')}${btn('banker-default','Restore classic safe example')}</div>
  ${r?`<div class="safety-result ${r.safe?'safe':'unsafe'}"><div><small>SYSTEM STATE</small><b>${r.safe?'SAFE STATE':'UNSAFE STATE'}</b></div><div><small>SAFE SEQUENCE</small><b>${r.safe?r.sequence.join(' → '):'No complete sequence found'}</b></div></div><h3>Need matrix (Max − Allocation)</h3>${matrixTable(r.need,'need',true)}<h3>Safety algorithm work trace</h3><div class="safety-steps">${r.steps.map((x,i)=>`<div><b>${i+1}. ${x.pid} can finish</b><span>Need [${x.need.join(', ')}] ≤ Work [${x.workBefore.join(', ')}]</span><small>Release Allocation [${d.alloc[Number(x.pid.slice(1))].join(', ')}] → Work [${x.workAfter.join(', ')}]</small></div>`).join('')}${r.unfinished.length?`<div class="notice warn-notice">Processes that could not be completed: ${r.unfinished.join(', ')}.</div>`:''}</div>`:'<p class="muted">Run the safety algorithm to calculate Need, Work and a safe sequence.</p>'}
 `)}
 ${panel('Try a resource request','The request is tested against both the remaining Need and currently Available resources. A request is committed only if the simulated result is safe.',`
  <div class="toolbar request-toolbar"><label class="field"><span>Process</span><select id="request-pid">${d.alloc.map((_,i)=>`<option value="${i}" ${d.request.pid===i?'selected':''}>P${i}</option>`).join('')}</select></label>${[['A','a'],['B','b'],['C','c']].map(([n,k])=>`<label class="field"><span>${n} request</span><input id="request-${k}" type="number" min="0" value="${d.request[k]}"></label>`).join('')}${btn('banker-request','Test and grant request','primary')}</div>${d.note?`<div class="notice ${d.note.startsWith('Granted')?'success-notice':'warn-notice'}">${esc(d.note)}</div>`:''}
 `)}
 ${panel('Wait-for graph · deadlock cycle detection','Add directed edges such as P0 → P1 to represent a process waiting for another process. A directed cycle in this graph indicates deadlock.',`
  <div class="toolbar request-toolbar"><label class="field"><span>Waiting process</span><select id="edge-from">${Array.from({length:5},(_,i)=>`<option>P${i}</option>`).join('')}</select></label><label class="field"><span>Waits for</span><select id="edge-to">${Array.from({length:5},(_,i)=>`<option>P${i}</option>`).join('')}</select></label>${btn('graph-add','Add dependency')}${btn('graph-detect','Detect cycle','primary')}${btn('graph-reset','Clear graph')}</div>
  <div class="graph-canvas">${d.edges.length?d.edges.map(([a,b])=>`<div class="graph-edge"><b>${a}</b><span>→</span><b>${b}</b><button class="icon-button" data-action="graph-remove" data-edge="${esc(a+'|'+b)}">×</button></div>`).join(''):'<span class="muted">No wait dependencies defined.</span>'}</div>${g?`<div class="notice ${g.cycle?'warn-notice':'success-notice'}">${g.cycle?`Deadlock detected: cycle ${g.cycle.join(' → ')}.`:'No directed cycle found. The current wait-for graph is cycle-free.'}</div>`:''}
 `)}
 ${panel('Deadlock fundamentals','The four necessary conditions must all hold simultaneously for a deadlock to occur.',`<div class="guide-grid">${[['Mutual exclusion','At least one resource is non-shareable.'],['Hold and wait','A process holds one resource while requesting another.'],['No preemption','Resources cannot be forcibly taken away.'],['Circular wait','A circular chain of processes waits for resources held by the next process.']].map(x=>`<article><b>${x[0]}</b><p>${x[1]}</p></article>`).join('')}</div><div class="guide-grid top-gap">${[['Prevention','Break at least one necessary deadlock condition.'],['Avoidance','Grant requests only when the resulting allocation is safe.'],['Detection','Search the wait-for graph for cycles or run a detection algorithm.'],['Recovery','Release resources, roll back or terminate selected processes.']].map(x=>`<article><b>${x[0]}</b><p>${x[1]}</p></article>`).join('')}</div>`)}
 </div>`;}
function matrixTable(matrix,kind,readOnly=false){return `<div class="table-scroll"><table class="matrix-table"><thead><tr><th>Process</th><th>A</th><th>B</th><th>C</th></tr></thead><tbody>${matrix.map((row,i)=>`<tr><td>P${i}</td>${row.map((v,j)=>`<td>${readOnly?`<b>${v}</b>`:`<input class="tiny-input" type="number" min="0" data-matrix="${kind}" data-row="${i}" data-col="${j}" value="${v}">`}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;}
function restoreBanker(){const d=state.deadlock;d.alloc=[[0,1,0],[2,0,0],[3,0,2],[2,1,1],[0,0,2]];d.max=[[7,5,3],[3,2,2],[9,0,2],[2,2,2],[4,3,3]];d.avail=[3,3,2];d.result=null;d.note='';}
function runBanker(){const d=state.deadlock;try{d.result=bankerSafety(d.alloc,d.max,d.avail);d.note='';}catch(e){d.result=null;d.note=e.message;}}
function requestBanker(){const d=state.deadlock,r=d.request,p=r.pid,req=[+r.a,+r.b,+r.c];try{const safety=bankerSafety(d.alloc,d.max,d.avail),need=safety.need[p];if(req.some((v,j)=>v<0||v>need[j])){d.note=`Rejected: request [${req.join(', ')}] exceeds P${p}'s remaining Need [${need.join(', ')}].`;return;}if(req.some((v,j)=>v>d.avail[j])){d.note=`Deferred: request [${req.join(', ')}] exceeds Available [${d.avail.join(', ')}].`;return;}const a=d.alloc.map(x=>[...x]),av=[...d.avail];req.forEach((v,j)=>{a[p][j]+=v;av[j]-=v;});const check=bankerSafety(a,d.max,av);if(check.safe){d.alloc=a;d.avail=av;d.result=check;d.note=`Granted safely to P${p}. Safe sequence: ${check.sequence.join(' → ')}.`;}else d.note=`Rejected: granting the request would leave an unsafe state. Unfinished: ${check.unfinished.join(', ')}.`;}catch(e){d.note=e.message;}}

// ---------------- Memory management ----------------
function simulatePages(refString,frameCount,policy){const refs=refString.trim().split(/[\s,]+/).filter(Boolean).map(Number);if(!refs.length||refs.some(x=>!Number.isInteger(x)||x<0))throw Error('Enter page numbers as non-negative integers, separated by spaces or commas.');if(refs.length>200)throw Error('Use at most 200 page references in one run.');const frames=clamp(Number(frameCount)||1,1,8),slots=Array(frames).fill(null),queue=[],last=new Map(),trace=[];let faults=0;refs.forEach((page,i)=>{let hit=slots.includes(page),replace=null,frame=slots.indexOf(page);if(!hit){faults++;frame=slots.indexOf(null);if(frame<0){if(policy==='FIFO'){replace=queue.shift();frame=slots.indexOf(replace);}else if(policy==='LRU'){let least=Infinity;slots.forEach((v,j)=>{const used=last.get(v)??-1;if(used<least){least=used;frame=j;}});replace=slots[frame];}else{let farthest=-1;slots.forEach((v,j)=>{const next=refs.indexOf(v,i+1),distance=next<0?Infinity:next;if(distance>farthest){farthest=distance;frame=j;}});replace=slots[frame];}}slots[frame]=page;if(policy==='FIFO')queue.push(page);}last.set(page,i);trace.push({step:i+1,page,hit,faults,frames:[...slots],frame,replaced:replace});});return{refs,frames,policy,trace,faults,hits:refs.length-faults};}
function memoryPage(){const m=state.memory,r=m.result,cur=r?.trace[m.index],translation=memoryTranslation(cur,m.virtualAddress,m.pageSize);return `<div class="stack-layout">${panel('Memory management · page replacement simulator','Run FIFO, LRU or Optimal page replacement. Move through the reference string and inspect the physical frames, page-table mapping and fault count after every reference.',`
  <div class="memory-path"><div><b>VIRTUAL ADDRESS</b><small>Page number + offset</small></div><span>→</span><div><b>PAGE TABLE</b><small>Page → frame mapping</small></div><span>→</span><div><b>PHYSICAL RAM</b><small>Frame slots</small></div><span>⇄</span><div><b>DISK</b><small>Backing store</small></div></div>
  <div class="toolbar wrap-toolbar"><label class="field wide-field"><span>Page-reference string</span><input id="memory-refs" value="${esc(m.refs)}"></label><label class="field"><span>Frame count</span><input id="memory-frames" type="number" min="1" max="8" value="${m.frames}"></label><label class="field"><span>Replacement policy</span><select id="memory-policy">${['FIFO','LRU','Optimal'].map(x=>`<option ${m.alg===x?'selected':''}>${x}</option>`).join('')}</select></label>${btn('memory-run','Run simulation','primary')}</div>
  ${m.error?`<div class="notice warn-notice">${esc(m.error)}</div>`:''}${r&&cur?`<div class="memory-frame-grid">${cur.frames.map((v,i)=>`<div class="memory-frame ${cur.frame===i&&!cur.hit?'changed':''}"><small>FRAME ${i}</small><b>${v===null?'—':v}</b>${cur.frame===i&&!cur.hit?'<span>LOADED</span>':''}</div>`).join('')}</div><div class="toolbar">${btn('memory-prev','← Previous', '',m.index===0?'disabled':'')}${btn('memory-next','Next reference →','primary',m.index>=r.trace.length-1?'disabled':'')}<span class="sim-pill">Reference ${m.index+1} / ${r.trace.length}</span><span class="sim-pill">${cur.hit?'PAGE HIT':'PAGE FAULT'}</span></div><div class="stat-grid"><div><small>PAGE FAULTS</small><b>${cur.faults} / ${cur.step}</b></div><div><small>PAGE HITS</small><b>${cur.step-cur.faults}</b></div><div><small>FAULT RATIO</small><b>${(cur.faults/cur.step*100).toFixed(1)}%</b></div></div><div class="notice ${cur.hit?'success-notice':'warn-notice'}">${cur.hit?`Page ${cur.page} already exists in frame ${cur.frame}.`:`Page fault: load page ${cur.page} into frame ${cur.frame}.${cur.replaced!==null?` Replaced page ${cur.replaced}.`:''}`}</div><div class="page-strip">${r.trace.map((x,i)=>`<button data-action="memory-jump" data-index="${i}" class="page-step ${i===m.index?'selected':x.hit?'hit':'fault'}"><small>${x.step}</small><b>${x.page}</b><span>${x.hit?'H':'F'}</span></button>`).join('')}</div><h3>Current page table</h3><div class="table-scroll"><table><thead><tr><th>Virtual page</th><th>Physical frame</th><th>Status</th></tr></thead><tbody>${cur.frames.map((v,i)=>v===null?'':`<tr><td>${v}</td><td>${i}</td><td>Present</td></tr>`).join('')||'<tr><td colspan="3">No pages resident.</td></tr>'}</tbody></table></div><h3>Complete execution trace</h3><div class="table-scroll"><table><thead><tr><th>Step</th><th>Page</th><th>Frames</th><th>Result</th><th>Faults so far</th></tr></thead><tbody>${r.trace.map((x,i)=>`<tr class="${i===m.index?'current':''}"><td>${x.step}</td><td>${x.page}</td><td>${x.frames.map(v=>v===null?'—':v).join(' | ')}</td><td>${x.hit?'Hit':'Fault'}</td><td>${x.faults}</td></tr>`).join('')}</tbody></table></div><div class="success-line">Complete run: ${r.faults} page faults · ${r.hits} hits · fault ratio ${(r.faults/r.refs.length*100).toFixed(1)}%.</div>`:'<p class="muted">Enter a reference string and select Run simulation to build the full frame-by-frame trace.</p>'}
 `)}
 ${panel('Virtual-to-physical address translation','Enter a virtual byte address and a page size. The current page table is used to translate it when the referenced page is resident.',`<div class="toolbar wrap-toolbar">${field('Virtual address','virtual-address',m.virtualAddress,'number','min="0"')}${field('Page size (bytes)','page-size',m.pageSize,'number','min="1"')}${btn('memory-translate','Translate address','primary')}</div>${translation?`<div class="equation-box"><small>ADDRESS BREAKDOWN</small><b>Virtual page ${translation.page} · Offset ${translation.offset}</b><span>${translation.physical===null?'Page not currently resident: translation requires a page fault.':`Frame ${translation.frame} → Physical address ${translation.physical}.`}</span></div>`:'<p class="muted">Run a page-replacement simulation first to create a page table.</p>'}`)}
 ${panel('Memory management concepts','Short descriptions of the structures represented above.',`<div class="guide-grid">${[['Paging','Virtual memory is divided into fixed-size pages; physical RAM is divided into equal-size frames.'],['Page table','Maps a virtual page number to a physical frame number and records presence.'],['Page fault','A referenced page is absent from RAM and must be loaded from backing storage.'],['FIFO','Replace the page that has been in memory the longest.'],['LRU','Replace the page that has not been used for the longest time.'],['Optimal','Replace the page whose next use is farthest in the future; this is a benchmark policy.'],['Segmentation','Divide a program into logical variable-sized units such as code, data and stack.'],['Virtual memory','Allows programs to use a protected address space larger than physical RAM.']].map(x=>`<article><b>${x[0]}</b><p>${x[1]}</p></article>`).join('')}</div>`)}
 </div>`;}
function memoryTranslation(current,address,pageSize){if(!current)return null;const a=Math.max(0,Number(address)||0),size=Math.max(1,Number(pageSize)||1),page=Math.floor(a/size),offset=a%size,frame=current.frames.indexOf(page);return{page,offset,frame:frame<0?null:frame,physical:frame<0?null:frame*size+offset};}

// ---------------- Logic gates ----------------
function gatesPage(){const g=state.gates||{gate:'AND',a:0,b:0};state.gates=g;const out=gateValue(g.gate,g.a,g.b);const unary=g.gate==='NOT';const rows=unary?[[0]]:[[0,0],[0,1],[1,0],[1,1]];return `${panel('Interactive logic-gate laboratory','Toggle A and B. The output LED, live circuit and highlighted truth-table row use the same Boolean function.',`<div class="toolbar wrap-toolbar"><label class="field"><span>Gate</span><select id="gate-type">${['AND','OR','NOT','NAND','NOR','XOR','XNOR'].map(x=>`<option ${g.gate===x?'selected':''}>${x}</option>`).join('')}</select></label>${bitButton('Input A',g.a,'gate-a')}${unary?'':bitButton('Input B',g.b,'gate-b')}</div>${logicDiagram('Selected logic gate',unary?['A']:['A','B'],g.gate==='NOT'?'A′':g.gate==='AND'?'A·B':g.gate==='OR'?'A+B':g.gate==='NAND'?"(A·B)'":g.gate==='NOR'?"(A+B)'":g.gate==='XOR'?'A^B':'(A^B)′','Y',{A:g.a,B:g.b})}<div class="live-output-card compact"><small>LIVE OUTPUT</small><b class="${out?'is-high':''}">Y = ${+out}</b><span>${out?'HIGH':'LOW'}</span></div><div class="equation-box"><small>BOOLEAN EXPRESSION</small><b>${g.gate==='NOT'?'Y = A′':`Y = ${({AND:'A·B',OR:'A+B',NAND:'(A·B)′',NOR:'(A+B)′',XOR:'A⊕B',XNOR:'A⊙B'})[g.gate]}`}</b><span>Current output: ${+out} (${out?'HIGH':'LOW'})</span></div><table><thead><tr><th>A</th>${unary?'': '<th>B</th>'}<th>Y</th></tr></thead><tbody>${rows.map(r=>{const y=gateValue(g.gate,r[0],r[1]||0),active=r[0]===g.a&&(unary||r[1]===g.b);return `<tr class="${active?'current':''}"><td>${r[0]}</td>${unary?'':`<td>${r[1]}</td>`}<td><b>${+y}</b></td></tr>`;}).join('')}</tbody></table>`)} `;}
function gateValue(g,a,b){switch(g){case'AND':return !!(a&&b);case'OR':return !!(a||b);case'NOT':return !a;case'NAND':return !(a&&b);case'NOR':return !(a||b);case'XOR':return a!==b;case'XNOR':return a===b;default:return false;}}

// ---------------- Delegated interaction layer ----------------
document.addEventListener('click',event=>{
 const nav=event.target.closest('[data-page]');if(nav){state.page=nav.dataset.page;render();return;}
 const button=event.target.closest('[data-action]');if(!button)return;const a=button.dataset.action;if(button.disabled||button.hasAttribute('disabled'))return;
 if(a==='builder-add'){addBuilderPart(button.dataset.kind);render();return;}
 else if(a==='builder-reset'){state.builder={parts:[{id:'A',kind:'INPUT',x:25,y:40,value:0},{id:'B',kind:'INPUT',x:25,y:190,value:1},{id:'G1',kind:'AND',x:245,y:110},{id:'Y',kind:'LED',x:485,y:110}],links:[['A','G1','in1'],['B','G1','in2'],['G1','Y','in']],selected:null,drag:null,message:'Starter AND circuit restored.'};render();return;}
 else if(a==='builder-clear'){state.builder.parts=[];state.builder.links=[];state.builder.selected=null;state.builder.message='Blank workspace. Add components to begin.';render();return;}
 else if(a==='builder-source'){builderPin(button.dataset.id,'out');render();return;}
 else if(a==='builder-destination'){builderPin(button.dataset.id,button.dataset.pin);render();return;}
 else if(a==='builder-toggle'){const part=state.builder.parts.find(x=>x.id===button.dataset.id);if(part)part.value=1-part.value;render();return;}
 else if(a.startsWith('builder-toggle-')){const id=a.slice('builder-toggle-'.length),part=state.builder.parts.find(x=>x.id===id);if(part)part.value=1-part.value;render();return;}
 else if(a==='builder-remove'){const link=button.dataset.link.split('|');state.builder.links=state.builder.links.filter(x=>x.join('|')!==link.join('|'));render();return;}
 else if(a==='bool-solve'){try{state.boolean.result=solveExpression(state.boolean.expr,state.boolean.form);state.boolean.result.vars.forEach(v=>{if(state.boolean.inputs[v]===undefined)state.boolean.inputs[v]=0;});state.boolean.error='';}catch(e){state.boolean.result=null;state.boolean.error=e.message;}render();return;}
 else if(a==='bool-example'){state.boolean.expr=button.dataset.expression||'A+B';state.boolean.result=null;state.boolean.error='';render();return;}
 else if(a.startsWith('bool-input-')){const v=a.slice('bool-input-'.length);state.boolean.inputs[v]=1-(state.boolean.inputs[v]??0);render();return;}
 else if(a.startsWith('kmap-input-')){const v=a.slice('kmap-input-'.length);state.kmap.inputs[v]=1-(state.kmap.inputs[v]??0);render();return;}
 else if(a==='kmap-solve'){try{state.kmap.result=solveKmap();state.kmap.result.vars.forEach(v=>{if(state.kmap.inputs[v]===undefined)state.kmap.inputs[v]=0;});state.kmap.error='';}catch(e){state.kmap.result=null;state.kmap.error=e.message;}render();return;}
 else if(a==='register-load'){registerLoad();render();return;}
 else if(a==='register-shift'){registerShift();render();return;}
 else if(a==='register-reset'){Object.assign(state.registers,{bits:[0,0,0,0],out:[],clock:0});render();return;}
 else if(a==='counter-pulse'){counterPulse();render();return;}
 else if(a==='counter-reset'){const c=state.counters;c.value=0;c.bits=c.type==='Ring'?[1,0,0,0]:[0,0,0,0];render();return;}
 else if(a==='comb-a'||a==='comb-b'||a==='comb-carry'||a==='comb-select'){const c=state.combinational,key=({'comb-a':'a','comb-b':'b','comb-carry':'carry','comb-select':'select'})[a];c[key]=1-c[key];render();return;}
 if(a==='cpu-assemble'){try{state.cpu.program=assemble(state.cpu.source);state.cpu.pc=0;state.cpu.regs=initialRegs();state.cpu.memory={};state.cpu.stack=[];state.cpu.trace=[`ASSEMBLER: validated ${state.cpu.program.length} instruction(s). Program loaded into instruction memory.`];state.cpu.cycles=[];state.cpu.halted=false;state.cpu.error='';state.cpu.phase='Program assembled · ready to execute';}catch(e){state.cpu.program=[];state.cpu.pc=0;state.cpu.error=e.message;state.cpu.phase='Assembly validation failed';state.cpu.trace=[];}}
 else if(a==='cpu-example'){const examples=['LOAD R1, #15\nLOAD R2, #24\nADD R3, R1, R2\nSTORE R3, 100\nHALT','LOAD R1, #20\nLOAD R2, #4\nDIV R3, R1, R2\nHALT','LOAD R1, #7\nINC R1\nMUL R2, R1, #3\nHALT','PUSH #15\nPUSH #14\nADD\nHALT','LOAD #15\nADD #14\nHALT','LOAD R1, #200\nLOAD R2, #5\nSTORE R2, 200\nLOAD R3, (R1)\nLOAD R4, 20(R1)\nHALT'];state.cpu.source=examples[+button.dataset.index];try{state.cpu.program=assemble(state.cpu.source);state.cpu.pc=0;state.cpu.regs=initialRegs();state.cpu.memory={};state.cpu.stack=[];state.cpu.trace=[`ASSEMBLER: example ${+button.dataset.index+1} validated and loaded.`];state.cpu.cycles=[];state.cpu.halted=false;state.cpu.error='';state.cpu.phase='Example assembled · ready to execute';}catch(e){state.cpu.error=e.message;}}
 else if(a==='cpu-reset'){state.cpu.source='LOAD R1, #15\nLOAD R2, #24\nADD R3, R1, R2\nSTORE R3, 100\nHALT';resetCPUState();}
 else if(a==='cpu-step'){cpuStep();}
 else if(a==='cpu-run'){cpuRun();}
 else if(a==='cpu-undo'){cpuUndo();}
 else if(a==='cpu-natural'){const match=state.cpu.source.match(/^\s*(add|subtract|sub|multiply|mul|divide|div|modulo|mod)\s+(-?\d+(?:\.\d+)?)\s+(?:and|by)\s+(-?\d+(?:\.\d+)?)\s*$/i);if(!match)state.cpu.error='Enter text such as “Add 15 and 24”, “Multiply 12 by 5”, “Subtract 30 and 8” or “Divide 20 by 4” in the assembly program box.';else{const op=match[1].toLowerCase(),code=op.startsWith('a')?'ADD':op.startsWith('s')?'SUB':op.startsWith('m')?'MUL':op.startsWith('d')?'DIV':'MOD';state.cpu.source=`LOAD R1, #${match[2]}\nLOAD R2, #${match[3]}\n${code} R3, R1, R2\nSTORE R3, 100\nHALT`;try{state.cpu.program=assemble(state.cpu.source);state.cpu.pc=0;state.cpu.regs=initialRegs();state.cpu.memory={};state.cpu.stack=[];state.cpu.trace=[`NATURAL LANGUAGE: converted to ${state.cpu.program.length} assembly instruction(s).`];state.cpu.cycles=[];state.cpu.halted=false;state.cpu.error='';state.cpu.phase='Program assembled from arithmetic request';}catch(e){state.cpu.error=e.message;}}}
 else if(a.startsWith('seq-')){const s=state.latch;if(a==='seq-apply')applySequential();else if(a==='seq-reset')resetSequential();else if(a==='seq-preset')resetSequential(true);else{const key=({ 'seq-s':'s','seq-r':'r','seq-e':'e','seq-d':'d','seq-j':'j','seq-k':'k','seq-t':'t'})[a];if(key){s[key]=1-s[key];render();return;}}}
 else if(a.startsWith('proc-')){if(a==='proc-select'){state.processes.selected=button.dataset.pid;render();return;}processAction(a);return;}
 else if(a.startsWith('sched-')){const s=state.scheduling;if(a==='sched-add'){const n=Math.max(0,...s.rows.map(x=>Number(x.id.slice(1))||0))+1;s.rows.push({id:'P'+n,arrival:0,burst:1,priority:2});s.result=null;}else if(a==='sched-remove'){s.rows.splice(+button.dataset.row,1);s.result=null;}else if(a==='sched-run'){try{s.result=scheduleProcesses(s.rows,s.alg,Math.max(1,+s.quantum||1));}catch(e){s.result={error:e.message};}}render();return;}
 else if(a==='peterson-p0'){petersonRequest(0);}
 else if(a==='peterson-p1'){petersonRequest(1);}
 else if(a==='peterson-release'){petersonRelease();}
 else if(a==='peterson-reset'){Object.assign(state.peterson,{flags:[false,false],turn:0,owner:null,waiting:[],log:['Peterson state reset.']});}
 else if(a==='banker-run'){runBanker();}
 else if(a==='banker-default'){restoreBanker();}
 else if(a==='banker-request'){requestBanker();}
 else if(a==='graph-add'){const from=$('#edge-from').value,to=$('#edge-to').value;if(from===to){state.deadlock.graphResult={cycle:[from,from]};}else if(!state.deadlock.edges.some(x=>x[0]===from&&x[1]===to)){state.deadlock.edges.push([from,to]);state.deadlock.graphResult=null;}}
 else if(a==='graph-remove'){const [from,to]=button.dataset.edge.split('|');state.deadlock.edges=state.deadlock.edges.filter(x=>x[0]!==from||x[1]!==to);state.deadlock.graphResult=null;}
 else if(a==='graph-detect'){const cycle=cycleInGraph(state.deadlock.edges);state.deadlock.graphResult={cycle};}
 else if(a==='graph-reset'){state.deadlock.edges=[];state.deadlock.graphResult=null;}
 else if(a==='memory-run'){const m=state.memory;try{m.result=simulatePages(m.refs,m.frames,m.alg);m.index=0;m.error='';}catch(e){m.result=null;m.error=e.message;}}
 else if(a==='memory-prev'){state.memory.index=Math.max(0,state.memory.index-1);}
 else if(a==='memory-next'){state.memory.index=Math.min((state.memory.result?.trace.length||1)-1,state.memory.index+1);}
 else if(a==='memory-jump'){state.memory.index=+button.dataset.index;}
 else if(a==='memory-translate'){state.memory.virtualAddress=+$('#virtual-address').value||0;state.memory.pageSize=Math.max(1,+$('#page-size').value||1);}
 else if(a==='gate-a'||a==='gate-b'){state.gates=state.gates||{gate:'AND',a:0,b:0};const key=a==='gate-a'?'a':'b';state.gates[key]=1-state.gates[key];}
 else return;
 render();
});

document.addEventListener('input',event=>{
 const el=event.target;
 if(el.id==='fund-value'){state.fundamentals.value=el.value;return;}
 if(el.id==='bool-expr'){state.boolean.expr=el.value;return;}
 if(el.id==='kmap-minterms'){state.kmap.minterms=el.value;return;}
 if(el.id==='kmap-labels'){state.kmap.labels=el.value.toUpperCase().replace(/[^A-Z]/g,'').slice(0,4);return;}
 if(el.id==='kmap-dont'){state.kmap.dont=el.value;return;}
 if(el.id==='register-word'){state.registers.word=el.value.replace(/[^01]/g,'').slice(0,4);return;}
 if(el.id==='register-serial'){state.registers.serial=+el.value;return;}
 if(el.id==='memory-refs'){state.memory.refs=el.value;state.memory.result=null;return;}
 if(el.id==='cpu-source'){state.cpu.source=el.value;return;}
 if(el.id==='proc-priority'){const p=selectedProcess();if(p)p.priority=Math.max(0,Number(el.value)||0);return;}
 if(el.dataset.sched){const row=state.scheduling.rows[+el.dataset.row];if(row){row[el.dataset.sched]=Number(el.value);state.scheduling.result=null;}return;}
 if(el.dataset.matrix){const d=state.deadlock;d[el.dataset.matrix][+el.dataset.row][+el.dataset.col]=Math.max(0,Math.floor(Number(el.value)||0));d.result=null;return;}
 if(el.dataset.avail!==undefined){state.deadlock.avail[+el.dataset.avail]=Math.max(0,Math.floor(Number(el.value)||0));state.deadlock.result=null;return;}
 if(el.id==='request-pid'){state.deadlock.request.pid=+el.value;return;}
 if(el.id==='request-a'||el.id==='request-b'||el.id==='request-c'){state.deadlock.request[el.id.slice(-1)]=Math.max(0,Math.floor(Number(el.value)||0));return;}
 if(el.id==='memory-refs'){state.memory.refs=el.value;state.memory.result=null;return;}
 if(el.id==='memory-frames'){state.memory.frames=clamp(+el.value||1,1,8);state.memory.result=null;return;}
 if(el.id==='memory-policy'){state.memory.alg=el.value;state.memory.result=null;return;}
 if(el.id==='sched-alg'){state.scheduling.alg=el.value;state.scheduling.result=null;return;}
 if(el.id==='sched-q'){state.scheduling.quantum=Math.max(1,+el.value||1);state.scheduling.result=null;return;}
 if(el.id==='gate-type'){state.gates=state.gates||{gate:'AND',a:0,b:0};state.gates.gate=el.value;render();return;}
 if(el.id==='theme-select'){state.theme=el.value;STORE.set('cv-theme',state.theme);render();return;}
 if(el.id==='process-select'){state.processes.selected=el.value;render();return;}
 if(el.id==='seq-type'){const type=el.value;Object.assign(state.latch,{type,s:type==='SR NAND'?1:0,r:type==='SR NAND'?1:0,e:0,d:0,j:0,k:0,t:0,q:0,events:0,log:[],notice:`${type} selected. State reset to Q=0.`});render();return;}
});

document.addEventListener('change',event=>{
 const el=event.target;
 if(el.id==='fund-value'){state.fundamentals.value=el.value;render();return;}
 if(el.id==='seq-type'){const type=el.value;Object.assign(state.latch,{type,s:type==='SR NAND'?1:0,r:type==='SR NAND'?1:0,e:0,d:0,j:0,k:0,t:0,q:0,events:0,log:[],notice:`${type} selected. State reset to Q=0.`});render();return;}
 if(el.id==='gate-type'){state.gates=state.gates||{gate:'AND',a:0,b:0};state.gates.gate=el.value;render();return;}
 if(el.id==='process-select'){state.processes.selected=el.value;render();return;}
 if(el.id==='request-pid'){state.deadlock.request.pid=+el.value;return;}
 if(el.id==='memory-policy'){state.memory.alg=el.value;state.memory.result=null;return;}
 if(el.id==='sched-alg'){state.scheduling.alg=el.value;state.scheduling.result=null;return;}
 if(el.id==='bool-form'){state.boolean.form=el.value;state.boolean.result=null;return;}
 if(el.id==='kmap-vars'){state.kmap.n=+el.value;let labels=(state.kmap.labels||'').slice(0,state.kmap.n);for(const letter of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'){if(labels.length>=state.kmap.n)break;if(!labels.includes(letter))labels+=letter;}state.kmap.labels=labels;state.kmap.result=null;return;}
 if(el.id==='kmap-form'){state.kmap.form=el.value;state.kmap.result=null;return;}
 if(el.id==='comb-type'){state.combinational.type=el.value;state.combinational.a=0;state.combinational.b=0;state.combinational.carry=0;state.combinational.select=0;render();return;}
 if(el.id==='register-type'){state.registers.type=el.value;state.registers.bits=[0,0,0,0];state.registers.out=[];state.registers.clock=0;render();return;}
 if(el.id==='counter-type'){const c=state.counters;c.type=el.value;c.value=0;c.bits=c.type==='Ring'?[1,0,0,0]:[0,0,0,0];render();return;}
 if(el.id==='counter-width'){const c=state.counters;c.width=+el.value;c.value=0;c.bits=c.type==='Ring'?[1,0,0,0]:[0,0,0,0];render();return;}
 if(el.id==='theme-select'){state.theme=el.value;STORE.set('cv-theme',state.theme);render();}
});


document.addEventListener('dragstart',event=>{const part=event.target.closest('[data-part]');if(!part)return;event.dataTransfer.setData('text/plain',part.dataset.part);event.dataTransfer.effectAllowed='move';});
document.addEventListener('dragover',event=>{if(event.target.closest('#builder-workspace'))event.preventDefault();});
document.addEventListener('drop',event=>{const workspace=event.target.closest('#builder-workspace');if(!workspace)return;event.preventDefault();const id=event.dataTransfer.getData('text/plain'),box=workspace.getBoundingClientRect(),part=state.builder.parts.find(x=>x.id===id);if(!part)return;part.x=clamp(event.clientX-box.left-52,0,660);part.y=clamp(event.clientY-box.top-28,0,Math.max(250,workspace.clientHeight-110));render();});

render();

// ---------------- Remaining Digital Design laboratories ----------------
function fundamentalsPage(){const v=state.fundamentals.value,n=Math.max(0,parseInt(v||'0',10)||0);return `${panel('Number-system converter','Enter a non-negative decimal integer and inspect its common digital representations.',`<div class="toolbar"><label class="field"><span>Decimal value</span><input id="fund-value" type="number" min="0" value="${esc(v)}"></label></div><div class="stat-grid conversions-grid">${[['BINARY',n.toString(2)],['OCTAL',n.toString(8)],['HEXADECIMAL',n.toString(16).toUpperCase()],['DECIMAL',String(n)],['1\'S COMPLEMENT · 8 BIT',(~n&255).toString(2).padStart(8,'0')],['2\'S COMPLEMENT · 8 BIT',(-n&255).toString(2).padStart(8,'0')]].map(([k,x])=>`<div><small>${k}</small><b>${x}</b></div>`).join('')}</div><p class="muted">The complement displays are calculated within an 8-bit word. Values above 255 wrap to the low 8 bits.</p>`)} `;}
function parseLogicExpression(expression){
 let src=String(expression||'').toUpperCase().replace(/AND/g,'&').replace(/OR/g,'+').replace(/NOT/g,'!').replace(/[|]/g,'+').replace(/[·.*]/g,'&').replace(/[~¬]/g,'!').replace(/⊕/g,'^');
 const raw=[];for(let i=0;i<src.length;){const ch=src[i];if(/\s/.test(ch)){i++;continue;}if(/[A-Z]/.test(ch)||/[01]/.test(ch)){raw.push(ch);i++;continue;}if(ch==="'"||ch==='′'){raw.push('POSTNOT');i++;continue;}if(/[!&+^()]/.test(ch)){raw.push(ch);i++;continue;}throw Error(`Unsupported character "${ch}". Use any variable A–Z, 0/1, apostrophe or ! for NOT, · or & for AND, + for OR, ^ or ⊕ for XOR, and parentheses.`);}
 const isAtom=t=>/^[A-Z01]$/.test(t),endAtom=t=>isAtom(t)||t===')'||t==='POSTNOT',startAtom=t=>isAtom(t)||t==='!'||t==='(';
 const tokens=[];raw.forEach(t=>{const prev=tokens.at(-1);if(prev&&endAtom(prev)&&startAtom(t))tokens.push('&');tokens.push(t);});let pos=0;
 const primary=()=>{let node;const t=tokens[pos++];if(t==='!')node={type:'not',child:primary()};else if(t==='('){node=or();if(tokens[pos++]!==')')throw Error('Missing closing parenthesis.');}else if(t==='0'||t==='1')node={type:'const',value:+t};else if(isAtom(t))node={type:'var',name:t};else throw Error('Expected a variable, constant or opening parenthesis.');while(tokens[pos]==='POSTNOT'){pos++;node={type:'not',child:node};}return node;};
 const and=()=>{let x=primary();while(tokens[pos]==='&'){pos++;x={type:'and',left:x,right:primary()};}return x;};
 const xor=()=>{let x=and();while(tokens[pos]==='^'){pos++;x={type:'xor',left:x,right:and()};}return x;};
 const or=()=>{let x=xor();while(tokens[pos]==='+'){pos++;x={type:'or',left:x,right:xor()};}return x;};
 if(!tokens.length)throw Error('Enter a Boolean expression.');const ast=or();if(pos!==tokens.length)throw Error(`Unexpected token ${tokens[pos]}.`);return ast;
}
function evalLogicAst(node,values){switch(node.type){case'const':return node.value;case'var':return values[node.name]?1:0;case'not':return 1-evalLogicAst(node.child,values);case'and':return evalLogicAst(node.left,values)&evalLogicAst(node.right,values);case'xor':return evalLogicAst(node.left,values)^evalLogicAst(node.right,values);case'or':return evalLogicAst(node.left,values)|evalLogicAst(node.right,values);default:return 0;}}
function varsInAst(ast,set=new Set()){if(ast.type==='var')set.add(ast.name);if(ast.child)varsInAst(ast.child,set);if(ast.left)varsInAst(ast.left,set);if(ast.right)varsInAst(ast.right,set);return [...set].sort();}
function cubePOS(cubes,vars){if(!cubes.length)return '1';return cubes.map(c=>{const terms=[];for(let i=0;i<c.bits.length;i++){const bit=c.bits[i];if(bit==='0')terms.push(vars[i]);else if(bit==='1')terms.push(vars[i]+"′");}return terms.length?`(${terms.join(' + ')})`:'0';}).join(' · ');}
function solveExpression(expr,form='SOP'){
 const ast=parseLogicExpression(expr),vars=varsInAst(ast);if(!vars.length)throw Error('Expression must contain at least one variable.');if(vars.length>8)throw Error('Use any variable names A–Z, with up to 8 distinct variables per truth-table analysis (maximum 256 rows).');const rows=Array.from({length:2**vars.length},(_,i)=>{const values=Object.fromEntries(vars.map((v,j)=>[v,(i>>(vars.length-j-1))&1]));return{index:i,values,out:evalLogicAst(ast,values)};}),mins=rows.filter(x=>x.out===1).map(x=>x.index),zeros=rows.filter(x=>x.out===0).map(x=>x.index);const target=form==='POS'?zeros:mins,cubes=qmMinimize(target,[],vars.length),equation=form==='POS'?cubePOS(cubes,vars):cubeText(cubes,vars);return{vars,rows,mins,zeros,cubes,equation,form,ast};}
function booleanPage(){const b=state.boolean,r=b.result,live=r?Object.fromEntries(r.vars.map(v=>[v,b.inputs[v]??0])):{},liveOut=r?evalLogicAst(r.ast,live):0;return `${panel('Boolean expression studio','Enter expressions with any uppercase variable from A–Z. The analyzer builds a truth table, minimizes the function and draws the actual gate network.',`<div class="toolbar wrap-toolbar"><label class="field wide-field"><span>Boolean expression</span><input id="bool-expr" value="${esc(b.expr)}" placeholder="A·B + C′·D + E"></label><label class="field"><span>Minimization form</span><select id="bool-form"><option ${b.form==='SOP'?'selected':''}>SOP</option><option ${b.form==='POS'?'selected':''}>POS</option></select></label>${btn('bool-solve','Analyze expression','primary')}</div><div class="formula-box"><b>Variables:</b> A–Z (up to 8 distinct variables per analysis, 256 truth-table rows maximum). <b>Operators:</b> apostrophe (′) or ! = NOT · dot/adjacency = AND · + = OR · ^ or ⊕ = XOR · parentheses for grouping.</div><div class="quick-examples"><span>Try:</span>${['A·B + C′','P(Q + R)','W′X + YZ','A ^ B'].map(x=>`<button class="btn btn-example" data-action="bool-example" data-expression="${esc(x)}">${esc(x)}</button>`).join('')}</div>${b.error?`<div class="notice warn-notice">${esc(b.error)}</div>`:''}${r?`<div class="equation-box"><small>MINIMIZED ${r.form}</small><b>F = ${esc(r.equation)}</b><span>Variables: ${r.vars.join(', ')} · Minterms: Σm(${r.mins.join(', ')||'none'}) · Zeros: ${r.zeros.join(', ')||'none'} · Prime-implicant groups: ${r.cubes.length} · Rows: ${r.rows.length}</span></div><div class="live-logic-controls"><div><small>LIVE INPUTS · TAP TO TOGGLE</small><div class="toolbar wrap-toolbar">${r.vars.map(v=>bitButton(v,live[v],`bool-input-${v}`)).join('')}</div></div><div class="live-output-card"><small>LIVE OUTPUT</small><b class="${liveOut?'is-high':''}">F = ${liveOut}</b><span>${liveOut?'HIGH · LOGIC TRUE':'LOW · LOGIC FALSE'}</span></div></div>${panel('Gate-level implementation','A real combinational network with separate inverters and standard AND / OR / XOR gates. Signal paths and active gates update from the selected input values.',logicDiagram('Boolean function',r.vars,r.equation,'F',live))}<div class="table-scroll"><table><thead><tr>${r.vars.map(v=>`<th>${v}</th>`).join('')}<th>F</th></tr></thead><tbody>${r.rows.map(x=>`<tr><td>${r.vars.map(v=>x.values[v]).join('</td><td>')}</td><td><b>${x.out}</b></td></tr>`).join('')}</tbody></table></div>`:'<p class="muted">Analyze an expression to generate its minimized equation, truth table and gate-by-gate circuit.</p>'}`)} `;}
function kmapPage(){const k=state.kmap,r=k.result,live=r?Object.fromEntries(r.vars.map(v=>[v,k.inputs[v]??0])):{},liveValue=r?evalLogicAst(parseLogicExpression(r.equation),live):0;return `${panel('Karnaugh map designer','Create 2–4 variable Gray-code maps using any distinct variable names from A–Z. Choose minterms, don’t-cares and SOP/POS; the generated circuit uses real logic-gate symbols.',`<div class="toolbar wrap-toolbar"><label class="field"><span>Variable count</span><select id="kmap-vars">${[2,3,4].map(n=>`<option value="${n}" ${k.n===n?'selected':''}>${n} variables</option>`).join('')}</select></label><label class="field"><span>Variable names (A–Z)</span><input id="kmap-labels" value="${esc(k.labels||'ABCD'.slice(0,k.n))}" maxlength="4" placeholder="ABCD"></label><label class="field wide-field"><span>Minterms (comma separated)</span><input id="kmap-minterms" value="${esc(k.minterms)}" placeholder="1, 3, 5, 7"></label><label class="field wide-field"><span>Don’t-cares (optional)</span><input id="kmap-dont" value="${esc(k.dont)}" placeholder="e.g. 0, 2"></label><label class="field"><span>Form</span><select id="kmap-form"><option ${k.form==='SOP'?'selected':''}>SOP</option><option ${k.form==='POS'?'selected':''}>POS</option></select></label>${btn('kmap-solve','Generate K-map','primary')}</div><div class="formula-box">K-map variable labels can be any distinct letters A–Z. Traditional classroom maps support 2, 3 or 4 variables; every selected variable is used consistently in cell labels, equations, truth tables and the circuit.</div>${k.error?`<div class="notice warn-notice">${esc(k.error)}</div>`:''}${r?`<div class="equation-box"><small>MINIMIZED ${r.form}</small><b>F = ${esc(r.equation)}</b><span>Variables: ${r.vars.join(', ')} · Groups: ${r.cubes.length} · Minterms: Σm(${r.mins.join(', ')||'none'}) · Don’t-cares: ${r.dont.join(', ')||'none'}</span></div>${renderKMapHTML(r)}<h3 class="subsection-title">Truth table</h3><div class="table-scroll"><table><thead><tr>${r.vars.map(v=>`<th>${v}</th>`).join('')}<th>F</th></tr></thead><tbody>${r.rows.map(x=>`<tr><td>${r.vars.map(v=>x.values[v]).join('</td><td>')}</td><td>${x.out===null?'X':x.out}</td></tr>`).join('')}</tbody></table></div><div class="live-logic-controls"><div><small>LIVE MAP INPUTS · TAP TO TOGGLE</small><div class="toolbar wrap-toolbar">${r.vars.map(v=>bitButton(v,live[v],`kmap-input-${v}`)).join('')}</div></div><div class="live-output-card"><small>MINIMIZED NETWORK OUTPUT</small><b class="${liveValue?'is-high':''}">F = ${liveValue}</b><span>Evaluated from the minimized equation</span></div></div>${panel('Gate-level circuit from minimized expression','Each product/sum term maps to actual inverter, AND and OR gate symbols connected by signal wires. Input values animate the active paths.',logicDiagram('K-map minimized function',r.vars,r.equation,'F',live))}`:'<p class="muted">Generate a map to see Gray-code cells, implicant coverage, simplified equation and the actual gate-level implementation.</p>'}`)} `;}
function solveKmap(){const k=state.kmap,n=+k.n,max=2**n,parseList=(text)=>text.trim()?text.split(/[\s,]+/).filter(Boolean).map(Number):[];const mins=parseList(k.minterms),dont=parseList(k.dont),vars=String(k.labels||'').toUpperCase().replace(/[^A-Z]/g,'').split('');if(![2,3,4].includes(n))throw Error('Choose a 2-, 3- or 4-variable Karnaugh map.');if(vars.length!==n||new Set(vars).size!==vars.length)throw Error(`Enter exactly ${n} different variable letters from A–Z, for example ${'ABCD'.slice(0,n)} or WXYZ.`);if([...mins,...dont].some(x=>!Number.isInteger(x)||x<0||x>=max))throw Error(`Minterms and don’t-cares must be integers from 0 to ${max-1}.`);if(new Set(mins).size!==mins.length||new Set(dont).size!==dont.length)throw Error('Remove duplicate minterm or don’t-care values.');if(mins.some(x=>dont.includes(x)))throw Error('A value cannot be both a minterm and a don’t-care.');const zeros=Array.from({length:max},(_,i)=>i).filter(i=>!mins.includes(i)&&!dont.includes(i)),target=k.form==='POS'?zeros:mins,cubes=qmMinimize(target,dont,n),eq=k.form==='POS'?cubePOS(cubes,vars):cubeText(cubes,vars),rows=Array.from({length:max},(_,i)=>({index:i,values:Object.fromEntries(vars.map((v,j)=>[v,(i>>(n-j-1))&1])),out:mins.includes(i)?1:dont.includes(i)?null:0}));const ast=parseLogicExpression(eq);for(const row of rows)if(row.out!==null&&evalLogicAst(ast,row.values)!==row.out)throw Error(`Internal minimization check failed at minterm ${row.index}. No incorrect map was displayed.`);return{vars,n,mins,dont,zeros,cubes,equation:eq,form:k.form,rows};}
function renderKMapHTML(r){const n=r.n,rowBits=n===2?1:n===3?1:2,colBits=n-rowBits,gray=[0,1,3,2],rr=2**rowBits,cc=2**colBits,rowLabels=gray.slice(0,rr).map(v=>v.toString(2).padStart(rowBits,'0')),colLabels=gray.slice(0,cc).map(v=>v.toString(2).padStart(colBits,'0'));return `<div class="kmap-heading"><span>${esc(r.vars.slice(0,rowBits).join(''))} / ${esc(r.vars.slice(rowBits).join(''))}</span>${colLabels.map(v=>`<b>${v}</b>`).join('')}</div><div class="kmap-wrap"><div class="kmap-row-labels">${rowLabels.map(v=>`<b>${v}</b>`).join('')}</div><div class="kmap-cells" style="grid-template-columns:repeat(${cc},minmax(54px,1fr))">${Array.from({length:rr},(_,ri)=>Array.from({length:cc},(_,ci)=>{const index=(gray[ri]<<colBits)|gray[ci],row=r.rows[index],groups=r.cubes.map((c,i)=>c.cover.includes(index)?i+1:null).filter(Boolean),grouped=r.form==='POS'?row.out===0:row.out===1;return `<div class="kmap-cell ${row.out===1?'one':row.out===null?'dontcare':''} ${groups.length&&grouped?'grouped-target':''}"><small>m${index}</small><b>${row.out===null?'X':row.out}</b>${groups.length?`<i>${groups.map(x=>'G'+x).join(',')}</i>`:''}</div>`;}).join('')).join('')}</div></div><div class="legend-row"><span><i class="legend-one"></i> Minterm = 1</span><span><i class="legend-x"></i> Don’t-care = X</span><span>Groups are listed in each covered cell.</span></div>`;}
function combinationalEquations(type){const eq={
 'Half Adder':[['SUM','A ⊕ B',['A','B'],'A^B'],['CARRY','A·B',['A','B'],'A&B']],
 'Full Adder':[['SUM','A ⊕ B ⊕ C',['A','B','C'],'A^B^C'],['CARRY','AB + C(A ⊕ B)',['A','B','C'],'A&B + C(A^B)']],
 'Half Subtractor':[['DIFFERENCE','A ⊕ B',['A','B'],'A^B'],['BORROW','A′B',['A','B'],"A'&B"]],
 'Full Subtractor':[['DIFFERENCE','A ⊕ B ⊕ C',['A','B','C'],'A^B^C'],['BORROW','A′B + (A ⊙ B)C',['A','B','C'],"A'&B + (A^B)'&C"]],
 'MUX 2:1':[['OUTPUT','S′A + SB',['A','B','S'],"S'&A + S&B"]],
 'DEMUX 1:2':[['Y0','S′·D',['D','S'],"S'&D"],['Y1','S·D',['D','S'],'S&D']],
 'Decoder 2:4':[['Y0','A′B′',['A','B'],"A'&B'"],['Y1','A′B',['A','B'],"A'&B"],['Y2','AB′',['A','B'],"A&B'"],['Y3','AB',['A','B'],'A&B']],
 '2-bit Comparator':[['GREATER','A·C′ + (A ⊙ C)·B·D′',['A','B','C','D'],"A&!C + !(A^C)&B&!D"],['EQUAL','(A ⊙ C)·(B ⊙ D)',['A','B','C','D'],'!(A^C)&!(B^D)'],['LESS','A′·C + (A ⊙ C)·B′·D',['A','B','C','D'],"!A&C + !(A^C)&!B&D"]]
 };return eq[type]||[];}
function combInputValues(type,vars,c){const values={A:c.a,B:c.b,C:c.carry,D:c.select,S:c.select};if(type==='DEMUX 1:2')values.D=c.a;return Object.fromEntries(vars.map(v=>[v,values[v]??0]));}
function combinationalPage(){const c=state.combinational,types=['Half Adder','Full Adder','Half Subtractor','Full Subtractor','MUX 2:1','DEMUX 1:2','Decoder 2:4','2-bit Comparator'],o=combCalc(c.type,c.a,c.b,c.carry,c.select),equations=combinationalEquations(c.type);return `${panel('Combinational circuit laboratory','Toggle live inputs. The output indicators, truth table and gate-level diagrams are driven by the same Boolean equations.',`<div class="toolbar wrap-toolbar"><label class="field"><span>Circuit</span><select id="comb-type">${types.map(x=>`<option ${c.type===x?'selected':''}>${x}</option>`).join('')}</select></label>${bitButton('Input A',c.a,'comb-a')}${bitButton('Input B',c.b,'comb-b')}${['Full Adder','Full Subtractor'].includes(c.type)?bitButton('Carry / Borrow in',c.carry,'comb-carry'):''}${['MUX 2:1','DEMUX 1:2'].includes(c.type)?bitButton('Select',c.select,'comb-select'):''}${c.type==='2-bit Comparator'?bitButton('C',c.carry,'comb-carry')+bitButton('D',c.select,'comb-select'):''}</div><div class="stat-grid">${Object.entries(o).map(([k,v])=>`<div><small>${k.toUpperCase()}</small><b class="live-value">${v}</b></div>`).join('')}</div><div class="gate-circuit-grid">${equations.map(([name,formula,vars,expr])=>panel(`${name} network`,formula,logicDiagram(`${c.type} · ${name}`,vars,expr,name,combInputValues(c.type,vars,c)))).join('')}</div><div class="table-scroll"><table><thead><tr><th>A</th><th>B</th>${['Full Adder','Full Subtractor'].includes(c.type)?'<th>Carry / Borrow in</th>':''}${['MUX 2:1','DEMUX 1:2'].includes(c.type)?'<th>Select</th>':''}${c.type==='2-bit Comparator'?'<th>C</th><th>D</th>':''}<th>Outputs</th></tr></thead><tbody>${combTruthRows(c.type).map(row=>`<tr><td>${row.a}</td><td>${row.b}</td>${row.extra!==undefined?`<td>${row.extra}</td>`:''}${c.type==='2-bit Comparator'?`<td>${row.c}</td><td>${row.d}</td>`:''}<td>${Object.entries(row.out).map(([k,v])=>`${k}=${v}`).join(' · ')}</td></tr>`).join('')}</tbody></table></div>`)} `;}
function combCalc(type,a,b,carry,select){switch(type){case'Half Adder':return{Sum:a^b,Carry:a&b};case'Full Adder':return{Sum:a^b^carry,Carry:(a&b)|(a&carry)|(b&carry)};case'Half Subtractor':return{Difference:a^b,Borrow:(1-a)&b};case'Full Subtractor':return{Difference:a^b^carry,Borrow:((1-a)&b)|((1-(a^b))&carry)};case'MUX 2:1':return{Y:select?b:a};case'DEMUX 1:2':return{Y0:select?0:a,Y1:select?a:0};case'Decoder 2:4':return{Y0:+(!a&&!b),Y1:+(!a&&!!b),Y2:+(!!a&&!b),Y3:a&b};case'2-bit Comparator':{const x=(a<<1)|b,y=(carry<<1)|select;return{Greater:+(x>y),Equal:+(x===y),Less:+(x<y)};}default:return{};}}
function combTruthRows(type){const n=['Full Adder','Full Subtractor','MUX 2:1','DEMUX 1:2'].includes(type)?3:type==='2-bit Comparator'?4:2;const rows=[];for(let i=0;i<2**n;i++){const bits=Array.from({length:n},(_,j)=>(i>>(n-j-1))&1),[a,b,c,d]=bits;rows.push({a,b,c,d,extra:n===3?c:undefined,out:combCalc(type,a,b,c||0,d||0)});}return rows;}
function combPrinciple(t){return ({'Half Adder':'S=A⊕B; Carry=A·B. Adds two bits without a carry input.','Full Adder':'S=A⊕B⊕Cin; Cout=AB+ACin+BCin. Adds two bits and an incoming carry.','Half Subtractor':'D=A⊕B; Borrow=A′B. Subtracts two bits without an incoming borrow.','Full Subtractor':'D=A⊕B⊕Bin; Bout=A′B+(A⊙B)Bin.','MUX 2:1':'Y=S′A+SB. Select 0 routes A; select 1 routes B.','DEMUX 1:2':'Y0=S′D and Y1=SD. The select line routes the input to one output.','Decoder 2:4':'Exactly one output is HIGH for each two-bit input combination.','2-bit Comparator':'Compares the binary values AB and CD and asserts exactly one of Greater, Equal or Less.'})[t]||'';}
function builderSimulation(){const b=state.builder,values={};b.parts.filter(x=>x.kind==='INPUT').forEach(x=>values[x.id+'.out']=x.value);for(let pass=0;pass<b.parts.length;pass++)b.parts.filter(x=>!['INPUT','LED'].includes(x.kind)).forEach(g=>{const one=b.links.find(x=>x[1]===g.id&&x[2]==='in1'),two=b.links.find(x=>x[1]===g.id&&x[2]==='in2'),a=one?values[one[0]+'.out']:undefined,bb=two?values[two[0]+'.out']:undefined;if(a!==undefined&&(g.kind==='NOT'||bb!==undefined))values[g.id+'.out']=+gateValue(g.kind,!!a,!!bb);});const outputs=b.parts.filter(x=>x.kind==='LED').map(x=>{const link=b.links.find(z=>z[1]===x.id&&z[2]==='in');return{id:x.id,value:link?(values[link[0]+'.out']??0):0};});return{values,outputs};}
function builderPage(){const b=state.builder,sim=builderSimulation(),width=700,height=Math.max(390,...b.parts.map(x=>x.y+118));const wires=b.links.map(([from,to,pin])=>{const a=b.parts.find(x=>x.id===from),z=b.parts.find(x=>x.id===to);if(!a||!z)return'';const ax=a.x+120,ay=a.y+47,bx=z.x-10,by=z.y+(pin==='in1'?32:pin==='in2'?53:45),mid=(ax+bx)/2;return `<path d="M${ax} ${ay} H${mid} V${by} H${bx}" class="builder-wire ${sim.values[from+'.out']?'active':''}"/>`;}).join('');const nodes=b.parts.map(x=>`<div class="builder-part ${x.kind.toLowerCase()}" data-part="${x.id}" draggable="true" style="left:${x.x}px;top:${x.y}px"><div class="part-title"><b>${x.id}</b><small>${x.kind}</small></div>${x.kind==='INPUT'?`<div class="part-value">INPUT = ${x.value}</div><button class="part-pin output-pin" data-action="builder-source" data-id="${x.id}" title="Output pin">●</button><button class="part-toggle" data-action="builder-toggle" data-id="${x.id}">Switch ${x.value?'ON':'OFF'}</button>`:x.kind==='LED'?`<button class="part-pin input-pin" data-action="builder-destination" data-id="${x.id}" data-pin="in">●</button><div class="led-indicator ${sim.outputs.find(z=>z.id===x.id)?.value?'on':''}"></div><small>OUTPUT</small>`:`<div class="part-gate">${x.kind}</div><button class="part-pin input-pin top" data-action="builder-destination" data-id="${x.id}" data-pin="in1">●</button>${x.kind!=='NOT'?`<button class="part-pin input-pin bottom" data-action="builder-destination" data-id="${x.id}" data-pin="in2">●</button>`:''}<button class="part-pin output-pin" data-action="builder-source" data-id="${x.id}">●</button>`}</div>`).join('');return `${panel('Drag-and-connect digital circuit workspace','Add inputs, logic gates and LEDs. Drag the blocks to reposition them. Select an output pin, then a destination input pin to wire the circuit.',`<div class="builder-tools">${['INPUT','AND','OR','NOT','NAND','NOR','XOR','XNOR','LED'].map(x=>btn('builder-add','+ '+x,'',`data-kind="${x}"`)).join('')}${btn('builder-reset','Reset example')}${btn('builder-clear','Clear workspace','danger')}</div><div class="builder-scroll"><div class="builder-workspace" id="builder-workspace" style="height:${height}px"><svg viewBox="0 0 ${width} ${height}" class="builder-svg">${wires}</svg>${nodes}</div></div><div class="notice info-notice">${esc(b.message)}${b.selected?` Selected output: ${b.selected}.` : ''}</div><div class="toolbar wrap-toolbar">${b.parts.filter(x=>x.kind==='INPUT').map(x=>`<div class="builder-input-switch"><b>${x.id}</b>${bitButton('Input',x.value,'builder-toggle-'+x.id)}</div>`).join('')}<span class="sim-pill">Live output: ${sim.outputs.map(x=>`${x.id}=${x.value}`).join(' · ')||'No LED connected'}</span></div><div class="connection-list">${b.links.length?b.links.map(x=>`<span>${x[0]}.out → ${x[1]}.${x[2]} <button data-action="builder-remove" data-link="${esc(x.join('|'))}">×</button></span>`).join(''):'No wires connected.'}</div><p class="muted">A destination pin accepts one wire; an output can fan out to multiple destinations. Gates update automatically when an input switch changes.</p>`)} `;}
function addBuilderPart(kind){const b=state.builder,prefix=kind==='INPUT'?'I':kind==='LED'?'Y':'G',n=Math.max(0,...b.parts.filter(x=>x.id.startsWith(prefix)).map(x=>parseInt(x.id.slice(1),10)||0))+1;const slotsX=[20,175,330,485],slotsY=[20,135,250,365,480,595,710];let pos=null;for(const y of slotsY){for(const x of slotsX){const w=kind==='LED'?92:120,h=kind==='LED'?86:94,free=b.parts.every(p=>{const pw=p.kind==='LED'?92:120,ph=p.kind==='LED'?86:94;return x+w+14<=p.x||p.x+pw+14<=x||y+h+14<=p.y||p.y+ph+14<=y;});if(free){pos={x,y};break;}}if(pos)break;}pos=pos||{x:485,y:Math.max(20,...b.parts.map(p=>p.y+115))};b.parts.push({id:prefix+n,kind,...pos,value:0});b.message=`${kind} ${prefix+n} added in a free canvas position. Drag it, then connect its pins.`;b.selected=null;}
function builderPin(id,pin){const b=state.builder;if(pin==='out'){b.selected=id;b.message=`Output ${id}.out selected. Choose a destination input.`;return;}if(!b.selected){b.message='Select an output pin first.';return;}if(b.selected===id){b.message='A component cannot connect to itself.';return;}const existing=b.links.find(x=>x[1]===id&&x[2]===pin);if(existing)b.links=b.links.filter(x=>x!==existing);b.links.push([b.selected,id,pin]);b.message=`Connected ${b.selected}.out → ${id}.${pin}.`;b.selected=null;}
function registersPage(){const r=state.registers;return `${panel('Four-bit shift-register laboratory','Choose a register configuration, load a parallel word or shift one bit on each clock pulse. The bit stages show the live register contents.',`<div class="toolbar wrap-toolbar"><label class="field"><span>Register mode</span><select id="register-type">${['SISO','SIPO','PISO','PIPO'].map(x=>`<option ${r.type===x?'selected':''}>${x}</option>`).join('')}</select></label><label class="field"><span>Parallel data word</span><input id="register-word" value="${esc(r.word)}" maxlength="4" pattern="[01]{1,4}"></label><label class="field"><span>Serial input</span><select id="register-serial"><option value="0" ${r.serial===0?'selected':''}>0</option><option value="1" ${r.serial===1?'selected':''}>1</option></select></label></div><div class="register-chain"><div class="register-data">SI = ${r.serial}</div>${r.bits.map((v,i)=>`<div class="register-stage"><small>FF ${i+1}</small><b>${v}</b><span>Q${i+1}</span></div>${i<3?'<span class="chain-arrow">→</span>':''}`).join('')}<div class="register-data">SO = ${r.bits[3]}</div></div><div class="toolbar">${btn('register-load','Parallel load','primary',!['PISO','PIPO'].includes(r.type)?'disabled':'')}${btn('register-shift','Apply clock pulse / shift','primary',r.type==='PIPO'?'disabled':'')}${btn('register-reset','Clear register')}</div><div class="equation-box"><small>${r.type} OUTPUT</small><b>${r.type==='SISO'||r.type==='PISO'?`Serial output = ${r.bits[3]}`:`Parallel output = ${r.bits.join('')}`}</b><span>Clock pulses: ${r.clock} · Register word: ${r.bits.join('')} · Decimal value: ${parseInt(r.bits.join(''),2)}</span></div><div class="event-log">${r.out.length?r.out.slice(-8).map(x=>`<div>${esc(x)}</div>`).join(''):'<span class="muted">Clock and load events appear here.</span>'}</div>`)}${panel('Register types','A register stores a group of binary bits using flip-flops.',`<div class="guide-grid">${[['SISO','Serial In → Serial Out. One bit enters and one bit leaves on each clock.'],['SIPO','Serial In → Parallel Out. Serial bits accumulate into a four-bit word.'],['PISO','Parallel In → Serial Out. Load all bits together, then shift them out.'],['PIPO','Parallel In → Parallel Out. Load and read all bits together.']].map(x=>`<article><b>${x[0]}</b><p>${x[1]}</p></article>`).join('')}</div>`)}`;}
function registerLoad(){const r=state.registers;r.bits=r.word.padStart(4,'0').slice(-4).split('').map(Number);r.out.push(`Parallel load: ${r.bits.join('')}.`);r.clock++;}
function registerShift(){const r=state.registers;if(r.type==='PIPO')return;const leaving=r.bits[3],serialIn=r.type==='PISO'?0:r.serial;r.bits=[serialIn,...r.bits.slice(0,3)];r.clock++;r.out.push(`Clock ${r.clock}: serial output before shift = ${leaving}; ${r.type==='PISO'?'zero-fill shifted the loaded word toward the serial output.':`serial input ${r.serial} entered stage 1.`} New stages = ${r.bits.join('')}.`);}
function countersPage(){const c=state.counters;const bits=c.type==='Ring'||c.type==='Johnson'?c.bits.slice(0,c.width):c.value.toString(2).padStart(c.width,'0').split('').map(Number);return `${panel('Digital counter · clock-pulse simulation','Apply one clock edge to advance the selected binary, ring or Johnson counter. The displayed flip-flop stages update after every pulse.',`<div class="toolbar wrap-toolbar"><label class="field"><span>Counter type</span><select id="counter-type">${['Binary Up','Binary Down','Ring','Johnson'].map(x=>`<option ${c.type===x?'selected':''}>${x}</option>`).join('')}</select></label><label class="field"><span>Width</span><select id="counter-width"><option value="3" ${c.width===3?'selected':''}>3-bit</option><option value="4" ${c.width===4?'selected':''}>4-bit</option></select></label></div><div class="counter-chain"><div class="clock-symbol"><b>CLK</b><span>↑</span></div>${bits.map((v,i)=>`<div class="register-stage"><small>FF ${i+1}</small><b>${v}</b><span>Q${i}</span></div>${i<bits.length-1?'<span class="chain-arrow">→</span>':''}`).join('')}</div><div class="toolbar">${btn('counter-pulse','Apply one clock pulse','primary')}${btn('counter-reset','Reset counter')}</div><div class="equation-box"><small>CURRENT COUNTER STATE</small><b>${bits.join(' ')}</b><span>${c.type.includes('Binary')?`Decimal = ${c.value} · Modulus = ${2**c.width}`:c.type==='Ring'?`One-hot ring sequence · up to ${c.width} states`:`Johnson sequence · up to ${2*c.width} states`} </span></div>`)}${panel('Counter concepts','A clock edge advances the state sequence.',`<div class="guide-grid">${[['Binary counter','The binary state increments or decrements modulo 2ⁿ.'],['Ring counter','A one circulates through a shift-register chain.'],['Johnson counter','The inverted output of the final stage feeds the first stage; an n-stage counter has up to 2n states.'],['Clock','The simulated active edge triggers all state updates.']].map(x=>`<article><b>${x[0]}</b><p>${x[1]}</p></article>`).join('')}</div>`)}`;}
function counterPulse(){const c=state.counters,max=2**c.width;if(c.type==='Binary Up')c.value=(c.value+1)%max;else if(c.type==='Binary Down')c.value=(c.value-1+max)%max;else if(c.type==='Ring')c.bits=[c.bits[c.width-1],...c.bits.slice(0,c.width-1)];else c.bits=[1-c.bits[c.width-1],...c.bits.slice(0,c.width-1)];}
