import {h,ref,nextTick,onMounted,onBeforeUnmount,Teleport} from 'vue'
import {Icon} from './icons.js'
import {cfg} from './settings.js'
const hints={
 'Intervention':'The active intervention for this model. The control arm stays on '+cfg.control+'.',
 'Primary endpoint':'The measure compared between the two groups at the assessment visit. A change updates eligibility.',
 'Assessment visit':'Choose the primary assessment year. A later assessment extends follow-up automatically.',
 'Additional measures':'Select one or more covariates or biomarkers. Each selection updates eligibility and the baseline distribution. Press Escape or click outside to close.',
 'Filter by gender':'Limit the table to a gender category at visit 0.',
 'Filter by race':'Limit the table to a race category at visit 0.',
 'Filter measure':'Choose the baseline measurement for a numeric range. Existing ranges stay in effect.',
}
let clearTip=()=>{}
export function help(){
 const tip=document.createElement('div')
 tip.className='tip';tip.id='help-text';tip.setAttribute('role','tooltip');tip.hidden=true
 document.body.append(tip)
 let owner,timer,previous
 clearTip=()=>{
  clearTimeout(timer);tip.hidden=true
  if(owner){
   if(previous)owner.setAttribute('aria-describedby',previous)
   else owner.removeAttribute('aria-describedby')
  }
  owner=null
 }
 function show(event){
  if(event.pointerType&&event.pointerType!=='mouse')return
  const el=event.target.closest?.('[data-tip]')
  if(el===owner)return
  clearTip()
  if(!el||el.closest('.trialWelcome,[aria-hidden="true"]'))return
  if(event.type==='focusin'&&(!el.matches(':focus-visible')||matchMedia('(hover: none)').matches))return
  const msg=el.dataset.tip
  if(!msg||el.getAttribute('aria-expanded')==='true'&&el.getAttribute('role')==='combobox')return
  owner=el;previous=el.getAttribute('aria-describedby')
  timer=setTimeout(()=>{
   if(!el.isConnected||el!==owner)return
   tip.textContent=msg;tip.hidden=false
   el.setAttribute('aria-describedby',tip.id)
   const rect=el.getBoundingClientRect(),w=tip.offsetWidth,height=tip.offsetHeight
   let x=rect.left+(rect.width-w)/2,y=rect.top-height-9
   if(y<8)y=rect.bottom+9
   if(el.getAttribute('role')==='option'){
    if(innerWidth-rect.right>w+18){x=rect.right+10;y=rect.top}
    else if(rect.left>w+18){x=rect.left-w-10;y=rect.top}
   }
   tip.style.left=Math.min(innerWidth-w-10,Math.max(10,x))+'px'
   tip.style.top=Math.min(innerHeight-height-10,Math.max(10,y))+'px'
  },event.type==='focusin'?300:520)
 }
 document.addEventListener('pointermove',show,true)
 document.addEventListener('focusin',show,true)
 document.addEventListener('pointerout',e=>{if(owner&&(!(e.relatedTarget instanceof Node)||!owner.contains(e.relatedTarget)))clearTip()},true)
 for(const type of ['pointerdown','focusout','keydown','scroll'])document.addEventListener(type,clearTip,true)
 window.addEventListener('resize',clearTip)
}
let ordinal=0
// A real listbox lets the individual items expose explanations, including on keyboard focus.
export const Picker={
 props:['modelValue','options','label','info','icon','multiple'],emits:['update:modelValue','toggle'],
 setup(p,{emit}){
  const id='choices-'+ ++ordinal,trigger=ref(null),menu=ref(null),expanded=ref(false),pos=ref(0),style=ref({})
  const choices=()=>p.options.map(item=>typeof item==='object'?item:{value:item,label:item,tip:'Filter by '+item+' at baseline.'})
  const selected=item=>p.multiple?p.modelValue.includes(item.value):p.modelValue===item.value
  function position(){
   const r=trigger.value.getBoundingClientRect()
   const w=Math.min(Math.max(r.width,205),innerWidth-20)
   const above=innerHeight-r.bottom<235&&r.top>innerHeight-r.bottom
   const size=Math.min(322,Math.max(80,above?r.top-18:innerHeight-r.bottom-18))
   style.value={width:w+'px',left:Math.max(10,Math.min(r.left,innerWidth-w-10))+'px',maxHeight:size+'px',[above?'bottom':'top']:(above?innerHeight-r.top+5:r.bottom+5)+'px'}
  }
  function focus(i){pos.value=i;nextTick(()=>{const node=menu.value?.children[i];if(node){node.focus({preventScroll:true});node.scrollIntoView({block:'nearest'})}})}
  function close(back=false){if(!expanded.value)return;expanded.value=false;clearTip();if(back)trigger.value.focus({preventScroll:true})}
  function open(){
   if(expanded.value)return close()
   if(!choices().length)return
   clearTip();position();expanded.value=true
   focus(Math.max(0,choices().findIndex(selected)))
  }
  function pick(item){
   if(!item)return
   if(p.multiple){clearTip();emit('toggle',item.value);return}
   close(true);if(item.value!==p.modelValue)emit('update:modelValue',item.value)
  }
  function key(e){
   const arr=choices(),n=arr.length
   if(e.key==='Escape'||e.key==='Tab'){close(true);return}
   if(e.key==='Enter'||e.key===' '){e.preventDefault();pick(arr[pos.value]);return}
   let j=pos.value
   if(e.key==='ArrowDown')j=(j+1)%n
   else if(e.key==='ArrowUp')j=(j+n-1)%n
   else if(e.key==='Home')j=0
   else if(e.key==='End')j=n-1
   else if(e.key.length===1){
    for(let a=1;a<=n;a++)if(String(arr[(j+a)%n].label).toLowerCase().startsWith(e.key.toLowerCase())){j=(j+a)%n;break}
   }else return
   e.preventDefault();focus(j)
  }
  function outside(e){if(!menu.value?.contains(e.target)&&!trigger.value?.contains(e.target))close()}
  function move(e){if(expanded.value&&!menu.value?.contains(e.target))position()}
  onMounted(()=>{document.addEventListener('pointerdown',outside,true);window.addEventListener('scroll',move,true);window.addEventListener('resize',move)})
  onBeforeUnmount(()=>{document.removeEventListener('pointerdown',outside,true);window.removeEventListener('scroll',move,true);window.removeEventListener('resize',move)})
  return ()=>{
   const arr=choices(),active=arr.find(selected)
   const caption=p.multiple?(p.modelValue.length?'Edit selected measures ('+p.modelValue.length+')':'Select measures'):(active?.label??'Choose')
   return h('span',{class:'picker'},[
    h('button',{ref:trigger,type:'button',role:'combobox','aria-label':p.label,'aria-controls':expanded.value?id:undefined,'aria-haspopup':'listbox','aria-expanded':expanded.value,disabled:!arr.length,
     'data-tip':p.info||hints[p.label]||active?.tip,onClick:open,onKeydown:e=>{if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();open()}}},
     [p.icon?h(Icon,{name:p.icon}):null,h('span',caption),h(Icon,{name:'down',size:16})]),
    expanded.value?h(Teleport,{to:'body'},[h('div',{id,ref:menu,role:'listbox','aria-label':p.label,'aria-multiselectable':p.multiple?'true':undefined,class:['choices',{'multiple':p.multiple}],style:style.value,onKeydown:key},
     arr.map((item,i)=>h('div',{key:item.value,role:'option',tabindex:-1,'aria-selected':selected(item),'data-tip':item.tip||p.info||hints[p.label],onClick:()=>pick(item),onFocus:()=>pos.value=i},
      [p.multiple?h('span',{class:'tickbox','aria-hidden':'true'},selected(item)?h(Icon,{name:'check',size:14}):null):null,h('span',String(item.label)),!p.multiple&&selected(item)?h(Icon,{name:'check',size:16}):null])))]) :null])
  }
 }}
