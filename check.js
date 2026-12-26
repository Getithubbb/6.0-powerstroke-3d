// Checks data.js and engine.js for mistakes that would break the page. Run: node check.js
const fs=require('fs'),vm=require('vm');const bad=[];
try{new vm.Script(fs.readFileSync('engine.js','utf8'),{filename:'engine.js'})}catch(e){bad.push('engine.js: '+e.message)}
let D;try{D=vm.runInNewContext(fs.readFileSync('data.js','utf8')+';({PARTS,OPS,ORDER,FLOWS,CREDITS})',{},{filename:'data.js'})}
catch(e){console.error('data.js is broken. Look for a missing quote, comma or bracket near:\n'+e.stack.split('\n').slice(0,4).join('\n'));process.exit(1)}
const tq=(t,w)=>{for(const r of t||[])if(r.length!==2||!r.every(x=>typeof x==='string'))bad.push(w+': each torque needs a name and a value')};
for(const k in D.PARTS){const p=D.PARTS[k];for(const f of['n','where','does','pg'])if(!p[f])bad.push(`part ${k}: missing ${f}`);for(const f of['fails','check','job'])if(p[f]&&!Array.isArray(p[f]))bad.push(`part ${k}: ${f} must be a list in [ ]`);tq(p.tq,'part '+k);if(p.op&&!D.OPS[p.op])bad.push(`part ${k}: no repair called ${p.op}`)}
for(const k in D.OPS)D.OPS[k].steps.forEach((s,i)=>{const w=`repair ${k}, step ${i+1}`;if(!s.t)bad.push(w+': missing title');if(!Array.isArray(s.d))bad.push(w+': d must be a list in [ ]');if(!s.pg)bad.push(w+': missing manual page');tq(s.tq,w);for(const q of[...s.lift||[],...s.in||[],...s.hi||[]])if(!D.PARTS[q])bad.push(`${w}: no part called ${q}`)});
if(bad.length){console.error('Found '+bad.length+' problem(s):\n- '+bad.join('\n- '));process.exit(1)}
console.log(`All good: ${Object.keys(D.PARTS).length} parts, ${Object.keys(D.OPS).length} repairs.`);
