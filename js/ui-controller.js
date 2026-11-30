'use strict';
/* UIController (DOM rendering and events) */
const UIController=(()=>{
 const $=s=>document.querySelector(s);
 const el=(t,a={},...k)=>{const e=document.createElement(t);for(const[x,v]of Object.entries(a)){if(x.startsWith('on'))e.addEventListener(x.slice(2),v);else e.setAttribute(x,v)}for(const c of k.flat())if(c!=null)e.append(c.nodeType?c:document.createTextNode(String(c)));return e};
 const DEF={bt:'',ct:'',bn:'',cn:'',bs:0,cs:0,dec:{},mode:'backward',filter:'all',q:'',tab:'compare',theme:'light',fname:'schema_finalized.json',uni:false,sd:'',sdMulti:true};
 let S={...DEF},R=null,sel=null,msg='';const collapsed=new Set(),K={b:['bt','bn','bs'],c:['ct','cn','cs']};
 const persist=()=>{const{...x}=S;if(!StorageManager.save(x))status('⚠ Autosave failed (browser storage full or blocked)')};
 const status=m=>{msg=m;$('#status').textContent=m};
 const parse=t=>{if(!t.trim())return{err:'Empty input'};try{return{doc:JSON.parse(t)}}catch(e){return{err:'Invalid JSON: '+e.message}}};
 const sizeOf=n=>n>1048576?(n/1048576).toFixed(1)+' MB':n>1024?(n/1024).toFixed(1)+' KB':n+' B';
 const fmt=v=>{if(v===undefined)return'(absent)';const s=JSON.stringify(v);return s.length>160?s.slice(0,160)+'…':s};
 const pass=c=>{const f=S.filter,q=S.q.trim().toLowerCase();return(f==='all'||c.severity===f||c.category===f)&&(!q||(c.name+' '+c.path+' '+(c.keyword||'')).toLowerCase().includes(q))};
 function validateSide(s){const[t,n,z]=K[s],p=parse(S[t]),st=$('#'+s+'-stat'),iss=$('#'+s+'-iss');iss.replaceChildren();
  $('#'+s+'-meta').textContent=(S[n]||'(pasted)')+' · '+sizeOf(S[z]);
  if(p.err){st.textContent=p.err;st.className='pill er';return p}
  const is=SchemaValidator.check(p.doc);const e=is.filter(i=>i.l==='error').length;st.textContent=e?`Valid JSON · ${e} schema error(s)`:'Valid JSON Schema';st.className='pill '+(e?'er':'ok');
  is.slice(0,8).forEach(i=>iss.append(el('div',{class:i.l==='error'?'er':'wn'},(i.l==='error'?'✖ ':'⚠ ')+i.m+(i.p?' ('+i.p+')':''))));p.issues=is;return p}
 function setText(s,text,name){const[t,n,z]=K[s];S[t]=text;S[n]=name||'';S[z]=new Blob([text]).size;$('#'+s+'-ta').value=text;validateSide(s);persist()}
 function readFile(s,f){if(!f)return;if(f.size===0){$('#'+s+'-stat').textContent='File is empty';$('#'+s+'-stat').className='pill er';return}const r=new FileReader();r.onload=()=>setText(s,String(r.result),f.name);r.onerror=()=>status('Could not read file');r.readAsText(f)}
 function classifyAll(){R.changes.forEach(c=>Object.assign(c,CompatibilityEngine.classify(c,S.mode)));R.by=new Map();R.changes.forEach(c=>(R.by.get(c.node)||R.by.set(c.node,[]).get(c.node)).push(c))}
 function compare(quiet){const b=validateSide('b'),c=validateSide('c');
  if(b.err||c.err||[b,c].some(p=>p.issues&&p.issues.some(i=>i.l==='error'))){R=null;status('Fix input errors before comparing');render();return}
  const A=SchemaNormalizer.normalize(b.doc),B=SchemaNormalizer.normalize(c.doc),d=DiffEngine.diff(A,B);R={bd:b.doc,cd:c.doc,A,B,...d};classifyAll();R.refs=DiffEngine.refImpact(A,B,b.doc,c.doc,R.changes);
  const keys=new Set(R.changes.map(x=>x.key));for(const k of Object.keys(S.dec))if(!keys.has(k))delete S.dec[k];
  if(!quiet)sel=null;persist();render()}
 const stats=()=>({t:R.changes.length,b:R.changes.filter(c=>c.severity==='breaking').length,w:R.changes.filter(c=>c.severity==='warning').length,a:R.changes.filter(c=>c.severity==='additive').length});
 function setDec(k,v){if(S.dec[k]===v)delete S.dec[k];else S.dec[k]=v;persist();render()}
 function bulk(fn,v){R.changes.filter(fn).forEach(c=>{if(v)S.dec[c.key]=v;else delete S.dec[c.key]});persist();render()}
 let qt;
 function filterBar(){const w=el('div',{class:'bar'});
  [['all','All'],['breaking','Breaking'],['warning','Warning'],['additive','Additive'],['added','Added'],['removed','Removed'],['modified','Modified']].forEach(([k,l])=>w.append(el('button',{class:S.filter===k?'on':'',onclick:()=>{S.filter=k;persist();render()}},l)));
  w.append(el('input',{class:'qin',placeholder:'Search name or /pointer',value:S.q,oninput:e=>{S.q=e.target.value;clearTimeout(qt);qt=setTimeout(()=>{persist();render();const i=document.querySelector('section:not([hidden]) .qin');if(i){i.focus();i.setSelectionRange(999,999)}},250)}}));return w}
 function card(c){const d=S.dec[c.key];
  return el('div',{class:'card cs-'+c.severity},el('div',{class:'row',style:'cursor:default;flex-wrap:wrap'},el('span',{class:'b sv-'+c.severity},c.severity.toUpperCase()),el('b',{},c.category+' · '+(c.keyword||(c.kind==='req'?'required':c.role))),el('code',{class:'mu'},c.path||'/'),el('span',{class:'sp'}),
   el('button',{class:d==='accept'?'on':'',onclick:()=>setDec(c.key,'accept')},'Accept'),el('button',{class:d==='reject'?'on':'',onclick:()=>setDec(c.key,'reject')},'Reject')),
   el('div',{},c.why),el('div',{class:'mono'},'baseline: ',fmt(c.base),'  →  candidate: ',fmt(c.cand)),el('small',{},'Suggested: '+c.suggest+(d?'':' · Decision pending (treated as rejected)')))}
 function lineDiff(a,b){const n=a.length,m=b.length;if(n*m>4e6)return a.map(l=>({t:'-',l})).concat(b.map(l=>({t:'+',l})));
  const L=Array.from({length:n+1},()=>new Uint32Array(m+1));for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)L[i][j]=a[i]===b[j]?L[i+1][j+1]+1:Math.max(L[i+1][j],L[i][j+1]);
  const o=[];let i=0,j=0;while(i<n&&j<m){if(a[i]===b[j]){o.push({t:'=',l:a[i]});i++;j++}else if(L[i+1][j]>=L[i][j+1])o.push({t:'-',l:a[i++]});else o.push({t:'+',l:b[j++]})}
  while(i<n)o.push({t:'-',l:a[i++]});while(j<m)o.push({t:'+',l:b[j++]});return o}
 function diffView(av,bv){const f=v=>v===undefined?[]:JSON.stringify(canon(v),null,2).split('\n'),ops=lineDiff(f(av),f(bv)),w=el('div',{class:S.uni?'':'sbs'});
  if(S.uni){ops.forEach(o=>w.append(el('div',{class:'ln '+(o.t==='+'?'add':o.t==='-'?'del':'')},(o.t==='='?'  ':o.t+' ')+o.l)));return w}
  let i=0;while(i<ops.length){if(ops[i].t==='='){w.append(el('div',{class:'ln'},ops[i].l),el('div',{class:'ln'},ops[i].l));i++;continue}
   const D=[],A=[];while(i<ops.length&&ops[i].t!=='='){(ops[i].t==='-'?D:A).push(ops[i].l);i++}
   for(let k=0;k<Math.max(D.length,A.length);k++)w.append(el('div',{class:'ln'+(D[k]!==undefined?' del':'')},D[k]??''),el('div',{class:'ln'+(A[k]!==undefined?' add':'')},A[k]??''))}return w}
 function tree(ptr,dep){const x=R.A.get(ptr),y=R.B.get(ptr),n=y||x,own=R.by.get(ptr)||[],q=S.q.trim().toLowerCase();
  const kids=[...new Set([...(x?x.children:[]),...(y?y.children:[])])];const imp=R.refs.get(ptr)||[],kr=kids.flatMap(k=>tree(k,dep+1)),sub=collapsed.has(ptr)?[]:kr,visKids=kr.length>0;
  const st=!x?'added':!y?'removed':own.length?'modified':'unchanged',text=(n.name+ptr).toLowerCase().includes(q);
  const vis=own.some(pass)||imp.some(pass)||visKids||(!own.length&&S.filter==='all'&&(!q||text));if(!vis)return[];
  const sevOf=l=>['breaking','warning','additive'].find(s=>l.some(c=>c.severity===s)),worst=sevOf(own),iw=sevOf(imp);
  const row=el('div',{class:'row st-'+st+(sel===ptr?' sel':''),style:`padding-left:${dep*16+4}px`,onclick:()=>{sel=ptr;render()}},
   el('span',{onclick:e=>{e.stopPropagation();collapsed.has(ptr)?collapsed.delete(ptr):collapsed.add(ptr);render()},style:'width:12px'},kids.length?(collapsed.has(ptr)?'▸':'▾'):'·'),
   el('span',{},n.name),el('small',{},n.types.join('|')||(n.role!=='root'?n.role:'')),el('span',{class:'b',style:'background:var(--cd)'},st.toUpperCase()),worst?el('span',{class:'b sv-'+worst},own.length):'',iw?el('span',{class:'b sv-'+iw,title:'Changes inherited through $ref'},'↪ '+imp.length):'');
  return[row,...sub]}
 function renderResults(){const p=$('#results');p.replaceChildren();
  if(!R){p.append(el('p',{class:'mu'},'Load two JSON Schemas (or a preset) and press “Compare schemas”.'));return}
  const s=stats();p.append(el('div',{class:'kpis'},...[['Total changes',s.t],['Breaking',s.b,'er'],['Warnings',s.w,'wn'],['Additive',s.a,'ok'],['Unchanged nodes',R.unchanged]].map(([l,v,c])=>el('div',{class:'kpi'},el('b',{class:c||''},v),el('small',{},l)))));
  const ms=el('select',{onchange:e=>{S.mode=e.target.value;classifyAll();persist();render()}},...Object.keys(MODES).map(k=>el('option',k===S.mode?{value:k,selected:''}:{value:k},k[0].toUpperCase()+k.slice(1)+' compatibility')));
  p.append(el('div',{class:'bar'},ms,el('b',{class:s.b?'er':s.w?'wn':'ok'},s.b?'Incompatible ('+s.b+' breaking)':s.w?'Compatible with warnings':'Compatible'),el('small',{},MODES[S.mode])),filterBar());
  const left=el('div',{class:'box'},...tree('',0)),right=el('div',{class:'box'});
  if(left.childNodes.length===0)left.append(el('span',{class:'mu'},'No nodes match the current filter.'));
  if(sel===null)right.append(el('span',{class:'mu'},'Select a node in the tree to inspect its changes and compare definitions.'));
  else{right.append(el('div',{class:'bar'},el('b',{},'Inspector'),el('code',{},sel||'/'),el('span',{class:'sp'}),el('button',{onclick:()=>{S.uni=!S.uni;persist();render()}},S.uni?'Side-by-side':'Unified diff')));
   (R.by.get(sel)||[]).forEach(c=>right.append(card(c)));if(!(R.by.get(sel)||[]).length)right.append(el('p',{class:'mu'},'No changes on this node itself.'));
   const imp=R.refs.get(sel)||[],hdr=()=>{if(!S.uni)right.append(el('div',{class:'sbs'},el('b',{},'Baseline'),el('b',{},'Candidate')))};
   if(imp.length){right.append(el('p',{},el('b',{},'Inherited through $ref'),' ',el('small',{},'These changes live in the referenced definition; deciding here decides there.')));imp.forEach(c=>right.append(card(c)))}
   hdr();right.append(diffView(getP(R.bd,sel),getP(R.cd,sel)));
   const tb=refPtr(R.bd,(R.A.get(sel)||{kw:{}}).kw.$ref),tc=refPtr(R.cd,(R.B.get(sel)||{kw:{}}).kw.$ref);
   if(tb!==null||tc!==null){right.append(el('p',{},el('b',{},'Resolved definition'),' ',el('code',{},(tb??'(none)')+'  →  '+(tc??'(none)'))));hdr();right.append(diffView(tb!==null?getP(R.bd,tb):undefined,tc!==null?getP(R.cd,tc):undefined))}}
  p.append(el('div',{class:'cols'},left,right))}
 function renderReconcile(){const p=$('#p-reconcile');p.replaceChildren();if(!R){p.append(el('p',{class:'mu'},'Compare two schemas first.'));return}
  const B=(l,f,v)=>el('button',{onclick:()=>bulk(f,v)},l);
  p.append(el('div',{class:'bar'},B('Accept all',()=>true,'accept'),B('Reject all',()=>true,'reject'),B('Accept all breaking',c=>c.severity==='breaking','accept'),B('Accept all warnings',c=>c.severity==='warning','accept'),B('Accept all additive',c=>c.severity==='additive','accept'),B('Reset decisions',()=>true,null)));
  const cf=ReconciliationEngine.conflicts(R.changes,S.dec);
  cf.forEach(k=>p.append(el('div',{class:'card cs-breaking'},el('b',{class:'er'},'Conflict: '),k.msg,el('div',{class:'bar'},el('button',{onclick:()=>setDec(k.a.key,'reject')},'Reject '+(k.a.path||'/')),el('button',{onclick:()=>setDec(k.b.key,'reject')},'Reject '+k.b.path)))));
  p.append(filterBar());const list=R.changes.filter(pass);list.slice(0,400).forEach(c=>p.append(card(c)));
  if(list.length>400)p.append(el('p',{class:'mu'},`Showing 400 of ${list.length}; narrow with filters/search.`));if(!list.length)p.append(el('p',{class:'mu'},'No changes match.'))}
 function jt(v,k){const key=k!==undefined?el('span',{class:'jk'},JSON.stringify(k)+': '):'';
  if(v&&typeof v==='object'){const a=Array.isArray(v),e=Object.entries(v),d=el('details',{open:''},el('summary',{},key,a?'[':'{',e.length?` … ${e.length}`:'',e.length?'':(a?']':'}')));
   e.forEach(([kk,vv])=>d.append(el('div',{class:'ind'},jt(vv,a?undefined:kk))));if(e.length)d.append(el('div',{},a?']':'}'));return d}
  return el('div',{},key,el('span',{class:typeof v==='string'?'js':typeof v==='number'?'jn':'jb'},JSON.stringify(v)))}
 function renderFinal(){const p=$('#p-final');p.replaceChildren();if(!R){p.append(el('p',{class:'mu'},'Compare two schemas first.'));return}
  const rr=ReconciliationEngine.reconcile(R.bd,R.changes,S.dec),cf=ReconciliationEngine.conflicts(R.changes,S.dec),iss=SchemaValidator.check(rr.schema),errs=iss.filter(i=>i.l==='error');
  const bad=cf.length||errs.length||rr.errors.length;
  p.append(el('div',{class:'bar'},el('input',{value:S.fname,style:'width:220px',oninput:e=>{S.fname=e.target.value;persist()}}),
   el('button',{class:'on',disabled:bad?'':null,onclick:()=>{try{ExportManager.download(rr.schema,S.fname)}catch(e){status('Export failed: '+e.message)}}},'Download .json'),
   el('button',{onclick:async()=>{try{await ExportManager.copy(rr.schema);status('Copied final schema')}catch(e){status('Copy failed: '+e.message)}}},'Copy JSON'),
   el('button',{onclick:()=>document.querySelectorAll('#p-final details').forEach(d=>d.open=true)},'Expand all'),el('button',{onclick:()=>document.querySelectorAll('#p-final details').forEach(d=>d.open=false)},'Collapse all')));
  p.firstChild.querySelector('button.on').toggleAttribute('disabled',!!bad);
  p.append(el('div',{class:'bar'},el('span',{class:'pill '+(bad?'er':'ok')},bad?'✖ Not exportable: resolve issues below':'✔ Valid JSON Schema document'),el('span',{class:'pill'},`${rr.acc} accepted · ${rr.rej} rejected · ${rr.pend} pending (kept as baseline)`)));
  cf.forEach(k=>p.append(el('div',{class:'er'},'Conflict: '+k.msg+' Resolve in Reconcile tab.')));rr.errors.forEach(e=>p.append(el('div',{class:'er'},'Apply error: '+e)));errs.forEach(i=>p.append(el('div',{class:'er'},i.m+' '+i.p)));
  iss.filter(i=>i.l!=='error').slice(0,5).forEach(i=>p.append(el('div',{class:'wn'},'⚠ '+i.m)));
  p.append(el('div',{class:'box'},jt(rr.schema)))}
 function parseRecords(t){if(!t.trim())return{err:'Paste one or more JSON records, or click "Generate example records".'};
  try{const v=JSON.parse(t);return{recs:S.sdMulti&&Array.isArray(v)?v:[v]}}catch(e){const ls=t.split('\n').filter(l=>l.trim());
   if(ls.length>1)try{return{recs:ls.map(l=>JSON.parse(l))}}catch(e2){}return{err:'Invalid JSON: '+e.message}}}
 const td=(...k)=>el('td',{style:'border:1px solid var(--bd);padding:3px 6px;vertical-align:top'},...k);
 const cell=r=>r.valid?el('span',{class:'ok'},'✔ valid'):el('details',{},el('summary',{class:'er'},`✖ ${r.total} error${r.total>1?'s':''}`),...r.errors.map(e=>el('div',{class:'mono'},(e.p||'(root)')+': '+e.m)));
 function runSample(box){box.replaceChildren();const pr=parseRecords(S.sd);if(pr.err){box.append(el('p',{class:S.sd.trim()?'er':'mu'},pr.err));return}
  const recs=pr.recs.slice(0,1000),fin=ReconciliationEngine.reconcile(R.bd,R.changes,S.dec),cf=ReconciliationEngine.conflicts(R.changes,S.dec);
  const sch=[['Baseline',R.bd],['Candidate',R.cd],['Final',fin.schema]],res=recs.map(r=>sch.map(([,s])=>DataValidator.validate(r,s))),n=recs.length,cnt=i=>res.filter(x=>x[i].valid).length;
  const reg=res.filter(x=>x[0].valid&&!x[1].valid).length,fw=res.filter(x=>!x[0].valid&&x[1].valid).length,rf=res.filter(x=>x[0].valid&&!x[2].valid).length;
  box.append(el('div',{class:'kpis',style:'grid-template-columns:repeat(3,1fr)'},...sch.map(([l],i)=>el('div',{class:'kpi'},el('b',{class:cnt(i)===n?'ok':'er'},`${cnt(i)}/${n}`),el('small',{},'valid under '+l)))));
  box.append(el('p',{class:reg?'er':'ok'},reg?`${reg} record(s) valid under the baseline are rejected by the candidate: backward break confirmed by data.`:'No baseline-valid record is rejected by the candidate in this sample (no backward break found).'));
  if(fw)box.append(el('p',{class:'wn'},`${fw} record(s) valid under the candidate are rejected by the baseline: forward incompatibility in this sample.`));
  box.append(el('p',{class:rf?'wn':'ok'},rf?`${rf} baseline-valid record(s) are rejected by the Final schema.`:'Every baseline-valid record is still accepted by the Final schema.'));
  if(cf.length)box.append(el('p',{class:'er'},'Final schema has unresolved conflicts; its results may be unreliable.'));
  const notes=new Set(res.flat().flatMap(r=>r.notes));if(notes.size)box.append(el('p',{class:'wn'},'⚠ Not fully checked: '+[...notes].join('; ')));
  if(pr.recs.length>1000)box.append(el('p',{class:'mu'},'Only the first 1000 records were validated.'));
  const tb=el('table',{style:'border-collapse:collapse;width:100%'},el('tr',{},td('#'),td('Record'),...sch.map(([l])=>td(el('b',{},l)))));
  res.slice(0,200).forEach((x,i)=>{const s=JSON.stringify(recs[i]);tb.append(el('tr',{},td(i+1),td(el('code',{},s.length>70?s.slice(0,70)+'…':s)),...x.map(r=>td(cell(r)))))});
  box.append(el('div',{class:'box'},tb));if(res.length>200)box.append(el('p',{class:'mu'},'Showing the first 200 records.'))}
 let sdt;
 function renderSample(){const p=$('#p-sample');p.replaceChildren();if(!R){p.append(el('p',{class:'mu'},'Compare two schemas first.'));return}
  const ta=el('textarea',{spellcheck:'false',placeholder:'Paste a JSON record, an array of records, or one record per line…',oninput:e=>{S.sd=e.target.value;clearTimeout(sdt);sdt=setTimeout(persist,400)}});ta.value=S.sd;
  const cb=el('input',{type:'checkbox',onchange:e=>{S.sdMulti=e.target.checked;persist()}});cb.checked=S.sdMulti;const box=el('div');
  p.append(el('p',{class:'mu'},'Test real records against the baseline, the candidate, and the Final schema (using your current Reconcile decisions).'),
   el('div',{class:'bar'},el('button',{class:'on',onclick:()=>runSample(box)},'Validate'),
    el('button',{onclick:()=>{S.sd=JSON.stringify([DataValidator.sample(R.bd),DataValidator.sample(R.cd)],null,2);persist();renderSample()}},'Generate example records'),
    el('button',{onclick:()=>{S.sd='';persist();renderSample()}},'Clear'),el('label',{},cb,' Top-level array = multiple records')),ta,box);
  if(S.sd.trim())runSample(box)}
 function render(){document.querySelectorAll('#tabs button').forEach(b=>b.className=b.dataset.t===S.tab?'on':'');
  for(const t of['compare','reconcile','final','sample'])$('#p-'+t).hidden=t!==S.tab;
  if(R){const s=stats();status(`${s.t} changes · ${s.b} breaking · ${s.w} warnings · ${Object.keys(S.dec).length}/${s.t} decided`)}else if(!msg.startsWith('Fix')&&!msg.startsWith('⚠'))status('No comparison yet');
  if(S.tab==='compare')renderResults();else if(S.tab==='reconcile')renderReconcile();else if(S.tab==='sample')renderSample();else renderFinal()}
 const panel=(s,t,sub)=>`<div class="panel" id="${s}-panel"><div class="bar"><b>${t}</b><small>${sub}</small><span class="sp"></span><button data-browse="${s}">Browse…</button><input type="file" accept=".json,application/json" hidden id="${s}-file"><button data-clear="${s}">Clear</button></div><div class="bar"><small id="${s}-meta"></small><span id="${s}-stat" class="pill"></span></div><textarea id="${s}-ta" spellcheck="false" placeholder="Drop a .json file here, or paste a JSON Schema…"></textarea><div id="${s}-iss"></div></div>`;
 function init(){const sv=StorageManager.load();if(sv)S={...DEF,...sv};document.documentElement.dataset.theme=S.theme;
  $('#panels').innerHTML=panel('b','Baseline Schema','BASELINE / PRODUCTION / V1')+panel('c','Candidate Schema','CANDIDATE / STAGING / V2');
  PRESETS.forEach((x,i)=>$('#preset').append(el('option',{value:i},x.name)));
  for(const s of['b','c']){$('#'+s+'-ta').value=S[K[s][0]];validateSide(s);
   $('#'+s+'-ta').addEventListener('input',e=>{S[K[s][0]]=e.target.value;S[K[s][2]]=new Blob([e.target.value]).size;clearTimeout(qt);qt=setTimeout(()=>{validateSide(s);persist()},300)});
   $('[data-browse='+s+']').onclick=()=>$('#'+s+'-file').click();$('#'+s+'-file').onchange=e=>{readFile(s,e.target.files[0]);e.target.value=''};
   $('[data-clear='+s+']').onclick=()=>{setText(s,'','');S.dec={};R=null;render()};
   const pn=$('#'+s+'-panel');pn.ondragover=e=>{e.preventDefault();pn.classList.add('drag')};pn.ondragleave=()=>pn.classList.remove('drag');pn.ondrop=e=>{e.preventDefault();pn.classList.remove('drag');readFile(s,e.dataTransfer.files[0])}}
  $('#tabs').onclick=e=>{if(e.target.dataset.t){S.tab=e.target.dataset.t;persist();render()}};
  $('#cmp').onclick=()=>{S.dec={};compare()};
  $('#loadp').onclick=()=>{const x=PRESETS[$('#preset').value];setText('b',JSON.stringify(x.b,null,2),'baseline_'+x.name.toLowerCase().replace(/\W+/g,'_')+'.json');setText('c',JSON.stringify(x.c,null,2),'candidate_'+x.name.toLowerCase().replace(/\W+/g,'_')+'.json');S.dec={};compare()};
  $('#swap').onclick=()=>{const{bt,bn,bs,ct,cn,cs}=S;setText('b',ct,cn);setText('c',bt,bn);S.bs=cs;S.cs=bs;S.dec={};validateSide('b');validateSide('c');compare()};
  $('#theme').onclick=()=>{S.theme=S.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=S.theme;persist()};
  $('#reset').onclick=()=>{if(!confirm('Reset workspace? Editors and decisions will be cleared.'))return;StorageManager.clear();S={...DEF,theme:S.theme};R=null;sel=null;for(const s of['b','c']){$('#'+s+'-ta').value='';validateSide(s)}status('No comparison yet');persist();render()};
  if(S.bt.trim()&&S.ct.trim())compare(true);else render()}
 return{init}})();