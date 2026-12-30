import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const cfg=globalThis.TEST_CONFIG=JSON.parse(readFileSync('src/index.html','utf8').split('<script id="trial-config" type="application/json">')[1].split('</script>')[0])
const {allVisits,counts,model,stats,valid,restore,blankFilter,matches,add,csv,readPool,eligiblePools,eligible,codeCondition}=await import('./src/trial.js')
const {distribution}=await import('./src/distribution.js')
const {defaults}=await import('./src/settings.js')
const selectedKeys=[cfg.defaultOutcome,...cfg.initialMeasures]
const source=['placebo','statin'].map(k=>readFileSync('data/'+k+'.csv','utf8'))
const m=model(source,'CHDT','Statin',['p','s']),g=m.pools.map(a=>a.slice(0,10))
test('source integrity and visit coverage',()=>{
 assert.deepEqual(m.pools.map(p=>p.length),[2000,2000])
 assert.equal(m.total,22448)
 assert.deepEqual(m.coverage,[[2000,2000,1724,1451,1204,991,756,565,374,184],[2000,2000,1708,1431,1214,975,785,561,356,169]])
 assert.equal(m.fields.length,21)
 assert.equal(m.pools.flat().filter(p=>p.changed).length,29)
})
test('configurable limits, membership and independent targets',()=>{
 const patients=[[],[]]
 for(const pool of eligiblePools(m.pools,3,['AD']))for(const p of pool.slice(0,15))add(p,patients,[11,8])
 assert.deepEqual(patients.map(a=>a.length),[11,8])
 assert.ok(valid(m,patients,[11,8],5,3,'AD'))
 assert.ok(!valid(m,patients,[11,9],5,3,'AD'))
 assert.ok(!valid(m,patients,[11,8],5,6,'AD'))
 assert.ok(!valid(m,patients,[11,8],5,3,'not-a-measure'))
 assert.ok(!valid(m,[patients[0],patients[0]],[10,10],5,3,'AD'))
 assert.ok(!valid(m,[[g[0][0],g[0][0]],g[1]],[2,10],5,3,'AD'))
})
test('unfiltered source includes missing visits, zero coverage and CSV export',()=>{
 const rows=allVisits(g.flat(),5)
 assert.equal(rows.length,100)
 assert.deepEqual(g.map(a=>counts(a,5)[5]),[7,5])
 assert.deepEqual(g.map(a=>stats(a,5,'AD').sum),[0,0])
 assert.equal(stats(g[0],1,'AD').value,10)
 assert.equal(stats([g[1][1]],5,'AD').value,null)
 const out=csv(rows,m.fields)
 assert.equal(out.split('\n').length,101)
 assert.equal(out.split('\r')[0],m.fields.join(','))
})
test('mixed eligibility criteria match independent CSV calculation',()=>{
 const matchesAtBaseline=m.pools[0].filter(p=>matches(p,{...blankFilter(),gender:'Female',ranges:{subject_age:['65','72'],ADNI_MEM:['','-1']}},[]))
 assert.equal(matchesAtBaseline.length,49)
 assert.ok(Math.abs(stats(matchesAtBaseline.slice(0,9),3,'ADNI_MEM').value+1.8561619856666667)<1e-12)
 assert.ok(Math.abs(stats(g[1],3,'ADNI_MEM').value+1.6867201857262415)<1e-12)
})
test('model interchange, optional measures and invalid data',()=>{
 const sample=source.map(t=>t.trim().split(/\r?\n/).slice(0,3).map((r,i)=>r+','+(i?i===2?'':'72':'Heart_rate')).join('\n'))
 const models=Array.from({length:7},(_,i)=>model(sample,'Model '+i,'Statin',['p','s']))
 assert.equal(models[6].labels.Heart_rate,'Heart rate')
 assert.equal(stats(models[1].pools[0],0,'Heart_rate').value,72)
 assert.equal(stats(models[1].pools[1],1,'Heart_rate').n,0)
 assert.throws(()=>readPool(sample[1],0),/medication coding/)
 assert.throws(()=>readPool(sample[0]+'\n'+sample[0].split('\n')[1],0),/Duplicate/)
 assert.throws(()=>readPool(sample[0].replace('patient_id','Other'),0),/Missing/)
})
test('design restore rejects incorrect inputs',()=>{
 const cohorts=eligiblePools(m.pools,4,selectedKeys).map(ps=>ps.slice(0,10))
 const design={model:'CHDT',sources:m.filenames,treatment:'Statin',measure:'AD',assessmentYear:4,horizon:6,arms:cohorts.map((a,i)=>({name:i?'Statin':'Placebo',ids:a.map(p=>p.id)}))}
 const saved=restore([m],JSON.parse(JSON.stringify(design)))
 assert.equal(saved.chosen[0][1],cohorts[0][1])
 assert.deepEqual(saved.markers,cfg.initialMeasures)
 assert.deepEqual(restore([m],{...design,markers:['TAU_data']}).markers,['TAU_data'])
 assert.throws(()=>restore([m],{...design,horizon:9,assessmentYear:9}),/without data/)
 assert.throws(()=>restore([m],{...design,markers:['AD']}))
 assert.equal(saved.year,4)
 assert.throws(()=>restore([m],{...design,horizon:1}))
 assert.throws(()=>restore([m],{...design,sources:[]}))
 design.arms[1].ids[1]=design.arms[1].ids[2]
 assert.throws(()=>restore([m],design))
})
test('assessment eligibility for the configured outcome and five measures',()=>{
 assert.deepEqual(defaults(m).markers,cfg.initialMeasures.filter(k=>k!==cfg.defaultOutcome))
 for(const [y,expected] of [[5,[991,975]],[7,[565,561]],[8,[374,356]],[9,[184,169]]]){
  const pools=eligiblePools(m.pools,y,selectedKeys)
  assert.deepEqual(pools.map(a=>a.length),expected)
  assert.ok(pools.flat().every(p=>p.rows[y].month===y*12))
 }
 const sample=eligiblePools(m.pools,5,selectedKeys).map(a=>a.slice(0,10))
 assert.equal(allVisits(sample.flat(),5).length,120)
 assert.ok(valid(m,sample,[10,10],5,5,'AD',cfg.initialMeasures))
 assert.ok(!valid(m,g,[10,10],5,5,'AD',cfg.initialMeasures))
 assert.ok(!valid(m,sample,[10,10],9,9,'AD',cfg.initialMeasures))
 assert.deepEqual(eligiblePools(sample,9,selectedKeys).map(a=>a.length),[3,2])
})
test('exact visit required even when later visits exist, zero is valid and missing outcomes and measures are excluded',()=>{
 const p={rows:[{AD:0},, {AD:0,TAU_data:null},{AD:null,TAU_data:325},{AD:1,TAU_data:321}]}
 assert.equal(eligible(p,1,['AD']),false)
 assert.equal(eligible(p,2,['AD']),true)
 assert.equal(eligible(p,2,['AD','TAU_data']),false)
 assert.equal(eligible(p,3,['TAU_data']),true)
 assert.equal(eligible(p,3,['AD']),false)
 assert.equal(eligible(p,4,['AD','TAU_data']),true)
})
test('comorbidities remain optional with explicit negatives distinct from unknown values',()=>{
 const inputs=source.map(t=>t.trim().split(/\r?\n/).slice(0,3))
 const withConditions=inputs[0].map((r,i)=>r+[',HTN,diabetes',',Yes,0',',,Unknown'][i]).join('\n')
 const mix=model([withConditions,inputs[1].join('\n')],'C','S',['a','b'])
 const p=mix.pools[0][0]
 assert.equal(p.base.Hypertension,1)
 assert.equal(p.base.Diabetes,0)
 assert.equal(p.rows[1].Hypertension,null)
 assert.equal(p.rows[1].Diabetes,null)
 assert.ok(mix.fields.includes('Hypertension')&&mix.fields.includes('Diabetes'))
 assert.equal(distribution([mix.pools[1]],'Hypertension').n,0)
 assert.equal(codeCondition('false'),0)
 assert.equal(codeCondition(''),null)
 assert.throws(()=>codeCondition('2'))
})
test('baseline histograms use eligible pools and a profile uses its full arm',()=>{
 const eligible9=eligiblePools(m.pools,9,selectedKeys)
 const summary=distribution(eligible9,'TAU_data').summary
 assert.deepEqual(summary.map(s=>s.freq.reduce((n,f)=>n+f,0)),[184,169])
 const p=m.pools[0][1]
 const d=distribution([m.pools[0]],'TAU_data',p)
 assert.equal(d.n,2000)
 assert.equal(d.less,1754)
 assert.equal(d.same,1)
 assert.equal(d.rank,87.725)
 assert.ok(d.marker>0&&d.marker<100)
 const gender=distribution([m.pools[0]],'Gender',p)
 assert.ok(gender.categorical)
 assert.equal(gender.same,m.pools[0].filter(q=>q.base.Gender===p.base.Gender).length)
 assert.equal(gender.rank,null)
 assert.equal(distribution([m.pools[0]],'visit',p).rank,50)
 assert.equal(distribution([[],[]],'subject_age').n,0)
})
test('a fully enrolled trial and a restored protocol can run without a second confirmation',()=>{
 const patients=eligiblePools(m.pools,5,['AD']).map(a=>a.slice(0,2))
 const protocol={model:m.label,sources:m.filenames,treatment:m.treatment,measure:'AD',markers:[],assessmentYear:5,horizon:5,
  arms:patients.map((a,i)=>({name:i?m.treatment:cfg.control,ids:a.map(p=>p.id)}))}
 const d=restore([m],protocol)
 assert.ok(valid(m,d.chosen,d.targets,d.horizon,d.year,d.outcome,d.markers))
 assert.ok(!valid(m,d.chosen,[2,3],d.horizon,d.year,d.outcome,d.markers))
 assert.ok(!valid(m,d.chosen,d.targets,d.horizon,d.year,d.outcome,['AD']))
 assert.ok(!valid(m,d.chosen,d.targets,d.horizon,d.year,d.outcome,['unknown']))
})
test('per-arm statistics use the requested visit, excluding missing observations',()=>{
 const mock=[1,3,4,8,null,undefined].map(v=>({base:{x:100},rows:[{x:100},v===undefined?undefined:{x:v}]}))
 const {summary:[s,single,empty]}=distribution([mock,[mock[1]],[]],'x',null,1)
 assert.deepEqual([s.n,s.lo,s.hi,s.median,s.mean,s.variance,s.missing],[4,1,8,3.5,4,26/3,2])
 assert.equal(single.variance,null)
 assert.equal(single.median,3)
 for(const k of ['lo','hi','median','mean','variance'])assert.equal(empty[k],null)
 assert.equal(distribution([mock],'x').summary[0].variance,0)
})
test('case proportions retain numeric 0/1 summaries and nominal categories use counts',()=>{
 const rows=[0,1,1,0].map((v,i)=>({base:{AD:v,Gender:i<3?'F':'M'}}))
 const status=distribution([rows],'AD')
 assert.equal(status.numeric,true)
 const s=status.summary[0]
 assert.deepEqual([s.positive,s.lo,s.hi,s.median,s.mean,s.variance],[2,0,1,.5,.5,1/3])
 const gender=distribution([rows],'Gender')
 assert.equal(gender.numeric,false)
 assert.equal(gender.summary[0].variance,null)
 assert.deepEqual(gender.summary[0].freq,[3,1])
})
test('baseline and follow-up statistics agree with an independent calculation from the source CSVs',()=>{
 const eligible5=eligiblePools(m.pools,5,selectedKeys)
 const actual=(groups,key,y)=>distribution(groups,key,null,y).summary.map(s=>[s.lo,s.hi,s.median,s.mean,s.variance].map(v=>+v.toFixed(7)))
 assert.deepEqual(actual(eligible5,'subject_age',0),[
  [51.1015701,89.4848557,77.3751678,76.5901642,46.8726917],[55.7764511,89.4045181,77.3176804,76.9956846,37.6290347]
 ])
 const enrolled=eligible5.map(g=>g.slice(0,10))
 assert.deepEqual(actual(enrolled,'ADNI_MEM',3),[
  [-2.6266529,-0.4823217,-1.6464113,-1.5816579,0.5213301],[-2.6940804,-0.4629486,-1.2776846,-1.3221065,0.5947182]
 ])
 assert.deepEqual(actual(enrolled,'ADNI_MEM',5),[
  [-2.6090823,-0.5386756,-1.9851734,-1.7258064,0.4844181],[-2.5437734,-0.5490591,-1.5146729,-1.4600282,0.5302757]
 ])
})

