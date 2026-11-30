'use strict';
/* SchemaValidator */
const SchemaValidator={TYPES:['string','number','integer','boolean','object','array','null'],UNSUP:['if','then','else','patternProperties','dependentSchemas','dependentRequired','unevaluatedProperties','unevaluatedItems','not','prefixItems','contains','propertyNames'],
 check(doc){const iss=[],T=this.TYPES,add=(l,m,p)=>iss.push({l,m,p:p||''});const uns=new Set();
  if(typeof doc==='boolean')return iss;if(!isObj(doc)){add('error','Root must be an object (or boolean) schema.');return iss}
  if(doc.type===undefined&&!doc.$ref&&!doc.oneOf&&!doc.anyOf&&!doc.allOf)add('warn','Root has no "type" or composition keyword.');
  const walk=(s,p)=>{if(typeof s==='boolean')return;if(!isObj(s)){add('error','Subschema must be an object or boolean.',p);return}
   if('type' in s&&![].concat(s.type).every(t=>T.includes(t)))add('error','Invalid "type" value.',p+'/type');
   if('required' in s&&!(Array.isArray(s.required)&&s.required.every(x=>typeof x==='string')))add('error','"required" must be an array of strings.',p+'/required');
   if('enum' in s&&!Array.isArray(s.enum))add('error','"enum" must be an array.',p+'/enum');
   if('properties' in s&&!isObj(s.properties))add('error','"properties" must be an object.',p+'/properties');
   for(const k of [...MIN,...MAX])if(k in s&&typeof s[k]!=='number')add('error',`"${k}" must be a number.`,p+'/'+k);
   if(typeof s.minimum==='number'&&typeof s.maximum==='number'&&s.minimum>s.maximum)add('error','minimum exceeds maximum.',p);
   if(typeof s.minLength==='number'&&typeof s.maxLength==='number'&&s.minLength>s.maxLength)add('error','minLength exceeds maxLength.',p);
   if('pattern' in s)try{new RegExp(s.pattern)}catch(e){add('error','Invalid regular expression in "pattern".',p+'/pattern')}
   if(typeof s.$ref==='string'){if(s.$ref[0]==='#'){let t;try{t=decodeURIComponent(s.$ref.slice(1))}catch(e){t=s.$ref.slice(1)}if(getP(doc,t)===undefined)add('error','Unresolved $ref '+s.$ref,p+'/$ref');else if(p===t||p.startsWith(t+'/'))add('warn','Circular $ref '+s.$ref+' (recursive schema; not expanded).',p+'/$ref')}else add('warn','External $ref '+s.$ref+' cannot be resolved offline; compared as opaque value.',p+'/$ref')}
   for(const k of this.UNSUP)if(k in s)uns.add(k);
   if(isObj(s.properties))for(const k in s.properties)walk(s.properties[k],p+'/properties/'+esc(k));
   for(const d of ['$defs','definitions'])if(isObj(s[d]))for(const k in s[d])walk(s[d][k],p+'/'+d+'/'+esc(k));
   for(const k of ['items','additionalProperties'])if(isObj(s[k]))walk(s[k],p+'/'+k);
   for(const k of ['oneOf','anyOf','allOf'])if(Array.isArray(s[k]))s[k].forEach((x,i)=>walk(x,`${p}/${k}/${i}`))};
  walk(doc,'');if(uns.size)add('warn','Keywords compared only as opaque values (not analyzed for compatibility): '+[...uns].join(', '));return iss}};
