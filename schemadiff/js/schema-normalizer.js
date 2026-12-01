'use strict';
/* SchemaNormalizer */
const SchemaNormalizer={normalize(doc){const nodes=new Map();
 const walk=(s,ptr,name,role,parent,req)=>{const n={ptr,name,role,parent,required:req,raw:s,types:[],kw:{},children:[],nullable:false};nodes.set(ptr,n);if(!isObj(s))return;
  n.types=[].concat(s.type===undefined?[]:s.type);n.nullable=n.types.includes('null')||s.nullable===true;n.enum=s.enum;
  for(const k of Object.keys(s)){if(['properties','required','$defs','definitions','type'].includes(k))continue;if((k==='items'||k==='additionalProperties')&&isObj(s[k]))continue;n.kw[k]=s[k]}
  const kid=(sub,key,nm,r,rq)=>{const p=ptr+'/'+key;n.children.push(p);walk(sub,p,nm,r,ptr,rq)};
  if(isObj(s.properties))for(const k of Object.keys(s.properties))kid(s.properties[k],'properties/'+esc(k),k,'property',Array.isArray(s.required)&&s.required.includes(k));
  for(const d of ['$defs','definitions'])if(isObj(s[d]))for(const k of Object.keys(s[d]))kid(s[d][k],d+'/'+esc(k),k,'def',false);
  if(isObj(s.items))kid(s.items,'items','items','items',false);
  if(isObj(s.additionalProperties))kid(s.additionalProperties,'additionalProperties','additionalProperties','additionalProperties',false)};
 walk(doc,'','(root)','root',null,false);return nodes}};
