import {createApp,markRaw} from 'vue'
import PrimeVue from 'primevue/config'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import InputText from 'primevue/inputtext'
import Button from 'primevue/button'
import {render} from './app.html'
import {cohortEffect,examplePortrait,signed} from './cohort-effect.js'
import {render as effectGraphic} from './cohort-effect.html'
import {resultsPDF} from './results-pdf.js'
import {Icon} from './icons.js'
import {Plot} from './plot.js'
import {protocolResults,plannedBalance,analysisRows} from './protocol-results.js'
import {seededSample,checksum,VERSION} from './analysis.js'
import {filteredPools,criteriaMatch,eligiblePools,restore,arms,allVisits,counts,model,seq,fmt,add,valid,rateKey,blankFilter,matches,visitLabel,download,csv} from './trial.js'

import {cfg,conditions,describe,defaults,cite,paper} from './settings.js'
import {distribution,valueLabel} from './distribution.js'
import {planEnrolment,displayId,assignmentKey,generatorSources,generatorAssignment,compatibleTwin,selectedProfileFields,cohortChart,restoreTwins} from './enrolment.js'
import {render as renderEnrolmentSummary} from './enrolment-summary.html'
import {figureKind,profileSides,violinSummary,violinMetrics,profileNumber,estimateNumber,annotatedViolin} from './profile.js'
import {render as renderViolin} from './profile-violin.html'
import {render as renderBody} from './profile-body.html'
import {render as renderFigure} from './participant-figure.html'
import {armTimelines,visitProfile,visitValue} from './trajectory.js'
const ParticipantFigure={
 render:renderFigure,props:['kind','twin'],
 computed:{
  portraitLabel(){
   const sex=this.kind==='male'?'Male':this.kind==='female'?'Female':'Neutral'
   if(this.twin)return sex+' digital twin · '+this.twin.label
   return this.kind==='neutral'?'Neutral participant illustration; gender unspecified':sex+' profile illustration'
  }
 }
}
const CohortEffect={render:effectGraphic,props:['chart'],methods:{fmt,profileNumber,signed}}
const analysisLinks=[
 ['comparison','Treatment comparison','target'],
 ['trends','Longitudinal analysis','line'],
 ['stats','Statistical results','chart'],
 ['balance','Baseline balance','sliders'],
 ['details','Visit details','file']
].sort((a,b)=>a[1].localeCompare(b[1],'en'))
const ProfileViolin={
 render:renderViolin,props:['dist','violin','arm','armName','label','units','total','time'],
 data(){return {plotWidth:600}},
 mounted(){
  if(typeof ResizeObserver==='undefined')return
  this.observer=new ResizeObserver(([entry])=>{this.plotWidth=entry.contentRect.width})
  this.observer.observe(this.$el)
 },
 beforeUnmount(){this.observer?.disconnect()},
 computed:{
  chart(){return this.violin?.n?annotatedViolin(this.violin,this.plotWidth):null},
  accessibleLabel(){
   const v=this.violin
   return [this.label,this.units,this.time?this.armName+' enrolled arm at '+this.time:this.armName+' baseline source pool','n = '+fmt(v.n),
    fmt(v.missing)+' missing',...violinMetrics.map(([k,l])=>l+' '+this.display(v[k])),
    v.value==null?'Participant value unavailable':'Participant '+this.display(v.value)+', percentile '+this.display(v.rank)
   ].filter(Boolean).join(', ')
  }
 },
 methods:{fmt,display:profileNumber}
}
const EnrolmentSummary={render:renderEnrolmentSummary,props:['chosen','fields','titles','labels','units','binary'],data(){return {colours:['#52677e','#2267df','#087d72']}},computed:{charts(){const groups=[this.chosen.flat(),...this.chosen];return Object.fromEntries(this.fields.map(k=>[k,cohortChart(groups,k,this.rateKey(k))]))}},methods:{fmt,rateKey(k){return this.binary.includes(k)}}}
const ProfileBody={
 render:renderBody,components:{ParticipantFigure},props:['participant','fields','field','labels','units','binary','visit','twin'],emits:['pick'],
 computed:{kind(){return figureKind(this.participant.base.Gender)},sides(){return profileSides(this.fields)}},
 methods:{describe,value(k){
  return visitValue(this.participant,this.visit??0,k,this.binary,'—')
 }}
}
import {help,Picker} from './help.js'
import {render as renderDistribution} from './spectrum.html'
const Spectrum={
 render:renderDistribution,props:['dist','titles','arms','field','patient','labels','time','model','collapsible'],
 data(){return {showStats:false,statsRows:[
   ['lo','Minimum','Smallest recorded value in this arm.'],
   ['hi','Maximum','Largest recorded value in this arm.'],
   ['median','Median','50th percentile. For an even sample size, the two central values are averaged.'],
   ['mean','Mean','Arithmetic average of the recorded values. For a binary measure, the mean is the proportion with a value of 1.'],
   ['variance','Variance','Sample variance in squared units. The sum of squared deviations from the mean is divided by n − 1. At least two values are required.']
 ]}},
 methods:{fmt,seq,valueLabel,describe,rateKey(k){return rateKey(k,this.model)},
  printValue(x,key){
   if(x==null)return '—'
   if(x!==0&&(Math.abs(x)<0.001||Math.abs(x)>=1e7))return x.toExponential(3).replace('e+','e')
   if(this.rateKey(this.field)&&['lo','hi','median'].includes(key))return fmt(x,1)
   const digits=key==='variance'||this.rateKey(this.field)?4:['ADNI_MEM','ADNI_EF2'].includes(this.field)?3:2
   if(x!==0&&Math.abs(x)<10**(-digits))return x.toExponential(3)
   return x.toLocaleString('en-GB',{minimumFractionDigits:digits,maximumFractionDigits:digits})
  },
  barHint(i){const d=this.dist;return (d.categorical?'Category ':'Range ')+d.binNames[i]+' · '+d.summary.map((group,j)=>this.titles[j]+' '+fmt(group.freq[i])+' of '+fmt(group.n)+' ('+fmt(group.percentages[i],1)+'%)').join(' · ')}
 }
}
const initSelection=()=>({chosen:[[],[]],filters:arms.map(blankFilter),arm:0,page:0,more:false,sort:'patient_id',ascending:true,profile:null,details:false,twins:{},profileKey:cfg.defaultPatientMeasure})
const initSetup=m=>({...initSelection(),...defaults(m),mode:'baseline',seed:100,sampling:['manual','manual'],expandedVisit:false,analysisPanel:'',done:false,participantIds:['',''],measure:cfg.defaultOutcome,visit:cfg.defaultAssessmentVisit,view:0,pane:'distribution',removal:''})
const freshImport=()=>({title:'',therapy:cfg.activeTreatmentDefault,files:[null,null],control:cfg.control,binary:'',outcomes:'',units:'',version:'',alternative:false})
const item=(value,label,tip)=>({value,label,tip})
const app=createApp({
 render,components:{CohortEffect,Icon,Plot,Spectrum,ParticipantFigure,ProfileViolin,ProfileBody,EnrolmentSummary,Picker,DataTable,Column,InputText,PButton:Button},
 data(){return {...initSetup(),examplePending:false,exampleLoaded:false,pdfBusy:false,welcome:'choose',analysisLinks,navTips:{setup:'Review trial settings.',pool:'Choose participants for both arms.',results:'View individual trajectories and trial analyses.'},generators:[],cfg,paper,cite,conditions,offline:!!document.getElementById('embedded-data'),models:[],idx:0,expand:false,importer:freshImport(),designError:'',importError:'',waiting:false,loadError:'',info:false,nav:'setup',msg:'',resetPrompt:false,filterKey:cfg.defaultRangeFilter,size:cfg.pageSize}},
 computed:{
 m(){return this.models[this.idx]},
 generatorChoices(){return [...new Set([...(cfg.generators||[]),...cfg.models.map(m=>m.name),...this.available])]},
 sources(){return generatorSources(this.models,this.m,this.generators)},
 missingGenerators(){return this.generators.filter(name=>this.sources.get(name)<0)},
 defaultSource(){
  const i=this.models.findIndex(md=>this.generators.includes(md.label))
  return i<0?cfg.defaultModel:i
 },
 treatments(){return [...new Set(this.models.map(m=>m.treatment))]},
 available(){return [...new Set(this.models.map(m=>m.label))]},
 options(){return this.models.map((m,i)=>({m,i})).filter(o=>o.m.label===this.m.label)},
 titles(){return [this.m.control,this.m.treatment]},
 columns(){return Object.fromEntries(['patient_id',...this.profileFields].map(k=>[k,this.m.labels[k]]))},
 modelList(){return [...this.available.map(n=>item(n,n,this.models.find(m=>m.label===n)?.description||'View this imported pair of generated cohorts. This resets the patient selection.')),item(' ','＋ Import model','Load a pair of CSV files from another generative model.')]},
 treatmentList(){return [...this.options.map(o=>item(o.i,o.m.treatment,'Compare simulated '+o.m.treatment+' trajectories with '+o.m.control+'.')),item(' ','＋ Import treatment','Add a second pair of CSV files for this model and a new treatment.')]},
 assessList(){return cfg.visitYears.filter(y=>y<=this.m.max).map(y=>item(y,visitLabel(y),'Assess measurements at month '+y*cfg.monthsPerVisit+'. Extends follow-up if needed.'))},
 markersList(){return this.m.measures.filter(k=>k!==this.outcome)},
 included(){return [this.outcome,...this.markers]},
 baseEligible(){return eligiblePools(this.m.pools,this.year,this.included,this.mode)},
 eligible(){return filteredPools(this.baseEligible,this.filters)},
 distribution(){return distribution(this.eligible,this.focusKey,null,0,this.m)},
 visitDistribution(){return this.done?distribution(this.analysisChosen,this.measure,null,this.visit,this.m):null},
 endpointText(){
  if(this.outcome==='AD')return 'Proportion of participants in each arm with modelled dementia (AD = 1) at this visit.'
  return (this.rateKey(this.outcome)?'Proportion with a value of 1 for ':'Mean ')+this.primaryName.toLowerCase()+' in each arm at this visit.'
 },
 remaining(){return this.targets.map((target,i)=>target-this.chosen[i].length)},
 nextStep(){
  if(!this.twinValid)return 'Check the digital twin for '+this.titles[this.unresolved.arm]+' participant '+displayId(this.unresolved.id)+'.'
  if(this.ready)return 'Both arms have reached the planned sample size.'
  return this.remaining.map((n,i)=>n>0?'Enrol '+n+' more in the '+this.titles[i]+' arm.':'').filter(Boolean).join(' ')||'Check the trial protocol and eligibility criteria.'
 },
 patientDist(){return this.profile&&this.profileKey?distribution([this.m.pools[this.profile.arm]],this.profileKey,this.profile,0,this.m):null},
 profileFields(){return selectedProfileFields(this.markers,this.m.fields)},
 analysisChosen(){return this.chosen.map(ps=>ps.map(p=>this.twinTrajectory(p)).filter(Boolean))},
 unresolved(){return this.selected.find(p=>!this.twinTrajectory(p))},
 twinValid(){return !this.unresolved},
 twinNames(){return [...new Set(this.selected.map(p=>this.assignment(p).name))].join(' + ')||this.generators.join(' + ')},
 profileViolin(){return this.profile&&this.profileKey&&!this.patientDist?.categorical?violinSummary(this.m.pools[this.profile.arm],this.profileKey,this.profile):null},
 patientFields(){return this.m.fields},
 visitFields(){return this.patientFields.filter(k=>!['patient_id','arm'].includes(k))},
 exportFields(){return ['patient_id','arm',...this.visitFields]},
 genderList(){return [item('','All genders','Remove the gender restriction.'),...this.genders.map(g=>item(g,g,'Show records with baseline gender '+g+'.'))]},
 raceList(){return [item('','All races','Remove the race restriction.'),...this.races.map(g=>item(g,g,'Show records with baseline race category '+g+'.'))]},
 missingConditions(){return conditions.filter(k=>!this.m.fields.includes(k))},
 outcomes(){return this.m.outcomes},
 ranges(){return this.m.measures.filter(k=>k!=='subject_age')},
 races(){return [...new Set(this.m.pools[this.arm].map(p=>p.base.Race).filter(Boolean))].sort()},
 genders(){return [...new Set(this.m.pools[this.arm].map(p=>p.base.Gender).filter(Boolean))].sort()},
 cover(){return arms.map(i=>({name:this.titles[i],values:this.m.coverage[i]}))},
 selected(){return this.chosen.flat()},f(){return this.filters[this.arm]},
 list(){
  if(!this.m)return [];const s=this.sort
  const items=this.eligible[this.arm].filter(p=>matches(p,this.f,this.chosen[this.arm]))
  items.sort((a,b)=>{
   const x=a.base[s],y=b.base[s]
   if(x==null||y==null)return x==null?(y==null?0:1):-1
   return (this.ascending?1:-1)*(typeof x==='number'?x-y:x.localeCompare(y,'en',{numeric:true}))
  })
  return items
 },
 paged(){return this.list.slice(this.page*this.size,(this.page+1)*this.size)},
 availableSlots(){return this.targets[this.arm]-this.chosen[this.arm].length},
 pages(){return Math.ceil(this.list.length/this.size)},
 ready(){return !!this.m&&valid(this.m,this.chosen,this.targets,this.horizon,this.year,this.outcome,this.markers,this.mode,this.filters)&&this.twinValid},
 availability(){return this.analysisChosen.map(ps=>counts(ps,this.horizon))},
 rows(){return allVisits(this.analysisChosen.flat(),this.horizon)},
 years(){return seq(this.horizon+1)},
 timelines(){return this.done?armTimelines(this.analysisChosen,this.participantIds,this.years,this.measure,this.m.binary):[]},
 current(){return this.timelines[this.view]?.participant},
 history(){return this.current?.rows[this.visit]},
 currentName(){return this.titles[this.view]+' · Participant '+displayId(this.current.id)},
 trajectoryFields(){return selectedProfileFields(this.included,this.m.fields)},
 visitStats(){return this.done&&this.expandedVisit?visitProfile(this.analysisChosen,this.current,this.visit,this.measure,this.m):null},
 report(){return this.done?protocolResults(this.analysisChosen,this.included,this.horizon,this.m):[]},
 cohortChart(){return this.done?cohortEffect(this.report[0],this.m):null},
 selectedResult(){return this.report.find(row=>row.key===this.measure)},
 selectedVisit(){return this.selectedResult.visits[this.visit]},
 balanceRows(){return plannedBalance(this.analysisChosen,this.report)},
 auditRows(){return this.m.audit.filter(a=>a.arms.some(x=>x.reversions||x.jumps.length))},
 individual(){return this.timelines.map(({participant:p},i)=>({name:this.titles[i]+' · Participant '+displayId(p.id),values:this.years.map(y=>p.rows[y]?.[this.measure]??null),arm:i}))},
 primaryName(){return this.m.labels[this.outcome]},
 armName(){return this.titles[this.arm]},
 cases(){return this.m.pools.flat().length},
 combined(){return this.chosen[0].length+this.chosen[1].length},
 currentFilters(){return Object.entries(this.f.ranges).filter(([k,[lo,hi]])=>lo!==''||hi!=='')},
 },
 watch:{
  filters:{deep:true,handler(){this.page=0;this.profile=null}},
  'f.only'(){this.page=0},
  page(){this.profile=null},
  list(){if(this.page>=this.pages)this.page=Math.max(0,this.pages-1)}
 },
 async mounted(){
   try{
    const embedded=this.offline?JSON.parse(document.getElementById('embedded-data').textContent):{}
    const defs=await Promise.all(cfg.models.map(async source=>{
     const txt=await Promise.all(source.files.map(async path=>{
      if(Object.hasOwn(embedded,path))return embedded[path]
      const r=await fetch(path)
      if(!r.ok)throw Error('Could not open '+path)
      return r.text()
     }))
     const md=model(txt,source.name,source.treatment,source.files,source)
     md.checksums=await Promise.all(txt.map(checksum));md.version=source.version||source.run||'Not supplied'
     md.description=source.description
     return markRaw(md)
    }))
    this.models=defs;this.switchTo(cfg.defaultModel)
    cfg.armColours.forEach((colour,i)=>document.documentElement.style.setProperty('--arm'+i,colour))
    help()
   }catch(e){this.loadError=e.message}
   
   
 },
 unmounted(){window.removeEventListener('scroll',this.onScroll)},
 methods:{
  fmt,visitLabel,seq,displayId,visitValue,estimateNumber,profileNumber,rateKey(k){return rateKey(k,this.m)},describe,valueLabel,
  armNumber(v,binary){return v==null?'—':binary?profileNumber(v)+'%':profileNumber(v)},
  cellDescription(name,row,c){
   const heading=[this.m.labels[row.key],visitLabel(c.year)]
   if(name==='comparison'){
    heading.push('difference '+estimateNumber(c.raw.value)+(row.binary?' percentage points':''))
    if(c.change)heading.push('difference in change '+estimateNumber(c.change.value))
   }else c.arms.forEach((a,i)=>heading.push(this.titles[i]+' '+this.armNumber(a.value,row.binary)+', n '+a.n))
   return heading.join(', ')
  },
  inspectResult(name,k,y){
   this.measure=k;this.visit=y
   this.$nextTick(()=>document.getElementById('focus-'+name)?.focus())
  },
  ciText(ci){return ci?estimateNumber(ci[0])+' to '+estimateNumber(ci[1]):'Unavailable'},
  unit(k){return this.m.units[k]||(this.rateKey(k)?'% coded 1':'source scale (unit unspecified)')},
  welcomeExample(){
   this.examplePending=true
   this.welcomeStep('notice')
  },
  welcomeStep(step){
   if(step==='choose')this.examplePending=false
   if(step==='notice'&&!this.examplePending&&!this.generators.length)return
   this.welcome=step
   this.$nextTick(()=>{window.scrollTo({top:0});this.$refs.welcomeHeading?.focus({preventScroll:true})})
  },
  beginTrial(){
   if(this.examplePending){
    this.examplePending=false
    this.generators=[this.models[cfg.defaultModel].label]
    this.switchTo(cfg.defaultModel)
    this.horizon=this.m.max
    this.year=cfg.visitYears.filter(y=>y<=this.horizon).at(-1)
    this.chosen=this.eligible.map(pool=>pool.slice(0,cfg.maxPerArm))
    this.targets=this.chosen.map(pool=>pool.length)
    this.sampling=['all eligible','all eligible']
    this.exampleLoaded=true
    this.welcome=''
    this.run()
    return
   }
   if(!this.generators.length||!this.m)return
   this.generators=this.generatorChoices.filter(name=>this.generators.includes(name))
   this.switchTo(this.defaultSource)
   this.welcome=''
   this.go('setup')
  },
  guard(){return !this.done||window.confirm('Changing the trial clears the current results. Continue?')},
  setMode(mode){if(mode===this.mode||!this.guard())return;this.mode=mode;this.refreshEligibility()},
  allEligible(i){this.target(i,this.eligible[i].length)},
  applyCriteria(){if(!this.guard())return;this.refreshEligibility()},
  fieldOptions(keys){return keys.map(k=>item(k,this.m.labels[k]||k,describe(k)))},
  reviewFields(i){return this.chosen[i].map(p=>p.id).join(', ')},
  async copyReference(){
   try{await navigator.clipboard.writeText(cite);this.notify('Citation copied.')}
   catch{download('ClinicalTrialWorkbench_reference.txt',cite,'text/plain');this.notify('Saved the citation as a text file.')}
  },
  setYear(y){
    if(y===this.year||!this.guard())return;this.year=y;this.horizon=Math.max(this.horizon,y);this.refreshEligibility()
  },
  changeOutcome(k){
    if(!this.guard())return;this.markers=this.markers.filter(field=>field!==k)
    this.outcome=k;this.focusKey=k;this.pane='distribution';this.refreshEligibility()
  },
  toggleMeasure(k){
    if(!this.markersList.includes(k)||!this.guard())return
    if(this.markers.includes(k)){
     this.markers=this.markers.filter(field=>field!==k)
     if(k===this.focusKey)this.focusKey=this.markers.at(-1)||this.outcome
    }else{
     this.markers=[...this.markers,k]
     this.focusKey=k
    }
    this.pane='distribution';this.refreshEligibility()
  },
  clearMeasures(){
    if(!this.guard())return;this.markers=[];this.focusKey=this.outcome;this.pane='distribution';this.refreshEligibility()
  },
  refreshEligibility(){
    const before=this.combined
    this.chosen=this.chosen.map((ps,i)=>ps.filter(p=>this.eligible[i].includes(p)))
    const retained=new Set(this.chosen.flat().map(assignmentKey));for(const k of Object.keys(this.twins))if(!retained.has(k))delete this.twins[k]
    if(this.profile&&!this.eligible[this.arm].includes(this.profile))this.profile=null
    this.page=0;this.invalidate()
    if(!this.profileFields.includes(this.profileKey))this.profileKey=this.profileFields[0]||''
    const n=before-this.combined
    this.removal=n?n+' enrolled '+(n===1?'participant was':'participants were')+' removed because eligibility criteria changed.':''
    if(n)this.notify(this.removal)
  },
  openProfile(p){
    this.profile=p;this.profileKey=this.profileFields.includes(this.profileKey)?this.profileKey:this.profileFields.includes(cfg.defaultPatientMeasure)?cfg.defaultPatientMeasure:this.profileFields[0]||''
    this.go('baseline')
    this.$nextTick(()=>document.getElementById('profile-twin')?.focus({preventScroll:true}))
  },
  handleRow(event){if(!event.originalEvent.target.closest('button,input,select'))this.openProfile(event.data)},
  closeProfile(){
   const id=this.profile?.id
   this.profile=null
   this.$nextTick(()=>{
    const button=[...document.querySelectorAll('.participantList .id')].find(b=>b.dataset.participant===id)
    ;(button||document.getElementById('pool-heading'))?.focus()
   })
  },
  assignment(p){return generatorAssignment(p,this.twins,this.sources,this.m)},
  twinIndex(p){return this.assignment(p).index},
  twinTrajectory(p,i=this.twinIndex(p)){return compatibleTwin(this.m,this.models[i],p,this.horizon,this.year,this.included,this.mode)},
  chooseTwin(p,name){
   if(!this.sources.has(name)||!this.guard())return
   this.twins[assignmentKey(p)]=name
   this.invalidate()
  },
  reviewTwin(){
   const p=this.unresolved
   if(!p)return
   this.selectArm(p.arm)
   this.$nextTick(()=>this.openProfile(p))
  },
  importGenerator(name){
   this.startImport('model')
   Object.assign(this.importer,{title:name,therapy:this.m.treatment,control:this.m.control,
    alternative:this.generators.includes(this.m.label)||!!this.combined||!!this.profile})
  },
  activateSource(i){
   if(i===this.idx||!this.guard())return
   const name=this.models[i].label
   if(!this.generators.includes(name))this.generators.push(name)
   this.switchTo(i)
  },
  pickSource(field,v){if(!this.guard())return;if(v===' ')this.startImport(field);else if(field==='model')this.selectModel(v);else this.switchTo(v)},
  go(id){
   const stage=['data','setup'].includes(id)?'setup':['pool','review','baseline'].includes(id)?'pool':'results'
   if(this.done&&this.nav==='results'&&stage!=='results'){if(!this.guard())return;this.invalidate()}
   this.nav=stage
   this.$nextTick(()=>{if(id==='setup'||(!this.expand&&['results','pool'].includes(id)))window.scrollTo({top:0});else document.getElementById(id)?.scrollIntoView({block:'start'});const el=document.getElementById(id==='setup'?'protocol-heading':id==='pool'?'pool-heading':id==='results'?'results-heading':'');el?.focus({preventScroll:true})})
  },
  notify(msg){this.msg=msg;clearTimeout(this.timer);this.timer=setTimeout(()=>this.msg='',3600)},
  invalidate(){this.done=false;this.resetPrompt=false},
  reset(){this.switchTo(cfg.defaultModel);this.info=false;this.expand=false;this.welcomeStep('choose')},
  selectModel(title){this.switchTo(this.models.findIndex(m=>m.label===title&&m.treatment===this.m.treatment)===-1?this.models.findIndex(m=>m.label===title):this.models.findIndex(m=>m.label===title&&m.treatment===this.m.treatment))},
  switchTo(i){
    this.idx=Number(i);this.exampleLoaded=false;Object.assign(this,initSetup(this.m));this.nav='setup'
    this.filterKey=this.m.measures.includes(cfg.defaultRangeFilter)?cfg.defaultRangeFilter:this.m.measures[0]
    this.resetPrompt=false
  },
  setHorizon(h){
    if(!Number.isInteger(h)||h<cfg.visitYears[0]||h>this.m.max||h===this.horizon)return
    if(!this.guard())return;this.horizon=h
    if(this.year>h){this.year=cfg.visitYears.filter(y=>y<=h).at(-1);this.refreshEligibility()}
    else this.invalidate()
  },
  example(){
    if(!this.guard())return
    const {year,horizon,outcome,markers,mode,focusKey}=this
    this.switchTo(this.idx);this.expand=false
    Object.assign(this,{year,horizon,outcome,markers,mode,focusKey})
    this.profileKey=this.profileFields[0]||''
    this.chosen=this.eligible.map((p,i)=>p.slice(0,this.targets[i]))
    this.exampleLoaded=true
    this.sampling=['first eligible','first eligible'];this.details=false;this.go('pool')
    this.notify(this.ready?'Example loaded. Both arms are ready for simulation.':'Example loaded. '+this.nextStep)
  },
  async importFiles(){
    this.importError=''
    const {title,therapy,files,control,binary,outcomes,units,version}=this.importer
    if(!title.trim()||!therapy.trim()||files.some(f=>!f)){this.importError='Enter both names and choose both files.';return}
    if(therapy.trim().toLowerCase()===control.trim().toLowerCase()){this.importError='Choose an active treatment different from '+cfg.control+'.';return}
    if(this.models.some(m=>m.label.toLowerCase()===title.trim().toLowerCase()&&m.treatment.toLowerCase()===therapy.trim().toLowerCase())){this.importError='That combination is already loaded. Use a different model or run name.';return}
    this.waiting=true
    try{
      const txt=await Promise.all(files.map(f=>f.text()))
      const split=s=>s.split(',').map(k=>k.trim()).filter(Boolean)
      const schema={control:control.trim()||cfg.control,binaryFields:split(binary)}
      if(outcomes.trim())schema.outcomes=split(outcomes)
      if(units.trim()){schema.units=JSON.parse(units);if(!schema.units||typeof schema.units!=='object'||Array.isArray(schema.units)||Object.values(schema.units).some(v=>typeof v!=='string'))throw Error('Units must be a JSON object of column names and strings.')}
      const name=this.generatorChoices.find(n=>n.toLowerCase()===title.trim().toLowerCase())||title.trim()
      const md=markRaw(model(txt,name,therapy.trim(),files.map(f=>f.name),schema))
      md.checksums=await Promise.all(txt.map(checksum));md.version=version.trim()||'Not supplied'
      if(!this.guard())return
      const alternative=this.importer.alternative
      this.models.push(md)
      if(!this.generators.includes(name)&&(!alternative||!cfg.generators?.includes(name)))this.generators.push(name)
      this.expand=false;this.importer=freshImport()
      if(alternative){
       this.notify(this.generators.includes(name)?name+' loaded. Check compatibility in enrolment.':name+' loaded. Start a new trial to include it in your selection.')
       this.go(this.nav==='pool'&&this.profile?'baseline':this.nav)
      }else{
       this.switchTo(this.models.length-1)
       this.notify('Model loaded for this session. Choose patients from the new pools.')
       this.go('setup')
      }
    }catch(e){this.importError=e.message}
    finally{this.waiting=false}
  },
  sourceToggle(force=false){this.expand=force===true||!this.expand;if(this.expand)this.$nextTick(()=>document.getElementById('data')?.scrollIntoView({block:'start'}))},
  startImport(field){
    this.importer=freshImport()
    this.importError=''
    if(field==='treatment'){this.importer.title=this.m.label;this.importer.therapy=''}

    this.sourceToggle(true)
    this.$nextTick(()=>this.$refs[field].focus({preventScroll:true}))
  },
  async openDesign(event){
    this.designError=''
    const file=event.target.files[0];if(!file)return
    event.target.value=''
    try{
      const design=JSON.parse(await file.text()),settings=restore(this.models,design)
      const indices=restoreTwins(this.models,this.models[settings.idx],settings.chosen,design,settings.horizon,settings.year,[settings.outcome,...settings.markers],settings.mode)
      if(!this.guard())return
      this.switchTo(settings.idx)
      const twins=Object.fromEntries(Object.entries(indices).map(([k,i])=>[k,this.models[i].label]))
      const saved=Array.isArray(design.generators)?design.generators.filter(name=>this.generatorChoices.includes(name)):[]
      const generators=[...new Set([...saved,...Object.values(twins)])]
      if(!generators.length||Object.keys(twins).length!==settings.chosen.flat().length){
       if(!generators.includes(this.m.label))generators.push(this.m.label)
      }
      Object.assign(this,settings,{twins,generators,expand:false,details:false})
      this.go('review')
      this.notify('Trial protocol loaded. Both arms are ready for simulation.')
    }catch(e){this.designError=e instanceof SyntaxError?'Select a valid trial protocol in JSON format.':e.message}
  },
  selectArm(i){this.arm=i;this.page=0;this.profile=null;this.sort='patient_id';this.ascending=true},
  target(i,n){
   if(!Number.isInteger(n)||!this.guard())return;const v=Math.min(cfg.maxPerArm,this.eligible[i].length,Math.max(1,n));if(v<1)return
   if(v<this.chosen[i].length){this.notify('Remove an enrolled patient before reducing the sample size.');return}
   this.targets[i]=v;this.invalidate()
  },
  clearFilter(){if(!this.guard())return;this.filters[this.arm]=blankFilter();this.page=0;this.invalidate()},
  setRange(k,index,v){
   const vals=this.f.ranges[k]||['','']
   vals[index]=v;this.f.ranges[k]=vals
  },
  order(k){this.ascending=this.sort!==k||!this.ascending;this.sort=k;this.page=0},
  toggle(p){const a=this.chosen[p.arm];if(!this.guard())return;if(a.includes(p)){a.splice(a.indexOf(p),1);delete this.twins[assignmentKey(p)];}else if(this.eligible[p.arm].includes(p))add(p,this.chosen,this.targets);this.sampling[p.arm]='manual/mixed';this.invalidate()},
  fillBoth(){
   if(!this.guard())return
   const plan=planEnrolment(this.eligible,this.chosen,this.targets,this.seed)
   if(!plan.additions){
    this.notify(plan.reason==='criteria'?'Apply the '+this.titles[plan.blocked]+' criteria to existing enrolment first.':'Reduce the '+this.titles[plan.blocked]+' target or revise the criteria.')
    return
   }
   for(const [i,added] of plan.additions.entries()){
    if(!added.length)continue
    this.sampling[i]=this.chosen[i].length?'mixed':'seeded random'
    this.chosen[i]=this.chosen[i].concat(added)
   }
   this.invalidate()
   this.$nextTick(()=>document.getElementById('start-trial')?.focus({preventScroll:true}))
  },
  fill(random){
   if(!this.guard())return
   const candidates=this.list.filter(p=>!this.chosen[this.arm].includes(p))
   const n=Math.min(this.availableSlots,candidates.length)
   const picked=random?seededSample(candidates,n,this.seed,this.arm):candidates.slice(0,n)
   this.sampling[this.arm]=this.chosen[this.arm].length?'mixed':random?'seeded random':'ordered'
   for(const p of picked)add(p,this.chosen,this.targets)
   this.invalidate()
   this.notify(n?n+' added to '+this.armName+'.':'No unselected matches. Try a wider filter.')
  },
  clearArm(i){if(!this.guard())return;for(const p of this.chosen[i])delete this.twins[assignmentKey(p)];this.chosen[i]=[];this.sampling[i]='manual';this.invalidate();this.filters[i].only=false},
  run(){
    if(!this.ready||!this.guard())return
    this.measure=this.outcome;this.visit=this.horizon;this.view=0;this.participantIds=this.analysisChosen.map(pool=>
     (this.exampleLoaded&&this.outcome==='AD'?examplePortrait(pool,this.horizon):pool[0]).id)
    this.expandedVisit=false;this.analysisPanel='';this.done=true;this.go('results')
  },
  choosePerson(i,id){this.view=i;this.participantIds[i]=id},
  inspectVisit(i,y){
   if(this.expandedVisit&&i===this.view&&y===this.visit){this.closeVisit();return}
   this.view=i;this.visit=y;this.expandedVisit=true
   this.$nextTick(()=>{
    const panel=this.$refs.visitPanel
    if(!panel)return
    panel.focus({preventScroll:true})
    const {bottom,height}=panel.getBoundingClientRect()
    if(bottom>window.innerHeight)panel.scrollIntoView({block:height+130>window.innerHeight?'start':'end'})
   })
  },
  pickVisitField(key){
   this.measure=key
   this.$nextTick(()=>{
    const plot=this.$refs.visitPanel?.querySelector('.profileDistribution')
    if(plot&&plot.getBoundingClientRect().bottom>window.innerHeight)plot.scrollIntoView({block:'nearest'})
   })
  },
  closeVisit(){
   this.expandedVisit=false
   this.$nextTick(()=>document.getElementById('visit-'+this.view+'-'+this.visit)?.focus())
  },
  closeAnalysis(name){this.analysisPanel='';this.$nextTick(()=>document.getElementById('show-'+name)?.focus())},
  toggleAnalysis(name){
   this.analysisPanel=this.analysisPanel===name?'':name
   this.$nextTick(()=>{
    if(this.analysisPanel)document.getElementById('analysis-'+name)?.scrollIntoView({block:'start'})
   })
  },
  async exportPDF(){
   if(!this.done||this.pdfBusy)return
   this.pdfBusy=true
   try{
    const bytes=await resultsPDF({chart:this.cohortChart,report:this.report,model:this.m,mode:this.mode,
     year:this.year,participants:this.timelines.map(t=>t.participant),generators:this.twinNames,counts:this.chosen.map(pool=>pool.length)})
    download('ClinicalTrialWorkbench_results.pdf',bytes,'application/pdf')
   }catch(error){
    this.notify('Unable to save the results PDF. '+error.message)
   }finally{this.pdfBusy=false}
  },
  exportResults(){
    const rows=this.chosen.flat().flatMap(p=>this.twinTrajectory(p).rows.slice(0,this.horizon+1).filter(Boolean).map(r=>({...r,human_digital_twin:this.models[this.twinIndex(p)].label,human_digital_twin_version:this.models[this.twinIndex(p)].version,trial_outcome:this.primaryName,assessment_year:this.year,research_use:cfg.researchNotice,required_citation:cite})))
    download('ClinicalTrialWorkbench_visits.csv',csv(rows,[...this.exportFields,'human_digital_twin','human_digital_twin_version','trial_outcome','assessment_year','research_use','required_citation']))
  },
  exportAnalysis(){
   const out=analysisRows(this.report,this.m,this.outcome,this.year,this.mode,cfg.researchNotice)
   download('ClinicalTrialWorkbench_analysis.csv',csv(out,Object.keys(out[0])))
  },
  saveSetup(){
   download('ClinicalTrialWorkbench_design.json',JSON.stringify({version:VERSION,mode:this.mode,seed:this.seed,sampling:this.sampling,filters:this.filters.map(f=>({...f,q:'',only:false})),checksums:this.m.checksums,modelVersion:this.m.version,schema:this.m.schema,estimand:'Descriptive available-case treatment minus control; continuous difference in within-participant changes, binary visit risk difference',analysisPlan:'Welch t intervals (conservative tabulated df); Newcombe-Wilson for binary difference; no imputation, no model uncertainty, no causal interpretation',researchUse:cfg.researchNotice,requiredCitation:cite,markers:this.markers,generators:this.generators,twins:this.chosen.flat().map(p=>{const md=this.models[this.twinIndex(p)];return {id:p.id,arm:p.arm,model:md.label,version:md.version,checksums:md.checksums}}),model:this.m.label,sources:this.m.filenames,control:this.m.control,treatment:this.m.treatment,measure:this.outcome,outcome:this.primaryName,assessmentYear:this.year,horizon:this.horizon,arms:this.titles.map((name,i)=>({name,ids:this.chosen[i].map(p=>p.id)}))},null,2),'application/json')
  }
 }
})
app.use(PrimeVue,{unstyled:true})
app.mount('#app')