const {compare,contrast,meanCI,wilson,balance,seededSample,checksum,audit,VERSION}=await import('./src/analysis.js')
test('baseline mode retains all enrolled, including later missing values; complete case is explicit',()=>{
 assert.deepEqual(eligiblePools(m.pools,9,['AD'],'baseline').map(a=>a.length),[2000,2000])
 assert.deepEqual(eligiblePools(m.pools,9,['AD'],'complete').map(a=>a.length),[184,169])
 assert.ok(valid(m,g,[10,10],5,5,'ADNI_MEM',[],'baseline'))
 assert.ok(!valid(m,g,[10,10],5,5,'ADNI_MEM',[],'complete'))
 const c=compare(g,5,'ADNI_MEM')
 assert.deepEqual(c.arms.map(a=>a.n),[7,5])
 assert.deepEqual(c.arms.map(a=>a.missing),[3,5])
 assert.deepEqual(c.change.n,[7,5])
})
test('Welch, Wilson and paired change estimates against hand calculations',()=>{
 const c=contrast([0,1,2],[2,3,4])
 assert.equal(c.value,2)
 assert.ok(Math.abs(c.ci[0]-(2-2.776445*Math.sqrt(2/3)))<1e-8)
 assert.equal(contrast([1],[3]).ci,null)
 assert.equal(contrast([],[3]).value,null)
 assert.ok(Math.abs(wilson(0,10)[1]-.2775328)<1e-6)
 const b=contrast([0,0],[1,1],true)
 assert.equal(b.value,100);assert.ok(b.ci[1]===100&&b.ci[0]<100)
 const mock=[[[0,1],[2,3]],[[10,11],[20,21]]].map(g=>g.map(([x,y])=>({base:{x},rows:[{x},{x:y}]})))
 const p=compare(mock,1,'x')
 assert.equal(p.change.value,0);assert.deepEqual(p.change.ci,[0,0])
 assert.equal(p.raw.value,14)
 assert.equal(balance(mock,['x']).length,1)
})
test('seeded sampling is deterministic, arm-specific, and without replacement',()=>{
 const a=seededSample(m.pools[0],100,123,0)
 assert.deepEqual(a,seededSample(m.pools[0].slice().reverse(),100,123,0))
 assert.equal(new Set(a).size,100)
 assert.notDeepEqual(a,seededSample(m.pools[0],100,124,0))
 assert.notDeepEqual(a,seededSample(m.pools[0],100,123,1))
})
test('generic model without any dementia columns, custom binary event, missing follow-up',()=>{
 const s=['A','B'].map((arm,i)=>'patient_id,arm,visit,score,event\n'+arm+'1,'+arm+',0,4,0\n'+arm+'1,'+arm+',1,'+(5+i)+',1\n'+arm+'2,'+arm+',0,3,0')
 const md=model(s,'Independent model','Therapy',['a','b'],{control:'Standard care',binaryFields:['event'],outcomes:['score','event'],units:{score:'points'}})
 assert.deepEqual(md.outcomes,['score','event'])
 assert.equal(md.control,'Standard care');assert.equal(md.units.score,'points')
 assert.ok(valid(md,md.pools,[2,2],1,1,'score',[],'baseline'))
 assert.equal(defaults(md).outcome,'score')
 assert.ok(md.binary.includes('event'))
 assert.throws(()=>model([s[0],s[1].replace(',1,6,1',',1,6,2')],'M','T',['a','b'],{binaryFields:['event']}))
})
test('source checksum and protocol version reject mismatched data, restore exact IDs and mode',async()=>{
 m.checksums=await Promise.all(source.map(checksum))
 assert.equal(m.checksums[0],'b2726208e3139778c54d31839ac486a9b9df85bcec392bf84b36ad0053f7c7de')
 const d={version:VERSION,mode:'baseline',seed:123,filters:[blankFilter(),blankFilter()],checksums:m.checksums,model:m.label,sources:m.filenames,treatment:m.treatment,measure:'ADNI_MEM',markers:[],assessmentYear:5,horizon:5,arms:g.map((a,i)=>({name:i?m.treatment:m.control,ids:a.map(p=>p.id)}))}
 assert.equal(restore([m],d).mode,'baseline')
 assert.equal(restore([m],d).seed,123)
 assert.throws(()=>restore([m],{...d,checksums:['wrong','wrong']}),/checksum/)
 assert.throws(()=>restore([m],{...d,mode:'complete'}),/without data/)
})
test('AD audit independently flags reversions and year seven jump',()=>{
 const a=m.audit.find(x=>x.key==='AD')
 assert.deepEqual(a.arms.map(x=>x.reversions),[132,113])
 assert.ok(a.arms.every(x=>x.jumps.includes(7)))
 assert.deepEqual(a.arms.map(x=>x.prevalence[7].positive),[242,232])
})

