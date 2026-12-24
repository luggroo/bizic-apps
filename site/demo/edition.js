(()=>{
 const body=document.body, mobile=matchMedia('(max-width: 900px)');
 let back=null;
 const closeDrawer=()=>{
   body.classList.remove('filter-open','ref-open');
   $('reference').hidden=$('curtain').hidden=true;
   $('read').setAttribute('aria-expanded','false');$('filterToggle').setAttribute('aria-expanded','false');
   if(back?.isConnected)back.focus({preventScroll:true});back=null;
 };
 const drawer=(kind,sub)=>{
   hide();back=document.activeElement;$('curtain').hidden=false;
   body.classList.add(kind+'-open');
   if(kind==='ref'){
     $('reference').hidden=false;$('read').setAttribute('aria-expanded','true');
     $('refClose').focus({preventScroll:true});
     if(sub){$(sub).open=true;$(sub).scrollIntoView({block:'start'})}
   }else{$('filterToggle').setAttribute('aria-expanded','true');$('filtersClose').focus({preventScroll:true})}
 };
 $('box').addEventListener('click',e=>{
   const b=e.target.closest('.rowJump');if(!b)return;
   const sc=b.closest('.scroll'), row=b.closest('tr'), head=b.closest('th');
   const entries=Array.from(row.querySelectorAll('td:has(.origin)'));
   if(!entries.length)return;
   const next=entries.find(td=>td.offsetLeft>sc.scrollLeft+head.offsetWidth+3&&td.offsetLeft+td.offsetWidth>sc.scrollLeft+sc.clientWidth+1)||entries[0];
   sc.scrollLeft=next.offsetLeft-head.offsetWidth;
   if(next.querySelector('.origin'))next.querySelector('.origin').focus({preventScroll:true})
 });
 $('searchPreview').addEventListener('click',e=>{
   if(e.target.closest('[data-study]')){$('searchBar').classList.add('folded');drawer('ref','negAudit')}
 });
 $('read').onclick=()=>drawer('ref');
 $('weaving').onclick=()=>drawer('ref','textileNote');
 $('study').onclick=()=>drawer('ref','negAudit');
 $('filterToggle').onclick=()=>drawer('filter');
 for(const id of ['refClose','filtersClose','curtain','apply'])$(id).onclick=closeDrawer;
 $('wide').onclick=()=>{
   const expanded=body.classList.toggle('wide');
   const name=expanded?'退出展开':'展开韵图';
   $('wide').title=name;$('wide').setAttribute('aria-label',name);
   window.scrollTo(0,0);
 };
 $('saveTable').onclick=()=>tab==='deep'?deepCsv():csv();
 $('modes').addEventListener('change',e=>{if(e.target.id==='orderBy')act('order|'+e.target.value)});
 $('q').addEventListener('focus',()=>$('searchBar').classList.remove('folded'));
 document.addEventListener('click',e=>{
   if(!e.target.closest('#searchBar')||e.target.closest('.search-preview-hit'))$('searchBar').classList.add('folded');
   if(e.target.closest('#q'))$('searchBar').classList.remove('folded');
   if(e.target.closest('#reference [data-cmd^="tab|"]'))closeDrawer();
 });
 document.addEventListener('keydown',e=>{
   if(e.key==='Escape'){
     if(pinned)return;
     if(!$('curtain').hidden)closeDrawer();
     else if(!$('searchPreview').hidden&&!$('searchBar').classList.contains('folded')){$('searchBar').classList.add('folded');$('q').blur()}
     else if(body.classList.contains('wide'))$('wide').click()
   }
   if(e.key==='/'&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.target.matches('input,select,textarea,[contenteditable]')&&!$('searchBar').hidden&&$('curtain').hidden){
     e.preventDefault();hide();$('q').focus();$('q').select()
   }
   const area=pinned?A:!$('reference').hidden?$('reference'):body.classList.contains('filter-open')?$('facets'):null;
   if(e.key==='Tab'&&area){
     let links=[...area.querySelectorAll('a,button,summary,select,input')].filter(v=>v.getClientRects().length&&!v.disabled);
     const first=links[0],last=links.at(-1);
     if(e.shiftKey&&e.target===first||!e.shiftKey&&e.target===last||!area.contains(e.target)){
       e.preventDefault();(e.shiftKey?last:first)?.focus()
     }
   }
 },true);
 mobile.addEventListener('change',()=>{if(body.classList.contains('filter-open'))closeDrawer()});
 document.addEventListener('scroll',()=>{if(!pinned&&active)hide()},true);
 if(location.hash==='#negAudit')drawer('ref','negAudit');
})();
