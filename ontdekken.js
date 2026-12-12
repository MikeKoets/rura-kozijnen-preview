// Browse using the same model data and exact option codes as the configurator.
(()=>{
  if(!['index','assortiment','product'].includes(page))return;
  const recentKey='rura-recent-v1';
  const recent=()=>{const ids=read(recentKey,[]);return Array.isArray(ids)?ids.filter(id=>Number.isInteger(id)&&byId(id)).slice(0,4):[];};
  const getModel=a=>byId(new URL(a.href).searchParams.get('id'));
  const dimensions=values=>dimensionKeys.map(k=>values[k]).join(' × ')+' mm';
  const directionField=p=>(maatwerk.models[p.id]||[]).map(i=>maatwerk.fields[i]).find(f=>/draai|schuif|richting/i.test(f.label)&&f.options);
  const directions={links:/linksdraaiend|scharnieren links|links actief|linker deur actief|links draai|links kiep/i,rechts:/rechtsdraaiend|scharnieren rechts|rechts actief|rechter deur actief|rechts draai|rechts kiep/i,binnen:/naar binnen draaiend|binnendraaiend/i,buiten:/naar buiten draaiend|buitendraaiend/i};
  const direction=query.get('richting');
  function directionIndex(p){
    return directionField(p)?.options.findIndex(option=>directions[direction].test(option))??-1;
  }
  if(page==='product'){
    const p=byId(query.get('id'));
    if(!p)return;
    try{localStorage.setItem(recentKey,JSON.stringify([p.id,...recent().filter(id=>id!==p.id)].slice(0,4)));}catch{}
    if(Object.hasOwn(directions,direction)&&!query.has('bewerken')&&!location.hash){
      const index=directionIndex(p),field=directionField(p);
      const select=field&&document.getElementsByName(field.key)[0];
      if(index>=0&&select){select.value=field.options[index];select.dispatchEvent(new Event('input',{bubbles:true}));}
    }
    return;
  }
  function showRecent(){
    document.querySelector('.recentModels')?.remove();
    const ids=recent();
    if(!ids.length)return;
    const block=document.createElement('section');
    block.className='recentModels'+(page==='index'?' wrap':'');
    block.innerHTML='<h2>Recent bekeken</h2><div>'+ids.map(byId).map(p=>'<a href="'+itemUrl(p.id)+'"><img loading="lazy" src="'+productImage(p)+'" alt="">'+escapeText(p.name)+'</a>').join('')+'</div>';
    const anchor=document.querySelector('.orderSteps,.catalogAdvice');
    if(anchor)anchor.before(block);else document.querySelector('main').append(block);
  }
  window.addEventListener('pageshow',showRecent);
  if(page==='index'){
    const benefits=$('benefits');
    setupCarousel(benefits);
    const openDelivery=()=>{ $('levertijd').open=true; };
    if(location.hash==='#levertijd')openDelivery();
    benefits.querySelector('a[href="#levertijd"]').addEventListener('click',openDelivery);
    const bar=benefits.closest('.assurances');
    const rotate=matchMedia('(max-width:760px) and (prefers-reduced-motion:no-preference)');
    let timer, touching=false, hovering=false, visible=false;
    function scheduleBenefit(){
      clearTimeout(timer);
      if(!visible || document.hidden || !rotate.matches || touching || hovering || bar.querySelector(':focus-visible'))return;
      timer=setTimeout(()=>{
        const end=benefits.scrollWidth-benefits.clientWidth;
        if(end<2)return;
        if(benefits.scrollLeft>=end-2){
          // Return directly so intermediate links never flash past.
          benefits.scrollLeft=0;
          benefits.firstElementChild.animate([{opacity:0,transform:'translateX(12px)'},{opacity:1,transform:'none'}],{duration:320,easing:'ease-out'});
        }else{
          benefits.scrollBy({left:benefits.clientWidth,behavior:'smooth'});
        }
        scheduleBenefit();
      },5000);
    }
    new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting;
      scheduleBenefit();
    }).observe(bar);
    rotate.addEventListener('change',scheduleBenefit);
    document.addEventListener('visibilitychange',scheduleBenefit);
    benefits.addEventListener('scroll',scheduleBenefit,{passive:true});
    bar.addEventListener('pointerenter',e=>{hovering=e.pointerType==='mouse';scheduleBenefit()});
    bar.addEventListener('pointerleave',()=>{hovering=false;scheduleBenefit()});
    bar.addEventListener('touchstart',()=>{touching=true;scheduleBenefit()},{passive:true});
    for(const event of ['touchend','touchcancel'])bar.addEventListener(event,()=>{touching=false;scheduleBenefit()},{passive:true});
    bar.addEventListener('focusin',scheduleBenefit);
    bar.addEventListener('focusout',()=>queueMicrotask(scheduleBenefit));
    const slider=$('facadeSlider');
    slider.oninput=()=>slider.parentElement.style.setProperty('--split',slider.value+'%');
    slider.oninput();
    $('relatedTitle').textContent='Populaire uitvoeringen';
    for(const a of document.querySelectorAll('#bestsellers .model')){
      const p=getModel(a),values=Object.fromEntries(bronPrijzen[p.id][0][0]);
      a.href=itemUrl(p.id)+'&breedte='+values[dimensionKeys[0]]+'&hoogte='+values[dimensionKeys[1]];
      a.querySelector('.cardMeasures').outerHTML='<span class="presetSize">'+dimensions(values)+'</span>';
      a.querySelector('.cardAction').textContent='Pas dit model aan';
    }
    return;
  }

  // Doors include the separate sidelights and transoms in the opening count.
  for(const p of products.filter(p=>p.cat==='deuren')){
    const count=(/dubbele/i.test(p.name)?2:1)+(/zijlichten/i.test(p.name)?2:/zijlicht/i.test(p.name)?1:0)+(/bovenlichten/i.test(p.name)?3:/bovenlicht/i.test(p.name)?1:0);
    panesById.set(p.id,count);
  }
  for(const [id,n] of [[1325,2],[1331,4],[2120,2]])panesById.set(id,n);
  const material=p=>({aluminium:'aluminium',glas:'glas',zaagbladen:'staal'}[p.cat]||'kunststof');
  const use=p=>p.cat==='deuren'?(belongs(p,sections.deuren[0])?'achterdeur':belongs(p,sections.deuren[1])?'terras':'entree'):
    p.cat==='schuifpuien'||p.id===2120?'terras':p.cat==='glas'?'beglazing':/kiep/i.test(p.name)?'ventilatie':'uitzicht';
  const filters={
    materiaal:['Materiaal',{kunststof:'Kunststof',aluminium:'Aluminium',glas:'Glas'}],
    toepassing:['Toepassing',{uitzicht:'Vast raam',ventilatie:'Ventileren',entree:'Entree',achterdeur:'Achterdeur',terras:'Tuin en terras',beglazing:'Beglazing'}],
    richting:['Draairichting / positie',{links:'Links',rechts:'Rechts',binnen:'Naar binnen',buiten:'Naar buiten'}]
  };
  const cat=query.get('cat'),active=Object.keys(filters).filter(k=>Object.hasOwn(filters[k][1],query.get(k)));
  const custom=measurement('breedte')||measurement('hoogte')||active.includes('richting');
  const live=custom&&location.host==='127.0.0.1:8786';
  const basePrice=cardAmount,baseFields=filterFields,baseMatch=extraMatch;
  const quotes=new Map(),valuesById=new Map();
  function selection(p){
    if(valuesById.has(p.id))return valuesById.get(p.id);
    const pairs=bronPrijzen[p.id]?.[0]?.[0];
    if(!pairs)return null;
    const values=Object.fromEntries(pairs);
    for(const [i,key] of ['breedte','hoogte'].entries())if(measurement(key))values[dimensionKeys[i]]=String(measurement(key));
    if(active.includes('richting')){
      const field=directionField(p),idx=directionIndex(p);
      if(idx<0)return null;
      values[field.key]=field.codes[idx];
    }
    valuesById.set(p.id,values);
    return values;
  }
  function fitsFilters(p){
    return active.every(k=>k==='richting'?directionIndex(p)>=0:(k==='materiaal'?material(p):use(p))===query.get(k));
  }
  cardAmount=p=>{
    if(!custom)return basePrice(p);
    const values=selection(p);
    if(!values)return null;
    return quotes.has(p.id)?quotes.get(p.id):exactQuote(p.id,values)?.[1]??null;
  };
  extraMatch=p=>fitsFilters(p)&&baseMatch(p);
  function select(key,label,options){
    return '<label>'+label+'<select name="'+key+'"><option value="">Alle</option>'+options.map(([value,name])=>'<option value="'+value+'"'+(query.get(key)===value?' selected':'')+'>'+name+'</option>').join('')+'</select></label>';
  }
  filterFields=current=>{
    let html=baseFields(current);
    if(!current)html+=select('vakken','Aantal vakken',[...new Set(panesById.values())].sort().map(n=>[String(n),n]));
    for(const [key,[label,items]] of Object.entries(filters)){
      if(current==='glas'&&!active.includes(key))continue;
      const options=Object.entries(items).filter(([v])=>key==='materiaal'||products.some(p=>(!current||p.cat===current)&&(key==='richting'?directionField(p)?.options.some(o=>directions[v].test(o)):use(p)===v)));
      if(options.length)html+=select(key,label,options);
    }
    return html;
  };
  function addTools(){
    const form=document.querySelector('#sizeOptions form');
    if(!form)return;
    $('sizeOptions').querySelector('p').textContent='Vul uw buitenwerkse maat in. Voor een ontbrekende maat gebruiken we de standaardmaat van elk model.';
    form.addEventListener('submit',()=>{
      const f=form.elements;
      if(f.materiaal?.value&&cat&&f.materiaal.value!==material({cat})){
        f.cat.value=f.materiaal.value==='kunststof'?(query.get('sub')==='schuifpuien'?'schuifpuien':'kozijnen'):f.materiaal.value;
        if(f.sub)f.sub.value='';
      }
      for(const field of form.elements)if(field.name&&!field.value)field.disabled=true;
    });
    if(active.length){
      const reset=new URLSearchParams(query);
      for(const k of [...Object.keys(filters),'breedte','hoogte','minprijs','maxprijs','vakken','sub'])reset.delete(k);
      const href='assortiment.html?'+reset+'#modellen';
      let clear=document.querySelector('.appliedSize');
      if(!clear){clear=document.createElement('a');clear.className='appliedSize';$('modellen').append(clear);}
      const labels=active.map(k=>filters[k][1][query.get(k)]);
      clear.href=href;clear.prepend(labels.join(' · ')+(clear.textContent?' · ':' ×'));
      clear.setAttribute('aria-label','Wis filters, '+clear.textContent);
      const empty=document.querySelector('.emptyResults a');
      if(empty){empty.href=href;empty.textContent='Wis filters';}
      for(const a of document.querySelectorAll('.shelves a'))for(const key of active){const url=new URL(a.href);url.searchParams.set(key,query.get(key));a.href=url;}
    }
    if(!document.querySelector('.catalogItem')||cat==='glas')return;
    const mode=document.createElement('div');
    mode.className='modelView';
    mode.innerHTML='<button type="button" aria-pressed="true">Foto’s</button><button type="button" aria-pressed="false">Tekeningen</button>';
    document.querySelector('.catalogControls').append(mode);
    const links=[...document.querySelectorAll('.catalogItem .model')].filter(a=>architecture(getModel(a)));
    if(!links.length){mode.remove();return;}
    for(const a of links){
      const img=document.createElement('img');img.className='modelSketch';img.alt='';img.loading='lazy';img.src=getModel(a).img;
      a.querySelector('div').before(img);
    }
    const change=draw=>{
      screen.classList.toggle('showSketch',draw);
      [...mode.children].forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===Number(draw))));
      try{sessionStorage.setItem('rura-drawing',String(draw));}catch{}
    };
    mode.firstChild.onclick=()=>change(false);mode.lastChild.onclick=()=>change(true);
    try{change(sessionStorage.getItem('rura-drawing')==='true');}catch{}
  }
  function decorate(){
    const links=[...document.querySelectorAll('.catalogItem .model')];
    if(!custom)return;
    document.querySelector('.catalogCount span').textContent='Uw uitvoering incl. btw';
    const faq=document.querySelector('.catalogAdvice details:last-child p');
    if(faq)faq.textContent='De prijs geldt voor de getoonde maat en de gekozen draairichting met de overige standaardopties. Een ontbrekende prijs kunt u bij Rura opvragen.';
    for(const a of links){
      const p=getModel(a),values=selection(p);
      if(active.includes('richting'))a.href+='&richting='+direction;
      a.querySelector('.cardPrice em')?.remove();
      a.querySelector('.catalogLead')?.remove();
      if(values)a.querySelector('.cardPrice').insertAdjacentHTML('beforebegin','<span class="presetSize">'+dimensions(values)+'</span>');
    }
    const box=document.querySelector('.comparison');
    if(box)new MutationObserver(()=>{
      const caption=box.querySelector('caption');
      if(!caption||caption.dataset.ready)return;
      caption.dataset.ready='true';caption.textContent='Uw uitvoering incl. btw';
      for(const th of box.querySelectorAll('th')){
        if(th.textContent==='Standaardprijs'){
          th.textContent='Prijs op maat';
          const selected=[...box.querySelectorAll('a')].map(getModel);
          th.parentElement.querySelectorAll('td').forEach((td,i)=>{td.dataset.priceFor=selected[i].id;});
        }
        if(th.textContent==='Levertijd')th.textContent='Levertijd standaardmodel';
      }
      for(const a of box.querySelectorAll('a')){
        if(active.includes('richting'))a.href+='&richting='+direction;
        const values=selection(getModel(a));if(values)a.after(' · '+dimensions(values));
      }
    }).observe(box,{childList:true});
  }
  async function loadPrice(p){
    const values=selection(p);
    if(!values)return;
    try{
      const response=await fetch('/prijs',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:p.id,values}),signal:AbortSignal.timeout(15000)});
      const result=await response.json();
      if(response.ok&&Number.isSafeInteger(result.cents)&&result.cents>0)quotes.set(p.id,result.cents);
    }catch{/* Only the exact stored quote can be used as fallback. */}
  }
  async function render(){
    const priced=priceLimit('minprijs')||priceLimit('maxprijs')||query.get('sort');
    if(live&&priced){
      const section=sections[cat]?.find(s=>s[0]===query.get('sub'));
      const queue=products.filter(p=>(!cat||p.cat===cat)&&(!section||belongs(p,section))&&fitsFilters(p)&&(!measurement('vakken')||panesById.get(p.id)===measurement('vakken'))&&matchesSearch(p,searchWords(query.get('q')||''))&&fitsModel(p,measurement('breedte'),measurement('hoogte')));
      screen.innerHTML='<p role="status">Prijzen op maat ophalen…</p>';
      await Promise.all([0,1,2].map(async()=>{while(queue.length)await loadPrice(queue.shift());}));
    }
    assortment();addTools();decorate();
    if(document.readyState==='complete')showRecent();
    if(location.hash==='#modellen')$('modellen').scrollIntoView({behavior:'instant'});
    if(!live||priced)return;
    const queue=[];
    let workers=0;
    async function run(){
      if(workers>=2)return;
      workers++;
      while(queue.length){
        const a=queue.shift(),p=getModel(a),label=a.querySelector('.cardPrice b');
        label.textContent='Prijs ophalen…';
        await loadPrice(p);
        label.textContent=cardPriceText(p);
        const cell=document.querySelector('[data-price-for="'+p.id+'"]');
        if(cell)cell.textContent=label.textContent;
      }
      workers--;
    }
    const observer=new IntersectionObserver(entries=>{
      for(const entry of entries)if(entry.isIntersecting){observer.unobserve(entry.target);queue.push(entry.target);run();}
    },{rootMargin:'250px'});
    for(const a of document.querySelectorAll('.catalogItem .model'))observer.observe(a);
  }
  render();
})();
