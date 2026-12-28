// Build the dropdown from the current labels, links and spelling preference.
(()=>{
 const nav=document.querySelector('body>aside>nav');
 if(!nav)return;
 const items=Array.from(nav.querySelectorAll(':scope>button,:scope>a'));
 const menu=document.createElement('details');
 menu.className='sections';
 menu.innerHTML='<summary><span class="bilingual-label"><small class="tujia-ui" data-ui-tujia="sections" lang="tji">yě jínkī</small><span class="ui-secondary" data-ui-english="Sections" data-zh="全部栏目" data-en="Sections">全部栏目</span></span></summary><div></div>';
 const list=menu.lastElementChild;
 const close=()=>{menu.open=false};
 menu.ontoggle=()=>{
  list.replaceChildren(...(menu.open?items.map(item=>item.cloneNode(true)):[]));
 };
 nav.append(menu);
 document.addEventListener('click',e=>{
  if(menu.open&&!menu.firstElementChild.contains(e.target))close();
 },true);
 document.addEventListener('keydown',e=>{
  if(menu.open&&e.key==='Escape'){close();menu.firstElementChild.focus()}
 });
 addEventListener('popstate',close);
 matchMedia('(max-width:900px)').addEventListener('change',close);
})();

// Desktop language reference: keep the parent link and the three reader URLs.
(()=>{
 const nav=document.querySelector('body>aside>nav');
 const trigger=nav?.querySelector(':scope>[data-view="knowledge"],:scope>a[href$="#knowledge"]');
 if(!trigger)return;
 const desktop=matchMedia('(min-width:901px)');
 const panel=document.createElement('div');
 panel.id='knowledge-nav';
 panel.hidden=true;
 trigger.classList.add('knowledge-nav-trigger');
 trigger.after(panel);
 const sections=[
  ['grammar','参考语法','Reference grammar','sǎ qímō lǐ'],
  ['notation','记音对应','Transliteration guide','sǎ qímō á'],
  ['history','历史比较','Historical comparison','niězūbǎzū niē sǎ']
 ];
 const links=sections.map(([view,zh,en,tujia])=>{
  const link=document.createElement('a');
  link.innerHTML='<span class="bilingual-label"><small class="tujia-ui" lang="tji"></small><span class="ui-secondary"></span></span>';
  const small=link.querySelector('small'),label=link.querySelector('.ui-secondary');
  small.dataset.uiTujia=view;small.textContent=tujia;
  Object.assign(label.dataset,{zh,en,uiSource:zh,uiEnglish:en});
  label.textContent=document.documentElement.lang==='en'?en:zh;
  link.dataset.knowledgeView=view;
  panel.append(link);
  return link;
 });
 let timer;
 const contains=node=>trigger.contains(node)||panel.contains(node);
 const close=()=>{
  clearTimeout(timer);panel.hidden=true;
  if(desktop.matches)trigger.setAttribute('aria-expanded','false');
 };
 const open=()=>{
  if(!desktop.matches||!trigger.getClientRects().length)return;
  clearTimeout(timer);
  const url=new URL(trigger.tagName==='A'?trigger.href:location.href);
  url.searchParams.delete('id');
  for(const link of links){url.hash=link.dataset.knowledgeView;link.href=url.href;}
  panel.hidden=false;
  const rect=trigger.getBoundingClientRect();
  panel.style.left=Math.max(8,Math.min(rect.left,innerWidth-panel.offsetWidth-8))+'px';
  panel.style.top=rect.bottom+'px';
  trigger.setAttribute('aria-expanded','true');
 };
 const leave=e=>{
  if(contains(e.relatedTarget))return;
  clearTimeout(timer);
  timer=setTimeout(()=>{if(!panel.contains(document.activeElement))close()},140);
 };
 const sync=()=>{
  close();
  if(desktop.matches){
   trigger.setAttribute('aria-controls',panel.id);
   trigger.setAttribute('aria-expanded','false');
  }else{
   trigger.removeAttribute('aria-controls');
   trigger.removeAttribute('aria-expanded');
  }
 };
 for(const el of [trigger,panel]){
  el.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')open()});
  el.addEventListener('pointerleave',leave);
  el.addEventListener('focusout',e=>{if(!contains(e.relatedTarget))close()});
 }
 trigger.addEventListener('focus',()=>{if(trigger.matches(':focus-visible'))open()});
 trigger.addEventListener('keydown',e=>{
  if(desktop.matches&&e.key==='ArrowDown'){e.preventDefault();open();links[0].focus()}
 });
 trigger.addEventListener('click',close);
 panel.addEventListener('click',e=>{
  const link=e.target.closest('a');
  if(!link)return;
  if(!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey&&e.button===0&&trigger.tagName==='BUTTON'&&typeof setView==='function'){
   e.preventDefault();setView(link.dataset.knowledgeView);
  }
  close();
 });
 document.addEventListener('pointerdown',e=>{if(!contains(e.target))close()});
 document.addEventListener('keydown',e=>{
  if(!panel.hidden&&e.key==='Escape'){
   e.preventDefault();if(panel.contains(document.activeElement))trigger.focus();close();
  }
 });
 nav.addEventListener('scroll',close);
 addEventListener('resize',close);
 addEventListener('popstate',close);
 addEventListener('hashchange',close);
 desktop.addEventListener('change',sync);
 sync();
})();
