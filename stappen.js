const stepNames=['Model','Afmetingen','Afwerking','Opties','Glas','Overzicht'];
function defaultStep(key){
  if(['prod_profile_types','door_types'].includes(key))return 0;
  if(/external_|verdeling|draairichting|positie_van|product_scale|hoogte_bovenlicht|hart_stijl/.test(key))return 1;
  if(key!=='ventilation_grille_ral_color' && /color|type_lak/.test(key))return 2;
  if(/type_of_glass|spouwbreedte/.test(key))return 4;
  return 3;
}
function installSteps(product,form,fields,controls,choices,accept){
  const stepOf=key=>product.id===1181&&key==='prod_draairichting__volgorde'?0:defaultStep(key);
  const panel=form.querySelector('.orderBottom');
  const box=document.createElement('div');box.className='stepTop';
  box.innerHTML='<div class="stepHeader"><span class="stepMeta" aria-live="polite"></span></div><div class="stepRail" aria-label="Configuratiestappen"></div><h2></h2>';
  form.prepend(box);
  const model=document.createElement('div');model.className='modelChoice';
  model.innerHTML='<details><summary>Ander model kiezen</summary><label>Productfamilie<select></select></label><label>Model<select></select></label><p class="modelNote"></p><button type="button" class="changeModel">Open dit model</button></details>';
  box.after(model);
  const [family,modelSelect]=model.querySelectorAll('select');
  family.innerHTML=Object.entries(groups).filter(([id])=>id!=='zaagbladen').map(([id,title])=>'<option value="'+id+'">'+title+'</option>').join('');
  family.value=product.cat;
  function showModels(){
    modelSelect.innerHTML=products.filter(p=>p.cat===family.value && maatwerk.models[p.id]?.length).map(p=>'<option value="'+p.id+'">'+escapeText(p.name)+'</option>').join('');
  }
  showModels();modelSelect.value=product.id;
  const openModel=model.querySelector('.changeModel');
  function retainedSizes(){
    const target=byId(modelSelect.value),params=new URLSearchParams();
    for(const [index,limit] of modelLimits(target).entries()){
      const value=Number(controls.get(dimensionKeys[index])?.value);
      if(limit&&Number.isSafeInteger(value)&&value>=Number(limit.min)&&value<=Number(limit.max))params.set(index===0?'breedte':'hoogte',value);
    }
    return params;
  }
  function modelNotice(){
    openModel.disabled=Number(modelSelect.value)===product.id;
    model.querySelector('.modelNote').textContent=openModel.disabled?'Dit is uw huidige model.':retainedSizes().size===2?'Uw breedte en hoogte passen ook bij dit model. De overige opties stelt u opnieuw in.':'Alleen passende maten worden meegenomen. Controleer de maten en kies de opties voor uw nieuwe model.';
  }
  model.querySelector('details').ontoggle=modelNotice;
  family.onchange=()=>{showModels();modelNotice();};
  modelSelect.onchange=modelNotice;
  openModel.onclick=()=>{const sizes=retainedSizes();location.href=itemUrl(modelSelect.value)+(sizes.size?'&'+sizes:'');};
  modelNotice();
  for(const field of fields){
    const c=controls.get(field.key), row=c.closest('.originalRow');row.dataset.phase=stepOf(field.key);
    installFieldGuide(field,c,row,product);
    if(field.key==='door_types'){
      const models=document.createElement('div');models.className='doorChoices';
      models.setAttribute('role','group');models.setAttribute('aria-label','Kies het deurmodel');
      for(const option of c.options){
        const id=Object.hasOwn(doorPanels,option.value)?doorPanels[option.value]:null;
        if(!id)continue;
        const b=document.createElement('button');b.type='button';b.dataset.model=option.value;
        b.innerHTML='<img loading="lazy" src="assets/catalogus/'+id+'.webp" alt=""><span>'+escapeText(option.value)+'</span>';
        b.onclick=()=>{c.value=option.value;c.dispatchEvent(new Event('input',{bubbles:true}));};
        models.append(b);
      }
      const sync=()=>{for(const b of models.children)b.setAttribute('aria-pressed',String(b.dataset.model===c.value));};
      c.addEventListener('input',sync);sync();row.append(models);
    }
    if(stepOf(field.key)!==2 || !/color/.test(field.key) || !field.options)continue;
    const palette=document.createElement('div');palette.className='swatches';
    function paint(){
      const samples={'antraciet-houtnerf': 'assets/origineel/cdc43fa21-rura-kleur-antraciet-houtnerf-300x300.jpg', 'zwart-glad': 'assets/origineel/a1669953c-rura-kleur-zwart-glad-300x300.jpg', 'wit-houtnerf': 'assets/origineel/5c40ca197-rura-kleur-wit-houtnerf-300x300.jpg', 'donkerblauw-houtnerf': 'assets/origineel/943f6329b-rura-kleur-donkerblauw-houtnerf-300x300.jpg', 'antraciet-glad': 'assets/origineel/c5dca0fe1-rura-kleur-antraciet-glad-300x300.jpg', 'donkergroen-houtnerf': 'assets/origineel/d365b6964-rura-kleur-donkergroen-houtnerf-300x300.jpg', 'creme-glad': 'assets/origineel/3c8673571-rura-kleur-creme-glad-300x300.jpg', 'wit-glad': 'assets/origineel/98c0f3e29-rura-kleur-wit-glad-300x300.jpg'};
      const sample=value=>samples[value.toLowerCase().replace(/[()]/g,'').trim().replace(/ +/g,'-')];
      const selected=profileColor(c.value);
      palette.innerHTML='<span class="selectedColor" style="--swatch:'+(selected||'transparent')+'">'+escapeText(c.value)+'</span>';
      if(sample(c.value))palette.firstElementChild.style.setProperty('--swatch','url("'+sample(c.value)+'") center/cover');
      const more=document.createElement('details');more.innerHTML='<summary>Alle kleurstalen</summary>';more.className='allColors';
      const paletteGrid=document.createElement('div');more.append(paletteGrid);
      const expanded=palette.dataset.expanded==='true';more.open=expanded;
      for(const [index,value] of field.options.entries()){
        const hue=profileColor(value);if(!hue)continue;
        const b=document.createElement('button');b.type='button';b.title=value;b.setAttribute('aria-label',field.label+' · '+value);b.setAttribute('aria-pressed',String(c.value===value));b.style.setProperty('--swatch',sample(value)?'url("'+sample(value)+'") center/cover':hue);
        b.onclick=()=>{c.value=value;c.dispatchEvent(new Event('input',{bubbles:true}));};(index<10?palette:paletteGrid).append(b);
      }
      if(paletteGrid.children.length){
        const search=document.createElement('input');search.type='search';search.placeholder='Zoek op kleurnaam of RAL-code';
        search.setAttribute('aria-label','Zoek kleur voor '+field.label);
        const status=document.createElement('small');status.setAttribute('role','status');
        search.oninput=event=>{
          event.stopPropagation();
          const term=search.value.toLowerCase().trim();
          let count=0;
          for(const chip of palette.querySelectorAll('button')){
            chip.hidden=!(chip.dataset.color||chip.title).toLowerCase().includes(term);
            if(!chip.hidden)count++;
          }
          status.textContent=term?count+' kleurstalen gevonden':'';
        };
        search.onkeydown=event=>{if(event.key==='Enter')event.preventDefault();};
        more.ontoggle=()=>{
          palette.dataset.expanded=String(more.open);
          if(!more.open){search.value='';search.dispatchEvent(new Event('input'));}
        };
        more.insertBefore(search,paletteGrid);more.append(status);palette.append(more);
      }
    }
    row.append(palette);c.addEventListener('input',paint);paint();
  }
  const stages=[1,0,2,4,3,5].map(i=>({name:stepNames[i],i})).filter(s=>s.i===5||fields.some(f=>stepOf(f.key)===s.i));
  const review=document.createElement('dl');review.className='choiceReview';panel.before(review);
  const checklist=document.createElement('section');
  checklist.className='orderCheck';
  checklist.innerHTML='<strong>Controle vóór bestellen</strong><span role="status"></span><progress></progress>';
  const checks=[
    ['Bestelmaat in millimeters gecontroleerd',/external_|verdeling|positie_van|hoogte_bovenlicht|hart_stijl/],
    ['Draai- of schuifrichting gecontroleerd',/draairichting/],
    ['Kleur en afwerking gecontroleerd',/color|type_lak/],
    ['Glaskeuze en uitvoering gecontroleerd',/type_of_glass|spouwbreedte/],
    ['Aantal en overige opties gecontroleerd',/.*/]
  ];
  const progress=checklist.querySelector('progress');
  function updateChecks(){
    const boxes=checklist.querySelectorAll('input');
    const count=checklist.querySelectorAll(':checked').length;
    progress.max=boxes.length;progress.value=count;
    checklist.querySelector('span').textContent=count+' van '+boxes.length;
  }
  for(const [title,pattern] of checks){
    if(!fields.some(field=>pattern.test(field.key)))continue;
    const label=document.createElement('label');
    const input=document.createElement('input');input.type='checkbox';
    input.oninput=event=>{event.stopPropagation();updateChecks();};
    label.append(input,title);checklist.append(label);
    form.addEventListener('input',event=>{
      if(pattern.test(event.target.name)){input.checked=false;updateChecks();}
    });
  }
  updateChecks();
  const contents=deliveryContents(product,fields,controls,form);
  review.after(contents,checklist);
  const error=document.createElement('p');error.className='inputError';error.setAttribute('role','alert');panel.before(error);
  const actions=document.createElement('div');actions.className='wizardActions';
  actions.innerHTML='<button type="button" class="backStep">Terug</button><button type="button" class="cta forwardStep"></button>';
  form.append(actions);const back=actions.firstElementChild,next=actions.lastElementChild;
  const submit=$('next');actions.append(submit);
  let current=0,allFields=false,editingReview=false;
  const completed=new Set();
  const modeSwitch=document.createElement('div');modeSwitch.className='formModes';
  modeSwitch.innerHTML='<button type="button">Alle opties</button><button type="button">Stap voor stap</button>';
  box.querySelector('.stepHeader').append(modeSwitch);
  function updateReview(){
    const values=choices();
    review.replaceChildren();
    for(const [index,stage] of stages.entries()){
      const labels=new Set(fields.filter(f=>stepOf(f.key)===stage.i).map(f=>f.label));
      const rows=values.filter(([label])=>labels.has(label));
      if(!rows.length)continue;
      const group=document.createElement('div');group.className='reviewGroup';
      group.innerHTML='<dt>'+stage.name+'</dt><dd><button type="button" aria-label="Wijzig '+stage.name.toLowerCase()+'">Wijzig</button></dd>';
      group.querySelector('button').onclick=()=>{allFields=false;editingReview=true;show(index,true);};
      review.append(group);
      for(const [key,value] of rows){
        const row=document.createElement('div');
        row.innerHTML='<dt>'+escapeText(key)+'</dt><dd>'+escapeText(value)+'</dd>';
        review.append(row);
      }
    }
  }
  modeSwitch.firstElementChild.onclick=()=>{editingReview=false;allFields=true;show(0,false);};
  modeSwitch.lastElementChild.onclick=()=>{editingReview=false;allFields=false;show(0,false);};
  form.addEventListener('input',()=>{if(allFields)updateReview();});

  const recapBox=document.createElement('details');
  recapBox.className='stepRecap';
  recapBox.innerHTML='<summary>Uw eerdere keuzes</summary><div></div>';
  box.querySelector('h2').before(recapBox);
  function recap(){
    const list=recapBox.lastElementChild;
    list.replaceChildren();
    for(let i=0;i<current;i++){
      if(!completed.has(i))continue;
      const stage=stages[i];
      const options=fields.filter(f=>stepOf(f.key)===stage.i).map(f=>controls.get(f.key)).filter(c=>!c.disabled&&c.value);
      const summary=stage.i===1 ? dimensionKeys.map(k=>controls.get(k)?.value).join(' × ')+' mm' :
        [...new Set(options.map(c=>c.value))].join(' · ');
      if(!summary)continue;
      const b=document.createElement('button');
      b.type='button';
      b.innerHTML='<b>'+stage.name+'</b><span>'+escapeText(summary)+'</span><u>Wijzig</u>';
      b.title=options.map(c=>fields.find(f=>controls.get(f.key)===c).label+' · '+c.value).join('\n');
      b.onclick=()=>{editingReview=false;show(i,true)};
      list.append(b);
    }
    recapBox.hidden=allFields||current===stages.length-1||!list.children.length;
    recapBox.open=false;
  }
  const rail=box.querySelector('.stepRail');
  stages.forEach(({name},i)=>{const b=document.createElement('button');b.type='button';b.title=name;
    const label={Afmetingen:'Maat',Afwerking:'Kleur',Overzicht:'Check'}[name]||name;
    b.innerHTML='<span class="stepIndex">'+(i+1)+'</span><span class="stepLabel">'+label+'</span>';b.setAttribute('aria-label','Stap '+(i+1)+' · '+name);b.onclick=()=>{if(i<current||validate(false)){editingReview=false;show(i,true);}};rail.append(b);});
  function show(index,focus){
    const previousY=window.scrollY;
    current=index;const phase=stages[index].i,last=allFields||phase===5;
    modeSwitch.firstElementChild.setAttribute('aria-pressed',String(allFields));
    modeSwitch.lastElementChild.setAttribute('aria-pressed',String(!allFields));
    box.classList.toggle('allFields',allFields);
    
    for(const row of form.querySelectorAll('[data-phase]'))row.classList.toggle('otherStep',!allFields && Number(row.dataset.phase)!==phase);
    model.hidden=!allFields && phase!==0;review.hidden=contents.hidden=checklist.hidden=!last;
    recap();
    form.dataset.currentStep=String(current);
    if(focus)form.dispatchEvent(new Event('rura-step'));
    if(last)updateReview();
    panel.querySelector('.quantityControls').hidden=!last;form.querySelector('.montage').hidden=!last;
    back.hidden=allFields||!index;next.hidden=last;submit.hidden=!last;
    if(!last)next.textContent=editingReview?'Terug naar overzicht':'Verder naar '+stages[index+1].name.toLowerCase();
    box.querySelector('.stepMeta').textContent='Stap '+(index+1)+' van '+stages.length;
    box.querySelector('h2').textContent=allFields?'Stel uw uitvoering samen':['Model en profiel','Maat en uitvoering','Kleur en afwerking','Extra opties','Beglazing','Uw samenstelling'][phase];
    [...rail.children].forEach((b,i)=>{b.disabled=false;b.classList.toggle('passed',i===index||completed.has(i));if(i===index)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');});
    for(const heading of form.querySelectorAll('.sectionTitle'))heading.hidden=!allFields;
    panel.hidden=!last;
    form.classList.toggle('showTotal',last);
    form.classList.toggle('showAll',allFields);
    error.textContent='';
    if(focus&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
      box.querySelector('h2').animate([{opacity:.4,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:190});
    if(focus){box.querySelector('h2').tabIndex=-1;box.querySelector('h2').focus({preventScroll:true});const header=document.querySelector('header');
      const inset=getComputedStyle(header).position==='sticky'?header.getBoundingClientRect().height:0;
      const top=window.scrollY+box.getBoundingClientRect().top;
      if(studioModel(product.id)){
        const hidden=top-previousY<inset-8;
        if(hidden||Math.abs(window.scrollY-previousY)>1){
          window.scrollTo({top:hidden?top-inset-6:previousY,behavior:hidden&&!matchMedia('(prefers-reduced-motion: reduce)').matches?'smooth':'instant'});
        }
      }else window.scrollTo({top:top-inset-12,behavior:'instant'});
    }
  }
  function validate(all){
    const bad=[...controls.values(),form.elements.qty].find(c=>!c.disabled && !c.validity.valid && (all || Number(c.closest('[data-phase]')?.dataset.phase)===stages[current].i));
    if(!bad){if(!allFields)completed.add(current);return true;}
    const i=bad===form.elements.qty?stages.length-1:stages.findIndex(s=>s.i===Number(bad.closest('[data-phase]')?.dataset.phase));if(all&&i>=0)show(i,false);
    const f=fields.find(f=>f.key===bad.name);
    const message=bad.validity.customError?bad.validationMessage:bad.validity.valueMissing?'Vul dit veld in.':f?.min && f?.max?'Kies een maat tussen '+f.min+' en '+f.max+' mm.':'Vul een geldig aantal in.';
    error.textContent=(f?.label||'Aantal')+' · '+message;const focusTarget=bad.closest('.originalRow')?.querySelector('.visualOptions button[aria-pressed=true],.optionSet button[aria-pressed=true]')||bad;focusTarget.focus();bad.setAttribute('aria-invalid','true');return false;
  }
  form.addEventListener('input',e=>{e.target.removeAttribute('aria-invalid');error.textContent='';});
  back.onclick=()=>show(current-1,true);next.onclick=()=>{if(!validate(false))return;const target=editingReview?stages.length-1:current+1;editingReview=false;show(target,true);};
  form.onsubmit=e=>{e.preventDefault();if(e.submitter?.id!=='stickyPurchase' && !allFields && current<stages.length-1){next.click();return;}if(validate(true))accept(error);};
  const resume=query.has('hervatten')&&location.hash.startsWith('#keuze=')&&sharedRows().some(r=>r.id===product.id)?Number(query.get('stap')):0;
  if(Number.isInteger(resume)&&stages[resume]){
    for(let i=0;i<resume;i++)completed.add(i);
    show(resume,false);
  }else show(0,false);
}

// Use the actual, enabled choices. A drawing is not a packing slip.
function deliveryContents(product,fields,controls,form){
  const box=document.createElement('details');
  box.className='deliveryContents';
  box.innerHTML='<summary>Wat wordt er meegeleverd?</summary><div></div><p>Controleer het beslag en de losse onderdelen op de definitieve offerte. Transport en montage vraagt u apart aan.</p>';
  const list=box.querySelector('div');
  function line(label,description,src){
    const row=document.createElement('div');
    row.innerHTML=(src?'<img alt="" src="'+src+'">':'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10M8 4l9 5v5"/></svg>')+
      '<span><b>'+escapeText(label)+'</b>'+escapeText(description)+'</span>';
    list.append(row);
  }
  function update(){
    if(!box.open)return;
    list.replaceChildren();
    const size=dimensionKeys.map(k=>controls.get(k)?.value).join(' × ')+' mm';
    line(product.name,size,productImage(product));
    for(const f of fields){
      const c=controls.get(f.key);
      if(c.disabled||!c.value||/^(nee|geen|zonder)( |$)/i.test(c.value))continue;
      if(f.key.endsWith('type_of_glass')){
        const id=/triple/i.test(c.value)?2981:/HR\+\+/i.test(c.value)?2979:null;
        line(f.label,c.value,id?productImage(byId(id)):null);
      }else if(['prod_kruk','type_cilinder','prod_brievenbus','ventilation_grille','ventilation_grille_for_glass_products','prod_inzethor','onderdorpel_types','stangbediening_rooster','u_rubber_rooster'].includes(f.key))line(f.label,c.value);
    }
  }
  box.ontoggle=update;
  form.addEventListener('input',update);
  return box;
}
