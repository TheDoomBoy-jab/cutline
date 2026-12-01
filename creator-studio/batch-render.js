window.cutlineRenderer=(async()=>{
  const response=await fetch('./index.html');
  if(!response.ok)throw Error('Studio unavailable');
  const page=new DOMParser().parseFromString(await response.text(),'text/html');
  page.querySelectorAll('script').forEach(script=>script.remove());
  document.body.replaceChildren(...page.body.children);
  const {makeBatchPack}=await import('./app.js');
  return makeBatchPack;
})();
