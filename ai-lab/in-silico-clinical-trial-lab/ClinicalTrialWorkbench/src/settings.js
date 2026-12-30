export const cfg = globalThis.document
  ? JSON.parse(document.getElementById('trial-config').textContent)
  : globalThis.TEST_CONFIG
export const conditions=Object.keys(cfg.comorbidities)
export const label=k=>cfg.fields[k]?.[0]||String(k).replaceAll('_',' ')
export const describe=k=>cfg.fields[k]?.[1]||('Additional numeric field from the source CSV, in its original scale. Column '+k+'.')
export const paper=cfg.citation
export const cite=paper.authors+' ('+paper.year+'). '+paper.title+'. arXiv. https://doi.org/'+paper.doi
export const defaults=m=> {
 const max=m?.max??Math.max(...cfg.visitYears)
 const visits=cfg.visitYears.filter(v=>v<=max)
 const year=visits.includes(cfg.defaultAssessmentVisit)?cfg.defaultAssessmentVisit:visits.at(-1)
 const horizon=Math.min(max,Math.max(year,cfg.defaultHorizon))
 const outcome=m?.outcomes.includes(cfg.defaultOutcome)||!m?cfg.defaultOutcome:m.outcomes.find(k=>!m.binary.includes(k))||m.outcomes[0]
 const markers=cfg.initialMeasures.filter(k=>k!==outcome&&(m?.measures||cfg.biomarkers).includes(k))
 return {year,horizon,outcome,markers,focusKey:markers[0]||outcome,targets:cfg.initialTargets.map((v,i)=>Math.min(v,cfg.maxPerArm,m?.pools[i].length??v))}
}
