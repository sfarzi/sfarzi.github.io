// Descriptive, available-case comparisons; no causal or model-uncertainty inference.
export const VERSION='2.0.0'
const finite=Number.isFinite
const mean=a=>a.reduce((s,x)=>s+x,0)/a.length
export function moments(a){
 const n=a.length,m=n?mean(a):null
 return {n,mean:m,variance:n>1?a.reduce((s,x)=>s+(x-m)**2,0)/(n-1):null}
}
// Conservative 95% two-sided t critical: round degrees of freedom down to
// nearest tabulated df (including 1–30), never interpolate toward a smaller critical.
const tTable=[0,12.706205,4.302653,3.182447,2.776445,2.570582,2.446913,2.364624,2.306004,2.262157,2.228139,2.200985,2.178813,2.160369,2.144787,2.13145,2.119905,2.109816,2.100922,2.093024,2.085963,2.079614,2.073873,2.068658,2.063899,2.059539,2.055529,2.051831,2.048407,2.04523,2.042272]
export function critical(df){
 if(df<31)return tTable[Math.max(1,Math.floor(df))]
 return [[120,1.979931],[60,2.000298],[40,2.021076],[30,2.042272]].find(([d])=>df>=d)[1]
}
export function meanCI(a){
 const m=moments(a)
 if(m.n<2)return null
 const radius=critical(m.n-1)*Math.sqrt(m.variance/m.n)
 return [m.mean-radius,m.mean+radius]
}
export function wilson(k,n){
 if(!n)return null
 const z=1.95996398454,p=k/n,d=1+z*z/n,c=(p+z*z/(2*n))/d,r=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n))/d
 return [Math.max(0,c-r),Math.min(1,c+r)]
}
export function contrast(a,b,binary=false){
 const [x,y]=[moments(a),moments(b)]
 if(!x.n||!y.n)return {value:null,ci:null,n:[x.n,y.n]}
 const value=y.mean-x.mean
 let ci=null
 if(binary){
  const [l0,h0]=wilson(a.reduce((s,v)=>s+v,0),x.n),[l1,h1]=wilson(b.reduce((s,v)=>s+v,0),y.n)
  ci=[Math.max(-1,value-Math.hypot(y.mean-l1,h0-x.mean)),Math.min(1,value+Math.hypot(h1-y.mean,x.mean-l0))]
 }else if(x.n>1&&y.n>1){
  const v0=x.variance/x.n,v1=y.variance/y.n,v=v0+v1
  if(v>0){
   const df=v*v/(v0*v0/(x.n-1)+v1*v1/(y.n-1)),r=critical(df)*Math.sqrt(v)
   ci=[value-r,value+r]
  }else ci=[value,value]
 }
 const scale=binary?100:1
 return {value:value*scale,ci:ci?.map(v=>v*scale)??null,n:[x.n,y.n]}
}
export const values=(ps,y,k)=>ps.map(p=>p.rows[y]?.[k]).filter(finite)
export const changes=(ps,y,k)=>ps.filter(p=>finite(p.base[k])&&finite(p.rows[y]?.[k])).map(p=>p.rows[y][k]-p.base[k])
export function compare(pools,y,k,binary=false){
 const observed=pools.map(ps=>values(ps,y,k)),delta=pools.map(ps=>changes(ps,y,k))
 return {raw:contrast(...observed,binary),change:binary?null:contrast(...delta),arms:observed.map((a,i)=>({
  n:a.length,missing:pools[i].length-a.length,value:a.length?mean(a)*(binary?100:1):null,
  ci:binary?wilson(a.reduce((s,x)=>s+x,0),a.length)?.map(x=>100*x)??null:meanCI(a),
  change:moments(delta[i]).mean,changeN:delta[i].length
 }))}
}
export function balance(pools,fields){
 return fields.flatMap(k=>{
  const groups=pools.map(ps=>values(ps,0,k)),[a,b]=groups.map(moments)
  if(!a.n||!b.n)return []
  const sd=a.n>1&&b.n>1?Math.sqrt((a.variance+b.variance)/2):null
  return [{key:k,means:[a.mean,b.mean],n:[a.n,b.n],smd:sd>0?(b.mean-a.mean)/sd:sd===0&&a.mean===b.mean?0:null}]
 })
}
export function seededSample(candidates,n,seed,arm=0){
 let s=(Number(seed)>>>0)^Math.imul(arm+1,0x9e3779b9)
 const a=[...candidates].sort((x,y)=>x.id<y.id?-1:x.id>y.id?1:0)
 for(let i=0;i<Math.min(n,a.length);i++){
  s=(s+0x6D2B79F5)|0
  let t=Math.imul(s^(s>>>15),1|s);t^=t+Math.imul(t^(t>>>7),61|t)
  const j=i+Math.floor(((t^(t>>>14))>>>0)/4294967296*(a.length-i))
  ;[a[i],a[j]]=[a[j],a[i]]
 }
 return a.slice(0,n)
}
export async function checksum(text){
 if(!globalThis.crypto?.subtle)throw Error('SHA-256 requires a secure browser context (local file, localhost or HTTPS).')
 const bytes=await globalThis.crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))
 return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')
}
export function audit(pools,max,binaryFields){
 return binaryFields.filter(k=>pools.some(ps=>ps.some(p=>finite(p.base[k])))).map(key=>({
  key,arms:pools.map(ps=>{
   let reversions=0
   for(const p of ps){let seen=false,reverted=false;for(const r of p.rows){if(!r)continue;if(r[key]===1)seen=true;if(seen&&r[key]===0)reverted=true}if(reverted)reversions++}
   const prevalence=Array.from({length:max+1},(_,y)=>{const a=values(ps,y,key);return {n:a.length,positive:a.reduce((s,v)=>s+v,0),rate:a.length?mean(a):null}})
   const jumps=prevalence.slice(1).flatMap((v,i)=>v.rate!==null&&prevalence[i].rate!==null&&Math.abs(v.rate-prevalence[i].rate)>=.2?[i+1]:[])
   return {reversions,prevalence,jumps}
  })
 }))
}
