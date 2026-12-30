// Local, vector PDF. No uploads, CDN or external font service.
import {PDFDocument,rgb,StandardFonts} from '../vendor/pdf-lib.min.js'
import {signed} from './cohort-effect.js'
import {profileNumber as num,estimateNumber as formatEstimate} from './profile.js'
import {visitValue} from './trajectory.js'
import {displayId} from './enrolment.js'
import {visitLabel} from './trial.js'
import {paper} from './settings.js'

export async function resultsPDF({chart,report,model,mode,year,participants,generators,counts}){
 const estimate=v=>formatEstimate(Number.isFinite(v)&&Math.abs(v)<.0005?0:v)
 const pdf=await PDFDocument.create()
 const regular=await pdf.embedFont(StandardFonts.Helvetica),bold=await pdf.embedFont(StandardFonts.HelveticaBold)
 const codes=new Set(regular.getCharacterSet())
 const safe=s=>Array.from(String(s).replaceAll('−','-'),c=>codes.has(c.codePointAt(0))?c:'?').join('')
 const ink=rgb(.07,.15,.28),blue=rgb(.08,.32,.73),green=rgb(0,.41,.35),muted=rgb(.3,.38,.48),pale=rgb(.94,.96,.99),grid=rgb(.83,.87,.92),white=rgb(1,1,1)
 const columns=chart.groups
 const horizon=chart.points.length-1
 pdf.setTitle('In Silico Clinical Trial Workbench - Simulation results')
 pdf.setSubject('Model-generated data for non-commercial research only')
 let page,index=0
 const text=(s,x,y,size=10,color=ink,font=regular,align='left',max=780)=>{
  let t=safe(s)
  const width=()=>font.widthOfTextAtSize(t,size)
  if(width()>max)size=Math.max(7,size*max/width())
  if(width()>max){while(t.length&&width()>max-9)t=t.slice(0,-1);t+='…'}
  page.drawText(t,{x:x-(align==='center'?width()/2:align==='right'?width():0),y:595-y,font,size,color})
 }
 const line=(x1,y1,x2,y2,color=grid,thickness=.7)=>page.drawLine({start:{x:x1,y:595-y1},end:{x:x2,y:595-y2},color,thickness})
 const box=(y,h)=>page.drawRectangle({x:32,y:595-y-h,width:778,height:h,color:pale})
 const header=(title,subtitle)=>{
  page=pdf.addPage([842,595]);index++
  text('IN SILICO CLINICAL TRIAL WORKBENCH',32,31,10,blue,bold)
  text('MODEL-GENERATED   /   RESEARCH ONLY',810,31,9,muted,bold,'right')
  text(title,32,63,22,ink,bold)
  text(subtitle,32,83,11,muted)
  line(32,540,810,540)
  text('Non-commercial research only. No clinical decisions. These simulations do not establish a causal treatment effect.',32,557,9,muted)
  text(paper.shortName+' ('+paper.year+'). '+paper.title+'. '+paper.identifier,32,573,8.5,muted,regular,'left',680)
  text(index+' / '+(report.length+1),810,572,10,blue,bold,'right')
 }
 header('Whole cohort · Average treatment effect estimate',chart.title+'   /   '+columns[1]+' minus '+columns[0]+'   /   '+chart.contrast)
 box(98,34)
 text(generators+'   ·   '+(mode==='baseline'?'Baseline eligibility':'Complete-case exploration')+'   ·   '+columns.map((name,i)=>name+'  n = '+counts[i]).join('   ·   ')+'   ·   Follow-up through Year '+horizon+'   ·   Primary assessment at Year '+year,43,119,10,ink,bold,'left',754)
 const step=670/chart.points.length,X=i=>136+(i+.5)*step,Y=v=>155+(chart.y(v)-20)*.86
 for(const tick of chart.ticks){
  const y=Y(tick)
  line(136,y,806,y,tick===0?muted:grid)
  text(tick,125,y+3,9,muted,regular,'right',85)
 }
 box(318,44)
 const rowNames=['Visit','Difference ('+chart.unit+')','95% interval',...columns]
 const rowY=[334,354,379,415,437]
 rowNames.forEach((name,i)=>text(name,40,rowY[i],9.5,i===3?blue:i===4?green:ink,bold,'left',95))
 const points=chart.points
 for(const [i,p] of points.entries()){
  const x=X(i),f=(s,y,size=10,col=ink,font=regular)=>text(s,x,y,size,col,font,'center',step-3)
  if(i>1&&p.value!=null&&points[i-1].value!=null)line(X(i-1),Y(points[i-1].value),x,Y(p.value),blue,1.6)
  if(p.ci){
   line(x,Y(p.ci[0]),x,Y(p.ci[1]),muted)
   for(const v of p.ci)line(x-4,Y(v),x+4,Y(v),muted)
  }
  if(p.value!=null)page.drawCircle({x,y:595-Y(p.value),size:3.7,color:i?blue:white,borderColor:i?white:muted,borderWidth:1})
  f(p.label,rowY[0],9,ink,bold);f(signed(p.value),rowY[1],10,blue,bold)
  f(p.ci?num(p.ci[0])+' to':'—',379,9,muted)
  if(p.ci)f(num(p.ci[1]),391,9,muted)
  p.arms.forEach((a,j)=>f(a.text,rowY[3+j],9))
 }
 line(32,450,810,450)
 text(chart.armNote+'. Baseline is a reference. A dash denotes an unavailable estimate or interval.',32,470,10,ink,bold)
 text('Differences use available observations within preassigned arms. Missing visits, baseline imbalance and model uncertainty limit interpretation.',32,490,10,muted)
 if(report.some(r=>r.key==='AD'))text('The dementia flag is unvalidated. It can reverse between visits and does not measure cumulative incidence.',32,510,10,muted)
 for(const r of report){
  const unit=r.binary?'%':model.units[r.key]||'source scale'
  const contrastUnit=r.binary?'percentage points':unit
  header(model.labels[r.key]+' · '+(r.key===chart.key?'Primary endpoint':'Additional measure'),columns[1]+' minus '+columns[0]+'   /   '+(r.binary?'Risk difference':'Mean difference')+' in '+contrastUnit+'   /   Baseline through Year '+horizon)
  const bounds=r.binary?[32,116,236,356,465,619,619,714,810]:[32,106,218,330,416,558,637,724,810]
  const cell=(v,i,y,font=regular,color=ink)=>!(r.binary&&i===5)&&text(v,(bounds[i]+bounds[i+1])/2,y,9.5,color,font,'center',bounds[i+1]-6)
  box(107,46)
  const fields=['Visit',...columns,'Difference','95% interval',r.binary?'':'Change diff.',...columns]
  const sub=['',...columns.map(()=>r.binary?'% (n)':'Mean (n)'),contrastUnit,'Visit difference',r.binary?'':'from baseline',...participants.map(p=>'ID '+displayId(p.id))]
  fields.forEach((s,i)=>{cell(s,i,125,bold,i===1||i===6?blue:i===2||i===7?green:ink);cell(sub[i],i,141,regular,muted)})
  r.visits.forEach((c,i)=>{
   if(i%2)box(153+28*i,28)
   const values=[visitLabel(c.year),...c.arms.map(a=>num(a.value)+' ('+a.n+')'),estimate(c.raw.value),c.raw.ci?c.raw.ci.map(estimate).join(' to '):'—',c.change?estimate(c.change.value):'—',...participants.map(p=>visitValue(p,i,r.key,model.binary))]
   values.forEach((v,j)=>cell(v,j,171+i*28,j===0||j===3?bold:regular))
  })
  line(32,447,810,447)
  text('Arm summaries use available values. The last two columns show the independently selected participants in each arm.',32,466,10,muted)
  text(r.binary?'Differences and Newcombe–Wilson intervals are in percentage points. Individual values display the model flag.':'Change differences compare within-participant changes using paired visits in each arm. Visit differences use Welch intervals.',32,486,10,muted)
  text('A dash marks an unavailable value. No missing measurements were imputed.',32,506,10,muted)
 }
 return pdf.save()
}
