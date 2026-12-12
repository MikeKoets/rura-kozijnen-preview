const localShop=location.origin==='http://127.0.0.1:8786';
const draftKey='rura-ontwerp-v1';
const historyKey='rura-bestellingen-v1';
const paymentMethods='iDEAL, creditcard, Apple Pay, Klarna, in3 en Pay by Bank';

function formRow(product,form){
  const values={};
  for(const i of maatwerk.models[product.id]){
    const field=maatwerk.fields[i],input=form.elements.namedItem(field.key);
    if(!input.disabled)values[field.key]=input.value;
  }
  return {id:product.id,values,qty:form.elements.qty.valueAsNumber};
}
function installDraft(product,form){
  if(query.has('bewerken')||query.has('project'))return;
  function remember(){
    if(!form.checkValidity())return;
    const row=formRow(product,form);
    const code=encodeRows([row]);
    if(decodeRows(code).length)storeData(draftKey,{id:product.id,code,step:form.dataset.currentStep});
  }
  form.addEventListener('input',remember);
  form.addEventListener('rura-step',remember);
  const onAdded=()=>{
    if(read(draftKey,{})?.id===product.id)try{localStorage.removeItem(draftKey);}catch{}
    trackShop('add_to_cart',{model_id:product.id});
  };
  form.addEventListener('rura-added',onAdded);
}

function showResume(){
  const draft=read(draftKey,null);
  if(!draft||!byId(draft.id)||typeof draft.code!=='string'||!/^[\w-]+$/.test(draft.code))return;
  if(page==='product'&&(location.hash||query.has('bewerken')||query.has('breedte')||+query.get('id')!==draft.id))return;
  const anchor=page==='index'?document.querySelector('.architectureHero'):screen.querySelector('h1');
  if(!anchor)return;
  const panel=document.createElement('div');
  panel.className='resumePanel wrap';
  const link=document.createElement('a');
  link.id='resumeDesign';
  link.textContent='Verder met uw ontwerp · '+byId(draft.id).name;
  link.href=itemUrl(draft.id)+'&hervatten=1&stap='+(Number(draft.step)||0)+'#keuze='+draft.code;
  const remove=document.createElement('button');
  remove.textContent='Vergeten';
  remove.onclick=()=>{try{localStorage.removeItem(draftKey);}catch{}panel.remove()};
  panel.append(link,remove);
  anchor.after(panel);
}

function shippingBox(parent,getRows){
  const box=document.createElement('details');
  box.className='shippingBox';
  box.innerHTML=`<summary>Levering en transportkosten</summary>
    <label>Nederlandse postcode<input autocomplete="postal-code" maxlength="7" placeholder="3194 DJ"></label>
    <button type="button">Controleer postcode</button><output aria-live="polite"></output>
    <small>De garantie verschilt per fabrikant en product. <a href="https://rurakozijnen.nl/algemene-voorwaarden/">Bekijk de voorwaarden</a></small>`;
  const input=box.querySelector('input'),out=box.querySelector('output');
  input.oninput=()=>out.replaceChildren();
  input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();box.querySelector('button').click()}};
  box.querySelector('button').onclick=()=>{
    const postcode=input.value.trim().toUpperCase().replace(/\s/g,'');
    if(!/^[1-9]\d{3}[A-Z]{2}$/.test(postcode)){
      out.textContent='Vul vier cijfers en twee letters in, bijvoorbeeld 3194 DJ.';input.focus();return;
    }
    const rows=getRows();
    if(!rows.length){out.textContent='Controleer eerst uw maten en opties.';return;}
    const code=postcode.slice(0,4)+' '+postcode.slice(4);
    const periods=[...new Set(rows.map(r=>deliveryText(r.delivery)).filter(t=>t!=='Op aanvraag'))];
    const tariff=window.ruraTransport?.find(t=>postcode.startsWith(t.prefix)&&Number.isSafeInteger(t.cents)&&t.cents>=0);
    out.textContent=code+' · '+(tariff?money(tariff.cents)+' transport incl. btw':'Transporttarief op aanvraag')+
      (periods.length?' · Productlevertijd '+periods.join(', '):'')+'. ';
    const link=document.createElement('a');
    link.textContent='Vraag bezorgkosten en leverdatum aan';
    let body='Graag ontvang ik de bezorgkosten en leverdatum voor '+code+'.\n';
    for(const row of rows){
      const size=[row.values?.prod_external_width_in_mm,row.values?.prod_external_height_in_mm].filter(Boolean).join(' × ');
      body+=row.qty+' × '+byId(row.id).name+' '+size+(size?' mm':'')+'\n';
    }
    link.href='mailto:info@rurakozijnen.nl?subject=Bezorging%20'+encodeURIComponent(code)+'&body='+encodeURIComponent(body);
    if(!tariff)out.append(link);
  };
  if(!window.ruraTransport?.length){
    box.querySelector('button').textContent='Maak bezorgaanvraag';
    box.querySelector('summary').textContent='Transportkosten opvragen';
  }
  parent.append(box);
}

