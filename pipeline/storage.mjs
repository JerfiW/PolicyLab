// Synthetic, isolated browser context. Run while local dev server is available.
import {chromium} from '@playwright/test'
const browser=await chromium.launch({channel:'msedge'})
try{
const page=await browser.newPage()
await page.goto('http://127.0.0.1:5186/')
console.log(await page.evaluate(async()=>{
 const db=await new Promise(resolve=>{const r=indexedDB.open('policylab-fixture');r.onupgradeneeded=()=>r.result.createObjectStore('rows');r.onsuccess=()=>resolve(r.result)})
 const write=(items)=>new Promise((resolve,reject)=>{
 const t=db.transaction('rows','readwrite');for(const [key,value] of items)t.objectStore('rows').put(value,key)
 t.oncomplete=resolve;t.onerror=reject
 })
 const rows=Array.from({length:10000},(_,id)=>[id,{title:'Synthetic report '+id,text:'Synthetic metadata'.repeat(20)}])
 const t=performance.now();await write([['all',rows]]);const a=performance.now()
 await write(rows);const b=performance.now();await write(rows.slice(0,1));const c=performance.now()
 db.close()
 return {wholeMs:a-t,splitMs:b-a,singleMs:c-b}
}))
}finally{await browser.close()}
