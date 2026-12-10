function configureModel(p){
  const fields=maatwerk.models[p.id].map(i=>maatwerk.fields[i]);
  const dimensions=['prod_external_width_in_mm','prod_external_height_in_mm'];
  const editing=basket().find(row=>row.line && row.line===query.get('bewerken') && row.id===p.id);
  const old=editing?.values||{};
  function group(key){
    if(dimensions.includes(key)||/bovenlicht|hart_stijl|prod_verdeling|positie_van/.test(key))return 'Maatvoering';
    if(/glas|glass|spouw|ventilation|rooster/.test(key))return 'Glas en ventilatie';
    if(/profiel|profile|color|lak|product_scale|door_types/.test(key))return 'Profiel en kleur';
    return 'Uitvoering';
  }
  const stages=['Maatvoering','Profiel en kleur','Glas en ventilatie','Uitvoering'].filter(title=>fields.some(f=>group(f.key)===title)).concat('Controleren');
  const controls=new Map();
  function control(f){
    let value=old[f.key]??f.value??'';
    if(f.kind==='number' && value!=='' && old[f.key]==null)value=Math.max(Number(f.min??-Infinity),Math.min(Number(f.max??Infinity),Number(value)));
    const name=escapeText(f.key);
    const attrs=' name="'+name+'"'+(f.required?' required':'');
    const input=f.kind==='select' ? '<select'+attrs+'>'+f.options.map((o,i)=>'<option data-code="'+escapeText(f.codes[i])+'"'+(o===value?' selected':'')+'>'+escapeText(o)+'</option>').join('')+'</select>' :
      '<input type="'+f.kind+'"'+attrs+' value="'+escapeText(value)+'"'+['min','max','step'].filter(k=>f[k]!=null).map(k=>' '+k+'="'+escapeText(f[k])+'"').join('')+'>';
    return '<label>'+escapeText(f.label)+input+(f.min!=null&&f.max!=null?'<span class="fieldHint">'+f.min+' – '+f.max+' mm</span>':'')+'</label>';
  }
  const forms=stages.map((title,i)=>'<fieldset data-stage="'+i+'" hidden><legend>'+title+'</legend>'+(title==='Controleren'?'<dl id="review"></dl><label class="qty">Aantal<input type="number" name="qty" value="'+(editing?.qty||1)+'" min="1" max="99" required></label>':fields.filter(f=>group(f.key)===title).map(control).join(''))+'</fieldset>').join('');
  screen.innerHTML=crumbs(p.name,p.cat,sections[p.cat].find(s=>belongs(p,s)))+'<div class="configTitle"><small>'+groups[p.cat]+'</small><h1>'+escapeText(p.name)+' samenstellen</h1></div><div class="productLayout configurator"><aside class="productGallery"><figure class="productPhoto"><div class="drawing"><img src="'+p.img+'" alt="'+escapeText(p.name)+'"></div><figcaption id="measures"></figcaption></figure><div class="quote"><strong id="quotePrice">Vanaf '+money(p.price)+'</strong><p id="quoteInfo">Catalogusprijs. De definitieve maatwerkprijs wordt bij Rura berekend.</p></div><details class="galleryExtra"><summary>Sfeerbeeld van deze categorie</summary>'+categoryPhoto(p.cat)+'</details></aside><form id="orderForm"><div class="progressHead"><span id="stageCount"></span><progress id="progress" max="'+stages.length+'"></progress></div>'+forms+'<div class="stepButtons"><button id="prev" type="button">Terug</button><button class="cta" id="next" type="submit"></button></div><a class="textLink" href="'+escapeText(p.url)+'">Open dit model bij Rura ↗</a></form></div>';
  const form=$('orderForm'), panels=[...form.querySelectorAll('fieldset')];
  for(const f of fields)controls.set(f.key,form.elements.namedItem(f.key));
  const paintModel=architecture(p)?productViewer(p,controls):null;
  let step=0,quoteVersion=0,priceTimer,unitCents=null,quotePending=false;
  const localPrice=location.hostname==='127.0.0.1' && location.port==='8786';
  function val(k){return controls.get(k)?.value||'';}
  function code(k){const c=controls.get(k);return c?.selectedOptions?.[0]?.dataset.code||c?.value||'';}
  function choices(){
    return fields.filter(f=>!controls.get(f.key).disabled && val(f.key)).map(f=>[f.label,val(f.key)]);
  }
  function conditional(key,enabled){
    const c=controls.get(key);
    if(c){c.disabled=!enabled;c.closest('label').hidden=!enabled;}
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
    $('review').innerHTML=choices().map(([k,v])=>'<div><dt>'+escapeText(k)+'</dt><dd>'+escapeText(v)+'</dd></div>').join('');
  }
  function showStep(index,focus){
    step=index;
    panels.forEach((panel,i)=>panel.hidden=i!==step);
    $('stageCount').textContent='Stap '+(index+1)+' van '+stages.length;
    $('next').disabled=index===stages.length-1 && quotePending;
    $('progress').value=index+1;$('prev').hidden=index===0;
    $('next').textContent=index===stages.length-1?(editing?'Wijzigingen bewaren':'In winkelwagen')+' →':'Verder naar '+stages[index+1].toLowerCase()+' →';
    refresh();
    if(focus){const legend=panels[index].querySelector('legend');legend.tabIndex=-1;legend.focus();legend.scrollIntoView({block:'center'});}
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
      finally{if(version===quoteVersion){quotePending=false;if(step===stages.length-1)$('next').disabled=false;}}
    },350);
  }
  form.noValidate=true;
  form.oninput=event=>{refresh(event.target);if(event.target.name!=='qty')scheduleQuote();};
  $('prev').onclick=()=>showStep(step-1,true);
  form.onsubmit=e=>{
    e.preventDefault();
    const last=step===stages.length-1;
    const invalid=[...(last?form:panels[step]).querySelectorAll('input,select')].find(c=>!c.disabled&&!c.validity.valid);
    if(invalid){showStep(Number(invalid.closest('fieldset').dataset.stage),false);invalid.reportValidity();return;}
    if(!last){showStep(step+1,true);return;}
    if(quotePending){$('next').disabled=true;return;}
    const rows=basket(), line=editing?.line || crypto.randomUUID();
    const row={id:p.id,line,qty:Number(form.elements.qty.value),values:Object.fromEntries(fields.filter(f=>!controls.get(f.key).disabled).map(f=>[f.key,val(f.key)])),choices:choices(),unitCents};
    const at=rows.findIndex(r=>r.line===line);
    if(at>=0)rows[at]=row;else rows.push(row);
    writeCart(rows);location.href='winkelwagen.html';
  };
  showStep(0,false);scheduleQuote();
}
