// Use the same routes on the responsive Pages site and the raw reader fixture.
module.exports=async function selectTab(page,view,action='click'){
 const settings=page.locator('.display-settings[open]>summary');
 if(await settings.isVisible())await settings[action]();
 const nav=page.locator('body>aside>nav');
 const item='[data-view="'+view+'"]';
 if(await page.locator('#main .academy-destinations').isVisible()){
  if(view==='home')return;
  return page.locator('.academy-destinations '+item)[action]();
 }
 const direct=nav.locator(':scope>'+item);
 if(await direct.isVisible())return direct[action]();
 await nav.locator('.sections>summary')[action]();
 await nav.locator('.sections '+item)[action]();
};
