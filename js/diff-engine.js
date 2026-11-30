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
