// Project the unit square onto four points in photo coordinates.
function facadeProjection(points){
  const [[x,y],[a,b],[c,d],[e,f]]=points;
  const dx=a-c,dy=b-d,ex=e-c,ey=f-d;
  const u=x-a+c-e,v=y-b+d-f;
  const det=dx*ey-dy*ex;
  const g=(u*ey-v*ex)/det,h=(dx*v-dy*u)/det;
  return 'matrix3d('+[a-x+g*a,b-y+g*b,0,g/100,e-x+h*e,f-y+h*f,0,h/100,0,0,1,0,x*100,y*100,0,1].join(',')+')';
}

function installFacade(product,form){
  const launch=document.createElement('button');
  launch.type='button';
  launch.id='openFacade';
  launch.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M3 11 12 3l9 8v10H3z"/><path d="M8 12h8v9H8zM12 12v9"/></svg> Bekijk in uw eigen gevel';
  document.querySelector('.productPhoto').append(launch);
  const dialog=document.createElement('dialog');
  dialog.className='houseStudio';
  dialog.setAttribute('aria-labelledby','houseTitle');
  dialog.innerHTML=`
    <div class="houseHeading"><h2 id="houseTitle">Uw eigen gevel</h2><button aria-label="Sluiten" type="button">×</button></div>
    <div class="houseLayout"><div>
      <div class="houseImage">
        <img alt="Uw gevel" hidden><img class="houseResult" alt="Uw eigen gevel met het gekozen kozijn" hidden>
        <button type="button" class="photoPick">Kies een gevelfoto<small>JPG, PNG of WebP · maximaal 20 MB</small></button>
        <div class="fitLayer" hidden><div class="fitPanel"></div></div>
      </div>
      <div class="fitActions">
        <button type="button" class="chooseOpening" hidden>Zelf vier hoeken kiezen</button>
        <button type="button" class="adjustFit" aria-pressed="false" hidden>Hoeken aanpassen</button>
      </div>
      <label class="photoCompare">Voor<input type="range" min="0" max="100" value="100" aria-label="Voor en na" id="compareHouse">Na</label>
    </div><div class="houseOptions">
      <p>Kies een foto met het raam in het midden. Het raam wordt op uw apparaat gezocht. U kunt ook een ander raam aantikken.</p>
      <button type="button" class="photoChange" hidden>Andere foto kiezen</button>
      <input hidden id="housePhoto" type="file" accept="image/jpeg,image/png,image/webp" aria-label="Gevelafbeelding">
      <span role="alert"></span><span class="fitStatus" role="status"></span>
      <a class="saveFacade" download="Rura-gevel.jpg" hidden>Bewaar gevelfoto</a>
      <label>Model<select id="houseModel"></select></label>
      <label>Buitenkleur<select id="finishChoice"></select></label>
      <small>Visuele indicatie. Controleer de werkelijke maten en opties bij het samenstellen.</small>
      <button type="button" class="cta" id="useDesign">Gebruik deze uitvoering</button>
    </div></div>`;
  document.body.append(dialog);
  const img=dialog.querySelector('img'),layer=dialog.querySelector('.fitLayer');
  const panel=layer.firstElementChild,stage=layer.parentElement;
  const picker=$('housePhoto'),model=$('houseModel'),color=$('finishChoice');
  const widthKey='prod_external_width_in_mm',heightKey='prod_external_height_in_mm';
  const exterior=['prod_color_profile_exterior','aluminum_product_extirior_color'];
  const leaf='prod_color_moving_part_profile_exterior';
  const fields=p=>maatwerk.models[p.id].map(i=>maatwerk.fields[i]);
  let ai, reference;
  let corners=null;
  let cursor=[.25,.25];
  let points,objectUrl,selected,values,version=0,timer,outputUrl;
  const result=dialog.querySelector('.houseResult'),save=dialog.querySelector('.saveFacade');
  const adjust=dialog.querySelector('.adjustFit'),status=dialog.querySelector('.fitStatus');
  function editing(on){
    layer.classList.toggle('editingFit',on);
    adjust.setAttribute('aria-pressed',String(on));
    adjust.textContent=on?'Positie bevestigen':'Hoeken aanpassen';
    if(on)status.textContent='Sleep de vier hoeken naar de buitenrand van het kozijn.';
  }
  adjust.onclick=()=>{
    editing(!layer.classList.contains('editingFit'));
    if(!layer.classList.contains('editingFit'))compose();
  };
  function invalidate(){
    version++;clearTimeout(timer);
    result.hidden=save.hidden=true;save.removeAttribute('href');
    if(outputUrl){URL.revokeObjectURL(outputUrl);outputUrl=null;}
  }
  function compose(){
    invalidate();
    if(ai){ai.reset();return;}
    if(!points||img.hidden||!panel.firstElementChild)return;
    const run=version;
    timer=setTimeout(async()=>{
      try{
        const blob=await makeFacadePhoto(img,panel.firstElementChild,points);
        if(version!==run)return;
        outputUrl=URL.createObjectURL(blob);
        result.src=outputUrl;
        await result.decode();
        if(version!==run)return;
        result.hidden=save.hidden=false;
        save.href=outputUrl;
        save.download='Rura-gevel-'+selected.id+'.jpg';
        if(!layer.classList.contains('editingFit'))status.textContent='Uw gevelfoto is klaar. Controleer de positie.';
      }catch{if(version===run)status.textContent='Het samenvoegen is mislukt. Pas de positie aan om het opnieuw te proberen.';}
    },120);
  }
  const choose=dialog.querySelector('.chooseOpening');
  const cornerNames=['linksboven','rechtsboven','rechtsonder','linksonder'];
  function cornerPrompt(){
    status.textContent='Tik '+cornerNames[corners.length]+' op de buitenrand van het kozijn ('+(corners.length+1)+' van 4).';
    guide.textContent=status.textContent;
  }
  const guide=document.createElement('p');
  guide.className='cornerGuide';guide.hidden=true;dialog.querySelector('.fitActions').after(guide);
  function resetCursor(){
    cursor=[[.25,.25],[.75,.25],[.75,.75],[.25,.75]][corners.length].slice();
    drawCursor();
  }
  function drawCursor(){
    stage.style.setProperty('--cursor-x',100*cursor[0]+'%');stage.style.setProperty('--cursor-y',100*cursor[1]+'%');
  }
  let attempt=0;
  async function recognize(x=.5,y=.5){
    const current=++attempt;
    $('compareHouse').value='100';stage.style.setProperty('--originalShare','0%');
    invalidate();points=null;corners=null;
    adjust.hidden=layer.hidden=true;
    guide.hidden=false;
    stage.querySelectorAll('.cornerDot').forEach(el=>el.remove());
    stage.classList.remove('selectOpening');
    guide.textContent='Raam zoeken… De eerste keer wordt het AI-model geladen.';
    status.textContent='';
    let match;
    try{match=await detectOpening(img,x,y)}catch{
      if(current!==attempt)return;
      beginSelection();
      guide.textContent='Automatische herkenning is hier niet beschikbaar. Tik eerst linksboven.';
      return;
    }
    if(current!==attempt)return;
    if(!match){
      beginSelection();
      guide.textContent='Raam niet goed herkend. Tik linksboven op de buitenrand (1 van 4).';
      return;
    }
    points=match;
    layer.hidden=adjust.hidden=guide.hidden=false;
    guide.textContent='Tik op een ander raam of pas de hoeken aan.';
    editing(false);position();compose();
  }
  function beginSelection(){
    attempt++;
    $('compareHouse').value='100';stage.style.setProperty('--originalShare','0%');
    editing(false);invalidate();points=null;corners=[];
    layer.hidden=adjust.hidden=true;
    stage.querySelectorAll('.cornerDot').forEach(el=>el.remove());
    guide.hidden=false;cornerPrompt();stage.classList.add('selectOpening');
    stage.tabIndex=0;stage.setAttribute('aria-label','Raamopening kiezen. Gebruik de pijltjestoetsen en Enter voor elke hoek.');resetCursor();
  }
  choose.onclick=beginSelection;
  stage.onclick=e=>{
    if(img.hidden||e.target.closest('button')||layer.classList.contains('editingFit'))return;
    const rect=img.getBoundingClientRect();
    const x=Math.min(1,Math.max(0,(e.clientX-rect.left)/rect.width));
    const y=Math.min(1,Math.max(0,(e.clientY-rect.top)/rect.height));
    if(corners)markCorner(x,y);else recognize(x,y);
  };
  stage.onkeydown=e=>{
    if(!corners||e.target!==stage)return;
    const shifts={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
    if(e.key==='Enter'||e.key===' '){e.preventDefault();markCorner(...cursor);return;}
    if(!shifts[e.key])return;
    e.preventDefault();cursor=cursor.map((n,i)=>Math.max(0,Math.min(1,n+shifts[e.key][i]*(e.shiftKey?.05:.005))));drawCursor();
  };
  function markCorner(x,y){
    corners.push([x,y]);
    const dot=document.createElement('i');dot.className='cornerDot';
    dot.style.left=x*100+'%';dot.style.top=y*100+'%';stage.append(dot);
    if(corners.length<4){cornerPrompt();resetCursor();return;}
    if(!stableOpening(corners,img.naturalWidth,img.naturalHeight)){
      beginSelection();
      guide.textContent='De hoeken vormen geen duidelijk kozijn. Tik opnieuw linksboven.';
      return;
    }
    points=corners;corners=null;stage.tabIndex=-1;stage.removeAttribute('aria-label');
    stage.querySelectorAll('.cornerDot').forEach(el=>el.remove());
    stage.classList.remove('selectOpening');
    layer.hidden=adjust.hidden=false;guide.hidden=true;
    editing(false);position();compose();
  }
  const handles=['Linksboven','Rechtsboven','Rechtsonder','Linksonder'].map((name,i)=>{
    const button=document.createElement('button');
    button.type='button';
    button.setAttribute('aria-label',name+' verplaatsen');
    layer.append(button);
    function move(x,y){
      const clamp=n=>Math.min(.995,Math.max(.005,n));
      const next=points.slice();
      next[i]=[clamp(x),clamp(y)];
      if(!stableOpening(next,img.naturalWidth,img.naturalHeight))return;
      points=next;
      position();compose();
    }
    button.onpointerdown=e=>button.setPointerCapture(e.pointerId);
    button.onpointermove=e=>{
      if(!button.hasPointerCapture(e.pointerId))return;
      const rect=stage.getBoundingClientRect();
      move((e.clientX-rect.left)/rect.width,(e.clientY-rect.top)/rect.height);
    };
    button.onkeydown=e=>{
      if(!e.key.startsWith('Arrow'))return;
      e.preventDefault();
      const [x,y]=points[i];
      move(x+.005*((e.key==='ArrowRight')-(e.key==='ArrowLeft')),y+.005*((e.key==='ArrowDown')-(e.key==='ArrowUp')));
    };
    return button;
  });
  function position(){
    const rect=stage.getBoundingClientRect();
    panel.style.transform=facadeProjection(points.map(([x,y])=>[x*rect.width/100,y*rect.height/100]));
    handles.forEach((b,i)=>{
      b.style.left=points[i][0]*100+'%';
      b.style.top=points[i][1]*100+'%';
    });
  }
  new ResizeObserver(()=>{if(points)position()}).observe(stage);
  $('compareHouse').oninput=e=>{
    stage.style.setProperty('--originalShare',(100-e.target.value)+'%');
  };
  const changePhoto=dialog.querySelector('.photoChange');
  stage.querySelector('.photoPick').onclick=changePhoto.onclick=()=>picker.click();
  picker.onchange=()=>{
    const file=picker.files[0];
    if(!file)return;
    const alert=dialog.querySelector('[role=alert]');
    alert.textContent='';
    if(!['image/jpeg','image/webp','image/png'].includes(file.type)||file.size>20*1024*1024){
      alert.textContent='Kies een JPG, PNG of WebP tot 20 MB.';return;
    }
    ai?.clear();
    attempt++;invalidate();points=null;corners=null;guide.hidden=choose.hidden=adjust.hidden=layer.hidden=true;
    if(objectUrl)URL.revokeObjectURL(objectUrl);
    objectUrl=URL.createObjectURL(file);
    img.onload=()=>{
      adjust.hidden=false;
      img.hidden=layer.hidden=changePhoto.hidden=false;
      stage.querySelector('.photoPick').hidden=true;
      stage.style.width='min(100%, '+(img.naturalWidth/img.naturalHeight*58)+'dvh)';
      $('compareHouse').value='100';stage.style.setProperty('--originalShare','0%');
      if(ai){
        layer.hidden=adjust.hidden=true;
        ai.load();
      }else{choose.hidden=false;recognize();}
    };
    img.onerror=()=>{
      alert.textContent='De foto kan niet worden geopend.';
      img.hidden=layer.hidden=changePhoto.hidden=true;stage.querySelector('.photoPick').hidden=false;
    };
    img.src=objectUrl;picker.value='';
  };
  // Previews stay in this dialog. Saving a project writes only configuration data.
  const compare=document.createElement('details');
  compare.className='finishComparison';
  compare.innerHTML='<summary>Vergelijk drie kleuren</summary><div></div><small>Modelweergave op basis van uw maat. Een kleur kiezen start geen fotobewerking.</small>';
  const favourite=document.createElement('button');
  favourite.type='button';favourite.className='keepDesign';favourite.textContent='Als favoriet bewaren';
  const notice=document.createElement('span');notice.setAttribute('role','status');
  color.parentElement.after(compare);
  $('useDesign').after(favourite,notice);
  function designRow(){
    const row={id:selected.id,qty:form.elements.qty.valueAsNumber,values:{...values}};
    const codes=codedSelection(row);
    if(!codes.ventilation_grille_for_glass_products?.includes('_ral_'))delete row.values.ventilation_grille_ral_color;
    if(!codes.ventilation_grille_for_glass_products||codes.ventilation_grille_for_glass_products==='nee'){
      delete row.values.stangbediening_rooster;delete row.values.u_rubber_rooster;
    }
    if(codes.door_types&&!['buren','hattem','urk','workum'].includes(codes.door_types))delete row.values.prod_brievenbus;
    return row;
  }
  favourite.onclick=async()=>{
    if(ai?.busy)return;
    const rows=decodeRows(encodeRows([designRow()]));
    if(!rows.length){notice.textContent='Controleer eerst de maten en opties van dit model.';return;}
    const name=selected.name+' · '+color.value;
    favourite.disabled=true;
    try{
      const priced=await priceProject(rows);
      const saved=projects();
      if(!saved.some(p=>encodeRows(p.rows)===encodeRows(rows))){
        saved.push({id:crypto.randomUUID(),name,rows:priced});
        if(!storeData(projectKey,saved))throw Error('Opslaan in deze browser lukt niet.');
      }
      notice.innerHTML='Uitvoering bewaard zonder foto. <a href="projecten.html">Mijn projecten</a>';
    }catch(error){notice.textContent=error.message}
    finally{favourite.disabled=false}
  };
  function showFinishes(){
    if(!compare.open)return;
    const list=compare.querySelector('div');
    list.replaceChildren();
    const available=[...color.options].map(opt=>opt.value);
    const names=[/wit/i,/antraciet/i,/zwart/i].map(re=>available.find(n=>re.test(n)&&!/nerf|zwart grijs/i.test(n))||available.find(n=>re.test(n))).filter(Boolean);
    if(!names.includes(color.value)&&profileColor(color.value)){
      const match=names.findIndex(n=>profileColor(n)===profileColor(color.value));
      names[match<0?2:match]=color.value;
    }
    for(const [index,name] of [...new Set(names)].entries()){
      const row=designRow(),controls=new Map();
      for(const field of fields(selected)){
        const key=field.key;
        let value=row.values[key];
        if(exterior.includes(key)||(key===leaf&&value===color.value&&field.options.includes(name)))value=name;
        controls.set(key,{value,options:[{value:field.options?.[0]}]});
      }
      const button=document.createElement('button');
      button.type='button';button.setAttribute('aria-pressed',String(color.value===name));
      button.innerHTML=configuredImage(selected,controls,'studio','try'+index)+'<span>'+escapeText(name)+'</span>';
      button.onclick=()=>{
        if(color.disabled)return;
        color.value=name;render();
        list.children[index]?.focus({preventScroll:true});
      };
      list.append(button);
    }
  }
  compare.ontoggle=showFinishes;
  function render(){
    notice.replaceChildren();
    const controls=new Map();
    for(const f of fields(selected)){
      if(exterior.includes(f.key))values[f.key]=color.value;
      if(f.key===leaf){
        const original=exterior.map(k=>form.elements.namedItem(k)?.value).find(Boolean);
        const initial=form.elements.namedItem(leaf)?.value;
        const matching=original===initial||selected!==product;
        values[leaf]=matching&&f.options.includes(color.value)?color.value:(initial||f.value);
      }
      controls.set(f.key,{value:values[f.key],options:[{value:f.options?.[0]}]});
    }
    showFinishes();
    if(ai){
      reference=()=>({
        svg:new DOMParser().parseFromString(configuredImage(selected,controls,'studio','house'),'text/html').querySelector('svg'),
        model:selected.id,name:selected.name,color:color.value,
        row:designRow()
      });
      ai.reset();return;
    }
    panel.innerHTML=configuredImage(selected,controls,'overlay','house');
    const svg=panel.firstElementChild;
    const ratio=Number(values[widthKey])/Number(values[heightKey]);
    svg.setAttribute('viewBox','0 0 '+320*Math.min(1,ratio)+' '+320*Math.min(1,1/ratio));
    svg.setAttribute('preserveAspectRatio','none');
    compose();
  }
  function changeModel(){
    selected=byId(model.value);
    const list=fields(selected);
    values={};
    for(const f of list){
      const input=form.elements.namedItem(f.key);
      const keep=selected===product||[widthKey,heightKey].includes(f.key)||f.options?.includes(input?.value);
      values[f.key]=keep&&input?input.value:String(f.value??f.options?.[0]??'');
    }
    const finish=list.find(f=>exterior.includes(f.key));
    const previous=color.value;
    color.replaceChildren(...finish.options.map(name=>new Option(name,name)));
    color.value=finish.options.includes(previous)?previous:values[finish.key];
    if(color.selectedIndex<0)color.selectedIndex=0;
    $('useDesign').textContent=selected===product?'Gebruik deze uitvoering':'Verder met dit model';
    render();
  }
  model.onchange=changeModel;
  color.onchange=render;
  $('useDesign').onclick=()=>{
    if(selected!==product){
      const encoded=encodeRows([designRow()]);
      if(!decodeRows(encoded).length){notice.textContent='Controleer de maten bij dit model.';return;}
      location.href=itemUrl(selected.id)+'#keuze='+encoded;
      return;
    }
    for(const key of [...exterior,leaf]){
      const input=form.elements.namedItem(key);
      if(input&&input.value!==values[key]){
        input.value=values[key];input.dispatchEvent(new Event('input',{bubbles:true}));
      }
    }
    dialog.close();
  };
  dialog.querySelector('.houseHeading button').onclick=()=>dialog.close();
  const pages=location.hostname==='mikekoets.github.io' && location.pathname.startsWith('/rura-kozijnen-preview/');
  const invitation=pages && facadeInvitation();
  const privateTest=location.hostname.endsWith('-8786.app.github.dev');
  launch.onclick=async()=>{
    if(ai?.busy){dialog.showModal();return;}
    if(!ai && pages){
      dialog.classList.add('aiEdit');
      ai=installPhotoEdit(dialog,()=>reference(),true,invitation || facadeConnection());
    }
    if(!ai && (privateTest || location.origin==='http://127.0.0.1:8786')){
      launch.disabled=true;
      try{
        const config=await fetch('/api/gevel',{cache:'no-store'});
        if(config.ok && (await config.json()).enabled){
          dialog.classList.add('aiEdit');
          ai=installPhotoEdit(dialog,()=>reference(),privateTest);
        }else if(privateTest){
          throw Error();
        }
      }catch{
        const notice=document.createElement('p');
        notice.setAttribute('role','alert');
        notice.textContent=privateTest?'Controleer OPENAI_API_KEY in GitHub Codespaces en herstart de testomgeving.':'De lokale previewserver is niet bereikbaar.';
        if(!launch.nextElementSibling?.matches('[role=alert]'))launch.after(notice);
        launch.scrollIntoView({block:'center'});
        return;
      }finally{launch.disabled=false;}
    }
    const compatible=products.filter(p=>p.cat===product.cat&&maatwerk.models[p.id]?.length&&
      fields(p).some(f=>exterior.includes(f.key))&&[widthKey,heightKey].every(k=>{
        const f=fields(p).find(f=>f.key===k),n=Number(form.elements.namedItem(k).value);
        return f&&n>=Number(f.min)&&n<=Number(f.max);
      }));
    if(!compatible.includes(product)){
      form.reportValidity();return;
    }
    model.replaceChildren(...compatible.map(p=>new Option(p.name,p.id)));
    model.value=product.id;color.replaceChildren();changeModel();
    dialog.showModal();dialog.scrollTop=0;
  };
  if(location.hash==='#gevel')launch.click();
}
