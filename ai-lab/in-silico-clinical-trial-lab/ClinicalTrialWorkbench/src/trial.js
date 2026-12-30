import Papa from 'papaparse'
import {audit,VERSION} from './analysis.js'

import {cfg,label as fieldLabel,conditions} from './settings.js'
export const names=Object.fromEntries(Object.entries(cfg.fields).map(([k,v])=>[k,v[0]]))
export const required=['patient_id','arm','visit']
const metadata=['patient_id','arm','visit','month','Gap','medication']
export function codeCondition(v){
 const text=String(v??'').toLowerCase().trim()
 if(['','unknown','n/a','na','nan','null','missing','not recorded','not reported','-','not available'].includes(text))return null
 if(['1','1.0','true','yes','y','present','positive'].includes(text))return 1
 if(['0','0.0','false','no','n','absent','negative'].includes(text))return 0
 throw Error('Use yes, no, 1, 0 or unknown for a comorbidity.')
}
const aliases=Object.fromEntries(conditions.flatMap(k=>[k,...cfg.comorbidities[k]].map(s=>[s.toLowerCase().replace(/[ _-]/g,''),k])))
const header=h=>{
 const key=h.trim().toLowerCase().replace(/[ _-]/g,'')
 return Object.hasOwn(aliases,key)?aliases[key]:h.trim()
}
const textFields=['patient_id','arm','Gender','Race']
export const arms=[0,1], colours=cfg.armColours
export const fmt=(x,precision=2)=>x==null || x===''?'—':typeof x==='number'?x.toLocaleString('en-GB',{maximumFractionDigits:precision}):x
export const visitLabel=i=>i?'Year '+i:'Baseline'
export const seq=n=>Array.from({length:n},(_,i)=>i)
export const at=(patients,y)=>patients.map(p=>p.rows[y]).filter(Boolean)
export const counts=(patients,limit)=>seq(limit+1).map(y=>at(patients,y).length)
export const allVisits=(patients,limit)=>patients.flatMap(p=>p.rows.slice(0,limit+1).filter(Boolean))
export const rateKey=(k,m)=> (m?.binary||cfg.binaryFields).includes(k)
export function stats(patients,y,k,m){
 const values=at(patients,y).map(r=>r[k]).filter(Number.isFinite)
 const n=values.length, sum=values.reduce((n,x)=>n+x,0)
 return {n,sum,value:n?(rateKey(k,m)?100:1)*sum/n:null}
}
export const printStat=(s,k,m)=>s.n?(rateKey(k,m)?fmt(s.sum)+'/'+s.n+' ('+fmt(s.value,1)+'%)':fmt(s.value)):'Unavailable'
export function readPool(text,index,schema={}){
 const {data,errors,meta}=Papa.parse(text,{header:true,skipEmptyLines:'greedy',transformHeader:header})
 if(errors.length||!data.length||meta.renamedHeaders&&Object.keys(meta.renamedHeaders).length)throw Error('Check the CSV headings and number of fields on each row.')
 const missing=required.filter(k=>!meta.fields.includes(k))
 if(missing.length)throw Error('Missing columns — '+missing.join(', '))
 if(meta.fields.some(k=>!k||k in Object.prototype||/^[=+@-]/.test(k)))throw Error('Check the column names.')
 const fields=meta.fields, extra=fields.filter(k=>!Object.hasOwn(names,k)),numeric=fields.filter(k=>!textFields.includes(k))
 const pts=new Map(),series=[],groups=new Set()
 let max=0
 for(const [i,r] of data.entries()){
  const check=(ok,msg)=>{if(!ok)throw Error('Row '+(i+2)+' — '+msg)}
  for(const k of textFields.filter(k=>fields.includes(k))){r[k]=r[k].trim();if(required.includes(k))check(r[k],'Missing '+k)}
  groups.add(r.arm)
  for(const k of numeric){
   const v=r[k].trim()
   if(conditions.includes(k)){
     try{r[k]=codeCondition(v)}catch(e){check(false,k+' — '+e.message)}
     continue
   }
   if(/^(?:|NA|N\/A|NaN|null|unknown|missing)$/i.test(v) && !['visit','month','medication'].includes(k)){r[k]=null;continue}
   check(v!=='' && Number.isFinite(Number(v)),'Expected a number for '+k)
   r[k]=Number(v)
  }
  const y=r.visit,id=r.patient_id
  check(Number.isInteger(y)&&y>=0&&y<=Math.max(...cfg.visitYears)&&(!fields.includes('month')||r.month===cfg.monthsPerVisit*y),'Visit or month falls outside the configured visit schedule.')
  for(const k of [...new Set([...cfg.binaryFields.filter(k=>k!=='medication'),...(schema.binaryFields||[])])].filter(k=>fields.includes(k)))check(r[k]===null||[0,1].includes(r[k]),k+' must be 0, 1 or empty.')
  check(!fields.includes('medication')||r.medication===cfg.medicationCodes[index],'Check medication coding for this arm.')
  if(!pts.has(id)){
    const p={id,arm:index,rows:[]}
    pts.set(id,p);series.push(p)
  }
  const p=pts.get(id)
  check(!p.rows[y],'Duplicate visit for '+id)
  p.rows[y]=r;max=Math.max(max,y)
 }
 if(groups.size!==1||!max)throw Error('Each file must contain one trial arm with follow-up data.')
 for(const p of series){
  p.base=p.rows[0]
  if(!p.base)throw Error('Missing baseline for '+p.id)
  p.changed=p.rows.some(r=>r.Race!==p.base.Race||r.Gender!==p.base.Gender)
  Object.freeze(p) // Preserve record identity across reactive selection lists.
 }
 return {series,fields,extra,max,arm:data[0].arm}
}
export function model(files,label,treatment,filenames,schema={}){
 const [a,b]=files.map((txt,i)=>{try{return readPool(txt,i,schema)}catch(err){throw Error((i?treatment:cfg.control)+' file — '+err.message)}})
 if(a.fields.filter(k=>!conditions.includes(k)).some(k=>!b.fields.includes(k))||b.fields.filter(k=>!conditions.includes(k)).some(k=>!a.fields.includes(k)))throw Error('Both files must have the same columns.')
 if(Math.max(a.max,b.max)<cfg.visitYears[0])throw Error('No assessment visits are available in this model.')
 if(a.arm===b.arm)throw Error('The arm labels in your files must differ.')
 const pools=[a.series,b.series],max=Math.max(a.max,b.max),labels={...names,...Object.fromEntries(a.extra.map(k=>[k,fieldLabel(k)]))}
 const fields=[...new Set([...a.fields,...b.fields])]
 const numeric=fields.filter(k=>!textFields.includes(k)&&!metadata.includes(k))
 const binary=[...new Set([...cfg.binaryFields,...(schema.binaryFields||[])])].filter(k=>numeric.includes(k))
 const outcomes=(schema.outcomes||numeric.filter(k=>!(cfg.covariates||[]).includes(k))).filter(k=>numeric.includes(k))
 if(!outcomes.length)throw Error('Supply at least one numeric outcome column.')
 const measures=(schema.measures||numeric).filter(k=>numeric.includes(k))
 return {label,treatment,control:schema.control||cfg.control,filenames,pools,labels:{...labels,...schema.labels},fields,extra:a.extra,outcomes,measures:[...new Set([...measures,...outcomes])],binary,units:{...cfg.units,...schema.units},schema,max,coverage:pools.map(p=>counts(p,max)),total:pools.reduce((n,p)=>n+allVisits(p,max).length,0),audit:audit(pools,max,binary)}
}
export const blankFilter=()=>({q:'',gender:'',race:'',ranges:{},only:false})
export function matches(p,f,selected){
 if(f.only&&!selected.includes(p))return false
 if(f.q&&!p.id.toLowerCase().includes(f.q.toLowerCase().trim()))return false
 if(f.gender&&p.base.Gender!==f.gender||f.race&&p.base.Race!==f.race)return false
 return Object.entries(f.ranges).every(([k,[lo,hi]])=>(lo===''&&hi==='')||(p.base[k]!=null&&(lo===''||p.base[k]>=Number(lo))&&(hi===''||p.base[k]<=Number(hi))))
}
export function add(p,selection,targets){
 const a=selection[p.arm]
 if(a.length<Math.min(targets[p.arm],cfg.maxPerArm)&&!a.includes(p))a.push(p)
}
export const eligible=(p,year,keys)=>!!p.rows[year]&&keys.every(key=>Number.isFinite(p.rows[year][key]))
export const eligibility=(p,year,keys,mode='complete')=>mode==='baseline'?!!p.base:eligible(p,year,keys)
export const eligiblePools=(pools,year,keys,mode='complete')=>pools.map(ps=>ps.filter(p=>eligibility(p,year,keys,mode)))
export const criteriaMatch=(p,f)=>matches(p,{...f,q:'',only:false},[])
export const filteredPools=(pools,filters)=>pools.map((ps,i)=>ps.filter(p=>criteriaMatch(p,filters[i])))
export function valid(m,selection,targets,h,y,k,markers=[],mode='complete',filters=arms.map(blankFilter)){
 return !!(m&&m.treatment&&m.label&&m.outcomes.includes(k)&&Array.isArray(markers)&&new Set([k,...markers]).size===markers.length+1&&markers.every(field=>m.measures.includes(field))&&cfg.visitYears.includes(y)&&Number.isInteger(h)&&h<=m.max&&h>0&&Number.isInteger(y)&&y<=h&&y>0&&arms.every(i=>{
  const a=selection[i],n=targets[i]
  return n>0&&n<=cfg.maxPerArm&&a.length===n&&new Set(a).size===n&&a.every(p=>p.arm===i&&m.pools[i].includes(p)&&eligibility(p,y,[k,...markers],mode)&&criteriaMatch(p,filters[i]))
 }))
}
export function download(name,value,type='text/csv'){
 const url=URL.createObjectURL(new Blob([value],{type}))
 const a=document.createElement('a')
 a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),3000)
}
export const csv=(data,columns)=>Papa.unparse(data,{columns,escapeFormulae:true})

