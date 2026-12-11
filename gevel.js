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
        <img alt="Uw gevel" hidden>
        <button type="button" class="photoPick">Kies een gevelfoto<small>JPG, PNG of WebP · maximaal 20 MB</small></button>
        <div class="fitLayer" hidden><div class="fitPanel"></div></div>
      </div>
      <label class="photoCompare">Voor<input type="range" min="0" max="100" value="100" aria-label="Voor en na" id="compareHouse">Na</label>
    </div><div class="houseOptions">
      <p>Sleep de vier hoekpunten naar de buitenrand van uw kozijn. Uw foto blijft op dit apparaat.</p>
      <button type="button" class="photoChange" hidden>Andere foto kiezen</button>
      <input hidden id="housePhoto" type="file" accept="image/jpeg,image/png,image/webp" aria-label="Gevelafbeelding">
      <span role="alert"></span>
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
  let points,objectUrl,selected,values;
  const handles=['Linksboven','Rechtsboven','Rechtsonder','Linksonder'].map((name,i)=>{
    const button=document.createElement('button');
    button.type='button';
    button.setAttribute('aria-label',name+' verplaatsen');
    layer.append(button);
    function move(x,y){
      const clamp=n=>Math.min(.995,Math.max(.005,n));
      const next=points.slice();
      next[i]=[clamp(x),clamp(y)];
      // Keep the frame convex to prevent a flipped or singular projection.
      if(next.some(([x,y],j)=>{
        const [ax,ay]=next[(j+1)%4],[bx,by]=next[(j+2)%4];
        return (ax-x)*(by-y)-(ay-y)*(bx-x)<.002;
      }))return;
      points=next;
      position();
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
    panel.style.clipPath='inset(0 '+(100-e.target.value)+'% 0 0)';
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
    if(objectUrl)URL.revokeObjectURL(objectUrl);
    objectUrl=URL.createObjectURL(file);
    img.onload=()=>{
      points=[[.26,.2],[.74,.2],[.74,.8],[.26,.8]];
      img.hidden=layer.hidden=changePhoto.hidden=false;
      stage.querySelector('.photoPick').hidden=true;
      stage.style.width='min(100%, '+(img.naturalWidth/img.naturalHeight*58)+'dvh)';
      position();
    };
    img.onerror=()=>{
      alert.textContent='De foto kan niet worden geopend.';
      img.hidden=layer.hidden=changePhoto.hidden=true;stage.querySelector('.photoPick').hidden=false;
    };
    img.src=objectUrl;
  };
  function render(){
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
    panel.innerHTML=configuredImage(selected,controls,'overlay','house');
    const svg=panel.firstElementChild;
    const ratio=Number(values[widthKey])/Number(values[heightKey]);
    svg.setAttribute('viewBox','0 0 '+320*Math.min(1,ratio)+' '+320*Math.min(1,1/ratio));
    svg.setAttribute('preserveAspectRatio','none');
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
      const params=new URLSearchParams({breedte:values[widthKey],hoogte:values[heightKey],buitenkleur:color.value});
      location.href=itemUrl(selected.id)+'&'+params;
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
  launch.onclick=()=>{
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
    dialog.showModal();
  };
  if(location.hash==='#gevel')launch.click();
}
