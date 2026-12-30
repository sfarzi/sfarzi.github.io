import {distribution,valueLabel} from './distribution.js'
import {visitLabel} from './trial.js'
import {violinSummary,profileNumber,figureKind} from './profile.js'

// Identity and artwork come from baseline. Never carry measurements forward.
export const visitRecord=(p,year)=>year===0?p.base:p.rows[year]

export function visitValue(p,year,key,binary,noVisit='No visit'){
 const row=visitRecord(p,year)
 if(!row)return noVisit
 const v=row[key]
 if(v==null||v==='')return '—'
 return binary.includes(key)||typeof v!=='number'?valueLabel(key,v):profileNumber(v)
}

// Read the supplied model flag independently at each visit. No carry-forward.
const predicted={state:'positive',label:'Dementia predicted (unvalidated model flag)'}
const negative={state:'negative',label:'No dementia predicted (unvalidated model flag)'}
const unknown={state:'unknown',label:'Dementia prediction unavailable'}
export function twinStatus(record){
 return record?.AD===1?predicted:record?.AD===0?negative:unknown
}

// Keep the two participant selections independent, even for matching ID numbers.
// The protocol supplies the schedule, including visits without observed data.
export function armTimelines(cohorts,ids,years,key,binary){
 return cohorts.map((pool,arm)=>{
  const participant=pool.find(p=>p.id===ids[arm])??pool[0]
  const kind=figureKind(participant.base.Gender)
  const visits=years.map(year=>({
   year,label:visitLabel(year),absent:!visitRecord(participant,year),
   twin:twinStatus(visitRecord(participant,year)),
   value:visitValue(participant,year,key,binary)
  }))
  return {participant,kind,visits}
 })
}

// The input is the resolved, enrolled cohort, including alternative twins.
// Missing visits remain in the total and are omitted from observed values.
export function visitProfile(cohorts,participant,year,key,model){
 const arm=cohorts[participant.arm]
 const dist=distribution([arm],key,participant,year,model)
 const violin=dist.categorical?null:violinSummary(arm,key,participant,year)
 return {dist,violin,total:arm.length}
}
