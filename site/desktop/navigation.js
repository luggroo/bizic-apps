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