const {profileMeasures,figureKind,profileSides,violinSummary}=await import('./src/profile.js')
test('baseline profile removes visit metadata and retains clinical characteristics',()=>{
 const f=profileMeasures(m.fields)
 for(const k of ['patient_id','visit','month','Gap','arm','medication'])assert.ok(!f.includes(k))
 for(const k of ['Gender','Race','subject_age','ADNI_MEM','AD','ABETA','Hippocampus'])assert.ok(f.includes(k))
 assert.deepEqual(profileSides(m.fields).flat().slice().sort(),f.slice().sort())
 assert.deepEqual(profileMeasures(['Visit month','Visit gap','score']),['score'])
})
test('participant artwork follows recorded gender with a neutral fallback',()=>{
 assert.equal(figureKind('Male'),'male');assert.equal(figureKind(' Female '),'female')
 for(const g of [undefined,null,'unknown','non-binary','Other'])assert.equal(figureKind(g),'neutral')
})
test('violin uses baseline only; exact statistics, density, missing and constant cases',()=>{
 const p=[1,2,3,4,5,null].map(x=>({base:{x},rows:[{x},{x:99}]}))
 const v=violinSummary(p,'x',p[2])
 assert.deepEqual([v.n,v.missing,v.lo,v.q1,v.median,v.q3,v.hi,v.mean,v.variance,v.rank],[5,1,1,2,3,4,5,3,2.5,50])
 assert.ok(v.path.startsWith('M')&&v.path.endsWith('Z'));assert.equal(v.positions.value,320)
 assert.equal(violinSummary(p,'x',p[5]).rank,null)
 assert.equal(violinSummary(p,'absent',p[2]).n,0)
 const constant=violinSummary([p[2],p[2]],'x',p[2])
 assert.equal(constant.path,'');assert.equal(constant.positions.value,320);assert.equal(constant.variance,0)
 const single=violinSummary([p[2]],'x',p[2])
 assert.equal(single.variance,null);assert.equal(single.rank,50)
})

