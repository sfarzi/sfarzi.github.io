import {cfg,conditions} from './settings.js'
import {fmt,rateKey} from './trial.js'

const med=arr=>arr.length?(arr[(arr.length-1)>>1]+arr[arr.length>>1])/2:null
export const valueLabel=(k,v,places=3)=>v==null?'Unknown':conditions.includes(k)?(v?'Yes':'No'):k==='AD'?(v?'Present (1)':'Absent (0)'):fmt(v,places)
export function distribution(pools,k,person=null,visit=0,m){
 const numeric=!['Gender','Race','arm'].includes(k)
 const categorical=!numeric||rateKey(k,m)
 const record=p=>visit===0?p.base:p.rows[visit]
 const vals=pools.map(ps=>ps.map(p=>record(p)?.[k]).filter(v=>numeric?Number.isFinite(v):v!=null&&v!==''))
 const all=vals.flat()
 const value=person?record(person)?.[k]??null:null
 const lo=all.length&&!categorical?all.reduce((a,b)=>Math.min(a,b)):null
 const hi=all.length&&!categorical?all.reduce((a,b)=>Math.max(a,b)):null
 const cat=categorical?(rateKey(k,m)&&k!=='medication'?[0,1]:Array.from(new Set(all)).sort()):[]
 const bins=categorical?cat.length:hi===lo?1:cfg.distributionBins
 const width=(hi-lo)/bins
 const index=v=>categorical?cat.indexOf(v):!width?0:Math.min(bins-1,Math.max(0,Math.floor((v-lo)/width)))
 const binNames=Array.from({length:bins},(_,i)=>categorical?valueLabel(k,cat[i]):!width?fmt(lo,4):fmt(lo+width*i,4)+' to '+fmt(lo+width*(i+1),4)+(i===bins-1?' inclusive':' exclusive'))
 const summary=vals.map((arr,i)=>{
   const n=arr.length,freq=new Array(bins).fill(0)
   arr.forEach(v=>freq[index(v)]++)
   const order=numeric?arr.slice().sort((a,b)=>a-b):[]
   const mean=order.length?order.reduce((t,x)=>t+x,0)/n:null
   const variance=order.length>1?order.reduce((t,x)=>t+(x-mean)**2,0)/(n-1):null
   const percentages=freq.map(x=>n?100*x/n:0)
   return {n,missing:pools[i].length-n,freq,percentages,lo:order[0]??null,hi:order.at(-1)??null,
    mean,variance,median:med(order),
    positive:arr.filter(v=>v===1).length}
 })
 const same=all.filter(v=>v===value).length
 const less=all.filter(v=>v<value).length
 const rank=all.length&&value!=null&&!categorical?100*(less+.5*same)/all.length:null
 const selected=value!=null?index(value):-1
 return {n:all.length,summary,numeric,categorical,cat,lo,hi,bins,binNames,value,selected,rank,same,less,
   scale:Math.max(1,...summary.flatMap(s=>s.percentages)),marker:hi===lo?50:(value-lo)*100/(hi-lo)}
}