function checkoutExtras(){
  const summary=screen.querySelector('.summary');
  if(!summary||summary.querySelector('.shippingBox'))return;
  shippingBox(summary,basket);
  if(page==='winkelwagen'){
    const check=document.createElement('details');
    check.className='orderAdvice';
    check.innerHTML='<summary>Uw bestelling laten controleren?</summary><p>Vraag Rura om uw maten, draairichting en opties na te kijken. U verstuurt zelf de aanvraag. Wacht op antwoord voordat u bestelt.</p>';
    const rows=basket();
    const mail=document.createElement('a');
    mail.textContent='Vraag controle aan per e-mail';
    try{
      const body='Beste Rura, kunt u mijn bestelling nakijken en aangeven of er nog gegevens ontbreken?\n'+shareUrl(rows);
      mail.href='mailto:info@rurakozijnen.nl?subject=Controle%20voor%20bestelling&body='+encodeURIComponent(body);
      if(mail.href.length>1900)throw Error();
    }catch{
      mail.href='mailto:info@rurakozijnen.nl?subject=Controle%20voor%20bestelling';
      mail.textContent='Mail Rura en voeg uw offerte als PDF toe';
    }
    check.append(mail);summary.querySelector('.shippingBox').before(check);
  }
  const payment=document.createElement('small');
  payment.className='methodNote';
  payment.textContent='Bij Rura kunt u afhankelijk van uw bestelling betalen met '+paymentMethods+'. In deze preview vindt geen betaling plaats.';
  const submit=screen.querySelector('#checkout button, .summary > a.cta');
  if(submit)submit.before(payment);
  if(page==='winkelwagen'){
    const request=document.createElement('a');
    request.className='requestOrder';
    request.textContent='Vraag een definitieve offerte aan';
    try{
      const body='Beste Rura,\n\nGraag ontvang ik een offerte voor deze samenstelling, inclusief levertijd en transportkosten.\n'+shareUrl(basket());
      request.href='mailto:info@rurakozijnen.nl?subject=Offerte%20maatwerk&body='+encodeURIComponent(body);
      if(request.href.length>1900)throw Error();
    }catch{
      request.href='https://rurakozijnen.nl/contact/';
      request.textContent='Bespreek uw project met Rura';
    }
    submit.after(request);
  }
  if(page==='afrekenen'&&localShop){
    fetch('/api/team').then(r=>r.json()).then(data=>{
      if(!data.user||!submit.isConnected)return;
      const label=document.createElement('label');
      label.className='teamShare';
      label.innerHTML='<input type="checkbox" id="teamOrder"> Deel deze testbestelling met team '+escapeText(data.team);
      label.firstChild.dataset.team=data.team;
      submit.before(label);
    }).catch(()=>{});
  }
}

