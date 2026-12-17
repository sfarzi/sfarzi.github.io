document.documentElement.classList.add("js");
// Progressive enhancement: native details and links remain usable without JS.
const menus=[...document.querySelectorAll('.dropdown')];
const toggle=document.querySelector('.mobile-toggle');
const nav=document.querySelector('#navigation');
for(const menu of menus){menu.addEventListener('toggle',()=>{if(menu.open)for(const other of menus)if(other!==menu)other.open=false;});}
function closeMenus(){menus.forEach(m=>m.open=false)}
document.addEventListener('click',e=>{if(!e.target.closest('.dropdown'))closeMenus()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){const open=menus.find(m=>m.open);closeMenus();if(open)open.querySelector('summary').focus();else if(nav.classList.contains('is-open')){nav.classList.remove('is-open');toggle.setAttribute('aria-expanded','false');toggle.focus()}}});
toggle?.addEventListener('click',()=>{const open=nav.classList.toggle('is-open');toggle.setAttribute('aria-expanded',String(open));if(!open)closeMenus()});
const photo=document.querySelector('#profile-photo');
if(photo){const placeholder=document.querySelector('#portrait-placeholder');function show(){if(photo.naturalWidth){photo.hidden=false;placeholder.hidden=true}}photo.addEventListener('load',show);if(photo.complete)show();}
