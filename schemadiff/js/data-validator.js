'use strict';
/* DataValidator: validates JSON instances against a JSON Schema (core Draft-07 / 2020-12 subset) and generates example records */
const DataValidator=(()=>{
 const kind=v=>v===null?'null':Array.isArray(v)?'array':Number.isInteger(v)?'integer':typeof v;
 const has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
 const TYPES={string:v=>typeof v==='string',number:v=>typeof v==='number'&&isFinite(v),integer:v=>typeof v==='number'&&Number.isInteger(v),boolean:v=>typeof v==='boolean',object:isObj,array:Array.isArray,null:v=>v===null};
 const FORMATS={email:v=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),'date-time':v=>/^\d{4}-\d{2}-\d{2}[Tt]\d{2}:\d{2}(:\d{2}(\.\d+)?)?([Zz]|[+-]\d{2}:?\d{2})$/.test(v)&&!isNaN(Date.parse(v)),date:v=>/^\d{4}-\d{2}-\d{2}$/.test(v)&&!isNaN(Date.parse(v)),uuid:v=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v),uri:v=>/^[a-z][a-z0-9+.-]*:\S+$/i.test(v),ipv4:v=>/^(\d{1,3}\.){3}\d{1,3}$/.test(v)&&v.split('.').every(n=>+n<=255)};
 const NOTE=['dependentSchemas','dependentRequired','unevaluatedProperties','unevaluatedItems','contains','propertyNames'];
 const short=v=>{const s=JSON.stringify(v);return s.length>60?s.slice(0,60)+'…':s};
 function chk(v,s,p,E,c,d){
  if(s===true||s===undefined)return;
  if(s===false){E.push({p,m:'No value is allowed here (schema is false)'});return}
  if(!isObj(s))return;
  if(d>40){c.note.add('recursion depth limit reached');return}
  const add=m=>E.push({p,m}),sub=(x,s2,p2)=>chk(x,s2,p2,E,c,d+1),ok=(x,s2)=>{const t=[];chk(x,s2,p,t,c,d+1);return!t.length};
  if(typeof s.$ref==='string'){const t=refPtr(c.root,s.$ref);if(t===null)c.note.add('unresolved or external $ref '+s.$ref);else sub(v,getP(c.root,t),p)}
  for(const k of NOTE)if(k in s)c.note.add('keyword "'+k+'" not checked');
  if(s.type!==undefined){const ts=[].concat(s.type);if(!ts.some(t=>TYPES[t]&&TYPES[t](v))&&!(s.nullable===true&&v===null))add(`Expected ${ts.join(' | ')}, got ${kind(v)}`)}
  if(Array.isArray(s.enum)&&!s.enum.some(x=>eq(x,v)))add('Value '+short(v)+' is not in enum '+short(s.enum));
  if('const' in s&&!eq(s.const,v))add('Value must equal const '+short(s.const));
  if(typeof v==='number'){const{minimum:mn,maximum:mx,exclusiveMinimum:en,exclusiveMaximum:ex}=s;
   if(typeof mn==='number'&&(en===true?v<=mn:v<mn))add(`${v} is below minimum ${mn}`);
   if(typeof mx==='number'&&(ex===true?v>=mx:v>mx))add(`${v} is above maximum ${mx}`);
   if(typeof en==='number'&&v<=en)add(`${v} must be greater than ${en}`);
   if(typeof ex==='number'&&v>=ex)add(`${v} must be less than ${ex}`);
   if(typeof s.multipleOf==='number'&&s.multipleOf>0){const q=v/s.multipleOf;if(Math.abs(q-Math.round(q))>1e-9)add(`${v} is not a multiple of ${s.multipleOf}`)}}
  if(typeof v==='string'){const n=[...v].length;
   if(s.minLength>n)add(`Length ${n} is below minLength ${s.minLength}`);
   if(s.maxLength<n)add(`Length ${n} is above maxLength ${s.maxLength}`);
   if(typeof s.pattern==='string'){let r=null;try{r=new RegExp(s.pattern,'u')}catch(e){try{r=new RegExp(s.pattern)}catch(e2){c.note.add('invalid pattern '+s.pattern)}}if(r&&!r.test(v))add(`Does not match pattern ${s.pattern}`)}
   if(typeof s.format==='string'){const f=FORMATS[s.format];if(!f)c.note.add('format "'+s.format+'" not asserted');else if(!f(v))add(`Not a valid ${s.format}`)}}
  if(Array.isArray(v)){
   if(s.minItems>v.length)add(`${v.length} items is below minItems ${s.minItems}`);
   if(s.maxItems<v.length)add(`${v.length} items is above maxItems ${s.maxItems}`);
   if(s.uniqueItems===true&&new Set(v.map(x=>JSON.stringify(canon(x)))).size!==v.length)add('Items are not unique');
   const pre=Array.isArray(s.prefixItems)?s.prefixItems:Array.isArray(s.items)?s.items:null,rest=Array.isArray(s.items)?s.additionalItems:s.items;
   v.forEach((x,i)=>{if(pre&&i<pre.length)sub(x,pre[i],p+'/'+i);else if(rest!==undefined)sub(x,rest,p+'/'+i)})}
  if(isObj(v)){const keys=Object.keys(v);
   if(Array.isArray(s.required))for(const r of s.required)if(!has(v,r))E.push({p:p+'/'+esc(r),m:`Missing required property "${r}"`});
   if(s.minProperties>keys.length)add(`${keys.length} properties is below minProperties ${s.minProperties}`);
   if(s.maxProperties<keys.length)add(`${keys.length} properties is above maxProperties ${s.maxProperties}`);
   const props=isObj(s.properties)?s.properties:{},pats=isObj(s.patternProperties)?Object.keys(s.patternProperties):[];
   for(const k of keys){const kp=p+'/'+esc(k);let m=false;
    if(has(props,k)){m=true;sub(v[k],props[k],kp)}
    for(const pt of pats){let r;try{r=new RegExp(pt,'u')}catch(e){continue}if(r.test(k)){m=true;sub(v[k],s.patternProperties[pt],kp)}}
    if(!m&&s.additionalProperties!==undefined){if(s.additionalProperties===false)E.push({p:kp,m:`Additional property "${k}" is not allowed`});else sub(v[k],s.additionalProperties,kp)}}}
  if(Array.isArray(s.allOf))s.allOf.forEach(x=>sub(v,x,p));
  if(Array.isArray(s.anyOf)&&!s.anyOf.some(x=>ok(v,x)))add('Matches none of the anyOf branches');
  if(Array.isArray(s.oneOf)){const n=s.oneOf.filter(x=>ok(v,x)).length;if(n!==1)add(n?`Matches ${n} oneOf branches (exactly 1 required)`:'Matches none of the oneOf branches')}
  if('not' in s&&ok(v,s.not))add('Matches a "not" schema');
  if('if' in s){if(ok(v,s.if)){if('then' in s)sub(v,s.then,p)}else if('else' in s)sub(v,s.else,p)}}
 /* validate(value, schema) -> {valid, errors (max 50), total, notes (things that could not be checked)} */
 const validate=(value,schema)=>{const E=[],c={root:schema,note:new Set()};chk(value,schema,'',E,c,0);return{valid:!E.length,errors:E.slice(0,50),total:E.length,notes:[...c.note]}};
 /* sample(schema) -> a record built from the schema (fields with regex patterns may need manual edits) */
 const sample=schema=>{const F={email:'user@example.com','date-time':'2024-01-15T10:30:00Z',date:'2024-01-15',uuid:'123e4567-e89b-12d3-a456-426614174000',uri:'https://example.com'};
  const g=(s,d)=>{if(!isObj(s)||d>6)return null;
   if(typeof s.$ref==='string'){const t=refPtr(schema,s.$ref);return t===null?null:g(getP(schema,t),d+1)}
   if('const' in s)return clone(s.const);if(Array.isArray(s.enum)&&s.enum.length)return clone(s.enum[0]);
   let t=[].concat(s.type===undefined?[]:s.type).find(x=>x!=='null');if(!t)t=s.properties?'object':s.items?'array':'string';
   if(t==='object'){const o={};for(const k of Object.keys(s.properties||{}))o[k]=g(s.properties[k],d+1);return o}
   if(t==='array')return Array.from({length:Math.max(1,s.minItems||0)},()=>g(Array.isArray(s.items)?s.items[0]:s.items,d+1));
   if(t==='integer')return Math.ceil(typeof s.minimum==='number'?s.minimum:typeof s.exclusiveMinimum==='number'?s.exclusiveMinimum+1:1);
   if(t==='number')return typeof s.minimum==='number'?s.minimum:typeof s.exclusiveMinimum==='number'?s.exclusiveMinimum+.5:1.5;
   if(t==='boolean')return true;
   return F[s.format]||'x'.repeat(Math.max(1,s.minLength||1))};
  return g(schema,0)};
 return{validate,sample}})();