async function completePreview(form,rows){
  const button=form.querySelector('button');
  if(button.disabled)return;
  button.disabled=true;
  const order={number:form.dataset.number||'R-'+Date.now().toString(36).toUpperCase(),rows};
  form.dataset.number=order.number;
  const share=$('teamOrder');
  if(share?.checked){
    try{
      const response=await fetch('/api/team',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({action:'order',team:share.dataset.team,...order})});
      if(!response.ok)throw Error();
    }catch{
      let note=form.querySelector('[role=alert]');
      if(!note){note=document.createElement('p');note.role='alert';button.before(note)}
      note.textContent='Delen met uw team is mislukt. Meld u opnieuw aan of schakel delen uit.';
      button.disabled=false;return;
    }
  }
  const history=read(historyKey,[]);
  const previous=Array.isArray(history)?history.filter(o=>o.number!==order.number):[];
  if(!storeData('rura-testorder',order)||!storeData(historyKey,[order,...previous].slice(0,20))){
    button.disabled=false;return;
  }
  if(JSON.stringify(rows)!==JSON.stringify(basket())){location.replace('winkelwagen.html');return;}
  if(writeCart([]))location.replace('bevestiging.html');
  else button.disabled=false;
}

function previousOrders(){
  const orders=read(historyKey,[]);
  if(!Array.isArray(orders)||!orders.length||screen.querySelector('.previousOrders'))return;
  const panel=document.createElement('details');
  panel.className='previousOrders';
  panel.innerHTML='<summary>Mijn testbestellingen op dit apparaat ('+orders.length+')</summary>';
  for(const order of orders){
    const row=document.createElement('p');
    row.textContent=order.number+' · Testbestelling ontvangen';
    const link=document.createElement('a');
    link.href='projecten.html#keuze='+encodeRows(order.rows);
    link.textContent='Opnieuw samenstellen';
    const reorder=document.createElement('button');reorder.type='button';reorder.textContent='Nabestellen';
    reorder.onclick=async()=>{
      reorder.disabled=true;
      try{
        const items=await priceProject(order.rows);
        if(writeCart([...basket(),...items]))location.href='winkelwagen.html';
      }catch{reorder.textContent='Prijzen niet beschikbaar. Probeer opnieuw.';}
      finally{reorder.disabled=false;}
    };
    row.append(link,reorder);panel.append(row);
  }
  const remove=document.createElement('button');
  remove.textContent='Geschiedenis wissen';
  remove.onclick=()=>{
    if(!remove.dataset.confirm){remove.dataset.confirm='1';remove.textContent='Definitief wissen';return;}
    try{localStorage.removeItem(historyKey);localStorage.removeItem('rura-testorder');panel.remove()}catch{}
  };
  panel.append(remove);
  screen.querySelector('h1').after(panel);
}

// Create an opt-in reminder directly in the customer's calendar.
function addReminder(panel){
  if(!panel||panel.querySelector('.remindQuote'))return;
  const button=document.createElement('button');
  button.type='button';button.className='remindQuote';button.textContent='Zet een herinnering in uw agenda';
  button.onclick=()=>{
    const rows=[...panel.querySelectorAll('.savedItem')];
    const link=rows.length===1?rows[0].href:location.href.split('#')[0];
    const date=new Date(Date.now()+2*86400000);
    const day=[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('');
    const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Rura//Offerte//NL','BEGIN:VEVENT',
      'UID:'+crypto.randomUUID()+'@rurakozijnen.nl','DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').split('.')[0]+'Z',
      'DTSTART:'+day+'T100000','SUMMARY:Bekijk uw kozijnofferte','URL:'+link,
      'BEGIN:VALARM','TRIGGER:-PT15M','ACTION:DISPLAY','DESCRIPTION:Bekijk uw kozijnofferte','END:VALARM','END:VEVENT','END:VCALENDAR'];
    const url=URL.createObjectURL(new Blob([lines.map(line=>line.replace(/(.{72})(?=.)/g,'$1\r\n ')).join('\r\n')+'\r\n'],{type:'text/calendar'}));
    const a=document.createElement('a');a.href=url;a.download='Rura-herinnering.ics';a.click();
    setTimeout(()=>URL.revokeObjectURL(url),2000);
  };
  const id=panel.dataset.local;
  if(id){
    const consent=document.createElement('label');
    consent.className='followQuote';
    consent.innerHTML='<input type="checkbox"> Herinner mij over twee dagen op dit apparaat';
    const checkbox=consent.firstElementChild;
    checkbox.checked=Boolean(read('rura-reminder-'+id,0));
    checkbox.onchange=()=>{
      if(!storeData('rura-reminder-'+id,checkbox.checked?Date.now()+172800000:0))checkbox.checked=false;
    };
    (panel.querySelector('.planActions')||panel).append(consent);
  }
  (panel.querySelector('.planActions')||panel).append(button);
}

