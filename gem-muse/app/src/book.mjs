import catalog from './catalog.mjs';
export const key='gem-book-v1';
export function daily(now=new Date()){
 const day=Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())/86400000;
 return catalog[((day%catalog.length)+catalog.length)%catalog.length];
}
export function read(raw){
 const list=JSON.parse(raw??'[]');
 if(!Array.isArray(list)||list.some(id=>!catalog.some(x=>x.id===id)))throw Error('invalid book');
 return [...new Set(list)];
}
export function filter(query,seen,only){
 const norm=x=>x.normalize('NFKC').trim().toLowerCase();
 const term=norm(query);
 return catalog.filter(x=>(!only||seen.includes(x.id))&&[x.stone,x.name,x.en].some(k=>norm(k).includes(term)));
}
