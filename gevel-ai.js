// The local AI preview sends only re-encoded pixels, never the montage or file metadata.
function installPhotoEdit(dialog, getDesign, personalTest=false) {
  const find = selector => dialog.querySelector(selector);
  const stage = find('.houseImage'), photo = find('img'), output = find('.houseResult');
  const save = find('.saveFacade'), status = find('.fitStatus'), slider = find('#compareHouse');
  const instructions = find('.houseOptions p');
  const marker = document.createElement('span');
  marker.className = 'targetPoint';
  marker.hidden = true;
  stage.append(marker);
  find('.fitActions').hidden = true;
  find('.cornerGuide').hidden = true;
  instructions.textContent = 'Kies een gevelfoto en tik in het raam dat u wilt vervangen. De stip geeft aan welk raam de AI bewerkt.';
  const actions = document.createElement('div');
  actions.className = 'editActions';
  actions.innerHTML = `
    <label><input type="checkbox"> Ik geef toestemming om deze foto en het gekozen model voor de bewerking naar OpenAI te sturen.</label>
    <small>Gebruik een foto zonder herkenbare personen. Elke bewerking kost API-tegoed.</small>
    <button class="cta" type="button" disabled>Genereer mijn nieuwe gevel</button>`;
  find('#finishChoice').parentElement.after(actions);
  const consent = actions.querySelector('input'), generate = actions.querySelector('button');
  const controls = [find('#houseModel'), find('#finishChoice'), find('.photoChange'), consent];
  let frame;
  if(personalTest){
    find('#houseTitle').textContent='Uw eigen gevel · AI-test';
    frame=document.createElement('iframe');
    frame.title='Persoonlijke AI-test';
    frame.setAttribute('sandbox','allow-scripts');
    frame.style.cssText='width:100%;height:84px;border:0';
    frame.onload=()=>frame.contentWindow.postMessage('init','*');
    frame.src='gevel-test.html?v=80';
    const note=document.createElement('small');
    note.textContent='Alleen voor eigen tests. De sleutel gaat rechtstreeks naar OpenAI en wordt na één aanvraag uit het veld gewist. Gebruik een aparte testsleutel.';
    actions.prepend(frame,note);
  }
  function testEdit(data,signal){
    return new Promise((resolve,reject)=>{
      const {port1,port2}=new MessageChannel();
      signal.onabort=()=>{port1.close();reject(Error());};
      port1.onmessage=({data})=>{
        port1.close();
        resolve(data.error ? Response.json(data,{status:400}) :
          new Response(data.bytes,{headers:{'Content-Type':'image/jpeg'}}));
      };
      frame.contentWindow.postMessage(data,'*',[port2]);
    });
  }
  let target, url, busy = false;
  function refresh() {
    generate.disabled = busy || photo.hidden || !consent.checked || !target;
    generate.textContent = busy ? 'Uw gevel wordt bewerkt…' : 'Genereer mijn nieuwe gevel';
    controls.forEach(control => control.disabled = busy);
    instructions.hidden = !output.hidden;
    find('#useDesign').hidden = output.hidden;
    find('.houseHeading button').disabled = busy;
    stage.style.cursor = !busy && output.hidden ? 'crosshair' : 'default';
    find('.photoCompare').hidden = output.hidden;
    marker.hidden = photo.hidden || !target || !output.hidden;
    save.hidden = output.hidden;
  }
  function reset() {
    if (url) URL.revokeObjectURL(url);
    url = null;
    output.hidden = true;
    output.removeAttribute('src');
    save.removeAttribute('href');
    status.textContent = '';
    refresh();
  }
  function select(x, y) {
    target = [x,y];
    marker.style.left = x*100+'%';
    marker.style.top = y*100+'%';
    reset();
  }
  stage.onclick = event => {
    if (busy || !output.hidden || photo.hidden || event.target.closest('button')) return;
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
    if (generate.disabled) return;
    busy = true;
    refresh();
    actions.append(status);
    status.textContent = 'De AI vervangt het kozijn. Dit kan enkele minuten duren.';
    const controller = new AbortController();
    const timeout = setTimeout(()=>controller.abort(), 195000);
    try {
      const {svg,model,name,color} = getDesign();
      svg.setAttribute('width','832');
      svg.setAttribute('height','832');
      const reference = new Image();
      reference.src = await embeddedSvg(svg);
      await reference.decode();
      const data={model,name,color,target,consent:true,photo:jpeg(photo,1600),reference:jpeg(reference,832)};
      const response = personalTest ? await testEdit(data,controller.signal) : await fetch('/api/gevel', {
        method:'POST', headers:{'Content-Type':'application/json'}, signal:controller.signal,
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
      if (url) URL.revokeObjectURL(url);
      url = next;
      output.src = save.href = url;
      output.hidden = false;
      save.download = 'Rura-AI-'+model+'.jpg';
      slider.value = '100';
      stage.style.setProperty('--originalShare','0%');
      save.before(status);
      status.textContent = 'AI-impressie klaar. Vergelijk met de originele foto en controleer de raamverdeling.';
      if (dialog.open) dialog.scrollTop = 0;
    } catch {
      status.textContent = 'De bewerking kon niet worden afgerond. Controleer uw verbinding en probeer het later opnieuw.';
    } finally {
      clearTimeout(timeout);
      busy = false;
      refresh();
    }
  };
  dialog.addEventListener('cancel',e=>{ if(busy)e.preventDefault(); });
  dialog.addEventListener('close',()=>{ frame?.contentWindow.postMessage('clear','*'); consent.checked = false; refresh(); });
  refresh();
  return {
    load() { consent.checked = false; select(.5,.5); },
    clear() { target = null; consent.checked = false; reset(); },
    reset, get busy(){ return busy; }
  };
}