const {displayId,assignmentKey,compatibleTwin,selectedProfileFields,cohortChart,restoreTwins}=await import('./src/enrolment.js')
test('enrolment measure display and abbreviated participant identifiers',()=>{
 assert.deepEqual(selectedProfileFields(['subject_age','ADNI_MEM','visit','month','Gap','unknown'],m.fields),['subject_age','ADNI_MEM'])
 assert.deepEqual(selectedProfileFields([],m.fields),[])
 assert.equal(displayId('Placebo_0009'),'9')
 assert.equal(displayId('Statin_0013'),'13')
 assert.equal(displayId('Other_0013'),'Other_0013')
 assert.notEqual(assignmentKey({id:'9',arm:0}),assignmentKey({id:'9',arm:1}))
})
test('cohort charts compare on common baseline scale with missing and binary data',()=>{
 const pool=values=>values.map(score=>({base:{score}}))
 const a=pool([1,2,null]),b=pool([4,5])
 const [whole,left,right]=cohortChart([... [a.concat(b),a,b]],'score',false)
 assert.equal(whole.n,4);assert.equal(whole.missing,1);assert.equal(whole.median,3)
 assert.equal(left.xlo,10);assert.equal(right.xhi,290)
 assert.ok(left.xhi<right.xlo)
 assert.equal(cohortChart([pool([0,1]),pool([0]),pool([1])],'score',true)[0].percent,50)
 assert.equal(cohortChart([[],[],[]],'score',false)[0].n,0)
})
test('twin assignment uses matched trajectories and rejects incompatible data or restore checksum',()=>{
 const p=g[0][0]
 const same={...p,rows:p.rows.map((r,i)=>i===1?{...r,ADNI_MEM:99}:r)}
 const alt={...m,label:'Alternative',version:'run 2',checksums:['p2','s2'],pools:[[same],[]]}
 assert.equal(compatibleTwin(m,alt,p,5,5,selectedKeys,'baseline'),same)
 assert.equal(compatibleTwin(m,{...alt,pools:[[{...same,base:{...same.base,subject_age:999}}],[]]},p,5,5,selectedKeys,'baseline'),null)
 assert.equal(compatibleTwin(m,{...alt,max:2},p,5,5,selectedKeys,'baseline'),null)
 const design={twins:[{arm:0,id:p.id,model:alt.label,version:alt.version,checksums:alt.checksums}]}
 assert.equal(restoreTwins([m,alt],m,[[p],[]],design,5,5,selectedKeys,'baseline')[assignmentKey(p)],1)
 assert.throws(()=>restoreTwins([m,{...alt,checksums:['wrong','s2']}],m,[[p],[]],design,5,5,selectedKeys,'baseline'),/Reimport/)
 assert.deepEqual(restoreTwins([m],m,[[p],[]],{},5,5,selectedKeys,'baseline'),{})
})

