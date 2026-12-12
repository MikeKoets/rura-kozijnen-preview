const projectKey='rura-projecten-v1';
const publicShop='https://mikekoets.github.io/rura-kozijnen-preview/';
function projects(){
  const data=read(projectKey,[]);
  return Array.isArray(data)?data.filter(p=>p&&Array.isArray(p.rows)):[];
}
function packRow(row){
  const values=(maatwerk.models[row.id]||[]).map(index=>{
    const f=maatwerk.fields[index],value=row.values?.[f.key];
    if(value==null)return null;
    return f.options?f.options.indexOf(value):value;
  });
  return [row.id,row.qty,...values];
}
function encodeRows(rows){
  const bytes=new TextEncoder().encode(JSON.stringify(rows.map(packRow)));
  return btoa(Array.from(bytes,x=>String.fromCharCode(x)).join('')).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
}
function decodeRows(encoded){
  if(!encoded||encoded.length>50000)return [];
  try{
    const raw=atob(encoded.replaceAll('-','+').replaceAll('_','/'));
    const rows=JSON.parse(new TextDecoder().decode(Uint8Array.from(raw,c=>c.charCodeAt(0))));
    if(!Array.isArray(rows)||rows.length>100)return [];
    return rows.map(([id,qty,...data])=>{
      const product=byId(id),keys=maatwerk.models[id]||[];
      if(!Number.isSafeInteger(id)||!product||(!keys.length&&product.cat!=='zaagbladen')||!Number.isInteger(qty)||qty<1||qty>99||data.length!==keys.length)throw Error();
      const values={},choices=[];
      keys.forEach((key,i)=>{
        const f=maatwerk.fields[key],v=data[i];
        if(v===null&&['stangbediening_rooster','u_rubber_rooster','ventilation_grille_ral_color','prod_brievenbus'].includes(f.key))return;
        if(f.options&&(!Number.isInteger(v)||v<0||v>=f.options.length))throw Error();
        const value=f.options?f.options[v]:v;
        if(typeof value!=='string'||value.length>180)throw Error();
        if(f.kind==='number'&&(!/^\d+$/.test(value)||!Number.isSafeInteger(Number(value))||Number(value)<Number(f.min)||Number(value)>Number(f.max)))throw Error();
        values[f.key]=value;choices.push([f.label,value]);
      });
      return keys.length?{id,qty,values,choices,line:crypto.randomUUID()}:{id,qty};
    });
  }catch{return [];}
}
function shareUrl(rows){
  if(rows.length>100||encodeRows(rows).length>50000)throw Error('Dit project is te groot voor één link. Deel de uitvoeringen apart.');
  const single=rows.length===1&&rows[0].values;
  const target=single?'product.html?id='+rows[0].id:'projecten.html';
  return publicShop+target+'#keuze='+encodeRows(rows);
}
function sharedRows(){
  return location.hash.startsWith('#keuze=')?decodeRows(location.hash.slice(7)):[];
}
function roomName(row){
  return [row.floor,row.room].filter(Boolean).join(' · ');
}

function roomFields(row={}){
  const area=document.createElement('div');
  area.className='roomFields';
  area.innerHTML='<label>Verdieping<select><option value="">Geen verdieping</option></select></label><label>Ruimte<input type="text" maxlength="28" placeholder="Bijv. Woonkamer"></label>';
  const floor=area.querySelector('select'),room=area.querySelector('input');
  for(const name of ['Kelder','Begane grond','1e verdieping','2e verdieping','3e verdieping','Zolder','Bijgebouw'])floor.add(new Option(name,name));
  floor.value=row.floor||'';room.value=row.room||'';
  return {area,read:()=>({floor:floor.value,room:room.value.trim()})};
}

function projectOverview(group,entry,heading){
  const totalLine=document.createElement('p');
  totalLine.className='planTotal';
  heading.after(totalLine);
  const items=entry.rows.map(row=>{
    if(!row.values)return row;
    const match=exactQuote(row.id,codedSelection(row));
    return {...row,unitCents:match?.[1]??(location.origin==='http://127.0.0.1:8786'?row.unitCents:null)};
  });
  const units=items.reduce((sum,row)=>sum+row.qty,0);
  const priced=items.filter(row=>unitPrice(row)!=null);
  const price=priced.length===items.length?money(total(items))+' incl. btw':
    priced.length?'Totaal op aanvraag · '+money(total(priced))+' bekend incl. btw':'Totaal op aanvraag';
  totalLine.textContent=units+(units===1?' stuk':' stuks')+' · '+price;
  if(!entry.id)return;
  const editor=document.createElement('details');
  editor.className='roomEditor';
  editor.innerHTML='<summary>Ruimtes en aantallen aanpassen</summary>';
  const slots=entry.rows.map((row,i)=>{
    const {area,read}=roomFields(row);
    const title=document.createElement('b');
    title.textContent=(i+1)+'. '+byId(row.id).name;
    const quantity=document.createElement('label');
    quantity.innerHTML='Aantal<input type="number" min="1" max="99" required>';
    const input=quantity.querySelector('input');input.value=row.qty;
    area.append(quantity);
    editor.append(title,area);
    return {read,input};
  });
  const done=document.createElement('button');
  done.type='button';done.className='cta';done.textContent='Indeling bewaren';
  done.onclick=()=>{
    const invalid=slots.find(slot=>!slot.input.reportValidity());
    if(invalid)return;
    const data=projects(),item=data.find(p=>p.id===entry.id);
    if(!item||JSON.stringify(item.rows)!==JSON.stringify(entry.rows)){
      done.textContent='Project gewijzigd. Vernieuw de pagina.';return;
    }
    item.rows.forEach((row,i)=>Object.assign(row,slots[i].read(),{qty:slots[i].input.valueAsNumber}));
    if(storeData(projectKey,data)){
      renderProjects();
      document.querySelector('[data-local="'+entry.id+'"]')?.scrollIntoView({block:'start'});
    }
  };
  editor.append(done);
  totalLine.after(editor);
}

