function configureModel(p){
  const fields=maatwerk.models[p.id].map(i=>maatwerk.fields[i]);
  const dimensions=['prod_external_width_in_mm','prod_external_height_in_mm'];
  const editing=basket().find(row=>row.line && row.line===query.get('bewerken') && row.id===p.id);
  const old=editing?.values||{};
  const controls=new Map();
  const records=ruraOriginal.models[p.id];
  const rowsHtml=records.map(([html,help],index)=>{
    const field=fields[index];
    const hint=help==null?'':'<div class="fieldHelp" id="help-'+index+'" hidden>'+ruraOriginal.html[help]+'</div>';
    const range=field.key===dimensions[1]?'<div class="ruraLimits">'+fields.filter(f=>dimensions.includes(f.key)).map(f=>(f.key===dimensions[0]?'Breedte':'Hoogte')+' · '+f.min+' – '+f.max+' mm').join('<br>')+'</div>':'';
    return '<div class="originalRow">'+ruraOriginal.html[html]+hint+range+'</div>';
  }).join('');
  screen.innerHTML=crumbs(p.name,p.cat,sections[p.cat].find(s=>belongs(p,s)))+'<div class="configTitle"><small>'+groups[p.cat]+'</small><h1>'+escapeText(p.name)+'</h1></div><div class="productLayout configurator"><aside class="productGallery"><figure class="productPhoto"><div class="drawing"><img src="'+p.img+'" alt="'+escapeText(p.name)+'"></div><figcaption id="measures"></figcaption></figure><details class="galleryExtra"><summary>Sfeerbeeld van deze categorie</summary>'+categoryPhoto(p.cat)+'</details></aside><form id="orderForm" class="originalConfig"><p class="info-msg">Let op dat u de instructies onder (i) goed leest en uitvoert!</p>'+rowsHtml+'<div class="orderBottom"><div class="quantityControls"><button type="button" id="minus" aria-label="Aantal verlagen">−</button><input type="number" aria-label="Productaantal" name="qty" value="'+(editing?.qty||1)+'" min="1" max="99" required><button type="button" id="plus" aria-label="Aantal verhogen">+</button></div><strong id="quotePrice">Vanaf '+money(p.price)+'</strong></div><p id="quoteInfo">Catalogusprijs. De definitieve maatwerkprijs wordt bij Rura berekend.</p><button class="cta" id="next" type="submit">'+(editing?'Wijzigingen bewaren':'Product toevoegen')+'</button><p class="montage">Montage nodig? <a href="https://rurakozijnen.nl/montage-formulier/">Vul dit formulier in →</a></p></form></div>';
  const form=$('orderForm');
  for(const [index,f] of fields.entries()){
    const control=form.elements.namedItem(f.key);
    controls.set(f.key,control);
    if(f.kind==='select')for(const option of control.options){
      option.dataset.code=option.value;option.value=option.textContent.trim();
    }
    if(old[f.key]!=null)control.value=old[f.key];
    else if(control.type==='number' && control.value){
      if(control.validity.rangeUnderflow)control.value=control.min;
      if(control.validity.rangeOverflow)control.value=control.max;
    }
    const help=$('help-'+index);
    if(help){
      const label=control.closest('.originalRow').querySelector('label');
      const button=document.createElement('button');
      button.type='button';button.className='fieldInfo';button.textContent='i';
      button.setAttribute('aria-label','Uitleg bij '+f.label);button.setAttribute('aria-controls',help.id);button.setAttribute('aria-expanded','false');
      label.before(button);
      button.onclick=()=>{help.hidden=!help.hidden;button.setAttribute('aria-expanded',String(!help.hidden));};
    }
  }
  $('minus').onclick=()=>form.elements.qty.stepDown();
  $('plus').onclick=()=>form.elements.qty.stepUp();
  const paintModel=architecture(p)?productViewer(p,controls):null;
  let quoteVersion=0,priceTimer,unitCents=null,quotePending=false,submitWhenReady=false;
  const localPrice=location.hostname==='127.0.0.1' && location.port==='8786';
  function val(k){return controls.get(k)?.value||'';}
  function code(k){const c=controls.get(k);return c?.selectedOptions?.[0]?.dataset.code||c?.value||'';}
  function choices(){
    return fields.filter(f=>!controls.get(f.key).disabled && val(f.key)).map(f=>[f.label,val(f.key)]);
  }
  function conditional(key,enabled){
    const c=controls.get(key);
    if(c){c.disabled=!enabled;c.closest('.originalRow').hidden=!enabled;}
  }
  function refresh(field){
    const w=Number(val(dimensions[0])), h=Number(val(dimensions[1]));
    const image=form.parentElement.querySelector('.productPhoto img');
    if(w>0 && h>0){
      image.style.setProperty('--ratio-width',Math.min(1,w/h));
      image.style.setProperty('--ratio-height',Math.min(1,h/w));
    }
    $('measures').textContent=(w&&h?w+' × '+h+' mm · ':'')+'Modelaanzicht, schematisch';
    if(paintModel){
      image.parentElement.style.setProperty('--ratio-width',Math.min(1,w/h)||1);
      image.parentElement.style.setProperty('--ratio-height',Math.min(1,h/w)||1);
      paintModel(field);
    }
    const grille=code('ventilation_grille_for_glass_products');
    conditional('ventilation_grille_ral_color',grille.includes('_ral_'));
    for(const k of ['stangbediening_rooster','u_rubber_rooster'])conditional(k,!!grille && grille!=='nee');
    if(controls.has('door_types'))conditional('prod_brievenbus',['buren','hattem','urk','workum'].includes(code('door_types')));
    const sill=controls.get('onderdorpel_types');
    if(sill)for(const option of sill.options){
      option.disabled=option.dataset.code==='window_pvc_swelle_buva' && code('prod_profile_types')==='flat_profile';
      if(option.disabled && option.selected)sill.selectedIndex=0;
    }
    const bar=controls.get('hart_stijl_vanaf_onderzijde_X');
    if(bar && [3445,3476,3650,3737,3754,3775,3776].includes(p.id)){
      const n=Number(bar.value);
      bar.setCustomValidity(n && (n<300||n>h-300)?'Kies 0 of een maat tussen 300 en '+(h-300)+' mm.':'');
    }
    const glass=controls.get('type_of_glass');
    if(glass){
      const limit=maatwerk.areaLimits[code('type_of_glass')];
      glass.setCustomValidity(limit && w*h>limit*1e6?'Deze glassamenstelling is geschikt tot '+limit+' m². Kies ander glas of pas de maten aan.':'');
    }
  }
  function scheduleQuote(){
    if(!localPrice)return;
    const version=++quoteVersion;clearTimeout(priceTimer);unitCents=null;
    quotePending=false;
    $('quotePrice').textContent='Vanaf '+money(p.price);
    if([...controls.values()].some(c=>!c.disabled && !c.validity.valid)){
      $('quoteInfo').textContent='Controleer de gekozen maten en opties.';return;
    }
    quotePending=true;
    $('quoteInfo').textContent='Maatwerkprijs ophalen…';
    priceTimer=setTimeout(async()=>{
      try{
        const values=Object.fromEntries(fields.filter(f=>!controls.get(f.key).disabled).map(f=>[f.key,code(f.key)]));
        const response=await fetch('/prijs',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:p.id,values})});
        if(!response.ok)throw Error();
        const result=await response.json();if(version!==quoteVersion)return;
        unitCents=result.cents;$('quotePrice').textContent=money(unitCents);$('quoteInfo').textContent='Maatwerkprijs per stuk incl. btw · berekend door Rura';
      }catch{if(version===quoteVersion)$('quoteInfo').textContent='Maatwerkprijs tijdelijk niet beschikbaar. Getoond is de catalogusprijs.';}
      finally{if(version===quoteVersion){quotePending=false;$('next').disabled=false;if(submitWhenReady){submitWhenReady=false;form.requestSubmit();}}}
    },350);
  }
  const bar=document.createElement('div');
  bar.className='orderStrip';bar.hidden=true;
  bar.innerHTML='<span>'+escapeText(p.name)+'<strong></strong></span><button type="button">Product toevoegen</button>';
  screen.append(bar);
  const stripPrice=bar.querySelector('strong');
  const syncPrice=()=>stripPrice.textContent=$('quotePrice').textContent;
  new MutationObserver(syncPrice).observe($('quotePrice'),{childList:true,subtree:true});
  syncPrice();
  const syncBar=()=>{const r=form.getBoundingClientRect();bar.hidden=r.top>innerHeight || r.bottom<innerHeight-65;};
  window.addEventListener('scroll',syncBar,{passive:true});window.addEventListener('resize',syncBar);syncBar();
  bar.querySelector('button').onclick=()=>form.requestSubmit();
  form.noValidate=true;
  form.oninput=event=>{refresh(event.target);if(event.target.name!=='qty')scheduleQuote();};
  form.onsubmit=e=>{
    e.preventDefault();
    if(!form.reportValidity())return;
    if(quotePending){submitWhenReady=true;$('next').disabled=true;return;}
    const rows=basket(), line=editing?.line || crypto.randomUUID();
    const row={id:p.id,line,qty:Number(form.elements.qty.value),values:Object.fromEntries(fields.filter(f=>!controls.get(f.key).disabled).map(f=>[f.key,val(f.key)])),choices:choices(),unitCents};
    const at=rows.findIndex(r=>r.line===line);
    if(at>=0)rows[at]=row;else rows.push(row);
    writeCart(rows);location.href='winkelwagen.html';
  };
  refresh();scheduleQuote();
}