const {profileNumber,annotatedViolin,violinMetrics}=await import('./src/profile.js')
test('profile numbers use two decimals without padding the integer part',()=>{
 assert.equal(profileNumber(78.5),'78.50')
 assert.equal(profileNumber(-1.236),'-1.24')
 assert.equal(profileNumber(0),'0.00')
 assert.equal(profileNumber(6.88),'6.88')
 assert.equal(profileNumber(1123456.125),'1,123,456.13')
 assert.equal(profileNumber(null),'—')
 assert.equal(profileNumber(NaN),'—')
})
test('all eight annotations stay associated with the raw baseline statistics at all widths',()=>{
 const pool=m.pools[0]
 for(const key of ['subject_age','ADNI_MEM','Hippocampus','WholeBrain']){
  const v=violinSummary(pool,key,pool[3])
  for(const width of [250,360,420,568,670,900]){
   const c=annotatedViolin(v,width)
   assert.deepEqual([...c.ticks,...c.spread].map(t=>t.key),violinMetrics.map(t=>t[0]))
   assert.ok(c.ticks.every(t=>t.point>=23.9999&&t.point<=c.width-23.9999&&t.y+19<c.height))
   assert.ok(c.ticks.every((t,i,a)=>!i||a[i-1].x<t.x&&a[i-1].point<=t.point))
   assert.ok(Math.abs(c.marker-(24+(v.value-v.lo)/(v.hi-v.lo)*(c.width-48)))<1e-7)
  }
 }
})
test('absent individual values and singleton samples do not invent chart statistics',()=>{
 const p=[{base:{x:6}},{base:{x:null}}]
 const v=violinSummary(p,'x',p[1])
 assert.equal(v.sd,null)
 const c=annotatedViolin(v,320)
 assert.equal(c.marker,null)
 assert.ok(c.ticks.every(t=>t.point===160))
 assert.equal(profileNumber(v.variance),'—')
})

const {generatorAssignment,generatorSources}=await import('./src/enrolment.js')
test('all supplied enrolment IDs are numeric on screen and unchanged in source records',()=>{
 for(const [arm,pool] of m.pools.entries())for(const [i,p] of pool.entries()){
  assert.equal(displayId(p.id),String(i+1))
  assert.equal(p.id,(arm?'Statin_Treatment_':'Placebo_')+String(i+1).padStart(4,'0'))
  assert.equal(p.id,p.base.patient_id)
 }
 assert.equal(displayId('Study_Statin_Treatment_0001'),'Study_Statin_Treatment_0001')
})
test('only requested generators resolve, with no implicit replay for pending sources',()=>{
 assert.deepEqual(cfg.generators,['CHDT','GNet','CCHDT'])
 const p=g[1][0],selected=['GNet','CCHDT']
 const sources=generatorSources([m],m,selected)
 assert.deepEqual([...sources.keys()],selected)
 const pending=generatorAssignment(p,{},sources,m)
 assert.deepEqual(pending,{name:'GNet',index:-1})
 assert.equal(compatibleTwin(m,[m][pending.index],p,5,5,selectedKeys,'baseline'),null)
 assert.equal(generatorAssignment(p,{[assignmentKey(p)]:'CHDT'},sources,m).index,-1)
 const otherTreatment={...m,label:'GNet',treatment:'Other'}
 assert.equal(generatorSources([m,otherTreatment],m,selected).get('GNet'),-1)
})
test('choices stay per participant when matching files arrive, including equal IDs across arms',()=>{
 const p=g[1][0],p2=g[1][1]
 const twins={[assignmentKey(p)]:'CCHDT'}
 const labels=cfg.generators
 const pending=generatorSources([m],m,labels)
 assert.equal(generatorAssignment(p,twins,pending,m).index,-1)
 assert.equal(generatorAssignment(p2,twins,pending,m).index,0)
 assert.equal(generatorAssignment({...p,arm:0},twins,pending,m).index,0)
 const alternative={...p,rows:p.rows.map((r,i)=>i===1?{...r,ADNI_MEM:99}:r)}
 const models=[m,{...m,label:'CCHDT',pools:[[],[alternative]]}]
 const sources=generatorSources(models,m,labels)
 const index=generatorAssignment(p,twins,sources,m).index
 assert.equal(index,1)
 assert.equal(compatibleTwin(m,models[index],p,5,5,selectedKeys,'baseline').rows[1].ADNI_MEM,99)
 assert.equal(compatibleTwin(m,models[index],p2,5,5,selectedKeys,'baseline'),null)
})

