// The local AI preview sends only re-encoded pixels, never the montage or file metadata.
function installPhotoEdit(dialog, getDesign, privateTest=false, connection=null) {
  const find = selector => dialog.querySelector(selector);
  const stage = find('.houseImage'), photo = find('img'), output = find('.houseResult');
  const save = find('.saveFacade'), status = find('.fitStatus'), slider = find('#compareHouse');
  const instructions = find('.houseOptions p');
  const marker = document.createElement('span');
  marker.className = 'targetPoint';
  marker.hidden = true;

  find('.fitActions').hidden = true;
  find('.cornerGuide').hidden = true;
  instructions.textContent = 'Kies een gevelfoto en tik in het raam dat u wilt vervangen. De stip geeft aan welk raam de AI bewerkt.';
  const actions = document.createElement('div');
  actions.className = 'editActions';
  actions.innerHTML = `
    <label><input type="checkbox"> Ik geef toestemming om deze foto en het gekozen model voor de bewerking naar OpenAI te sturen.</label>
    <small>Gebruik een foto zonder herkenbare personen. Elke bewerking kost API-tegoed.</small>
    <button class="cta" type="button" disabled>Genereer mijn nieuwe gevel</button>`;
  find('.finishComparison').after(actions);
  const consent = actions.querySelector('input'), generate = actions.querySelector('button');
  const controls = [find('#houseModel'), find('#finishChoice'), find('.photoChange'), consent];
  if(privateTest){
    find('#houseTitle').textContent='Uw eigen gevel · AI-test';
    actions.querySelector('small').textContent='Gebruik een foto zonder herkenbare personen. Maximaal 10 aanvragen per 24 uur in deze testomgeving. Elke aanvraag kan API-tegoed kosten.';
  }
  if(connection?.invited){
    find('#houseTitle').textContent='Uw eigen gevel';
    actions.querySelector('small').textContent='Gebruik een foto zonder herkenbare personen. Deze testlink is geldig voor maximaal 10 aanvragen.';
  }else if(connection){
    const note=actions.querySelector('small');
    note.textContent='GitHub kan bij het genereren om een aanmelding vragen. Gebruik een foto zonder herkenbare personen. Maximaal 10 aanvragen per 24 uur.';
    const check=document.createElement('button');
    check.type='button';
    check.className='photoChange';
    check.textContent='Controleer GitHub-verbinding';
    note.after(check);
    controls.push(check);
    check.onclick=async()=>{
      if(busy)return;
      checking=true;refresh();
      const controller=new AbortController();
      const cancel=()=>controller.abort();
      dialog.addEventListener('close',cancel,{once:true});
      const connected=await connection.connect(controller.signal);
      connection.close();
      dialog.removeEventListener('close',cancel);
      note.textContent=connected ? 'GitHub verbonden. Bij het genereren opent kort een privévenster. Maximaal 10 aanvragen per 24 uur.' :
        'Nog geen verbinding. Controleer of u bij GitHub bent ingelogd, de Codespace actief is en de browser het venster toestaat.';
      checking=false;check.hidden=!!connected;
      refresh();
    };
    connection.onReady(()=>{check.hidden=true;note.textContent='Privéverbinding actief. Gebruik een foto zonder herkenbare personen. Maximaal 10 aanvragen per 24 uur.';});
  }
  const picker=document.createElement('div');
  picker.className='openingPicker';
  picker.innerHTML='<button type="button">Nog een raam</button><button type="button">Laatste verwijderen</button><span role="status"></span>';
  stage.after(picker);
  const [more,undo]=picker.querySelectorAll('button'),hint=picker.querySelector('span');
  const adjustTarget=document.createElement('button');
  adjustTarget.type='button';adjustTarget.className='adjustTarget';adjustTarget.textContent='Andere opening kiezen';
  adjustTarget.onclick=()=>{reset();dialog.scrollTop=0};
  picker.after(adjustTarget);
  const cover=document.createElement('button');
  cover.type='button';cover.className='saveFacade';
  cover.textContent='Offerte met gevelfoto (PDF)';
  save.after(cover);
  const variants=document.createElement('div');
  variants.className='photoVariants';
  variants.setAttribute('role','group');
  variants.setAttribute('aria-label','Vergelijk uw gevelbeelden');
  slider.parentElement.after(variants);
  let targets=[], adding=false, url, busy = false, checking = false;
  const history=[];
  function clearHistory(){
    for(const variant of history)URL.revokeObjectURL(variant.url);
    history.length=0;variants.replaceChildren();variants.hidden=true;
  }
  function showVariant(variant){
    url=variant.url;
    output.src=save.href=url;
    output.hidden=false;
    save.before(status);
    save.download='Rura-AI-'+variant.model+'.jpg';
    slider.value='100';
    stage.style.setProperty('--originalShare','0%');
    for(const [i,b] of [...variants.children].entries())b.setAttribute('aria-pressed',String(history[i]===variant));
    refresh();
  }
  function rememberVariant(next,model,name,color){
    const variant={url:next,model,color,targets:targets.slice(),code:encodeRows([getDesign().row])};
    history.push(variant);
    const b=document.createElement('button');
    b.type='button';
    const img=new Image();img.src=next;img.alt='';
    b.append(img,name+' · '+color);
    b.onclick=()=>{
      if(busy||checking)return;
      const modelField=find('#houseModel'),finish=find('#finishChoice');
      if(![...modelField.options].some(o=>o.value===String(model)))return;
      modelField.value=model;modelField.onchange();
      finish.value=color;finish.onchange();
      if(variant.code!==encodeRows([getDesign().row])){
        status.textContent='Deze samenstelling is gewijzigd. Maak een nieuw beeld.';return;
      }
      targets=variant.targets.slice();adding=false;
      showVariant(variant);
      status.textContent='Eerder gemaakte impressie geselecteerd.';
      dialog.scrollTop=0;
    };
    variants.append(b);
    if(history.length>3){
      URL.revokeObjectURL(history.shift().url);
      variants.firstChild.remove();
    }
    showVariant(variant);
  }
  more.onclick=()=>{adding=!adding;refresh();};
  undo.onclick=()=>{targets.pop();adding=false;reset();};
  cover.onclick=async()=>{
    cover.disabled=true;
    const image=url;
    try{
      const row=getDesign().row;
      const rows=decodeRows(encodeRows([row]));
      if(!rows.length)throw Error('Controleer eerst de maten en het aantal in de configurator.');
      status.textContent='Offerte wordt gemaakt…';
      await loadLibrary('pdf.js');
      const priced=await priceProject(rows);
      if(image!==url)return;
      await downloadQuote(priced,'Mijn gevel',null,{src:image,label:'AI-impressie · '+targets.length+' gemarkeerde opening'+(targets.length===1?'':'en')});
      status.textContent='Offerte klaar. Het aantal volgt uw samenstelling.';
    }catch(error){status.textContent=error.message;}
    finally{cover.disabled=false;}
  };
  function refresh() {
    generate.disabled = checking || busy || photo.hidden || !consent.checked || !targets.length || adding;
    generate.textContent = busy ? 'Uw gevel wordt bewerkt…' : 'Afbeelding maken';
    controls.forEach(control => control.disabled = busy || checking);
    find('.finishComparison').inert=busy||checking;
    instructions.hidden = !output.hidden;
    find('#useDesign').hidden = output.hidden;
    find('.houseHeading button').disabled = busy;
    stage.style.cursor = !busy && output.hidden ? 'crosshair' : 'default';
    find('.photoCompare').hidden = output.hidden;
    marker.hidden=true;
    stage.querySelectorAll('.extraPoint').forEach(el=>el.remove());
    picker.hidden=photo.hidden||!output.hidden;
    adjustTarget.hidden=output.hidden;
    cover.hidden=output.hidden;
    more.hidden=targets.length>=6;
    more.disabled=undo.disabled=busy||checking;
    more.textContent=adding?'Annuleren':'Nog een opening';
    undo.hidden=targets.length<2||adding;
    hint.textContent=adding?'Tik in de volgende opening.':targets.length>1?targets.length+' openingen · hetzelfde model en dezelfde kleur.':'';
    instructions.textContent=photo.hidden?'Kies een foto waarop de hele gevel goed zichtbaar is.':
      'Tik in de opening die u wilt vervangen. De foto verandert uw bestelaantal niet.';
    if(!picker.hidden)targets.forEach(([x,y],i)=>{
      const dot=marker.cloneNode(false);dot.classList.add('extraPoint');dot.hidden=false;
      dot.style.left=x*100+'%';dot.style.top=y*100+'%';
      dot.textContent=targets.length>1?i+1:'';
      stage.append(dot);
    });
    actions.hidden=!output.hidden;
    save.hidden = output.hidden;
    variants.hidden=!history.length||(history.length===1&&!output.hidden);
    find('.keepDesign').disabled=busy||checking;
    for(const b of variants.children)b.disabled=busy||checking;
  }
  function reset() {
    url = null;
    for(const b of variants.children)b.setAttribute('aria-pressed','false');
    output.hidden = true;
    output.removeAttribute('src');
    save.removeAttribute('href');
    status.textContent = '';
    refresh();
  }
  function select(x, y) {
    if(adding && targets.some(([a,b])=>Math.hypot(x-a,y-b)<.025)){
      hint.textContent='Kies een andere opening.';return;
    }
    if(!adding)targets.pop();
    targets.push([x,y]);adding=false;
    reset();
  }
  stage.onclick = event => {
    if (busy || checking || !output.hidden || photo.hidden || event.target.closest('button')) return;
    const rect = photo.getBoundingClientRect();
    select((event.clientX-rect.left)/rect.width, (event.clientY-rect.top)/rect.height);
  };
  consent.onchange = refresh;
  function jpeg(image, max) {
    const canvas = document.createElement('canvas');
    const scale = Math.min(1, max / Math.max(image.naturalWidth,image.naturalHeight));
    canvas.width = Math.max(1, Math.round(image.naturalWidth*scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight*scale));
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(image,0,0,canvas.width,canvas.height);
    return canvas.toDataURL('image/jpeg',.91);
  }
  generate.onclick = async () => {
    if (generate.disabled || !output.hidden) return;
    busy = true;
    refresh();
    actions.append(status);
    status.textContent = 'De AI vervangt het kozijn. Dit kan enkele minuten duren.';
    const controller = new AbortController();
    const timeout = setTimeout(()=>controller.abort(), connection ? 275000 : 195000);
    try {
      const peer=connection?.connect?.(controller.signal);
      const {svg,model,name,color} = getDesign();
      svg.setAttribute('width','832');
      svg.setAttribute('height','832');
      const reference = new Image();
      reference.src = await embeddedSvg(svg);
      await reference.decode();
      const data={model,name,color,target:targets[0],targets,consent:true,photo:jpeg(photo,1600),reference:jpeg(reference,832)};
      const headers={'Content-Type':'application/json'};
      const response = connection?.invited ? await connection.edit(data,controller.signal)
        : connection ? await connection.edit(peer,data,controller.signal) : await fetch('/api/gevel', {
        method:'POST', headers, signal:controller.signal, credentials:'same-origin', redirect:'error', referrerPolicy:'no-referrer',
        body: JSON.stringify(data)
      });
      if (!response.ok) {
        status.textContent = (await response.json()).error;
        return;
      }
      const next = URL.createObjectURL(await response.blob());
      const check = new Image();
      check.src = next;
      try { await check.decode(); } catch(error) { URL.revokeObjectURL(next); throw error; }
      rememberVariant(next,model,name,color);
      status.textContent = 'AI-impressie klaar. Vergelijk met de originele foto en controleer de raamverdeling.';
      if (dialog.open) dialog.scrollTop = 0;
    } catch {
      status.textContent = 'De bewerking kon niet worden afgerond. Controleer uw verbinding en probeer het later opnieuw.';
      if(connection?.invited){
        status.textContent='De fotodienst is niet bereikbaar. Controleer of de testomgeving nog actief is. Een lopende bewerking kan al meetellen.';
      }else if(connection){
        status.textContent='De privéverbinding is niet beschikbaar. Controleer of u bij GitHub bent ingelogd en of de testomgeving draait. ';
        const link=document.createElement('a');
        link.href=connection.preview+'?id='+getDesign().model+'#gevel';
        link.textContent='Open de privépreview';
        status.append(link);
      }
    } finally {
      connection?.close?.();
      clearTimeout(timeout);
      busy = false;
      refresh();
    }
  };
  dialog.addEventListener('cancel',e=>{ if(busy)e.preventDefault(); });
  dialog.addEventListener('close',()=>{ consent.checked = false; clearHistory();reset(); });
  refresh();
  return {
    load() { targets=[];adding=false;consent.checked = false; select(.5,.5); },
    clear() { clearHistory();targets=[];adding=false; consent.checked = false; reset(); },
    reset, get busy(){ return busy; }
  };
}
