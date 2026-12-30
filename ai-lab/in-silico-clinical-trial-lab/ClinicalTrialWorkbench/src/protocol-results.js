import {compare,balance} from './analysis.js'
import {rateKey,seq} from './trial.js'

// One set of estimates for the overviews, focused charts and downloadable rows.
// Follow-up determines the schedule. The primary assessment is a label only here.
export function protocolResults(cohorts,fields,horizon,model){
 const years=seq(horizon+1)
 return fields.map(key=>{
  const binary=rateKey(key,model)
  const visits=years.map(year=>{
   const result=compare(cohorts,year,key,binary)
   // A change requires a follow-up. Show group differences at baseline separately.
   if(!year)result.change=null
   return {year,...result}
  })
  const series=[model.control,model.treatment].map((name,i)=>({
   name,arm:i,values:visits.map(c=>c.arms[i].value),n:visits.map(c=>c.arms[i].n),ci:visits.map(c=>c.arms[i].ci)
  }))
  const effects=visits.map(c=>binary?c.raw:c.change)
  const difference=[{name:model.treatment+' − '+model.control,values:effects.map(e=>e?.value??null),ci:effects.map(e=>e?.ci??null)}]
  return {key,binary,visits,series,difference}
 })
}

export function plannedBalance(cohorts,report){
 const rows=new Map(balance(cohorts,report.map(r=>r.key)).map(b=>[b.key,b]))
 return report.map(({key,visits,binary})=>{
  if(rows.has(key))return rows.get(key)
  // Retain an unavailable measure if either arm lacks a baseline value.
  const arms=visits[0].arms
  return {key,n:arms.map(a=>a.n),means:arms.map(a=>a.n?a.value/(binary?100:1):null),smd:null}
 })
}

export function analysisRows(report,model,primary,assessment,mode,notice){
 return report.flatMap(({key,binary,visits})=>visits.map(({year,raw,change,arms})=>{
  const effect=change||raw
  const [a,b]=arms
  return {
   visit:year,endpoint:key,mode,
   contrast:binary?'risk difference (percentage points)':change?'difference in paired changes':'baseline mean difference',
   estimate:effect.value,lower95:effect.ci?.[0]??null,upper95:effect.ci?.[1]??null,
   control_n:effect.n[0],treatment_n:effect.n[1],control_observed:a.n,treatment_observed:b.n,
   control_enrolled:a.n+a.missing,treatment_enrolled:b.n+b.missing,research_use:notice,
   measure_label:model.labels[key]||key,measure_role:key===primary?'primary endpoint':'additional measure',
   primary_assessment:key===primary&&year===assessment,control_arm:model.control,treatment_arm:model.treatment,
   arm_unit:binary?'%':model.units[key]||'source scale',contrast_unit:binary?'percentage points':model.units[key]||'source scale',
   control_value:a.value,control_lower95:a.ci?.[0]??null,control_upper95:a.ci?.[1]??null,
   treatment_value:b.value,treatment_lower95:b.ci?.[0]??null,treatment_upper95:b.ci?.[1]??null,
   control_missing:a.missing,treatment_missing:b.missing,raw_difference:raw.value,raw_lower95:raw.ci?.[0]??null,raw_upper95:raw.ci?.[1]??null,
   control_change:change?a.change:null,treatment_change:change?b.change:null
  }
 }))
}