const {planEnrolment}=await import('./src/enrolment.js')
const {visitProfile,visitValue}=await import('./src/trajectory.js')
test('one-click enrolment fills only empty places using the existing seed in each arm',()=>{
 const existing=[[m.pools[0][39],m.pools[0][14]],[m.pools[1][88]]]
 const before=existing.map(ps=>[...ps])
 const target=[12,6]
 const {additions}=planEnrolment(m.pools,existing,target,42)
 assert.deepEqual(additions.map(ps=>ps.length),[10,5])
 assert.deepEqual(existing,before)
 for(const [i,added] of additions.entries()){
  assert.deepEqual(added,seededSample(m.pools[i].filter(p=>!existing[i].includes(p)),target[i]-existing[i].length,42,i))
  assert.ok(added.every(p=>p.arm===i))
 }
 const full=existing.map((ps,i)=>ps.concat(additions[i]))
 assert.ok(valid(m,full,target,5,5,cfg.defaultOutcome,defaults(m).markers,'baseline'))
 assert.deepEqual(planEnrolment(m.pools,full,target,42),{additions:[[],[]]})
})
test('one-click enrolment respects filters, complete cases and both targets atomically',()=>{
 const pool=eligiblePools(m.pools,5,selectedKeys,'complete').map(ps=>ps.filter(p=>p.base.subject_age>=70))
 const chosen=[[],[]]
 const {additions}=planEnrolment(pool,chosen,[7,11],5)
 assert.ok(additions.flat().every(p=>p.base.subject_age>=70&&p.rows[5]))
 assert.deepEqual(planEnrolment(pool,chosen,[4,pool[1].length+1],1),{blocked:1,reason:'target'})
 assert.deepEqual(planEnrolment(pool,[[],[m.pools[1].find(p=>!pool[1].includes(p))]],[2,2],1),{blocked:1,reason:'criteria'})
 assert.deepEqual(chosen,[[],[]])
})
test('trajectory violin matches independent calculations from the enrolled arm at every visit',()=>{
 for(let arm=0;arm<2;arm++)for(let y=0;y<=9;y++)for(const key of selectedKeys.filter(k=>!m.binary.includes(k))){
  const p=g[arm][0]
  const {dist,violin:v,total}=visitProfile(g,p,y,key,m)
  const a=g[arm].map(q=>q.rows[y]?.[key]).filter(Number.isFinite)
  assert.equal(total,10)
  assert.equal(dist.n,a.length)
  assert.equal(v.n,a.length)
  assert.equal(v.missing,10-a.length)
  assert.equal(v.value,p.rows[y]?.[key]??null)
  if(a.length){
   const mean=a.reduce((s,x)=>s+x,0)/a.length
   assert.ok(Math.abs(v.mean-mean)<1e-8)
   assert.equal(v.lo,Math.min(...a))
   assert.equal(v.hi,Math.max(...a))
   if(v.value!=null)assert.ok(Math.abs(v.rank-50*a.reduce((s,x)=>s+(x<v.value?2:x===v.value?1:0),0)/a.length)<1e-10)
  }
 }
 assert.equal(visitProfile(g,g[0][0],5,'ADNI_MEM',m).violin.n,7)
 assert.equal(visitProfile(g,g[1][0],5,'ADNI_MEM',m).violin.n,5)
 assert.equal(visitProfile(g,g[0][0],3,'Hippocampus',m).violin.value,5288.874807)
 assert.equal(visitProfile(g,g[0][0],0,'subject_age',m).dist.n,10)
})
test('missing visits and missing fields keep the arm distribution and omit participant marker',()=>{
 const p=g[1].find(p=>!p.rows[5])
 assert.equal(visitValue(p,5,'ADNI_MEM',m.binary),'No visit')
 const missing=visitProfile(g,p,5,'ADNI_MEM',m)
 assert.equal(missing.violin.value,null)
 assert.equal(missing.violin.rank,null)
 assert.equal(missing.dist.n,5)
 const one={arm:0,base:{k:2},rows:[{k:2},{k:null}]}
 const other={arm:0,base:{k:5},rows:[{k:5},{k:8}]}
 const single=visitProfile([[one,other],[]],one,1,'k',m)
 assert.equal(single.violin.mean,8)
 assert.equal(single.violin.n,1)
 assert.equal(single.violin.sd,null)
 assert.equal(single.violin.rank,null)
 assert.equal(visitValue(one,1,'k',m.binary),'—')
 const empty=visitProfile([[one,other],[]],one,2,'k',m)
 assert.equal(empty.violin.n,0)
 assert.equal(empty.dist.summary[0].missing,2)
})
test('alternative model follow-up drives the marker and enrolled-arm statistics without replacing baseline',()=>{
 const p=g[0][0]
 const q={...p,rows:p.rows.map((row,i)=>i===3?{...row,Hippocampus:9999}:row)}
 const alt={...m,label:'Alternative',pools:[[q],[]]}
 const resolved=compatibleTwin(m,alt,p,5,5,selectedKeys,'baseline')
 const cohort=[[resolved,g[0][1]],g[1]]
 const v=visitProfile(cohort,resolved,3,'Hippocampus',m)
 assert.equal(v.violin.hi,9999)
 assert.equal(v.violin.value,9999)
 assert.equal(visitValue(resolved,3,'Hippocampus',m.binary),'9,999.00')
 assert.equal(visitProfile(cohort,resolved,0,'Hippocampus',m).violin.value,p.base.Hippocampus)
 assert.equal(p.rows[3].Hippocampus,5288.874807)
})
test('binary fields use the selected arm and visit frequencies rather than a density',()=>{
 const v=visitProfile(g,g[0][0],1,'AD',m)
 assert.equal(v.violin,null)
 assert.deepEqual(v.dist.summary[0].freq,[9,1])
 assert.equal(v.dist.selected,0)
 assert.equal(visitValue(g[0][0],1,'AD',m.binary),'Absent (0)')
})

const {armTimelines}=await import('./src/trajectory.js')
test('both timelines include baseline and every protocol year, even beyond the last observed visit',()=>{
 for(let horizon=1;horizon<=9;horizon++){
  const years=Array.from({length:horizon+1},(_,i)=>i)
  const lines=armTimelines(g,g.map(ps=>ps[0].id),years,'ADNI_MEM',m.binary)
  assert.equal(lines.length,2)
  lines.forEach(({participant,visits},arm)=>{
   assert.equal(participant,g[arm][0])
   assert.deepEqual(visits.map(e=>e.year),years)
   assert.equal(visits[0].label,'Baseline')
   assert.equal(visits.at(-1).label,'Year '+horizon)
   for(const e of visits){
    assert.equal(e.absent,!participant.rows[e.year])
    assert.equal(e.value,visitValue(participant,e.year,'ADNI_MEM',m.binary))
   }
  })
  if(horizon===9){
   assert.equal(lines[0].visits[9].value,'No visit')
   assert.equal(lines[1].visits[9].absent,false)
  }
 }
})
test('arm selectors retain independent participants and portraits, including identically numbered IDs',()=>{
 const years=[0,1,2,3,4,5,6,7,8,9]
 const render=(a,b)=>armTimelines(g,[g[0][a].id,g[1][b].id],years,'Hippocampus',m.binary)
 const first=render(0,0),changeControl=render(3,0),changeStudy=render(3,9)
 assert.deepEqual(first.map(l=>l.kind),['female','male'])
 assert.deepEqual(changeControl.map(l=>l.kind),['male','male'])
 assert.deepEqual(changeStudy.map(l=>l.kind),['male','female'])
 assert.deepEqual(changeControl[1],first[1])
 assert.deepEqual(changeStudy[0],changeControl[0])
 for(const line of render(1,9)){
  assert.equal(line.visits[9].absent,false)
  assert.equal(line.visits[9].value,profileNumber(line.participant.rows[9].Hippocampus))
 }
})
test('every supplied participant uses the baseline portrait in its own arm at all visits',()=>{
 const years=[0,1,2,3,4,5,6,7,8,9]
 const n=[0,0]
 for(let j=0;j<2000;j++){
  const cohorts=m.pools.map(ps=>[ps[j]])
  const lines=armTimelines(cohorts,cohorts.map(ps=>ps[0].id),years,'AD',m.binary)
  for(const [i,line] of lines.entries()){
   assert.equal(line.kind,m.pools[i][j].base.Gender.toLowerCase())
   assert.equal(line.visits.length,10)
   if(line.kind==='female')n[i]++
  }
 }
 assert.deepEqual(n,[655,703])
})

