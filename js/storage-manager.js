'use strict';
/* StorageManager (LocalStorage autosave) */
const KEY='schemaguard.v1';
const StorageManager={save(s){try{localStorage.setItem(KEY,JSON.stringify(s));return true}catch(e){return false}},load(){try{return JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){return null}},clear(){try{localStorage.removeItem(KEY)}catch(e){}}};
