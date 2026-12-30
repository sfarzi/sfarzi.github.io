import {Chart,BarController,BarElement,PointElement,LineController,LineElement,CategoryScale,LinearScale,Tooltip,Filler} from 'chart.js'
import {colours,seq,fmt,visitLabel} from './trial.js'
import {h,onMounted,watch,ref,onBeforeUnmount} from 'vue'
Chart.register(BarController,BarElement,PointElement,LineController,LineElement,CategoryScale,LinearScale,Tooltip,Filler)
Chart.defaults.font.family='Inter, sans-serif'
Chart.defaults.color='#53657d'
const intervals=series=>({id:'confidenceIntervals',afterDatasetsDraw(chart){
 const {ctx,scales:{x,y},chartArea}=chart
 ctx.save();ctx.beginPath();ctx.rect(chartArea.left,chartArea.top,chartArea.width,chartArea.height);ctx.clip()
 series.forEach((s,i)=>{ctx.strokeStyle=colours[s.arm??i];ctx.globalAlpha=.65;ctx.lineWidth=1.4
 s.ci?.forEach((ci,j)=>{if(!ci)return;const px=x.getPixelForValue(j)+(series.length>1?(i?5:-5):0),a=y.getPixelForValue(ci[0]),b=y.getPixelForValue(ci[1]);ctx.beginPath();ctx.moveTo(px,a);ctx.lineTo(px,b);ctx.moveTo(px-4,a);ctx.lineTo(px+4,a);ctx.moveTo(px-4,b);ctx.lineTo(px+4,b);ctx.stroke()})})
 ctx.restore()
}})
const activeBand=(year,wide)=>({id:'band',beforeDatasetsDraw(chart){
 const {ctx,scales:{x},chartArea:{top,bottom}}=chart
 const pos=x.getPixelForValue(year)
 ctx.save()
 if(wide){
 const size=x.getPixelForValue(1)-x.getPixelForValue(0)
 ctx.fillStyle='#e8f0ff';ctx.beginPath();ctx.roundRect(pos-size*.46,top-5,size*.92,bottom-top+6,5);ctx.fill()
 }else{
 ctx.beginPath();ctx.setLineDash([5,4]);ctx.strokeStyle='#637996';ctx.moveTo(pos,top);ctx.lineTo(pos,bottom);ctx.stroke()
 }
 ctx.restore()
}})
export const Plot={
 props:['series','year','bar','label','binary','individual','unit'],emits:['pick'],
 setup(p,{emit}){
 const canvas=ref(null)
 let obj
 function draw(){
 if(!canvas.value)return
 obj?.destroy()
 const bar=p.bar,bin=p.binary
 const labels=seq(p.series[0].values.length).map(i=>i?'Y'+i:'Y0')
 const datasets=p.series.map((s,i)=>{
 const col=colours[s.arm??i]
 return {label:s.name,clip:bar?0:7,data:s.values,backgroundColor:col,borderColor:col,barPercentage:.88,categoryPercentage:.72,maxBarThickness:19,borderRadius:4,borderSkipped:'bottom',pointRadius:4,pointStyle:(s.arm??i)===1?'rectRot':'circle',borderDash:(s.arm??i)===1?[6,3]:[],pointBackgroundColor:col,pointBorderWidth:1.5,pointBorderColor:'#fff',pointHoverRadius:6,spanGaps:false,borderWidth:bar?0:2.7,tension:0,stepped:!!(bin&&p.individual)&&'before'}
 })
 obj=new Chart(canvas.value,{type:bar?'bar':'line',data:{labels,datasets},plugins:[activeBand(p.year,bar),intervals(p.series)],options:{
 animation:false,maintainAspectRatio:false,responsive:true,layout:{padding:{top:7,right:5,left:0}},
 interaction:{mode:'index',intersect:false},onHover(e,a,c){c.canvas.style.cursor='pointer'},
 onClick(event,points,c){const {left,right}=c.chartArea;if(event.x>=left&&event.x<=right)emit('pick',c.scales.x.getValueForPixel(event.x))},
 scales:{x:{border:{display:false},grid:{display:false},ticks:{autoSkip:false,padding:8,maxRotation:0,color:ctx=>ctx.index===p.year?'#1257d4':'#566780',font:ctx=>({size:12,weight:ctx.index===p.year?700:450})}},
 y:{title:{display:!!p.unit,text:p.unit},suggestedMin:bar||bin?undefined:Math.min(0,...p.series.flatMap(s=>(s.ci||[]).filter(Boolean).map(c=>c[0])),...p.series.flatMap(s=>s.values.filter(Number.isFinite))),suggestedMax:bar||bin?undefined:Math.max(0,...p.series.flatMap(s=>(s.ci||[]).filter(Boolean).map(c=>c[1])),...p.series.flatMap(s=>s.values.filter(Number.isFinite))),beginAtZero:bar||bin,min:bar||bin?0:undefined,max:bin?(p.individual?1:100):undefined,grace:bar||bin?0:'8%',border:{display:false,dash:[3,3]},grid:{color:'#dce3ee',drawTicks:false},ticks:{padding:8,maxTicksLimit:6,precision:bar||bin?0:undefined,font:{size:12},callback:v=>fmt(v,4)+(bin&&!p.individual?'%':'')}}},
 plugins:{tooltip:{padding:12,cornerRadius:8,backgroundColor:'#14233e',boxPadding:5,callbacks:{
 title:items=>visitLabel(items[0].dataIndex),label:ctx=>{const n=p.series[ctx.datasetIndex].n?.[ctx.dataIndex];return ctx.dataset.label+'  '+fmt(ctx.raw,3)+(bin&&!p.individual?'%':'')+(n!=null?'   n = '+n:'')}
 }}}}})
 }
 onMounted(draw);watch(()=>[p.series,p.year,p.binary,p.individual],draw,{flush:'post'})
 onBeforeUnmount(()=>obj?.destroy())
 return ()=>h('div',{class:'plot'},h('canvas',{ref:canvas,role:'img','aria-label':p.label+' — '+p.series.map(s=>s.name+' '+s.values.map(x=>fmt(x)).join(', ')).join('. ')}))
 }}
