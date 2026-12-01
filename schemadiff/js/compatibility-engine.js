'use strict';
/* CompatibilityEngine */
const MODES={backward:'Backward: data valid under the baseline must stay valid under the candidate.',forward:'Forward: data valid under the candidate must also be valid under the baseline.',full:'Full: both backward and forward compatible (no tightening or loosening).',strict:'Strict: any non-metadata change is flagged.'};
const CompatibilityEngine={classify(c,mode){let d='neutral',w=false,why='';const set=a=>new Set([].concat(a===undefined?[]:a));const k=c.keyword,b=c.base,v=c.cand;
 if(c.kind==='add'){if(c.role==='property'){if(c.required){d='tighten';why='New required property: data lacking it becomes invalid.'}else why='Optional property added; existing data remains valid.'}else if(c.role==='def')why='Definition added; no effect until referenced.';else{d='tighten';w=true;why=c.role==='items'?'Array items are now constrained.':'Additional properties are now validated against a schema.'}}
 else if(c.kind==='remove'){if(c.role==='property'){d='tighten';why='Property removed; existing data using it may be rejected or lose meaning.'}else if(c.role==='def'){d='unknown';why='Definition removed; any $ref to it will break.'}else{d='loosen';w=true;why='Constraint on items/additional properties removed.'}}
 else if(c.kind==='req'){d=v?'tighten':'loosen';why=v?'Optional property became required.':'Required property became optional.'}
 else if(c.kind==='replace'){d='unknown';w=true;why='Schema form replaced (boolean or non-object); cannot be analyzed.'}
 else if(k==='type'){const ex=s=>{const r=set(s);if(r.has('number'))r.add('integer');return r};const o=ex(b),n=ex(v);
  if(!o.size||!n.size)d=!o.size?'tighten':'loosen';else{const ns=[...o].every(t=>n.has(t)),os=[...n].every(t=>o.has(t));d=ns&&os?'neutral':ns?'loosen':os?'tighten':'both'}
  const bn=set(b).has('null'),cn=set(v).has('null');why=`Type ${JSON.stringify(b)??'(none)'} → ${JSON.stringify(v)??'(none)'}.`;
  if(!bn&&cn){w=true;why+=' Nullability widened.'}else if(bn&&!cn)why+=' Now non-nullable: null rejected.';
  if(set(b).has('integer')&&set(v).has('number')&&!set(b).has('number')){w=true;why+=' Integer widened to number.'}}
 else if(k==='enum'){if(b===undefined){d='tighten';why='Enum restriction added.'}else if(v===undefined){d='loosen';w=true;why='Enum restriction removed.'}else{const bs=new Set(setKey(b)),vs=new Set(setKey(v));const sup=[...bs].every(x=>vs.has(x)),sub=[...vs].every(x=>bs.has(x));d=sup?'loosen':sub?'tighten':'both';why=sup?'Enum values added.':sub?'Enum values removed.':'Enum values added and removed.'}}
 else if(MIN.includes(k)||MAX.includes(k)){const up=MIN.includes(k)?1:-1;if(b===undefined){d='tighten';why=`${k} added.`}else if(v===undefined){d='loosen';w=true;why=`${k} removed.`}else if(typeof b==='number'&&typeof v==='number'){d=(v-b)*up>0?'tighten':'loosen';w=d==='loosen';why=`${k} ${d==='tighten'?'more':'less'} restrictive (${b} → ${v}).`}else{d='unknown';why=`${k} changed.`}}
 else if(k==='uniqueItems'){d=v===true?'tighten':'loosen';w=d==='loosen';why='uniqueItems changed.'}
 else if(k==='pattern'||k==='format'||k==='const'){w=k==='format';if(b===undefined){d='tighten';why=`${k} added.`}else if(v===undefined){d='loosen';w=true;why=`${k} removed.`}else{d=k==='const'?'both':'unknown';w=true;why=`${k} changed.`}}
 else if(k==='additionalProperties'){const bf=b===false,vf=v===false;d=vf&&!bf?'tighten':bf&&!vf?'loosen':'unknown';w=true;why='additionalProperties behavior changed.'}
 else if(k==='nullable'){d=v===true?'loosen':'tighten';w=d==='loosen';why='OpenAPI "nullable" flag changed (not standard JSON Schema; read as "null allowed").'}
 else if(META.has(k)){why='Metadata only; does not affect validation.'}
 else{d='unknown';why=['oneOf','anyOf','allOf','$ref'].includes(k)?`${k} changed; compared structurally, compatibility not determined automatically.`:`Keyword "${k}" changed; preserved but not analyzed.`}
 if(c.rename){w=true;why+=` Possible rename of "${c.rename}".`}
 const meta=k&&META.has(k);let bad;
 switch(mode){case 'backward':bad=d==='tighten'||d==='both';break;case 'forward':bad=d==='loosen'||d==='both';break;case 'full':bad=['tighten','loosen','both'].includes(d);break;default:bad=!meta&&d!=='neutral'}
 const severity=bad?'breaking':(w||d==='unknown'||(mode==='strict'&&!meta))?'warning':'additive';
 return{severity,dir:d,why,suggest:severity==='breaking'?'Reject unless consumers migrate to a new schema version.':severity==='warning'?'Review with schema owners before accepting.':'Safe to accept.'}}};
