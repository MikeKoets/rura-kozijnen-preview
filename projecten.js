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
  if(recent.length&&!existing){
    const select=document.createElement('select');
    select.setAttribute('aria-label','Aan project toevoegen');
    select.add(new Option('Nieuw project',''));
    for(const entry of recent)select.add(new Option('Toevoegen aan '+entry.name,entry.id));
    panel.querySelector('label').before(select);
    const original=recent.find(p=>p.id===query.get('project'))?.rows[Number(query.get('item'))];
    if(page==='product'&&original&&Number(query.get('id'))===original.id&&location.hash==='#keuze='+encodeRows([original])){
      select.add(new Option('Huidige uitvoering bijwerken','edit'));select.value='edit';
    }
    select.onchange=()=>{input.closest('label').hidden=!!select.value;panel.querySelector('[data-save]').textContent=select.value==='edit'?'Wijziging bewaren':'Project bewaren';};
    select.onchange();
  }
  function rows(){
    const items=getRows();
    if(!items?.length)throw Error('Controleer eerst uw maten en opties en wacht tot de prijs is geladen.');
    return items;
  }
  function message(text){status.textContent=text;}
  panel.querySelector('[data-save]').onclick=()=>{
    try{
      const data=projects(),items=rows(),target=panel.querySelector('select')?.value;
      const project=data.find(p=>p.id===(target==="edit"?query.get("project"):target||existing?.id));
      const name=input.value.trim()||byId(items[0].id).name;
      if(target&&!project)throw Error('Open de pagina opnieuw om de actuele projecten te zien.');
      if(target==='edit'){
        const i=Number(query.get('item'));
        if(project.rows[i]?.id!==items[0].id)throw Error('Open het project opnieuw om uw wijziging te bewaren.');
        project.rows[i]=items[0];
      }else if(target)project.rows.push(...items);
      else if(existing&&project){project.name=name;project.rows=items;}
      else data.push({id:crypto.randomUUID(),name,rows:items});
      if(!storeData(projectKey,data))return;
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
    try{event.currentTarget.href='https://wa.me/?text='+encodeURIComponent('Bekijk mijn samenstelling bij Rura Kozijnen '+shareUrl(rows()));}
    catch(error){event.preventDefault();message(error.message);}
  };
  panel.querySelector('[data-pdf]').onclick=async event=>{
    const button=event.currentTarget;
    try{button.disabled=true;const items=rows();message('Offerte wordt gemaakt…');await loadLibrary('pdf.js');await downloadQuote(page==='projecten'?await priceProject(items):items,input.value.trim()||'Mijn project');message('De PDF is klaar.');}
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
    const values={};
    for(const index of maatwerk.models[row.id]){
      const f=maatwerk.fields[index],value=row.values[f.key];
      if(value!=null)values[f.key]=f.codes?.[f.options.indexOf(value)]||value;
    }
    const item={...row,line:crypto.randomUUID()};
    if(location.hostname==='127.0.0.1'&&location.port==='8786'){
      try{
        const response=await fetch('/prijs',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:row.id,values})});
        const data=await response.json();
        if(!response.ok||!Number.isSafeInteger(data.cents)||data.cents<=0)throw Error();
        item.unitCents=data.cents;
        item.delivery={period:data.lead,date:data.deliveryDate,checked:deliveryDay()};
      }catch{throw Error('De actuele prijs voor '+byId(row.id).name+' kon niet worden opgehaald. Controleer uw keuzes en probeer het opnieuw.');}
    }else{
      const match=(bronPrijzen[row.id]||[]).find(([input])=>input.length===Object.keys(values).length&&input.every(([k,v])=>values[k]===v));
      item.unitCents=match?.[1]??null;
      item.delivery=match?{period:match[3],date:match[4],checked:bronPrijsDatum}:null;
    }
    priced.push(item);
  }
  return priced;
}
function renderProjects(){
  const incoming=sharedRows(),saved=projects();
  screen.innerHTML=crumbs('Mijn projecten')+'<h1>Mijn projecten</h1><p>Bewaar uw keuzes in deze browser of deel een kopie via een link.</p>';
  if(location.hash.startsWith('#keuze=')&&!incoming.length)screen.insertAdjacentHTML('beforeend','<p role="alert">Deze gedeelde link is onvolledig of verlopen.</p>');
  if(incoming.length)saved.unshift({name:'Gedeelde uitvoering',rows:incoming});
  for(const entry of saved){
    const group=document.createElement('section');group.className='savedProject';screen.append(group);
    const heading=document.createElement('h2');heading.textContent=entry.name;group.append(heading);
    for(const [i,row] of entry.rows.entries()){
      const p=byId(row.id);
      if(!p)continue;
      const a=document.createElement('a');a.className='savedItem';
      a.href=itemUrl(p.id)+(entry.id&&row.values?'&project='+encodeURIComponent(entry.id)+'&item='+i:'')+(row.values?'#keuze='+encodeRows([row]):'');
      a.innerHTML='<img alt="" src="'+productImage(p)+'"><span>'+row.qty+' × '+escapeText(p.name)+'<small>'+[row.values?.prod_external_width_in_mm,row.values?.prod_external_height_in_mm].filter(Boolean).join(' × ')+(row.values?' mm':'')+'</small></span><u>Openen</u>';
      group.append(a);
    }
    const add=document.createElement('button');add.className='cta';add.textContent='Project in winkelwagen';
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
    group.append(add,feedback);projectTools(group,()=>entry.rows,entry.id?entry:null);
    if(entry.id){
      const remove=document.createElement('button');remove.className='removeProject';remove.textContent='Project verwijderen';
      remove.onclick=()=>{remove.textContent='Definitief verwijderen';remove.onclick=()=>{if(storeData(projectKey,projects().filter(p=>p.id!==entry.id)))renderProjects();};};group.append(remove);
    }
  }
  screen.insertAdjacentHTML('beforeend','<p class="projectStart"><a class="textLink" href="assortiment.html">Kies een product voor uw project</a></p>');
}
function renderInspiration(){
  screen.innerHTML=crumbs('Wooninspiratie')+'<h1>Wooninspiratie</h1><p>Verken de mogelijkheden met deze sfeerbeelden.</p>';
  const stories=[
    ['schuifpuien','Een woonkamer aan de tuin','Een brede schuifpui houdt de looproute naar buiten vrij. Kies de verdeling op basis van de plek waar u het terras op wilt stappen.','assets/avondgevel.jpg'],
    ['kozijnen','Licht in een bakstenen gevel','Een licht profiel geeft het raam een duidelijke omlijsting. Combineer vast glas met een draaikiepraam voor ventilatie.'],
    ['deuren','Een rustige entree','Stem het deurblad af op de gevel en geef de hal daglicht met een zijlicht. Mat glas beperkt de inkijk.'],
    ['aluminium','Slanke lijnen in aluminium','Laat de stijlen van de ramen aansluiten op de verdeling van de pui. Kies binnen en buiten een eigen kleur.']
  ];
  for(const [cat,title,text,photo] of stories)screen.insertAdjacentHTML('beforeend','<section class="storyBand"><img src="'+(photo||photoUrl(cat))+'" alt="'+title+'"><div><h2>'+title+'</h2><p>'+text+'</p><a class="textLink" href="'+catUrl(cat)+'">Bekijk '+groups[cat].toLowerCase()+'</a></div></section>');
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
async function downloadQuote(rows,name){
  const pdf=new window.jspdf.jsPDF({unit:'mm',format:'a4',compress:true});
  const day=new Date().toLocaleDateString('nl-NL');
  const logo=new Image();logo.src='assets/rura-kozijnen-logo-goud-600x124.png';await logo.decode();
  const text=(s,x,y,size=10,bold=false)=>{
    pdf.setFont('helvetica',bold?'bold':'normal');pdf.setFontSize(size);pdf.setTextColor(36,51,43);
    pdf.text(String(s).replace(/\u00a0/g,' '),x,y);
  };
  function header(){
    pdf.addImage(logo,'PNG',17,14,54,11);
    text('CONCEPTOFFERTE     /     '+day,127,21,9,true);
    pdf.setDrawColor(169,142,84);pdf.line(17,31,193,31);
    text(name.slice(0,60),17,42,13,true);
    text('Rura Kozijnen    ·    Kaasmakerstraat 32, Rotterdam    ·    010 303 00 05    ·    info@rurakozijnen.nl',17,282,9);
  }
  pdf.setProperties({title:'Conceptofferte – '+name});
  for(const [index,row] of rows.entries()){
    if(index)pdf.addPage();header();
    const p=byId(row.id);
    text(row.qty+' × '+p.name,17,54,12,true);
    pdf.addImage(await pdfPicture(await rasterDrawing(row)),'JPEG',17,59,68,68);
    const rate=unitPrice(row);
    text('Per stuk incl. btw',94,79,10);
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
    text('Regeltotaal incl. btw     '+(rate===null?'Op aanvraag':money(rate*row.qty)),17,y+6,10,true);
    if(index===rows.length-1){
      const priced=rows.every(r=>unitPrice(r)!==null);
      const gross=total(rows),net=Math.round(gross/1.21);
      text(priced?'Excl. btw '+money(net)+'     Btw '+money(gross-net)+'     Totaal incl. btw '+money(gross):'Projecttotaal op aanvraag',17,y+15,11,true);
      text('Prijsindicatie exclusief montage en transport. Rura bevestigt de uitvoering, prijs en planning.',17,y+23,9);
    }
  }
  pdf.save('Rura-conceptofferte.pdf');
}
