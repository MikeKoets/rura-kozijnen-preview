function configureModel(p){
  const fields=maatwerk.models[p.id].map(i=>maatwerk.fields[i]);
  const dimensions=['prod_external_width_in_mm','prod_external_height_in_mm'];
  const editing=basket().find(row=>row.line && row.line===query.get('bewerken') && row.id===p.id);
  const shared=sharedRows().find(row=>row.id===p.id);
  const old=editing?.values||shared?.values||{};
  let styleNotice='';
  if(!editing&&!shared&&!query.has('buitenkleur')&&architecture(p)){
    let pending;
    try{pending=sessionStorage.getItem('rura-volgend-project');}catch{}
    const plan=pending&&projects().find(item=>item.id===pending);
    const template=plan&&plan.rows.find(row=>row.values?.prod_color_profile_exterior);
    if(template&&fields.some(f=>f.key===buiten)){
      const values=Object.fromEntries(fields.map(f=>[f.key,String(f.value)]));
      dimensions.forEach((key,i)=>values[key]=String(measurement(i?'hoogte':'breedte')||values[key]));
      const result=metStijl({id:p.id,values},template.values);
      for(const key of stijlVelden)if(result.row.values[key])old[key]=result.row.values[key];
      styleNotice='Stijl van '+plan.name+' overgenomen.'+(result.skipped.length?' Controleer de afwijkende keuzes voor '+result.skipped.join(', ')+'.':'');
    }
  }
  const controls=new Map();
  const records=ruraOriginal.models[p.id];
  const rowsHtml=records.map(([html,help],index)=>{
    const field=fields[index];
    const hint=help==null?'':'<div class="fieldHelp" id="help-'+index+'" hidden>'+ruraOriginal.html[help]+'</div>';
    const range=field.key===dimensions[1]?'<div class="ruraLimits">'+fields.filter(f=>dimensions.includes(f.key)).map(f=>(f.key===dimensions[0]?'Breedte':'Hoogte')+' · '+f.min+' – '+f.max+' mm').join('<br>')+'</div>':'';
    return '<div class="originalRow">'+ruraOriginal.html[html]+hint+range+'</div>';
  }).join('');
  screen.innerHTML='<h1 class="productTitle">'+escapeText(p.id===1181?'Draaikiepkozijn':p.name)+'</h1><div class="productLayout configurator"><aside class="productGallery"><figure class="productPhoto"><div class="drawing'+(p.cat==='glas'?' studioPhoto':'')+'"><img src="'+productImage(p)+'" alt="'+escapeText(p.name)+'"></div><figcaption id="measures"></figcaption></figure></aside><form id="orderForm" class="originalConfig">'+rowsHtml+'<div class="orderBottom"><div class="quantityControls"><button type="button" id="minus" aria-label="Aantal verlagen">−</button><input type="number" aria-label="Productaantal" name="qty" value="'+(editing?.qty||shared?.qty||1)+'" min="1" max="99" required><button type="button" id="plus" aria-label="Aantal verhogen">+</button></div><strong id="quotePrice">Vanaf '+money(p.price)+'</strong></div><div id="quoteDelivery" aria-live="polite"></div><p id="quoteInfo">Catalogusprijs. De definitieve maatwerkprijs wordt bij Rura berekend.</p><button class="cta" id="next" type="submit">'+(editing?'Wijzigingen bewaren':'In winkelwagen')+'</button><p class="montage">Montage nodig? <a href="https://rurakozijnen.nl/montage-formulier/">Vul dit formulier in</a></p></form></div>';
  const form=$('orderForm');
  if(styleNotice){
    const info=document.createElement('p');info.className='returnPlan';info.textContent=styleNotice;
    const reset=document.createElement('a');reset.href=location.href;reset.textContent='Opnieuw zonder projectstijl';
    info.append(reset);screen.querySelector('h1').after(info);
  }
  if(location.hash.startsWith('#keuze=')&&!shared)form.insertAdjacentHTML('beforebegin','<p role="alert">Deze gedeelde link is onvolledig. U ziet de standaarduitvoering.</p>');
  for(const [index,f] of fields.entries()){
    const control=form.elements.namedItem(f.key);
    controls.set(f.key,control);
    if(f.kind==='select')for(const option of control.options){
      option.dataset.code=option.value;option.value=option.textContent.trim();
    }
    const sizeParam=f.key===dimensions[0]?'breedte':f.key===dimensions[1]?'hoogte':null;
    const requested=sizeParam?measurement(sizeParam):null;
    if(old[f.key]!=null)control.value=old[f.key];
    else if(requested && requested>=Number(f.min) && requested<=Number(f.max))control.value=requested;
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
  function changeQuantity(direction){
    if(direction>0)form.elements.qty.stepUp();else form.elements.qty.stepDown();
    form.elements.qty.dispatchEvent(new Event('input',{bubbles:true}));
  }
  $('minus').onclick=()=>changeQuantity(-1);
  $('plus').onclick=()=>changeQuantity(1);
  const paintModel=productViewer(p,controls);
  let delivery=null,discount=0,netPrice=null;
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
    image.parentElement.style.setProperty('--ratio-width',Math.min(1,w/h)||1);
    image.parentElement.style.setProperty('--ratio-height',Math.min(1,h/w)||1);
    paintModel(field);
    const grille=code('ventilation_grille_for_glass_products');
    if(!grille.includes('_ral_') && controls.has('ventilation_grille_ral_color'))controls.get('ventilation_grille_ral_color').value='';
    conditional('ventilation_grille_ral_color',grille.includes('_ral_'));
    for(const k of ['stangbediening_rooster','u_rubber_rooster']){
      if(grille==='nee' && controls.has(k))controls.get(k).selectedIndex=0;
      conditional(k,!!grille && grille!=='nee');
    }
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
  function updatePurchase(){
    const qty=form.elements.qty.valueAsNumber;
    const caption=(qty>1?qty+' stuks':'Per stuk')+' · incl. btw';
    if(!form.elements.qty.validity.valid){updateBar('Controleer het aantal',caption);return;}
    if(quotePending){updateBar('Prijs ophalen…',caption,true);return;}
    if(unitCents!==null){updateBar(money(unitCents*qty),caption);return;}
    if(!localPrice){updateBar('Prijs op aanvraag','Maatwerk · '+caption);return;}
    const unavailable=$('quotePrice').textContent==='Prijs niet beschikbaar';
    updateBar(unavailable?'Prijs niet beschikbaar':'Controleer uw invoer',caption,unavailable);
  }
  function showDelivery(value){
    delivery=value;
    $('quoteDelivery').innerHTML=deliveryLine(value);
    priceCard.querySelector('.arrival').textContent=deliveryText(value)+weekEstimate(value);
  }
  // Only compare quotes that differ in one field, including dimensions and dependencies.
  const recordedPrices=(bronPrijzen[p.id]||[]).map(([pairs,cents])=>[Object.fromEntries(pairs),cents]);
  const livePrices=[];
  async function fetchQuote(values,lacquerChanged){
    const response=await fetch('/prijs',{
      method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({id:p.id,values,lacquerChanged})
    });
    if(!response.ok)throw Error('Prijs niet beschikbaar');
    const result=await response.json();
    if(!Number.isSafeInteger(result.cents)||result.cents<=0)throw Error('Geen prijs ontvangen');
    return result;
  }
  function installPriceChecks(){
    for(const [key,control] of controls){
      if(!control.options||control.options.length<2)continue;
      // Changing these fields can add or remove other fields from the price request.
      if(['ventilation_grille_for_glass_products','door_types'].includes(key))continue;
      const row=control.closest('.originalRow');
      const check=document.createElement('button');
      check.type='button';check.className='checkPrices';
      check.textContent='Prijsverschillen ophalen';
      const status=document.createElement('small');
      status.className='priceCheckStatus';status.setAttribute('role','status');
      row.append(check,status);
      check.onclick=async()=>{
        if(quotePending||!unitCents){
          status.textContent='Wacht op de prijs van uw huidige uitvoering.';
          return;
        }
        const version=quoteVersion;
        const values=Object.fromEntries(fields.filter(f=>!controls.get(f.key).disabled).map(f=>[f.key,code(f.key)]));
        const alternatives=[...control.options].filter(option=>{
          if(option.selected||option.disabled||!option.dataset.code||option.dataset.quoteLabel)return false;
          if(key==='prod_profile_types'&&option.dataset.code==='flat_profile'&&values.onderdorpel_types==='window_pvc_swelle_buva')return false;
          const limit=key==='type_of_glass'&&maatwerk.areaLimits[option.dataset.code];
          return !limit||Number(val(dimensions[0]))*Number(val(dimensions[1]))<=limit*1e6;
        });
        check.disabled=true;
        let checked=0;
        for(const option of alternatives.slice(0,5)){
          if(version!==quoteVersion)break;
          status.textContent='Prijs controleren voor '+option.value+'…';
          try{
            const candidate={...values,[key]:option.dataset.code};
            const result=await fetchQuote(candidate,key==='type_lak');
            if(version!==quoteVersion)break;
            livePrices.unshift([candidate,result.cents]);
            livePrices.splice(250);
            renderDifferences(values,unitCents,livePrices);
            checked++;
          }catch{ /* A failed quote never supplies a price label. */ }
        }
        check.disabled=false;
        if(version!==quoteVersion)return;
        status.textContent=checked<Math.min(5,alternatives.length)?'Enkele prijzen zijn niet beschikbaar.':
          alternatives.length>5?'Vijf opties gecontroleerd. Klik opnieuw voor de volgende opties.':'Alle beschikbare verschillen staan bij de opties.';
      };
    }
  }
  let previousQuote;
  function showChange(values,current){
    const change=priceCard.querySelector('.lastChange');
    change.hidden=true;
    if(current && previousQuote){
      const changed=fields.filter(f=>values[f.key]!==previousQuote.values[f.key]);
      const difference=current-previousQuote.current;
      if(changed.length===1 && difference){
        change.textContent=changed[0].label+' · '+(difference>0?'+ ':'− ')+money(Math.abs(difference))+' per stuk';
        change.hidden=false;
      }
    }
    previousQuote=current?{values,current}:null;
  }
  function renderDifferences(values,current,records){
    form.querySelectorAll('.optionDelta').forEach(el=>el.remove());
    for(const opt of form.querySelectorAll('option[data-quote-label]')){
      opt.removeAttribute('label');delete opt.dataset.quoteLabel;
    }
    for(const chip of form.querySelectorAll('.swatches button[data-base-label]')){
      chip.setAttribute('aria-label',chip.dataset.baseLabel);chip.title=chip.dataset.color;
    }
    if(!current)return;
    const keys=Object.keys(values);
    for(const [other,cents] of records){
      if(Object.keys(other).length!==keys.length)continue;
      const diff=keys.filter(k=>values[k]!==other[k]);
      if(diff.length!==1)continue;
      const key=diff[0],control=controls.get(key);
      const option=control?.options&&[...control.options].find(o=>o.dataset.code===other[key]);
      if(!option||option.disabled)continue;
      const row=control.closest('.originalRow');
      const delta=cents===current?'Zelfde prijs':(cents>current?'+ ':'− ')+money(Math.abs(cents-current));
      if(option.dataset.quoteLabel)continue;
      option.dataset.quoteLabel='1';
      option.label=option.value+' · '+delta;
      const chip=[...row.querySelectorAll('.swatches button')].find(b=>b.title===option.value);
      if(chip){
        chip.dataset.baseLabel=chip.getAttribute('aria-label');chip.dataset.color=option.value;
        chip.title=option.label;chip.setAttribute('aria-label',chip.dataset.baseLabel+' · '+delta);
      }
      const target=[...row.querySelectorAll('.visualOptions button')].find(b=>b.value===option.value)||
        [...row.querySelectorAll('.doorChoices button')].find(b=>b.dataset.model===option.value)||
        row.querySelector('.optionSet')?.children[option.index];
      if(!target||target.querySelector('.optionDelta'))continue;
      const badge=document.createElement('span');badge.className='optionDelta';
      badge.textContent=delta;
      target.append(badge);
    }
  }
  function showConfiguration(){
    const size=dimensions.map(val);
    const parts=size.every(Boolean)?[size.join(' × ')+' mm']:[];
    for(const [key,prefix] of [['prod_profile_types',''],['prod_color_inside','Binnen '],['aluminum_product_interior_color','Binnen '],['prod_color_profile_exterior','Buiten '],['aluminum_product_extirior_color','Buiten '],['prod_color_moving_part_profile_exterior','Vleugel '],['type_of_glass','']]){
      if(val(key))parts.push(prefix+val(key));
    }
    const summary=parts.join(' · ');
    const line=document.querySelector('.purchaseName .chosenLine');
    if(line){line.textContent=summary;line.title=summary;}
    const specs=document.querySelector('.currentSpecs');
    if(specs)specs.innerHTML=choices().map(([name,value])=>'<dt>'+escapeText(name)+'</dt><dd>'+escapeText(value)+'</dd>').join('');
  }
  function scheduleQuote(changedField){
    showConfiguration();
    for(const status of form.querySelectorAll('.priceCheckStatus'))status.textContent='';
    const values=Object.fromEntries(fields.filter(f=>!controls.get(f.key).disabled).map(f=>[f.key,code(f.key)]));
    if(!localPrice){
      const recorded=exactQuote(p.id,values);
      unitCents=recorded?.[1]??null;
      showChange(values,unitCents);renderDifferences(values,unitCents,recordedPrices);
      discount=recorded?.[2]||0;
      netPrice=unitCents===null?null:Math.round(unitCents/1.21);
      showDelivery(recorded?{period:recorded[3],date:recorded[4],checked:bronPrijsDatum}:null);
      $('quotePrice').textContent=recorded?money(unitCents)+' incl. btw':'Prijs op aanvraag';
      $('quoteInfo').textContent=recorded?'Bronprijs per stuk · '+money(Math.round(unitCents/1.21))+' excl. btw'+(recorded[2]?' · '+recorded[2]+'% korting verwerkt':''):
        'Voor deze combinatie berekent Rura de prijs op maat. U kunt uw uitvoering bewaren in de winkelwagen.';
      updatePurchase();return;
    }
    priceCard.querySelector('.lastChange').hidden=true;renderDifferences(values,null,[]);
    const version=++quoteVersion;clearTimeout(priceTimer);unitCents=null;
    discount=0;netPrice=null;showDelivery(null);
    submitWhenReady=false;$('next').disabled=false;
    quotePending=false;
    $('quotePrice').textContent='Vanaf '+money(p.price);
    if([...controls.values()].some(c=>!c.disabled && !c.validity.valid)){
      $('quoteInfo').textContent='Controleer de gekozen maten en opties.';updatePurchase();return;
    }
    quotePending=true;updatePurchase();
    $('quoteInfo').textContent='Maatwerkprijs ophalen…';
    priceTimer=setTimeout(async()=>{
      try{
        const result=await fetchQuote(values,changedField?.name==='type_lak');
        if(version!==quoteVersion)return;
        livePrices.unshift([values,result.cents]);livePrices.splice(250);
        showChange(values,result.cents);renderDifferences(values,result.cents,livePrices);
        discount=result.discount||0;netPrice=result.exCents;unitCents=result.cents;$('quotePrice').textContent=money(unitCents)+' incl. btw';$('quoteInfo').textContent=money(result.exCents)+' excl. btw per stuk'+(result.discount?' · '+result.discount+'% korting verwerkt':'');
        showDelivery({period:result.lead,date:result.deliveryDate,checked:deliveryDay()});
      }catch{if(version===quoteVersion){$('quotePrice').textContent='Prijs niet beschikbaar';$('quoteInfo').textContent='Rura kan deze combinatie nu niet prijzen. Pas een keuze aan of bel 010 303 00 05.';}}
      finally{if(version===quoteVersion){quotePending=false;updatePurchase();$('next').disabled=false;if(submitWhenReady){submitWhenReady=false;if(unitCents!==null)form.requestSubmit();}}}
    },350);
  }
  const priceCard=document.createElement('section');
  priceCard.className='priceSnapshot';
  priceCard.setAttribute('aria-label','Prijs en levering');
  priceCard.innerHTML=`
    <div class="priceSummary">
      <div class="unitHeading">Prijs per stuk <span class="saving" hidden></span></div>
      <div class="unitValue"><strong></strong><span>incl. btw</span></div>
      <small class="lastChange" hidden></small><p class="netValue"></p>
    </div>
    <div class="priceDelivery">
      <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 17H2V5h13v12H9m6-9h4l3 5v4h-1m-6 0h2"/><circle cx="6" cy="17" r="2.5"/><circle cx="19" cy="17" r="2.5"/></svg>
      <b>Verwachte levering</b><span class="arrival"></span>
    </div>`;
  priceCard.querySelector('.unitValue').setAttribute('aria-live','polite');
  priceCard.addEventListener('input',event=>event.stopPropagation());
  priceCard.addEventListener('keydown',event=>{
    if(event.key==='Enter'&&event.target.matches('#saveChoices input')){
      event.preventDefault();
      priceCard.querySelector('[data-save]').click();
    }
  });
  function syncPrice(){
    const priced=Number.isSafeInteger(unitCents)&&unitCents>0;
    const amount=priceCard.querySelector('.unitValue strong');
    if(priced&&amount.textContent!==money(unitCents)&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
      amount.animate([{opacity:.45},{opacity:1}],{duration:240});
    priceCard.querySelector('strong').textContent=priced?money(unitCents):quotePending?'Prijs ophalen…':$('quotePrice').textContent;
    priceCard.querySelector('.unitValue span').hidden=!priced;
    priceCard.querySelector('.netValue').textContent=priced?money(netPrice)+' excl. btw':$('quoteInfo').textContent;
    const badge=priceCard.querySelector('.saving');
    badge.hidden=!priced||!(Number(discount)>0);
    badge.textContent=badge.hidden?'':discount+'% korting verwerkt';
  }
  const priceObserver=new MutationObserver(syncPrice);
  for(const el of [$('quotePrice'),$('quoteInfo')])priceObserver.observe(el,{childList:true});
  syncPrice();
  form.noValidate=true;
  form.oninput=event=>{refresh(event.target);if(event.target.name==='qty')updatePurchase();else scheduleQuote(event.target);};
  installSteps(p,form,fields,controls,choices,error=>{
    if(quotePending){submitWhenReady=true;$('next').disabled=true;return;}
    if(localPrice && unitCents===null){error.textContent='Er is nog geen maatwerkprijs. De prijs wordt opnieuw opgehaald.';scheduleQuote();return;}
    if(saveToPlan){saveToPlan.click();return;}
    const rows=basket(), line=editing?.line || crypto.randomUUID();
    const row={id:p.id,line,floor:editing?.floor,room:editing?.room,qty:Number(form.elements.qty.value),values:Object.fromEntries(fields.filter(f=>!controls.get(f.key).disabled).map(f=>[f.key,val(f.key)])),choices:choices(),unitCents,delivery,discount};
    const at=rows.findIndex(r=>r.line===line);
    if(at>=0)rows[at]=row;else rows.push(row);
    if(writeCart(rows)){form.dispatchEvent(new Event('rura-added'));location.href='winkelwagen.html';}
  });
  form.querySelector('.wizardActions').before(priceCard);
  const projectRows=()=>{
    if(quotePending||!form.checkValidity()||(localPrice&&!unitCents))return [];
    return [{id:p.id,qty:form.elements.qty.valueAsNumber,values:Object.fromEntries(fields.filter(f=>!controls.get(f.key).disabled).map(f=>[f.key,val(f.key)])),choices:choices(),unitCents,delivery,discount}];
  };
  projectTools(priceCard,projectRows);
  const source=projects().find(plan=>plan.woning&&plan.id===query.get('project'));
  const original=source?.rows[Number(query.get('item'))];
  const saveToPlan=original&&shared&&encodeRows([original])===encodeRows([shared])&&original.positie!=null
    ?gebruikWoning(source,projectRows):null;
  if(saveToPlan)$('next').textContent='Bewaar in woning';
  if(studioModel(p.id)){
    const row=priceCard.querySelector('.quickTools'),nav=form.querySelector('.wizardActions');
    const share=row.querySelector('[aria-controls=shareChoices]');
    priceCard.querySelector('.unitHeading').append(share);
    const details=document.createElement('button');
    details.type='button';details.className='priceToggle';details.textContent='Prijsdetails';
    details.setAttribute('aria-expanded','false');
    details.setAttribute('aria-controls','unitBreakdown deliveryEstimate');
    priceCard.querySelector('.netValue').id='unitBreakdown';
    priceCard.querySelector('.priceDelivery').id='deliveryEstimate';
    priceCard.querySelector('.unitValue').append(details);
    details.onclick=()=>details.setAttribute('aria-expanded',String(priceCard.classList.toggle('expandedPrice')));
    share.setAttribute('aria-label','Uitvoering delen');
    row.querySelector('[aria-controls=saveChoices]').setAttribute('aria-label','Bewaren');
    priceCard.querySelector('.priceSummary').after(priceCard.querySelector('#shareChoices'));
    row.querySelector('[data-pdf]').lastChild.textContent='Offerte';
    row.append(nav.querySelector('.forwardStep'),$('next'));
    const back=nav.querySelector('.backStep');
    form.querySelector('.stepHeader').prepend(back);
    nav.hidden=true;
  }
  const updateBar=installPurchaseBar(p,saveToPlan?'Bewaar in woning':editing?'Wijzigingen bewaren':'In winkelwagen');
  if(p.id===1181){
    const outside=controls.get('prod_color_profile_exterior');
    const sash=controls.get('prod_color_moving_part_profile_exterior');
    const match=document.createElement('button');
    match.type='button';match.className='matchSash';
    function updateMatch(){
      match.hidden=outside.value===sash.value||!profileColor(outside.value);
      match.textContent='Vleugel ook in '+outside.value;
    }
    match.onclick=()=>{
      sash.value=outside.value;
      sash.dispatchEvent(new Event('input',{bubbles:true}));
      sash.focus({preventScroll:true});
    };
    sash.closest('.originalRow').append(match);
    outside.addEventListener('input',updateMatch);sash.addEventListener('input',updateMatch);updateMatch();
  }
  const specs=document.createElement('details');
  specs.className='technicalDetails';specs.open=true;
  specs.innerHTML='<summary>Uw uitvoering en technische gegevens</summary><dl class="currentSpecs"></dl>';
  const links=document.createElement('div');links.className='specLinks';
  if(architecture(p))links.innerHTML='<a href="assets/meetblad.pdf" download>Meetblad (PDF)</a><a href="advies.html#montage">Montage in beeld</a>';
  if(controls.has('prod_profile_types'))links.insertAdjacentHTML('beforeend','<a href="assets/profielen.pdf" download>Profieldoorsneden (PDF)</a>');
  const exportButton=document.createElement('button');exportButton.type='button';exportButton.textContent='Specificaties downloaden';
  exportButton.onclick=()=>{
    const text=[p.name,'',...choices().map(([name,value])=>name+' — '+value),'','Rura Kozijnen · 010 303 00 05'].join('\r\n');
    const url=URL.createObjectURL(new Blob(['\uFEFF',text],{type:'text/plain;charset=utf-8'}));
    const a=document.createElement('a');a.href=url;a.download='Rura-'+p.id+'-uitvoering.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);
  };
  links.append(exportButton);specs.append(links);form.parentElement.after(specs);
  installVisualTools(p,controls,form);
  // A failed illustration download must not interrupt pricing or measurement help.
  if(typeof installChoiceGuides==='function')installChoiceGuides(p,controls,form);
  installMeasurements(form,p);
  for(const [key,control] of controls)if(key.endsWith('type_of_glass'))installGlassAdvice(p,control);
  if(localPrice)installPriceChecks();
  const whatsapp=form.querySelector('[data-wa]');
  whatsapp.textContent='Advies via WhatsApp · kies ontvanger';
  refresh();scheduleQuote();
}
