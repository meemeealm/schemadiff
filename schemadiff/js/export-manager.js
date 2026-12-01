'use strict';
/* ExportManager (download / copy) */
const ExportManager={name(n){n=(n||'').replace(/[^\w.\- ]+/g,'_').trim()||'schema_finalized';return/\.json$/i.test(n)?n:n+'.json'},
 text(s){const t=JSON.stringify(s,null,2)+'\n';JSON.parse(t);return t},
 download(s,n){const a=document.createElement('a'),u=URL.createObjectURL(new Blob([this.text(s)],{type:'application/json'}));a.href=u;a.download=this.name(n);document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),500)},
 async copy(s){const t=this.text(s);try{await navigator.clipboard.writeText(t)}catch(e){const x=document.createElement('textarea');x.value=t;document.body.append(x);x.select();document.execCommand('copy');x.remove()}}};
