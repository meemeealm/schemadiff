'use strict';
/* DiffEngine */
const DiffEngine={diff(A,B){const ch=[],shChanged=new Set();let shared=0;
 const push=o=>{o.key=o.kind+'|'+o.path;ch.push(o);if(o.kind!=='add'&&o.kind!=='remove')shChanged.add(o.node)};
 const walk=ptr=>{const x=A.get(ptr),y=B.get(ptr);shared++;
  if(!isObj(x.raw)||!isObj(y.raw)){if(!eq(x.raw,y.raw))push({kind:'replace',node:ptr,path:ptr,name:x.name,role:x.role,category:'modified',base:x.raw,cand:y.raw});return}
  const kw=(k,b,c,pa,pc)=>push({kind:'kw',node:ptr,path:ptr+'/'+esc(k),name:x.name,role:x.role,keyword:k,category:!pa?'added':!pc?'removed':'modified',base:b,cand:c});
  if(!eq([...x.types].sort(),[...y.types].sort()))kw('type',x.raw.type,y.raw.type,'type' in x.raw,'type' in y.raw);
  for(const k of new Set([...Object.keys(x.kw),...Object.keys(y.kw)])){const pa=k in x.kw,pc=k in y.kw;if(!(pa&&pc&&(k==='enum'?eqSet:eq)(x.kw[k],y.kw[k])))kw(k,x.kw[k],y.kw[k],pa,pc)}
  for(const p of new Set([...x.children,...y.children])){const a=A.get(p),b=B.get(p);
   if(a&&b){if(a.role==='property'&&a.required!==b.required)push({kind:'req',node:p,path:ptr+'/required/'+esc(a.name),name:a.name,role:'property',category:'modified',base:a.required,cand:b.required,parent:ptr});walk(p)}
   else if(b)push({kind:'add',node:p,path:p,name:b.name,role:b.role,category:'added',cand:b.raw,required:b.required,parent:ptr,types:b.types});
   else push({kind:'remove',node:p,path:p,name:a.name,role:a.role,category:'removed',base:a.raw,required:a.required,parent:ptr,types:a.types})}};
 walk('');
 const rm=ch.filter(c=>c.kind==='remove'&&c.role==='property'),ad=ch.filter(c=>c.kind==='add'&&c.role==='property');
 for(const r of rm)for(const a of ad)if(r.parent===a.parent&&!a.rename&&!r.rename&&r.types.length&&eq([...r.types].sort(),[...a.types].sort())&&dice(r.name.toLowerCase(),a.name.toLowerCase())>=.5){r.rename=a.name;a.rename=r.name}
 ch.forEach((c,i)=>c.id='c'+(i+1));
 return{changes:ch,unchanged:shared-shChanged.size}}};

/* Maps each $ref usage node -> changes made inside the definition(s) it points to (baseline and/or candidate target, transitively) */
DiffEngine.refImpact=(A,B,bd,cd,changes)=>{const out=new Map();
 const refs=(M,doc)=>{const r=new Map();M.forEach(n=>{if(typeof n.kw.$ref==='string'){const t=refPtr(doc,n.kw.$ref);if(t!==null)r.set(n.ptr,t)}});return r};
 const ra=refs(A,bd),rb=refs(B,cd),inSub=(c,t)=>c.node===t||c.node.startsWith(t+'/');
 for(const u of new Set([...ra.keys(),...rb.keys()])){const seen=new Set(),found=new Set(),queue=[ra.get(u),rb.get(u)].filter(t=>t!==undefined);
  while(queue.length){const t=queue.pop();if(seen.has(t))continue;seen.add(t);
   changes.forEach(c=>{if(inSub(c,t)&&c.node!==u&&!c.node.startsWith(u+'/'))found.add(c)});
   for(const m of[ra,rb])m.forEach((t2,p)=>{if(p===t||p.startsWith(t+'/'))queue.push(t2)})}
  if(found.size)out.set(u,[...found].sort((a,b)=>a.path<b.path?-1:1))}
 return out};