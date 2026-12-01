'use strict';
/* ReconciliationEngine */
const ReconciliationEngine={
 reconcile(base,changes,dec){const h={v:clone(base)},errors=[];const acc=changes.filter(c=>dec[c.key]==='accept');
  const reqSet=(pp,name,on)=>{const t=nav(h.v,parsePtr(pp));if(!isObj(t))throw Error('Missing object '+pp);let a=Array.isArray(t.required)?t.required.filter(x=>x!==name):[];if(on)a.push(name);if(a.length)t.required=a;else delete t.required};
  const rank={kw:0,req:0,replace:0,add:1,remove:2};
  for(const c of [...acc].sort((a,b)=>rank[a.kind]-rank[b.kind])){try{
   if(c.kind==='replace'){if(c.path==='')h.v=clone(c.cand);else{const k=parsePtr(c.path),l=k.pop(),t=nav(h.v,k);if(!t)throw Error('Missing parent');t[l]=clone(c.cand)}}
   else if(c.kind==='kw'){const t=nav(h.v,parsePtr(c.node));if(!isObj(t))throw Error('Target '+(c.node||'/')+' missing');if(c.cand===undefined)delete t[c.keyword];else t[c.keyword]=clone(c.cand)}
   else if(c.kind==='req')reqSet(c.parent,c.name,c.cand);
   else if(c.kind==='add'){const k=parsePtr(c.path),l=k.pop(),t=nav(h.v,k,true);if(!t||typeof t!=='object')throw Error('Cannot add at '+c.path);t[l]=clone(c.cand);if(c.role==='property'&&c.required)reqSet(c.parent,c.name,true)}
   else if(c.kind==='remove'){const k=parsePtr(c.path),l=k.pop(),t=nav(h.v,k);if(t)delete t[l];if(c.role==='property')reqSet(c.parent,c.name,false)}
  }catch(e){errors.push(`${c.path||'/'}: ${e.message}`)}}
  const n=k=>changes.filter(c=>dec[c.key]===k).length;return{schema:h.v,errors,acc:n('accept'),rej:n('reject'),pend:changes.length-n('accept')-n('reject')}},
 conflicts(changes,dec){const acc=changes.filter(c=>dec[c.key]==='accept'),out=[];
  for(const a of acc){if(!(a.kind==='replace'||(a.kind==='kw'&&(a.keyword==='type'||a.keyword==='$ref'))))continue;
   if(a.keyword==='type'&&[].concat(a.cand===undefined?[]:a.cand).some(t=>t==='object'||t==='array'))continue;
   for(const b of acc)if(b!==a&&b.node!==a.node&&b.node.startsWith(a.node+'/'))out.push({a,b,msg:`Accepted change to ${a.keyword||'schema'} at ${a.node||'/'} conflicts with accepted nested change at ${b.path}.`})}
  return out}};
