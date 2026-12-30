import {seededSample} from './analysis.js'
import {profileMeasures} from './profile.js'
import {eligibility} from './trial.js'

// Only strip the known presentation prefixes; retain other IDs and all raw IDs.
export function displayId(id){
 const match=/^(?:placebo|statin(?:[_-]treatment)?)[_-]?(\d+)$/i.exec(String(id))
 return match?match[1].replace(/^0+(?=\d)/,''):String(id)
}
export const assignmentKey=p=>JSON.stringify([p.arm,p.id])
// A generator can be chosen before its CSV pair is loaded. Keep its label stable
// across imports, and never substitute the baseline source for a missing model.
export function generatorSources(models,base,selected){
 return new Map(selected.map(name=>[name,models.findIndex(md=>
  md.label===name&&md.control===base.control&&md.treatment===base.treatment
 )]))
}
export function generatorAssignment(p,twins,sources,base){
 const name=twins[assignmentKey(p)]??(sources.has(base.label)?base.label:sources.keys().next().value)
 return {name,index:sources.get(name)??-1}
}
const indexes=new WeakMap()
function lookup(m,p){
 if(!indexes.has(m))indexes.set(m,m.pools.map(pool=>new Map(pool.map(q=>[q.id,q]))))
 return indexes.get(m)[p.arm].get(p.id)
}
// Alternative trajectories must represent the same baseline, not merely equal ID numbers.
export function compatibleTwin(base,other,p,horizon,year,fields,mode){
 if(base===other)return p
 if(!other||other.control!==base.control||other.treatment!==base.treatment||other.max<horizon)return null
 const keys=profileMeasures(base.fields)
 if(keys.length!==profileMeasures(other.fields).length||keys.some(k=>!other.fields.includes(k)||base.binary.includes(k)!==other.binary.includes(k)||base.units[k]!==other.units[k]))return null
 const q=lookup(other,p)
 return q&&keys.every(k=>Object.is(p.base[k]??null,q.base[k]??null))&&eligibility(q,year,fields,mode)?q:null
}
export const selectedProfileFields=(markers,fields)=>profileMeasures(markers).filter(k=>fields.includes(k))
export function cohortStats(pool,key){
 const a=pool.map(p=>p.base[key]).filter(Number.isFinite).sort((a,b)=>a-b)
 const n=a.length
 if(!n)return {n,missing:pool.length}
 const quantile=p=>{const i=(n-1)*p,j=Math.floor(i);return a[j]+(a[Math.min(j+1,n-1)]-a[j])*(i-j)}
 return {n,missing:pool.length-n,lo:a[0],hi:a[n-1],q1:quantile(.25),median:quantile(.5),q3:quantile(.75),mean:a.reduce((s,x)=>s+x,0)/n}
}
export function cohortChart(groups,key,binary){
 const stats=groups.map(g=>cohortStats(g,key))
 const lo=stats[0].lo,hi=stats[0].hi
 const x=v=>lo===hi?150:10+280*(v-lo)/(hi-lo)
 return stats.map(s=>s.n?{...s,...(binary?{percent:100*s.mean}:{xlo:x(s.lo),xhi:x(s.hi),xq1:x(s.q1),xq3:x(s.q3),xmedian:x(s.median),xmean:x(s.mean)})}:s)
}
export function restoreTwins(models,m,chosen,design,horizon,year,keys,mode){
 const assignments={}
 if(design.twins==null)return assignments
 if(!Array.isArray(design.twins))throw Error('Invalid human digital twin assignments.')
 for(const a of design.twins){
  const p=chosen[a.arm]?.find(p=>p.id===a.id)
  const idx=models.findIndex(md=>md.label===a.model&&md.version===a.version&&Array.isArray(a.checksums)&&a.checksums.length===2&&md.checksums?.every((v,i)=>v===a.checksums[i]))
  if(!p||idx<0||!compatibleTwin(m,models[idx],p,horizon,year,keys,mode))throw Error('Reimport the exact compatible human digital twin data before restoring this protocol.')
  assignments[assignmentKey(p)]=idx
 }
 return assignments
}

// Draw only the remaining places within each preassigned arm. Plan both draws
// before applying either, so an insufficient pool never gives a partial result.
export function planEnrolment(eligible,chosen,targets,seed){
 const additions=[]
 for(const [i,pool] of eligible.entries()){
  const available=new Set(pool),existing=chosen[i]
  if(existing.some(p=>!available.has(p)))return {blocked:i,reason:'criteria'}
  for(const p of existing)available.delete(p)
  const n=targets[i]-existing.length
  if(!Number.isInteger(n)||n<0||n>available.size)return {blocked:i,reason:'target'}
  additions.push(n?seededSample([...available],n,seed,i):[])
 }
 return {additions}
}