function coverField(){
  const label=document.createElement('label');
  label.className='coverField';
  label.innerHTML='Gevelfoto op omslag (optioneel)<input type="file" accept="image/jpeg,image/png,image/webp">';
  const file=label.querySelector('input');
  return {label,async read(){
    if(!file.files.length)return;
    const photo=file.files[0];
    if(photo.size>20000000||!['image/jpeg','image/png','image/webp'].includes(photo.type))throw Error('Kies een JPG, PNG of WebP tot 20 MB.');
    return {src:URL.createObjectURL(photo),label:'Gevelimpressie',release:true};
  }};
}
async function quoteWithCover(rows,name,brand,field){
  const cover=await field?.read();
  try{await downloadQuote(rows,name,brand,cover);}
  finally{if(cover?.release)URL.revokeObjectURL(cover.src);}
}

function projectTools(parent,getRows,existing){
  const compact=parent.classList.contains('priceSnapshot');
  const panel=document.createElement(compact?'div':'details');
  panel.className='projectTools';
  panel.innerHTML='<summary>Bewaren, delen of offerte downloaden</summary><div class="toolBody"><label>Projectnaam<input maxlength="60" placeholder="Bijv. Woning Rotterdam"></label><div class="toolActions"><button type="button" class="cta" data-save>Project bewaren</button><button type="button" data-pdf>Offerte als PDF</button><button type="button" data-share>Link kopiëren</button><a data-wa target="_blank" rel="noopener">WhatsApp</a></div><p role="status"></p></div>';
  if(compact){
    const paths=['M6 3h12v18l-6-4-6 4Z','M12 15V2m-5 5 5-5 5 5M5 10H3v11h18V10h-2','M6 2h8l5 5v15H5V2h1m8 0v6h5M9 12h6m-6 4h5'];
    const icon=i=>'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[i]+'"/></svg>';
    panel.innerHTML=`<div class="quickTools">
      <button type="button" aria-controls="saveChoices" aria-expanded="false">${icon(0)}Bewaren</button>
      <button type="button" aria-controls="shareChoices" aria-expanded="false">${icon(1)}Delen</button>
      <button type="button" data-pdf aria-label="Conceptofferte downloaden als PDF">${icon(2)}Offerte (PDF)</button>
    </div>
    <div class="toolActions" id="saveChoices" hidden><label>Projectnaam<input maxlength="60" placeholder="Bijv. Woning Rotterdam"></label><button type="button" class="cta" data-save>Project bewaren</button></div>
    <div class="toolActions" id="shareChoices" hidden><button type="button" data-share>Link kopiëren</button><a data-wa target="_blank" rel="noopener">WhatsApp</a></div>
    <p role="status"></p>`;
    const toggles=panel.querySelectorAll('[aria-controls]');
    for(const button of toggles)button.onclick=()=>{
      const open=button.getAttribute('aria-expanded')!=='true';
      for(const toggle of toggles){
        const expanded=open&&toggle===button;
        toggle.setAttribute('aria-expanded',String(expanded));
        parent.querySelector('#'+toggle.getAttribute('aria-controls')).hidden=!expanded;
      }
      message('');
    };
  }
  parent.append(panel);
  const input=panel.querySelector('input'),status=panel.querySelector('[role=status]');
  input.value=existing?.name||'';
  const recent=projects();
  if(!existing){
    const select=document.createElement('select');
    select.hidden=!recent.length;select.dataset.destination='';select.setAttribute('aria-label','Aan project toevoegen');
    select.add(new Option('Nieuw project',''));
    for(const entry of recent)select.add(new Option('Toevoegen aan '+entry.name,entry.id));
    panel.querySelector('label').before(select);
    const original=recent.find(p=>p.id===query.get('project'))?.rows[Number(query.get('item'))];
    if(page==='product'&&original&&Number(query.get('id'))===original.id&&location.hash==='#keuze='+encodeRows([original])){
      select.add(new Option('Huidige uitvoering bijwerken','edit'));select.value='edit';
    }
    if(compact && !select.value){
      try{
        const pending=sessionStorage.getItem('rura-volgend-project');
        if(pending&&recent.some(p=>p.id===pending)){select.value=pending;sessionStorage.removeItem('rura-volgend-project');}
      }catch{}
    }
    select.onchange=()=>{input.closest('label').hidden=!!select.value;panel.querySelector('[data-save]').textContent=select.value==='edit'?'Wijziging bewaren':'Project bewaren';};
    select.onchange();
  }
  const destination=panel.querySelector('[data-destination]');
  const original=destination?.value==='edit'?recent.find(p=>p.id===query.get('project'))?.rows[Number(query.get('item'))]:null;
  const room=compact?roomFields(original||{}):null;
  if(room){
    const details=document.createElement('details');details.className='saveRoom';
    details.innerHTML='<summary>Verdieping en ruimte (optioneel)</summary>';
    details.append(room.area);
    panel.querySelector('[data-save]').before(details);
  }
  const cover=compact?null:coverField();
  if(cover)panel.querySelector('.toolActions').before(cover.label);
  function rows(){
    const items=getRows();
    if(!items?.length)throw Error('Controleer eerst uw maten en opties en wacht tot de prijs is geladen.');
    return items;
  }
  function message(text){status.textContent=text;}
  panel.querySelector('[data-save]').onclick=()=>{
    try{
      const data=projects(),items=rows(),target=destination?.value;
      if(room)Object.assign(items[0],room.read());
      const project=data.find(p=>p.id===(target==="edit"?query.get("project"):target||existing?.id));
      const name=input.value.trim()||byId(items[0].id).name;
      if(target&&!project)throw Error('Open de pagina opnieuw om de actuele projecten te zien.');
      if(target==='edit'){
        const i=Number(query.get('item'));
        if(project.rows[i]?.id!==items[0].id)throw Error('Open het project opnieuw om uw wijziging te bewaren.');
        project.rows[i]={...project.rows[i],...items[0]};
      }else if(target)project.rows.push(...items);
      else if(existing&&project){project.name=name;project.rows=items;}
      else data.push({id:crypto.randomUUID(),name,rows:items});
      if(!storeData(projectKey,data))return;
      if(!project && destination){
        destination.add(new Option('Toevoegen aan '+name,data.at(-1).id));
        destination.hidden=false;
        destination.value=data.at(-1).id;
        destination.onchange();
      }
      message('Bewaard op dit apparaat. ');
      const link=document.createElement('a');link.href='projecten.html';link.textContent='Mijn projecten';status.append(link);
      if(page==='projecten')renderProjects();
    }catch(error){message(error.message);}
  };
  panel.querySelector('[data-share]').onclick=async()=>{
    try{
      const url=shareUrl(rows());
      try{await navigator.clipboard.writeText(url);message('De link naar uw keuzes is gekopieerd.');}
      catch{const box=document.createElement('textarea');box.value=url;message('Kopieer deze link.');status.append(box);box.select();}
    }catch(error){message(error.message);}
  };
  panel.querySelector('[data-wa]').href='https://wa.me/';
  panel.querySelector('[data-wa]').onclick=event=>{
    try{event.currentTarget.href='https://wa.me/?text='+encodeURIComponent('Kunt u mij adviseren over deze samenstelling bij Rura Kozijnen? '+shareUrl(rows()));}
    catch(error){event.preventDefault();message(error.message);}
  };
  panel.querySelector('[data-pdf]').onclick=async event=>{
    const button=event.currentTarget;
    try{button.disabled=true;const items=rows();message('Offerte wordt gemaakt…');await loadLibrary('pdf.js');await quoteWithCover(page==='projecten'?await priceProject(items):items,input.value.trim()||'Mijn project',null,cover);message('De PDF is klaar.');}
    catch(error){message(error.message);}
    finally{button.disabled=false;}
  };
}
function loadLibrary(src){
  if(!loadLibrary.cache)loadLibrary.cache=new Map();
  if(!loadLibrary.cache.has(src))loadLibrary.cache.set(src,new Promise((resolve,reject)=>{
    const script=document.createElement('script');script.onload=resolve;
    script.onerror=()=>{loadLibrary.cache.delete(src);reject(Error('Laden mislukt. Probeer het opnieuw.'));};
    script.src=src;document.head.append(script);
  }));
  return loadLibrary.cache.get(src);
}
async function priceProject(rows){
  const priced=[];
  for(const row of rows){
    if(!row.values){priced.push({...row});continue;}
    const values=codedSelection(row);
    const item={...row,line:crypto.randomUUID()};
    if(location.hostname==='127.0.0.1'&&location.port==='8786'){
      try{
        const response=await fetch('/prijs',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:row.id,values})});
        const data=await response.json();
        if(!response.ok||!Number.isSafeInteger(data.cents)||data.cents<=0)throw Error();
        item.unitCents=data.cents;item.discount=data.discount;
        item.delivery={period:data.lead,date:data.deliveryDate,checked:deliveryDay()};
      }catch{throw Error('De actuele prijs voor '+byId(row.id).name+' kon niet worden opgehaald. Controleer uw keuzes en probeer het opnieuw.');}
    }else{
      const match=exactQuote(row.id,values);
      item.unitCents=match?.[1]??null;item.discount=match?.[2];
      item.delivery=match?{period:match[3],date:match[4],checked:bronPrijsDatum}:null;
    }
    priced.push(item);
  }
  return priced;
}
function renderProjects(){
  const incoming=sharedRows(),saved=projects();
  screen.innerHTML=crumbs('Mijn projecten')+'<h1>Mijn projecten</h1><p>Open een uitvoering om deze aan te passen. Uw projecten blijven in deze browser tot u ze zelf deelt.</p>';
  screen.insertAdjacentHTML('beforeend','<a class="textLink villaLink" href="woning.html">Start met een voorbeeldwoning</a>');
  if(saved.length){
    const dashboard=document.createElement('div');dashboard.className='businessSummary';
    const count=saved.reduce((n,p)=>n+p.rows.reduce((a,r)=>a+r.qty,0),0);
    dashboard.textContent='Zakelijk overzicht · '+saved.length+(saved.length===1?' project':' projecten')+' · '+count+' stuks';
    screen.append(dashboard);
  }
  if(typeof installSavedComparison==='function')installSavedComparison(screen);
  renderWorkspace();
  if(location.hash.startsWith('#keuze=')&&!incoming.length)screen.insertAdjacentHTML('beforeend','<p role="alert">Deze gedeelde link is onvolledig of verlopen.</p>');
  if(incoming.length)saved.unshift({name:'Gedeelde uitvoering',rows:incoming});
  for(const entry of saved){
    const group=document.createElement('section');group.className='savedProject';screen.append(group);
    const heading=document.createElement('h2');heading.textContent=entry.name;group.append(heading);
    projectOverview(group,entry,heading);
    woningOverzicht(group,entry,heading);
    const spaces=new Map();
    for(const [i,row] of entry.rows.entries()){
      const place=roomName(row);
      if(!spaces.has(place))spaces.set(place,[]);
      spaces.get(place).push([i,row]);
    }
    for(const [place,lines] of spaces){
      if(place||spaces.size>1){
        const room=document.createElement('h3');room.className='roomName';room.textContent=place||'Overige producten';group.append(room);
      }
      for(const [i,row] of lines){
        const p=byId(row.id);
        if(!p)continue;
        const a=document.createElement('a');a.className='savedItem';
        a.href=itemUrl(p.id)+(entry.id&&row.values?'&project='+encodeURIComponent(entry.id)+'&item='+i:'')+(row.values?'#keuze='+encodeRows([row]):'');
        a.innerHTML='<img alt="" src="'+productImage(p)+'"><span>'+row.qty+' × '+escapeText(p.name)+'<small>'+[row.values?.prod_external_width_in_mm,row.values?.prod_external_height_in_mm].filter(Boolean).join(' × ')+(row.values?' mm':'')+'</small></span><u>Openen</u>';
        if(row.values)rasterDrawing(row,'studio').then(src=>{a.querySelector('img').src=src;}).catch(()=>{});
        group.append(a);
      }
    }
    const add=document.createElement('button');add.className='cta';add.textContent='Project in winkelwagen';
    const more=document.createElement('a');more.className='textLink addToHome';
    more.href='assortiment.html';more.textContent='Product toevoegen';
    const feedback=document.createElement('p');feedback.setAttribute('role','status');
    add.onclick=async()=>{
      add.disabled=true;feedback.textContent='Prijzen controleren…';
      try{
        const rows=await priceProject(entry.rows);
        if(writeCart([...basket(),...rows]))location.href='winkelwagen.html';
        else feedback.textContent='De winkelwagen kon niet worden opgeslagen.';
      }catch(error){feedback.textContent=error.message;}
      finally{add.disabled=false;}
    };
    if(entry.id)more.onclick=()=>{try{sessionStorage.setItem('rura-volgend-project',entry.id);}catch{}};
    group.append(add,more,feedback);projectTools(group,()=>entry.rows,entry.id?entry:null);
    projectActions(group,entry,feedback);
    if(entry.id){
      const extra=document.createElement('details');
      extra.className='planActions';
      extra.innerHTML='<summary>Meer projectopties</summary>';
      group.append(extra);
      const remove=document.createElement('button');remove.className='removeProject';remove.textContent='Project verwijderen';
      remove.onclick=()=>{remove.textContent='Definitief verwijderen';remove.onclick=()=>{if(storeData(projectKey,projects().filter(p=>p.id!==entry.id)))renderProjects();};};extra.append(remove);
    }
  }
  screen.insertAdjacentHTML('beforeend','<p class="projectStart"><a class="textLink" href="assortiment.html">Kies een product voor uw project</a></p>');
}
function renderInspiration(){
  screen.innerHTML=crumbs('Wooninspiratie')+'<h1>Wooninspiratie</h1><p>Verken vier woonstijlen. De beelden zijn ter inspiratie. U kunt het bijpassende model zelf aanpassen.</p>';
  screen.insertAdjacentHTML('beforeend','<section class="storyBand"><img src="assets/gevel.webp" alt="Moderne woning met terras"><div><small>Interactieve voorbeeldwoning</small><h2>Eén stijl voor uw woning</h2><p>Kies een lichte of donkere basis en pas de vijf openingen per ruimte aan.</p><a class="cta" href="woning.html">Stel de woning samen</a></div></section>');
  const stories=[
    ['schuifpuien','Een woonkamer aan de tuin','Een brede schuifpui houdt de looproute naar buiten vrij. Kies de verdeling op basis van de plek waar u het terras op wilt stappen.','assets/avondgevel.jpg'],
    ['kozijnen','Licht in een bakstenen gevel','Een licht profiel geeft het raam een duidelijke omlijsting. Combineer vast glas met een draaikiepraam voor ventilatie.'],
    ['deuren','Een rustige entree','Stem het deurblad af op de gevel en geef de hal daglicht met een zijlicht. Mat glas beperkt de inkijk.'],
    ['aluminium','Slanke lijnen in aluminium','Laat de stijlen van de ramen aansluiten op de verdeling van de pui. Kies binnen en buiten een eigen kleur.']
  ];
  const examples={schuifpuien:[1325,'Antraciet (Glad)'],kozijnen:[1181,'Wit glad'],deuren:[3621,'Donkergroen (Houtnerf)'],aluminium:[1701,'RAL 7016 (Antraciet grijs)']};
  for(const [cat,title,text,photo] of stories){
    const [id,finish]=examples[cat];
    const url=itemUrl(id)+'&buitenkleur='+encodeURIComponent(finish);
    screen.insertAdjacentHTML('beforeend','<section class="storyBand"><img loading="lazy" src="'+(photo||photoUrl(cat))+'" alt="'+title+'"><div><small>'+groups[cat]+'</small><h2>'+title+'</h2><p>'+text+'</p><a class="textLink" href="'+url+'">'+escapeText(byId(id).name)+' samenstellen</a></div></section>');
  }
}
async function rasterDrawing(row,view='config'){
  const product=byId(row.id);
  if(!row.values)return productImage(product);
  const controls=new Map(maatwerk.models[row.id].map(i=>{
    const f=maatwerk.fields[i];return [f.key,{value:row.values[f.key]||'',options:[{value:f.options?.[0]||''}]}];
  }));
  const markup=architecture(product)?configuredImage(product,controls,view,'print'):glassSection(controls);
  const node=new DOMParser().parseFromString(markup,'image/svg+xml').documentElement;
  node.setAttribute('xmlns','http://www.w3.org/2000/svg');
  node.setAttribute('width','760');node.setAttribute('height','760');
  return embeddedSvg(node);
}
async function embeddedSvg(node){
  const files=new Map();
  for(const image of node.querySelectorAll('image')){
    const src=image.getAttribute('href');
    if(src.startsWith('data:'))continue;
    if(!files.has(src)){
      const response=await fetch(src);
      if(!response.ok)throw Error('De modeltekening kon niet geladen worden.');
      const blob=await response.blob();
      const data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(blob);});
      files.set(src,data);
    }
    image.setAttribute('href',files.get(src));
  }
  return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(node));
}
async function pdfPicture(src){
  const image=new Image();image.src=src;await image.decode();
  const canvas=document.createElement('canvas');canvas.width=760;canvas.height=760;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#ffffff';ctx.fillRect(0,0,760,760);
  const scale=760/Math.max(image.width,image.height);
  ctx.drawImage(image,(760-image.width*scale)/2,(760-image.height*scale)/2,image.width*scale,image.height*scale);
  return canvas.toDataURL('image/jpeg',.94);
}
async function quoteCover(rows){
  if(gevelPlan.every((_,i)=>rows.some(row=>row.positie===i))){
    return {src:'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(woningTekening(rows)),label:'Uw voorbeeldwoning · schematisch aanzicht'};
  }
  return {src:await rasterDrawing(rows[0],'studio'),label:rows.length>1?'Uitgelicht · '+byId(rows[0].id).name:byId(rows[0].id).name};
}
async function quoteCode(pdf,rows,x,y){
  // Alleen modelgegevens in het fragment, nooit het adres, logo of de marge.
  if(rows.length>100)return false;
  const url=shareUrl(rows);
  if(url.length>1150||decodeRows(url.split('#keuze=')[1]).length!==rows.length)return false;
  await loadLibrary('assets/qrcode.js');
  const code=window.qrcode(0,'M');
  code.addData(url);code.make();
  const count=code.getModuleCount(),canvas=document.createElement('canvas');
  canvas.width=canvas.height=(count+8)*5;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle='#13241c';
  for(let j=0;j<count;j++)for(let i=0;i<count;i++){
    if(code.isDark(j,i))ctx.fillRect((i+4)*5,(j+4)*5,5,5);
  }
  const size=Math.max(32,(count+8)*.41);
  pdf.addImage(canvas.toDataURL(),'PNG',x-size,y,size,size);
  pdf.link(x-size,y,size,size,{url});
  return true;
}
async function downloadQuote(rows,name,brand,cover){
  const pdf=new window.jspdf.jsPDF({unit:'mm',format:'a4',compress:true});
  const day=new Date().toLocaleDateString('nl-NL');
  const logo=new Image();
  if(!brand||brand.logo){logo.src=brand?.logo||'assets/rura-kozijnen-logo-goud-600x124.png';await logo.decode();}
  const text=(s,x,y,size=10,bold=false)=>{
    pdf.setFont('helvetica',bold?'bold':'normal');pdf.setFontSize(size);pdf.setTextColor(36,51,43);
    pdf.text(String(s).replace(/\u00a0/g,' '),x,y);
  };
  function header(){
    if(logo.naturalWidth){
      const scale=Math.min(54/logo.naturalWidth,17/logo.naturalHeight);
      pdf.addImage(logo,'PNG',17,21-logo.naturalHeight*scale/2,logo.naturalWidth*scale,logo.naturalHeight*scale);
    }else text(brand.company.slice(0,36),17,21,12,true);
    text('CONCEPTOFFERTE     /     '+day,127,21,9,true);
    pdf.setDrawColor(169,142,84);pdf.line(17,31,193,31);
    text(name.slice(0,60),17,42,13,true);
    text(brand?brand.company+'    ·    '+brand.contact:'Rura Kozijnen    ·    Kaasmakerstraat 32, Rotterdam    ·    010 303 00 05    ·    info@rurakozijnen.nl',17,282,9);
  }
  pdf.setProperties({title:'Conceptofferte – '+name});
  cover=cover||await quoteCover(rows);
  let separateCodes=false;
  if(cover){
    const photo=new Image();photo.src=cover.src;await photo.decode();
    header();
    const scale=Math.min(176/photo.naturalWidth,159/photo.naturalHeight);
    const w=photo.naturalWidth*scale,h=photo.naturalHeight*scale;
    const canvas=document.createElement('canvas'),factor=Math.min(1,1800/Math.max(photo.naturalWidth,photo.naturalHeight));
    canvas.width=Math.round(factor*photo.naturalWidth);canvas.height=Math.round(factor*photo.naturalHeight);
    canvas.getContext('2d').drawImage(photo,0,0,canvas.width,canvas.height);
    pdf.addImage(canvas.toDataURL('image/jpeg',.91),'JPEG',(210-w)/2,52+(159-h)/2,w,h);
    text(cover.label,17,220,10,true);
    text('Impressie. Raadpleeg de specificaties op de volgende pagina’s.',17,228,9);
    separateCodes=!await quoteCode(pdf,rows,193,213);
    text(separateCodes?'Scan de codes per uitvoering.':'Scan of tik op de code voor de samenstelling.',17,236,9);
    pdf.setDrawColor(169,142,84);pdf.line(17,241,140,241);
    const amount=brand?brand.gross:rows.every(r=>unitPrice(r)!==null)?total(rows):null;
    text('Aantal: '+rows.reduce((n,r)=>n+r.qty,0)+'     ·     Totaal incl. btw: '+(amount==null?'Op aanvraag':money(amount)),17,251,13,true);
    text('Exclusief montage en transport',17,260,10);
    pdf.addPage();
  }
  for(const [index,row] of rows.entries()){
    if(index)pdf.addPage();header();
    if(separateCodes)await quoteCode(pdf,[row],193,74);
    const p=byId(row.id);
    text(row.qty+' × '+p.name,17,54,12,true);
    if(row.floor||row.room)text([row.floor,row.room].filter(Boolean).join(' · ').slice(0,47),94,65,9,true);
    if(row.values)text(maatTekst(row),17,132,9,true);
    pdf.addImage(await pdfPicture(await rasterDrawing(row)),'JPEG',17,59,68,68);
    const rate=brand?brand.rates[index]:unitPrice(row);
    text(brand?'Per stuk excl. btw':'Per stuk incl. btw',94,79,10);
    text(rate===null?'Prijs op aanvraag':money(rate),94,88,16,true);
    text('Verwachte levering',94,104,10);
    text(deliveryText(row.delivery),94,112,10,true);
    let y=138;
    for(const [label,value] of row.choices||[]){
      pdf.setFontSize(9);const left=pdf.splitTextToSize(label,67),right=pdf.splitTextToSize(value,105);
      const height=Math.max(left.length,right.length)*4+2;
      if(y+height>267){pdf.addPage();header();y=58;}
      left.forEach((v,i)=>text(v,17,y+i*4,9,true));right.forEach((v,i)=>text(v,89,y+i*4,9));y+=height;
    }
    if(y>246){pdf.addPage();header();y=58;}
    text((brand?'Regeltotaal excl. btw     ':'Regeltotaal incl. btw     ')+(rate===null?'Op aanvraag':money(rate*row.qty)),17,y+6,10,true);
    if(index===rows.length-1){
      const priced=brand||rows.every(r=>unitPrice(r)!==null);
      const gross=brand?brand.gross:total(rows),net=brand?brand.net:Math.round(gross/1.21);
      text(priced?'Excl. btw '+money(net)+'     Btw '+money(gross-net)+'     Totaal incl. btw '+money(gross):'Projecttotaal op aanvraag',17,y+15,11,true);
      text(brand?'Concept inclusief 21% btw, exclusief montage en transport. Levering onder voorbehoud.':'Prijsindicatie exclusief montage en transport. Rura bevestigt de uitvoering, prijs en planning.',17,y+23,9);
    }
  }
  pdf.save(brand?'Klantofferte.pdf':'Rura-conceptofferte.pdf');
}

// A team copy only contains configurations. Never transfer local cost prices or logos.
let teamState;
function saveCopy(name,rows,origin){
  const copy={woning:gevelPlan.every((_,i)=>rows.some(r=>r.positie===i)),id:crypto.randomUUID(),name:name.slice(0,60),rows:rows.map(r=>({...r,...(r.values?{line:crypto.randomUUID()}:{})})),origin};
  if(!storeData(projectKey,[copy,...projects()]))return;
  renderProjects();
  document.querySelector('.savedProject[data-local]')?.scrollIntoView({block:'start'});
}
function projectActions(group,entry,feedback){
  const actions=document.createElement('div');
  actions.className='toolActions bizActions';
  actions.innerHTML='<button data-clone>Project dupliceren</button><button data-quote aria-expanded="false">Klantofferte met eigen logo</button><button data-sync hidden>Delen met team</button>';
  const options=group.querySelector('.projectTools');
  options.querySelector('.toolBody').append(actions);
  if(entry.id)group.dataset.local=entry.id;
  actions.querySelector('[data-clone]').onclick=()=>saveCopy('Kopie van '+entry.name,entry.rows);
  const quote=actions.querySelector('[data-quote]');
  const summary=options.querySelector('summary');
  summary.innerHTML='Bewaren, delen of offerte downloaden<span class="businessHint"> · Klantofferte</span>';
  const form=document.createElement('form');
  form.className='bizPanel';form.hidden=true;actions.after(form);
  quote.onclick=()=>{
    form.hidden=!form.hidden;quote.setAttribute('aria-expanded',String(!form.hidden));
    if(!form.childElementCount)clientQuote(form,entry);
  };
  const publish=actions.querySelector('[data-sync]');
  publish.hidden=!teamState?.user;
  publish.onclick=async()=>{
    const team=teamState.team;
    const origin=entry.origin?.team===team&&entry.origin.name===entry.name?entry.origin:null;
    const existing=teamState.projects.find(p=>p.name===entry.name);
    if(existing&&!origin){feedback.textContent='Deze projectnaam bestaat al in het team. Open de teamversie of wijzig de lokale projectnaam.';return;}
    publish.disabled=true;
    try{
      const rows=decodeRows(encodeRows(entry.rows)).map(({line,...row})=>row);
      if(!rows.length)throw Error('Controleer de uitvoeringen. U kunt maximaal 100 regels per project delen.');
      await requestTeam({action:'save',team,name:entry.name,rows,expectedUpdated:origin?.updated});
      const saved=teamState.projects.find(p=>p.name===entry.name);
      if(saved&&entry.id){
        entry.origin={team,name:saved.name,updated:saved.updated};
        storeData(projectKey,projects().map(p=>p.id===entry.id?{...p,origin:entry.origin}:p));
      }
      feedback.textContent='Opgeslagen voor team '+team+'.';
    }catch(error){feedback.textContent=error.message;}
    finally{publish.disabled=false;}
  };
}
async function logoImage(file){
  if(!file?.size)return null;
  if(file.size>2e6||!['image/png','image/jpeg'].includes(file.type))throw Error('Kies een PNG- of JPG-logo van maximaal 2 MB.');
  const bitmap=await createImageBitmap(file);
  const scale=Math.min(1,900/bitmap.width,360/bitmap.height);
  const canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
  canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
  return canvas.toDataURL('image/png');
}
function clientQuote(form,entry){
  form.innerHTML=`<h3>Klantofferte</h3>
    <div class="bizGrid">
      <label>Bedrijfsnaam<input name="company" required maxlength="36" pattern=".*\\S.*"></label>
      <label>Telefoon of e-mail<input name="contact" required maxlength="45" pattern=".*\\S.*"></label>
      <label>Logo (PNG of JPG, max. 2 MB)<input name="logo" type="file" accept="image/png,image/jpeg"></label>
      <label>Brutomarge op verkoopprijs (%)<input type="number" min="0" max="95" step="0.01" value="20" required name="margin"></label>
    </div>
    <p>Vul uw gecontroleerde inkoopprijs per stuk excl. btw in. Een particuliere referentieprijs is geen zakelijk tarief. Bij 20% marge wordt € 80 inkoop € 100 verkoop.</p>
    <div data-costs></div><output aria-live="polite"></output>
    <label class="bizCheck"><input type="checkbox" required> Ik heb de inkoopprijzen gecontroleerd bij mijn leverancier.</label>
    <button class="cta">Klantofferte downloaden (PDF)</button><p role="status"></p>`;
  const cover=coverField();
  form.querySelector('.bizGrid').append(cover.label);
  const costs=entry.rows.map(row=>{
    const ref=row.values?exactQuote(row.id,codedSelection(row))?.[1]:unitPrice({id:row.id,qty:row.qty});
    const label=document.createElement('label');
    const size=[row.values?.prod_external_width_in_mm,row.values?.prod_external_height_in_mm].filter(Boolean).join(' × ');
    label.className='bizCost';
    label.innerHTML='<span>'+row.qty+' × '+escapeText(byId(row.id).name)+' '+escapeText(size)+'<small>'+(ref?'Particulier excl. btw · '+money(Math.round(ref/1.21))+' · '+bronPrijsDatum:'Geen referentieprijs')+'</small></span><input type="number" min="0.01" max="999999.99" step="0.01" required placeholder="Inkoop €"><strong></strong>';
    form.querySelector('[data-costs]').append(label);return label.querySelector('input');
  });
  const fields=form.elements;
  function calculate(){
    const basisPoints=Math.round(fields.margin.valueAsNumber*100);
    const rates=costs.map(input=>{
      const cost=Math.round(input.valueAsNumber*100);
      const rate=input.validity.valid&&fields.margin.validity.valid?Math.round(cost*10000/(10000-basisPoints)):null;
      input.nextElementSibling.textContent=rate?'Verkoop '+money(rate)+' p/st.':'';
      return rate;
    });
    const net=rates.reduce((sum,n,i)=>sum+n*entry.rows[i].qty,0),gross=Math.round(net*1.21);
    form.querySelector('output').textContent=rates.every(Boolean)?'Verkoop excl. btw '+money(net)+' · Incl. btw '+money(gross):'Alleen de verkoopprijzen komen op de klantofferte.';
    return {rates,net,gross};
  }
  form.oninput=e=>{
    if(e.target.type!=='checkbox')form.querySelector('[type=checkbox]').checked=false;
    calculate();
  };
  calculate();
  form.onsubmit=async event=>{
    event.preventDefault();
    const status=form.querySelector('[role=status]'),button=form.querySelector('button');
    try{
      button.disabled=true;status.textContent='Offerte wordt gemaakt…';
      const brand={...calculate(),company:fields.company.value.trim(),contact:fields.contact.value.trim(),logo:await logoImage(fields.logo.files[0])};
      await loadLibrary('pdf.js');
      await quoteWithCover(entry.rows.map(row=>({...row,delivery:null})),entry.name,brand,cover);
      status.textContent='Uw klantofferte is klaar.';
    }catch(error){status.textContent=error.message;}
    finally{button.disabled=false;}
  };
}
function renderWorkspace(){
  const tools=document.createElement('div');tools.className='bizWorkspace';
  tools.innerHTML=`<details class="bizPanel"><summary>Project importeren uit Excel</summary>
    <p>Download de modellenlijst en vul het tabblad Project in. Vervang de voorbeeldregel. Standaardopties kunt u na het importeren per uitvoering aanpassen.</p>
    <div class="toolActions"><button data-template>Excel-sjabloon downloaden</button></div>
    <form><div class="bizGrid">
      <label>Projectnaam<input name="project" maxlength="60" required></label>
      <label>Excel-bestand (.xlsx, max. 2 MB)<input name="sheet" type="file" accept=".xlsx" required></label>
    </div><button class="cta">Controleren en importeren</button></form><p role="status"></p></details>
    <details class="bizPanel" id="team"><summary>Teamprojecten en bestellingen</summary><div data-team></div><p role="status"></p></details>`;
  screen.append(tools);
  const form=tools.querySelector('form'),status=tools.querySelector('[role=status]');
  tools.querySelector('[data-template]').onclick=async e=>{
    const button=e.currentTarget;
    try{button.disabled=true;status.textContent='Sjabloon maken…';await excelTemplate();status.textContent='Sjabloon gedownload.';}
    catch(error){status.textContent=error.message;}
    finally{button.disabled=false;}
  };
  form.onsubmit=async e=>{
    e.preventDefault();const button=form.querySelector('button');
    try{
      button.disabled=true;status.textContent='Regels controleren…';
      const name=form.elements.project.value.trim();
      if(!name)throw Error('Vul de projectnaam in.');
      const rows=await importProject(form.elements.sheet.files[0]);
      saveCopy(name,rows);
    }catch(error){status.textContent=error.message;}
    finally{button.disabled=false;}
  };
  const host=tools.querySelector('[data-team]');
  if(location.hostname==='127.0.0.1'&&location.port==='8786'){
    if(teamState)paintTeam();
    else requestTeam().catch(error=>host.textContent=error.message);
  }else host.innerHTML='<p>Teams en bestelstatus zijn beschikbaar op de lokale teamserver. Hier kunt u projecten op dit apparaat bewaren, een kopie delen via een link en klantoffertes maken.</p>';
}
async function requestTeam(body){
  let response,data;
  try{
    response=await fetch('/api/team',{cache:'no-store',...(body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});
    data=await response.json();
  }catch{throw Error('De teamserver is niet bereikbaar. Vernieuw de pagina om opnieuw te verbinden.');}
  if(!response.ok){
    if(response.status===401){teamState={user:null};paintTeam();}
    throw Error(data.error||'Actie mislukt. Vernieuw uw teamgegevens en probeer opnieuw.');
  }
  teamState=data;paintTeam();
}
function paintTeam(){
  const panel=$('team'),host=panel.querySelector('[data-team]'),status=panel.querySelector('[role=status]');
  const state=teamState;
  for(const button of screen.querySelectorAll('[data-sync]'))button.hidden=!state.user;
  host.innerHTML=state.user?`<p>Team <b>${escapeText(state.team)}</b> · ${escapeText(state.user)}</p>
    <div class="toolActions"><button data-action="refresh">Vernieuwen</button><button data-action="logout">Uitloggen</button></div>
    <h3>Gedeelde projecten</h3><div data-projects></div><h3>Bestelgeschiedenis</h3><div data-orders></div>
    <h3>Teamleden</h3><p>${state.members.map(escapeText).join(', ')}</p>`:
    '<p>Gebruik een apart testaccount op deze previewserver. U deelt alleen projecten waarvoor u ‘Delen met team’ kiest.</p>';
  async function act(body,button){
    try{
      button.disabled=true;status.textContent='Even geduld…';await requestTeam(body);
      status.textContent=body?.action==='invite'?'Teamlid toegevoegd. Geef de inloggegevens zelf door.':'';
    }catch(error){status.textContent=error.message;}
    finally{button.disabled=false;}
  }
  if(state.user){
    for(const button of host.querySelectorAll('[data-action]'))button.onclick=()=>act(button.dataset.action==='logout'?{action:'logout'}:null,button);
    for(const [type,items] of [['projects',state.projects],['orders',state.orders]]){
      const list=host.querySelector('[data-'+type+']');
      if(!items.length)list.textContent=type==='orders'?'Nog geen teambestellingen.':'Deel een lokaal project met uw team om het hier te zien.';
      for(const item of items){
        const row=document.createElement('div');row.className='teamRow toolActions';
        const title=type==='orders'?'Bestelling '+item.number+' · '+item.status:item.name;
        const span=document.createElement('span');span.textContent=title;
        const date=document.createElement('small');date.textContent=new Date(item.updated).toLocaleString('nl-NL')+' · '+item.rows.length+' regels';
        span.append(date);row.append(span);list.append(row);
        const open=document.createElement('button');open.textContent=type==='orders'?'Als project openen':'Lokale kopie openen';
        open.onclick=()=>{
          const rows=decodeRows(encodeRows(item.rows));
          if(!rows.length){status.textContent='Deze uitvoeringen kunnen niet worden geopend.';return;}
          saveCopy(type==='orders'?'Bestelling '+item.number:item.name,rows,type==='projects'?{team:state.team,name:item.name,updated:item.updated}:null);
        };
        row.append(open);
      }
    }
  }
  if(state.user&&!state.owner)return;
  const form=document.createElement('form');
  form.innerHTML=`<div class="bizGrid">
    ${state.user?'':'<label>Teamnaam<input name="team" minlength="2" maxlength="60" required></label>'}
    <label>${state.user?'Nieuw teamlid':'Gebruikersnaam'}<input name="user" autocomplete="username" minlength="2" maxlength="60" required></label>
    <label>Wachtwoord (min. 10 tekens)<input name="password" type="password" autocomplete="${state.user?'new-password':'current-password'}" minlength="10" maxlength="128" required></label></div>
    <div class="toolActions">${state.user?'<button value="invite">Teamlid toevoegen</button>':'<button class="cta" value="login">Inloggen</button><button value="register">Team aanmaken</button>'}</div>`;
  form.onsubmit=e=>{
    e.preventDefault();const button=e.submitter||form.querySelector('button');
    act({...Object.fromEntries(new FormData(form)),action:button.value},button);
  };
  host.append(form);
}
const importHeaders=['Model-ID','Aantal','Breedte (mm)','Hoogte (mm)'];
async function excelTemplate(){
  await loadLibrary('assets/excel.js');
  const book=new ExcelJS.Workbook();
  function sheet(name,headers,widths){
    const tab=book.addWorksheet(name,{views:[{state:'frozen',ySplit:1}]});
    tab.addRow(headers);tab.getRow(1).height=24;
    tab.getRow(1).eachCell((cell,i)=>{
      tab.getColumn(i).width=widths[i-1];
      cell.font={bold:true,color:{argb:'FFFFFFFF'}};cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF26382D'}};
    });
    return tab;
  }
  const main=sheet('Project',importHeaders,[18,16,22,22]);main.addRow([487,1,1000,1000]);
  const list=sheet('Modellen',['Model-ID','Product','Breedte min–max (mm)','Hoogte min–max (mm)'],[18,66,29,29]);
  for(const p of products){
    const fields=maatwerk.models[p.id]?.map(i=>maatwerk.fields[i]);
    if(!fields?.length&&p.cat!=='zaagbladen')continue;
    const range=key=>{const f=fields?.find(v=>v.key===key);return f?f.min+' – '+f.max:'Leeg laten';};
    list.addRow([p.id,p.name,range('prod_external_width_in_mm'),range('prod_external_height_in_mm')]);
  }
  list.autoFilter='A1:D'+list.rowCount;
  const url=URL.createObjectURL(new Blob([await book.xlsx.writeBuffer()],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
  const link=document.createElement('a');link.href=url;link.download='Rura-project.xlsx';link.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function defaultRow([id,qty,width,height]){
  const p=byId(id);
  if(!Number.isInteger(id)||!p)throw Error('Onbekend model-ID.');
  if(!Number.isInteger(qty)||qty<1||qty>99)throw Error('Gebruik een geheel aantal van 1 t/m 99.');
  if(p.cat==='zaagbladen'){
    if(width!=null||height!=null)throw Error('Laat de maten voor zaagbladen leeg.');
    return {id,qty};
  }
  const fields=maatwerk.models[id]?.map(i=>maatwerk.fields[i]);
  if(!fields?.length)throw Error('Dit product heeft geen importeerbare uitvoering.');
  const values={},choices=[];
  for(const f of fields){
    if(['ventilation_grille_ral_color','stangbediening_rooster','u_rubber_rooster'].includes(f.key))continue;
    if(f.key==='prod_brievenbus'&&fields.some(a=>a.key==='door_types')&&!['buren','hattem','urk','workum'].includes(codedSelection({id,values}).door_types))continue;
    const value=f.key==='prod_external_width_in_mm'?width:f.key==='prod_external_height_in_mm'?height:f.value;
    if(f.kind==='number'&&(value==null||!Number.isInteger(Number(value))||Number(value)<Number(f.min)||Number(value)>Number(f.max)))throw Error(f.label+' moet tussen '+f.min+' en '+f.max+' liggen.');
    values[f.key]=String(value);choices.push([f.label,String(value)]);
  }
  const limit=maatwerk.areaLimits[codedSelection({id,values}).type_of_glass];
  if(limit&&width*height>limit*1e6)throw Error('Standaardglas ondersteunt maximaal '+limit+' m².');
  const bar=Number(values.hart_stijl_vanaf_onderzijde_X);
  if(bar&&[3445,3476,3650,3737,3754,3775,3776].includes(id)&&(bar<300||bar>height-300))throw Error('Hoogte te klein voor de standaard stijlverdeling.');
  return {id,qty,values,choices,line:crypto.randomUUID()};
}
async function importProject(file){
  if(!file?.size||file.size>2e6||!file.name.toLowerCase().endsWith('.xlsx'))throw Error('Kies een .xlsx-bestand van maximaal 2 MB.');
  await loadLibrary('assets/excel.js');
  const book=new ExcelJS.Workbook();
  try{
    const buffer=await file.arrayBuffer(),view=new DataView(buffer);
    // Inspect the ZIP directory before expanding the workbook in memory.
    let end=buffer.byteLength-22;
    while(end>=0&&view.getUint32(end,true)!==0x06054b50)end--;
    if(end<0||view.getUint16(end+10,true)>250)throw Error();
    let offset=view.getUint32(end+16,true),size=0;
    while(offset<end){
      if(view.getUint32(offset,true)!==0x02014b50)throw Error();
      size+=view.getUint32(offset+24,true);
      if(size>12000000)throw Error();
      offset+=46+view.getUint16(offset+28,true)+view.getUint16(offset+30,true)+view.getUint16(offset+32,true);
    }
    await book.xlsx.load(buffer);
  }catch{throw Error('Dit bestand is te groot of onleesbaar. Gebruik het Excel-sjabloon.');}
  const sheet=book.getWorksheet('Project');
  if(!sheet||importHeaders.some((v,i)=>sheet.getCell(1,i+1).value!==v))throw Error('Laat het tabblad Project en de kolomkoppen van het sjabloon intact.');
  if(sheet.rowCount>101)throw Error('Gebruik maximaal 100 projectregels.');
  const rows=[],errors=[];
  sheet.eachRow((row,i)=>{
    if(i===1)return;
    try{
      if(row.values.slice(5).some(v=>v!=null))throw Error('Gebruik alleen de vier kolommen van het sjabloon.');
      const cells=importHeaders.map((v,j)=>{
        const value=row.getCell(j+1).value;
        if(value==null)return null;
        if(!/^\d+$/.test(String(value).trim()))throw Error(v+' moet een geheel getal zijn.');
        return Number(value);
      });
      rows.push(defaultRow(cells));
    }catch(error){errors.push('Rij '+i+' · '+error.message);}
  });
  if(errors.length)throw Error(errors.join('\n'));
  if(!rows.length)throw Error('Voeg eerst een product toe op het tabblad Project.');
  if(decodeRows(encodeRows(rows)).length!==rows.length)throw Error('Niet alle uitvoeringen kunnen opnieuw worden geopend. Verdeel het bestand over kleinere projecten.');
  return rows;
}