const {twinStatus}=await import('./src/trajectory.js')
test('Results use only the dementia flag at the displayed visit, independently of the selected measure',()=>{
 const years=Array.from({length:10},(_,i)=>i)
 const totals={positive:0,negative:0,unknown:0}
 for(let j=0;j<m.pools[0].length;j++){
  const cohorts=m.pools.map(ps=>[ps[j]])
  const lines=armTimelines(cohorts,cohorts.map(ps=>ps[0].id),years,'ADNI_MEM',m.binary)
  for(const [i,line] of lines.entries()){
   for(const visit of line.visits){
    const row=cohorts[i][0].rows[visit.year]
    const expected=!row?'unknown':row.AD===1?'positive':'negative'
    assert.equal(visit.twin.state,expected)
    totals[expected]++
   }
  }
 }
 assert.deepEqual(totals,{positive:1572,negative:20876,unknown:17552})
})
test('an isolated positive does not persist and an absent flag is not interpreted as negative',()=>{
 const records=[{AD:0},{AD:1},{AD:0},{AD:null},undefined,{}, {AD:1}]
 assert.deepEqual(records.map(r=>twinStatus(r).state),['negative','positive','negative','unknown','unknown','unknown','positive'])
 const [placebo,statin]=armTimelines(g,[g[0][6].id,g[1][2].id],[0,1,7],'Hippocampus',m.binary)
 assert.equal(placebo.visits[1].twin.state,'positive')
 assert.equal(statin.visits[1].twin.state,'negative')
 assert.equal(statin.visits[2].twin.state,'positive')
})
test('a selected alternative twin controls the display of the visit flag',()=>{
 const p=g[0][0]
 const q={...p,rows:p.rows.map((row,i)=>i===1?{...row,AD:1}:row)}
 const alt={...m,label:'Alternative',pools:[[q],[]]}
 const resolved=compatibleTwin(m,alt,p,5,5,selectedKeys,'baseline')
 const lines=armTimelines([[resolved],g[1]],[p.id,g[1][0].id],[0,1,2],'ADNI_MEM',m.binary)
 assert.deepEqual(lines[0].visits.map(v=>v.twin.state),['negative','positive','negative'])
 assert.equal(p.rows[1].AD,0)
})

const {protocolResults,plannedBalance,analysisRows}=await import('./src/protocol-results.js')
test('every planned field covers every visit in both arms and in exported analyses',()=>{
 const fields=['ADNI_MEM','ADNI_EF2','TAU_data','Hippocampus','AD','WholeBrain']
 const result=protocolResults(g,fields,9,m)
 assert.deepEqual(result.map(r=>r.key),fields)
 const out=analysisRows(result,m,'ADNI_MEM',5,'baseline',cfg.researchNotice)
 assert.equal(out.length,60)
 assert.equal(new Set(out.map(r=>r.endpoint+'-'+r.visit)).size,60)
 assert.deepEqual(out.filter(r=>r.primary_assessment).map(r=>[r.endpoint,r.visit]),[['ADNI_MEM',5]])
 assert.equal(csv(out,Object.keys(out[0])).split(/\r?\n/).length,61)
 const average=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null
 for(const [index,row] of result.entries()){
  assert.equal(row.visits.length,10)
  assert.equal(row.difference[0].values.length,10)
  assert.equal(row.binary,row.key==='AD')
  for(const {year,raw,change,arms} of row.visits){
   const csvRow=out[10*index+year]
   const means=[],deltas=[]
   for(const [arm,pool] of g.entries()){
    const values=pool.map(p=>p.rows[year]?.[row.key]).filter(Number.isFinite)
    const delta=pool.map(p=>p.rows[year]?.[row.key]-p.base[row.key]).filter(Number.isFinite)
    means.push(average(values)*(row.binary?100:1))
    deltas.push(average(delta))
    assert.equal(arms[arm].n,values.length)
    assert.equal(arms[arm].missing,10-values.length)
    assert.equal(row.series[arm].values[year],means[arm])
    assert.equal(csvRow[arm?'treatment_value':'control_value'],means[arm])
   }
   assert.ok(Math.abs(raw.value-(means[1]-means[0]))<1e-9)
   if(row.binary||!year)assert.equal(change,null)
   else assert.ok(Math.abs(change.value-(deltas[1]-deltas[0]))<1e-9)
   assert.equal(csvRow.estimate,(change||raw).value)
   assert.equal(csvRow.raw_difference,raw.value)
   assert.equal(csvRow.lower95,(change||raw).ci?.[0]??null)
   assert.equal(csvRow.upper95,(change||raw).ci?.[1]??null)
  }
 }
})
test('a short trial with one selected endpoint has no extra visits or unselected covariates',()=>{
 for(const h of [1,2,3,5,7,9]){
  const rows=protocolResults(g,['AD'],h,m)
  const out=analysisRows(rows,m,'AD',1,'baseline',cfg.researchNotice)
  assert.equal(out.length,h+1)
  assert.equal(out.at(-1).visit,h)
  assert.ok(out.every(o=>o.endpoint==='AD'&&o.contrast_unit==='percentage points'))
  assert.deepEqual(plannedBalance(g,rows).map(b=>b.key),['AD'])
 }
})
test('mixed missingness preserves the full schedule, partial baseline information and correct denominators',()=>{
 const make=rows=>({rows,base:rows[0]})
 const sets=[[make([{k:null},{k:3}]),make([{k:2},{k:5}])],[make([{k:null},{k:4}])]]
 const report=protocolResults(sets,['k'],2,m)
 const out=analysisRows(report,m,'k',1,'baseline','test')
 assert.deepEqual(plannedBalance(sets,report),[{key:'k',n:[1,0],means:[2,null],smd:null}])
 assert.equal(out[1].raw_difference,0)
 assert.equal(out[1].estimate,null)
 assert.equal(out[1].control_observed,2)
 assert.equal(out[1].control_n,1)
 assert.equal(out[1].treatment_n,0)
 assert.equal(out[2].control_missing,2)
 assert.equal(out[2].treatment_missing,1)
 assert.equal(out[2].raw_difference,null)
 assert.equal(out[2].lower95,null)
})
test('complete-case selections use all available follow-up after the designated assessment',()=>{
 const keys=['Hippocampus','AD']
 const sets=eligiblePools(m.pools,3,keys,'complete').map(ps=>ps.slice(0,40))
 const rows=protocolResults(sets,keys,9,m)
 assert.deepEqual(rows[0].visits[3].arms.map(a=>a.n),[40,40])
 assert.deepEqual(rows[0].visits[9].arms.map(a=>a.n),sets.map(ps=>ps.filter(p=>p.rows[9]).length))
 assert.deepEqual(plannedBalance(sets,rows),balance(sets,keys))
})

