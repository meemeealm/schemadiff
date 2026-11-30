'use strict';
/* Shared helpers (JSON pointer, canonical compare, constants) */
const isObj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const clone=v=>v===undefined?v:JSON.parse(JSON.stringify(v));
const canon=v=>Array.isArray(v)?v.map(canon):isObj(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canon(v[k])])):v;
const eq=(a,b)=>JSON.stringify(canon(a))===JSON.stringify(canon(b));
const setKey=a=>[...a].map(x=>JSON.stringify(canon(x))).sort();
const eqSet=(a,b)=>Array.isArray(a)&&Array.isArray(b)?eq(setKey(a),setKey(b)):eq(a,b);
const esc=s=>String(s).replace(/~/g,'~0').replace(/\//g,'~1');
const parsePtr=p=>p===''?[]:p.slice(1).split('/').map(s=>s.replace(/~1/g,'/').replace(/~0/g,'~'));
const getP=(o,p)=>parsePtr(p).reduce((a,k)=>a==null?undefined:a[k],o);
const nav=(r,keys,create)=>{let o=r;for(const k of keys){if(o===null||typeof o!=='object')return null;if(o[k]===undefined){if(!create)return null;o[k]={}}o=o[k]}return o};
const MIN=['minimum','exclusiveMinimum','minLength','minItems','minProperties','minContains'],MAX=['maximum','exclusiveMaximum','maxLength','maxItems','maxProperties','maxContains'];
const META=new Set(['description','title','default','examples','example','$comment','deprecated','readOnly','writeOnly','$schema','$id']);
const dice=(a,b)=>{const g=s=>{const r=new Map;for(let i=0;i<s.length-1;i++){const t=s.slice(i,i+2);r.set(t,(r.get(t)||0)+1)}return r};const x=g(a),y=g(b);let o=0,n=0;x.forEach((v,k)=>{n+=v;if(y.has(k))o+=Math.min(v,y.get(k))});y.forEach(v=>n+=v);return n?2*o/n:0};
/* Resolve a local $ref ("#/..." JSON Pointer) to a pointer in doc; follows alias chains; null if external/unresolved */
const refPtr=(doc,ref,depth=0)=>{if(typeof ref!=='string'||ref[0]!=='#'||depth>20)return null;let t;try{t=decodeURIComponent(ref.slice(1))}catch(e){t=ref.slice(1)}
 if(t!==''&&t[0]!=='/')return null;const v=getP(doc,t);if(v===undefined)return null;
 if(isObj(v)&&typeof v.$ref==='string'&&Object.keys(v).length===1){const n=refPtr(doc,v.$ref,depth+1);return n===null?t:n}return t};