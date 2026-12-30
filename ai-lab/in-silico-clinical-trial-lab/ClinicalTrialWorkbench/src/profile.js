// Participant presentation; source values are never modified.
const administrative=new Set(['patientid','participantid','visit','visitmonth','month','visitgap','gap','visitgapmonths','arm','medication'])
export const profileMeasures=fields=>fields.filter(k=>!administrative.has(String(k).toLowerCase().replace(/[^a-z0-9]/g,'')))
export function figureKind(gender){
 const g=String(gender??'').toLowerCase().trim()
 if(['male','man','m'].includes(g))return 'male'
 if(['female','woman','f'].includes(g))return 'female'
 return 'neutral'
}
const ordered=['Gender','Race','subject_age','AD','ADNI_MEM','ADNI_EF2','Hypertension','Diabetes','TAU_data','ABETA','Hippocampus','WholeBrain','Ventricles','Entorhinal','Fusiform','MidTemp','ICV']
export function profileSides(fields){
 const keys=profileMeasures(fields)
 const known=ordered.filter(k=>keys.includes(k))
 const rest=keys.filter(k=>!known.includes(k))
 const orderedKeys=[...known,...rest]
 const split=Math.ceil(orderedKeys.length/2)
 return [orderedKeys.slice(0,split),orderedKeys.slice(split)]
}
function quantile(a,p){
 const i=(a.length-1)*p,j=Math.floor(i)
 return a[j]+(a[Math.min(j+1,a.length-1)]-a[j])*(i-j)
}
// Gaussian kernel density estimation, on observed range only. The violin is
// scaled by maximum density; it is not a count histogram or an extrapolation.
export function violinSummary(pool,key,participant,year=0){
 const read=p=>year===0?p?.base?.[key]:p?.rows?.[year]?.[key]
 const a=pool.map(read).filter(Number.isFinite).sort((x,y)=>x-y)
 const value=read(participant),n=a.length
 if(!n)return {n:0,missing:pool.length,value:null}
 const lo=a[0],hi=a[n-1],mean=a.reduce((s,x)=>s+x,0)/n
 const variance=n>1?a.reduce((s,x)=>s+(x-mean)**2,0)/(n-1):null
 const q1=quantile(a,.25),median=quantile(a,.5),q3=quantile(a,.75)
 const present=Number.isFinite(value)
 const less=present?a.filter(x=>x<value).length:0,same=present?a.filter(x=>x===value).length:0
 const rank=present?100*(less+.5*same)/n:null
 // 50..590 is the usable SVG axis. Constant distributions are point masses.
 const x=v=>hi===lo?320:50+540*Math.max(0,Math.min(1,(v-lo)/(hi-lo)))
 const sd=variance==null?null:Math.sqrt(variance),iqr=(q3-q1)/1.349
 const scale=iqr>0?Math.min(sd,iqr):sd
 const h=scale>0?.9*scale*n**(-.2):0
 let path=''
 if(hi>lo&&h>0){
  const density=Array.from({length:101},(_,i)=>{
   const v=lo+(hi-lo)*i/100
   return {x:x(v),d:a.reduce((s,u)=>s+Math.exp(-.5*((u-v)/h)**2),0)}
  })
  const max=Math.max(...density.map(d=>d.d))
  const upper=density.map(d=>[d.x,80-43*d.d/max])
  const lower=density.slice().reverse().map(d=>[d.x,80+43*d.d/max])
  path='M'+[...upper,...lower].map(([x,y])=>x.toFixed(2)+' '+y.toFixed(2)).join(' L')+' Z'
 }
 return {n,missing:pool.length-n,lo,hi,mean,variance,sd,q1,median,q3,rank,value:present?value:null,path,
  positions:{lo:x(lo),hi:x(hi),q1:x(q1),q3:x(q3),median:x(median),mean:x(mean),value:present?x(value):null}}
}

// Round only at the point of display. Values over 99 retain every integer digit.
const twoDecimals=new Intl.NumberFormat('en-GB',{
 minimumFractionDigits:2,maximumFractionDigits:2
})
export const profileNumber=v=>Number.isFinite(v)?twoDecimals.format(v):'—'
const threeDecimals=new Intl.NumberFormat('en-GB',{minimumFractionDigits:3,maximumFractionDigits:3})
export const estimateNumber=v=>Number.isFinite(v)?threeDecimals.format(v):'—'
export const violinMetrics=[
 ['lo','Minimum'],['q1','25th percentile'],['median','Median'],['q3','75th percentile'],
 ['hi','Maximum'],['mean','Mean'],['sd','Standard deviation'],['variance','Variance']
]

// Keep annotations in reading order even when several observations coincide.
// The label leaders terminate at the original, unrounded data coordinates.
export function annotatedViolin(v,availableWidth){
 const width=Math.max(320,Math.min(900,Math.floor(availableWidth)))
 const space=k=>Math.max(70,profileNumber(v[k]).length*9+12)
 const small=width<Math.max(450,5*Math.max(space('lo'),space('hi')))
 const wrapTop=width<Math.max(355,3*space('variance'),3*space('sd'),3*space('mean'))
 const mid=wrapTop?192:150
 const scale=(width-48)/540
 const position=k=>24+(v.positions[k]-50)*scale
 const spread=['mean','sd','variance'].map((k,i)=>({
  key:k,label:['Mean','Std. deviation','Variance'][i],
  x:wrapTop?[width/4,width*.75,width/2][i]:width*(i+.5)/3,
  y:wrapTop&&i===2?60:17
 }))
 const ticks=['lo','q1','median','q3','hi'].map((key,i)=>({
  key,label:['Minimum','Q1','Median','Q3','Maximum'][i],
  x:width*(small?[.17,.33,.5,.67,.83][i]:(i+.5)/5),
  y:mid+83+(small&&i%2?44:0),point:position(key)
 }))
 const marker=v.value==null?null:position('value')
 const tagX=Math.max(145,Math.min(width-145,marker??width/2))
 return {width,mid,scale,spread,ticks,marker,tagX,height:mid+(small?158:114),
  xLo:position('lo'),xHi:position('hi'),xMedian:position('median'),
  xQ1:position('q1'),xQ3:position('q3'),xMean:position('mean')}
}