const {cohortEffect,examplePortrait,signed}=await import('./src/cohort-effect.js')
test('the opening example highlights full trajectories from the original arms without changing enrolment',()=>{
 assert.equal(defaults(m).outcome,'AD')
 const original=m.pools.map(pool=>pool.map(p=>p.id))
 const selected=m.pools.map(pool=>examplePortrait(pool,9))
 assert.deepEqual(selected.map(p=>displayId(p.id)),['27','31'])
 assert.deepEqual(selected.map(p=>p.rows.map(r=>r.AD).join('')),['0000000011','0000000111'])
 assert.deepEqual(m.pools.map(pool=>pool.map(p=>p.id)),original)
 assert.equal(displayId(examplePortrait(g[0],5).id),'7')
 assert.equal(examplePortrait([g[0][0],selected[0]],7),g[0][0])
 assert.equal(examplePortrait([g[0][0],selected[0]],8),selected[0])
})
test('each cohort graph follows the protocol schedule and independently counted CSV events',()=>{
 const raw=source.map(s=>s.trim().split(/\r?\n/).slice(1).map(line=>line.split(',')).map(c=>[Number(c[2]),Number(c[5])]))
 for(let h=1;h<=9;h++){
  const chart=cohortEffect(protocolResults(m.pools,['AD'],h,m)[0],m)
  assert.equal(chart.points.length,h+1)
  assert.equal(chart.unit,'pp')
  for(const [i,p] of chart.points.entries()){
   const data=raw.map(rows=>rows.filter(r=>r[0]===i).map(r=>r[1]))
   const positives=data.map(values=>values.filter(n=>n===1).length)
   assert.equal(p.year,i)
   assert.deepEqual(p.arms.map(a=>a.text),positives.map((k,j)=>k+' / '+data[j].length))
   assert.ok(Math.abs(p.value-100*(positives[1]/data[1].length-positives[0]/data[0].length))<1e-12)
   assert.ok(p.ci[0]<=p.value&&p.value<=p.ci[1])
   assert.ok(chart.x(i)>0&&chart.x(i)<chart.width)
   assert.ok(p.ci.every(v=>chart.y(v)>=19&&chart.y(v)<=189))
  }
  assert.equal(signed(chart.points[1].value),'-0.50')
  if(h===9)assert.equal(signed(chart.points[9].value),'+6.56')
 }
})
test('unavailable cohort estimates remain gaps and a continuous primary uses its own units',()=>{
 const pools=[[g[0][0]],[g[1][0]]]
 const [binary,other]=protocolResults(pools,['AD','ADNI_MEM'],9,m)
 const last=cohortEffect(binary,m).points.at(-1)
 assert.equal(last.value,null)
 assert.equal(last.ci,null)
 assert.equal(signed(last.value),'—')
 const continuous=cohortEffect(other,m)
 assert.equal(continuous.binary,false)
 assert.equal(continuous.points[0].value,pools[1][0].base.ADNI_MEM-pools[0][0].base.ADNI_MEM)
 assert.equal(continuous.unit,m.units.ADNI_MEM||'source scale')
})
test('offline PDF contains one summary and one page per planned outcome',async()=>{
 const {resultsPDF}=await import('./src/results-pdf.js')
 const {PDFDocument}=await import('./vendor/pdf-lib.min.js')
 const report=protocolResults(g,['AD','ADNI_MEM'],3,m)
 const pdf=await resultsPDF({chart:cohortEffect(report[0],m),report,model:m,mode:'baseline',year:3,participants:g.map(ps=>ps[0]),generators:'CHDT',counts:[10,10]})
 const document=await PDFDocument.load(pdf)
 assert.equal(document.getPageCount(),3)
 assert.ok(document.getPages().every(p=>p.getWidth()===842&&p.getHeight()===595))
})