function trackShop(event,params){
  if(read('rura-statistics',false)!==true)return;
  window.dataLayer=window.dataLayer||[];
  function gtag(){window.dataLayer.push(arguments)}
  gtag('event',event,params);
}
function analytics(){
  const id=document.querySelector('meta[name="ga4-id"]')?.content;
  if(!/^G-[A-Z0-9]+$/.test(id))return;
  const settings=document.createElement('button');
  settings.className='metricSettings';
  settings.textContent=read('rura-statistics',false)?'Statistieken uitschakelen':'Sta stapmetingen via Google Analytics toe';
  settings.onclick=()=>{if(storeData('rura-statistics',!read('rura-statistics',false)))location.reload()};
  document.querySelector('main').append(settings);
  if(!read('rura-statistics',false))return;
  window.dataLayer=window.dataLayer||[];
  function gtag(){window.dataLayer.push(arguments)}
  gtag('js',new Date());
  gtag('config',id,{page_location:location.origin+location.pathname,allow_google_signals:false,allow_ad_personalization_signals:false});
  const script=document.createElement('script');script.async=true;
  script.src='https://www.googletagmanager.com/gtag/js?id='+id;document.head.append(script);
  const rail=document.querySelector('.stepRail');
  if(rail){
    let previous;
    const track=()=>{
      const step=rail.querySelector('[aria-current=step]')?.getAttribute('aria-label');
      if(step&&step!==previous){trackShop('configurator_step',{model_id:Number(query.get('id')),step});previous=step}
    };
    new MutationObserver(track).observe(rail,{attributes:true,subtree:true,attributeFilter:['aria-current']});
    track();
  }
}

function dueReminder(){
  const saved=read('rura-projecten-v1',[]);
  if(!Array.isArray(saved))return;
  const entry=saved.find(p=>{
    const time=p?.id&&read('rura-reminder-'+p.id,0);
    return time>0&&time<=Date.now();
  });
  if(!entry)return;
  const panel=document.createElement('div');
  panel.className='resumePanel wrap';
  const link=document.createElement('a');
  link.href='projecten.html?offerte='+encodeURIComponent(entry.id);
  link.textContent='Bekijk uw bewaarde offerte · '+entry.name;
  const clear=()=>{storeData('rura-reminder-'+entry.id,0);panel.remove()};
  const button=document.createElement('button');
  button.textContent='Afhandelen';button.onclick=clear;link.onclick=clear;
  panel.append(link,button);
  document.querySelector('.architectureHero').after(panel);
}
if(page==='index')dueReminder();
if(page==='projecten'&&query.has('offerte')){
  const entry=[...screen.querySelectorAll('[data-local]')].find(el=>el.dataset.local===query.get('offerte'));
  entry?.scrollIntoView({block:'center'});
}
analytics();
if(['index','product'].includes(page))showResume();
if(page==='product'&&$('orderForm')?.classList.contains('originalConfig')){
  const p=byId(query.get('id')),form=$('orderForm');
  installDraft(p,form);
  if(architecture(p)){
    const finish=form.elements.prod_color_profile_exterior||form.elements.aluminum_product_extirior_color;
    if(finish){
      if(!location.hash&&!query.has('bewerken')&&[...finish.options].some(o=>o.value===query.get('buitenkleur'))){
        finish.value=query.get('buitenkleur');
        finish.dispatchEvent(new Event('input',{bubbles:true}));
      }
      installFacade(p,form);
    }
  }
}
if(page==='winkelwagen'||page==='afrekenen'){
  checkoutExtras();
  new MutationObserver(checkoutExtras).observe(screen,{childList:true});
}
if(page==='projecten'){
  const enhance=()=>{
    previousOrders();
    screen.querySelectorAll('.savedProject').forEach(addReminder);
  };
  enhance();
  new MutationObserver(enhance).observe(screen,{childList:true});
}
