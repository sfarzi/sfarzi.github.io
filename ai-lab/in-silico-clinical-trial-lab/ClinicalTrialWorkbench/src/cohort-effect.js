import {visitLabel} from './trial.js'
import {profileNumber} from './profile.js'

// Selection of an illustrative trajectory never determines enrolment or the analysis.
export function examplePortrait(pool,horizon){
 let first
 for(const p of pool){
  if(p.base.AD!==0)continue
  let full=true,positive=false
  for(let y=1;y<=horizon;y++){
   const flag=p.rows[y]?.AD
   if(flag===1)positive=true
   if(flag!==1&&flag!==0)full=false
  }
  if(!positive)continue
  if(full&&p.rows[horizon]?.AD===1)return p
  first??=p
 }
 return first||pool[0]
}

export function signed(v){
 if(!Number.isFinite(v))return '—'
 return (v>=.005?'+':'')+profileNumber(Math.abs(v)<.005?0:v)
}

// Binary arm means are already on the percentage scale. A baseline contrast
// describes imbalance. Only post-baseline contrasts address the ATE estimand.
export function cohortEffect(result,model){
 const binary=result.binary,unit=binary?'pp':model.units[result.key]||'source scale'
 const title=model.labels[result.key]||result.key
 const groups=[model.control,model.treatment]
 const points=result.visits.map(c=>{
  const {value,ci}=c.raw
  const arms=c.arms.map(a=>({
   n:a.n,missing:a.missing,value:a.value,
   text:binary?(a.n?Math.round(a.value*a.n/100)+' / '+a.n:'— / 0'):profileNumber(a.value)+' (n '+a.n+')'
  }))
  return {year:c.year,label:visitLabel(c.year),value,ci,arms}
 })
 const peak=Math.max(0,...points.flatMap(p=>[p.value,...(p.ci||[])]).filter(Number.isFinite).map(Math.abs))
 const power=10**Math.floor(Math.log10(peak||1))
 const scale=power*[1,1.5,2,2.5,3,4,5,6,8,10].find(n=>power*n>=peak)
 const maximum=binary?Math.min(100,scale):scale
 const ticks=[maximum,maximum/2,0,-maximum/2,-maximum]
 const width=Math.max(560,130+points.length*98)
 const step=(width-130)/points.length
 const y=v=>104-84*v/maximum
 const x=i=>117+(i+.5)*step
 return {key:result.key,title,unit,groups,binary,points,width,step,ticks,x,y,
  contrast:binary?'Unadjusted risk difference · percentage points':'Unadjusted mean difference · '+unit,
  armNote:binary?'Flagged / observed':'Mean (observed n)'}
}