export function restore(models,design){
 const idx=models.findIndex(m=>m.label===design.model&&m.treatment===design.treatment&&m.filenames.every((f,i)=>f===design.sources?.[i]))
 if(idx<0)throw Error('Import the original model files with the same names before loading this design.')
 const m=models[idx],{horizon,assessmentYear:year,measure:outcome}=design
 if(!Array.isArray(design.arms)||design.arms.length!==2||['Gap','medication'].includes(outcome))throw Error('Invalid trial design.')
 const chosen=arms.map(i=>{
   const group=design.arms[i]
   if(!Array.isArray(group?.ids)||!group.ids.length||group.ids.length>cfg.maxPerArm||group.name!==(i===0?m.control:m.treatment))throw Error('Invalid arm size or name.')
   return group.ids.map(id=>{
    const p=m.pools[i].find(p=>p.id===id)
    if(!p)throw Error('One or more patients are absent from the source files.')
    return p
   })
 })
 const targets=chosen.map(a=>a.length)
 const mode=design.mode??'complete'
 if(!['complete','baseline'].includes(mode))throw Error('Unknown eligibility mode.')
 if(design.version===VERSION&&(!Array.isArray(design.checksums)||!m.checksums||design.checksums.length!==2||m.checksums.some((v,i)=>v!==design.checksums[i])))throw Error('Source checksum mismatch. Import the exact original files.')
 const filters=design.filters??arms.map(blankFilter)
 if(!Array.isArray(filters)||filters.length!==2||filters.some(f=>!f||typeof f.ranges!=='object'||!f.ranges||Object.entries(f.ranges).some(([k,v])=>!m.fields.includes(k)||!Array.isArray(v)||v.length!==2||v.some(x=>x!==''&&!Number.isFinite(Number(x))))))throw Error('Invalid baseline filters.')
 const seed=design.seed??100
 if(!Number.isInteger(seed)||seed<0||seed>4294967295)throw Error('Invalid sampling seed.')
 const markers=design.markers??cfg.initialMeasures.filter(k=>k!==outcome)
 if(!Array.isArray(markers))throw Error('Invalid biomarker list.')
 if(chosen.some(group=>group.some(p=>!eligibility(p,year,[outcome,...markers],mode))))throw Error('This design includes patients without data for the required measures at the chosen assessment. Select eligible patients in a new trial.')
 if(!valid(m,chosen,targets,horizon,year,outcome,markers,mode,filters))throw Error('Check patient IDs, outcome and trial dates.')
 return {idx,horizon,year,outcome,chosen,targets,markers,mode,filters,seed,sampling:design.sampling??['manual','manual'],focusKey:markers[0]||outcome}
}
