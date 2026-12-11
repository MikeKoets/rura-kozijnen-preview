function installVisualTools(product,controls,form){
  const fig=document.querySelector('.productPhoto'),drawing=fig.querySelector('.drawing');
  const bar=document.createElement('div');bar.className='viewerTools';
  bar.innerHTML='<button type="button" aria-pressed="false">Vergroten</button>'+(architecture(product)?'<button type="button" aria-pressed="false">Bekijk in 3D</button>':'');
  fig.querySelector('.galleryPager').after(bar);
  const [zoom,rotate]=bar.children;
  zoom.onclick=()=>{
    const large=drawing.classList.toggle('zoomed');
    zoom.textContent=large?'Verkleinen':'Vergroten';zoom.setAttribute('aria-pressed',String(large));
  };
  if(rotate)setupDepth(product,controls,form,drawing,rotate,bar);
  if(studioModel(product.id)){
    const row=document.createElement('div'),pager=fig.querySelector('.galleryPager');
    row.className='galleryControls';
    pager.before(row);
    row.append(pager,bar);
  }
  const preview=document.createElement('button');preview.type='button';preview.className='miniPreview';
  preview.setAttribute('aria-label','Terug naar uw productafbeelding');
  document.querySelector('.purchaseInner').prepend(preview);
  preview.onclick=()=>fig.scrollIntoView({block:'center'});
  function refresh(){
    preview.innerHTML=architecture(product)?configuredImage(product,controls,'exterior','mobile'):glassSection(controls);
  }
  refresh();form.addEventListener('input',refresh);
  const measure=document.createElement('details');measure.className='measureHelp';
  measure.innerHTML='<summary>Hoe meet ik mijn '+(product.cat==='glas'?'ruit':'kozijn')+'?</summary><div class="measureBox"><button type="button" aria-pressed="true">Breedte</button><button type="button" aria-pressed="false">Hoogte</button><div class="measureSketch" aria-hidden="true"></div><p></p></div>';
  const dimensions=document.createElement('div');dimensions.className='dimensionPair';
  const widthRow=controls.get(dimensionKeys[0]).closest('.originalRow');
  widthRow.before(dimensions);
  for(const [i,key] of dimensionKeys.entries()){
    const control=controls.get(key),row=control.closest('.originalRow');
    dimensions.append(row);
    row.querySelector('label').textContent=i?'Hoogte':'Breedte';
    row.querySelector('.fieldGuide').textContent=control.min+' – '+control.max+' mm';
    const unit=document.createElement('span');unit.className='unitMm';unit.textContent='mm';
    control.after(unit);
  }
  dimensions.append(measure);
  const axes=measure.querySelectorAll('button');
  function axis(vertical){
    axes.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===Number(vertical))));
    measure.querySelector('.measureSketch').classList.toggle('vertical',vertical);
    measure.querySelector('p').textContent='Meet '+(vertical?'van boven naar beneden, links, in het midden en rechts.':'van links naar rechts, boven, in het midden en onder.')+' Gebruik de '+(product.cat==='glas'?'bestelmaat van de ruit':'buitenwerkse maat van het complete kozijn')+' in millimeters. Controleer de maatinstructie van uw model voordat u bestelt.';
  }
  axes[0].onclick=()=>axis(false);axes[1].onclick=()=>axis(true);axis(false);
  for(const key of ['prod_profile_types','prod_draairichting__volgorde','type_of_glass']){
    const select=controls.get(key);
    if(!select||select.options.length<2)continue;
    const cards=document.createElement('div');cards.className='visualOptions';
    cards.dataset.choices=key;
    const options=[...select.options];
    const visible=key==='type_of_glass'?options.filter(o=>/^(Dubbel glas HR\+\+|Triple glas HR\+\+\+|Dubbel glas mat HR\+\+|Dubbel glas éénzijde gelaagd HR\+\+)$/.test(o.value)):options;
    for(const option of visible){
      const button=document.createElement('button');button.type='button';button.value=option.value;
      const label=document.createElement('span');label.textContent=option.value;
      if(key==='prod_profile_types'){
        const src=/vlak/i.test(option.value)?'758026e9e-Vlak-profiel-300x300.png':'52dd286ad-Verdiept-profiel.png';
        button.innerHTML='<img loading="lazy" alt="" src="assets/origineel/'+src+'">';
      }else if(key==='type_of_glass'){
        button.innerHTML='<i class="glassSample '+(/mat/i.test(option.value)?'frost':'')+'">'+('<i></i>'.repeat(/triple/i.test(option.value)?3:2))+'</i>';
      }else{
        const variant=new Map(controls);
        variant.set(key,{value:option.value,options:select.options});
        const paint=()=>{
          const id='direction-'+option.index;
          if(product.id===1181){
            label.textContent=option.value.split(' (')[0];
            button.innerHTML=tiltPhoto('interior',id,variant);
          }else button.innerHTML=configuredImage(product,variant,'interior',id);
          button.append(label);
        };
        paint();form.addEventListener('input',paint);
      }
      button.append(label);cards.append(button);
      if(key==='prod_profile_types'){
        const caption=document.createElement('small');
        caption.textContent=/HVL/i.test(option.value)?'Met rechte hoekverbinding':/vlak/i.test(option.value)?'Vlak in de gevel':'Glas ligt dieper';
        button.append(caption);
      }
      button.onclick=()=>{select.value=option.value;select.dispatchEvent(new Event('input',{bubbles:true}));};
    }
    const sync=()=>{for(const child of cards.children)child.setAttribute('aria-pressed',String(child.value===select.value));};
    sync();select.addEventListener('input',sync);
    if(cards.children.length){
      const row=select.closest('.originalRow');
      row.append(cards);
      cards.setAttribute('role','group');cards.setAttribute('aria-label',row.querySelector('label').textContent.trim());
      if(cards.children.length===options.length)useCards(row,select,cards);
      else if(key==='type_of_glass'){
        const list=select.closest('.woocommerce-input-wrapper');
        const extra=document.createElement('details');extra.className='glassVariants';
        extra.innerHTML='<summary>Alle '+options.length+' glasvarianten</summary>';
        row.querySelector('.form-row').after(cards);cards.after(extra);extra.append(list);
        const mark=()=>{if(!visible.some(o=>o.selected))extra.open=true;};
        select.addEventListener('input',mark);mark();
      }
    }
  }
  improveChoices(form,controls);
  const marker=form.querySelector('.choiceReview');
  for(const phase of [1,0,2,4,3]){
    const rows=[...form.querySelectorAll('.originalRow[data-phase="'+phase+'"]')];
    if(!rows.length)continue;
    const heading=document.createElement('h3');
    heading.className='sectionTitle';heading.hidden=true;heading.textContent=stepNames[phase];
    marker.before(heading);
    if(phase===1)marker.before(dimensions);
    if(phase===0)marker.before(form.querySelector('.modelChoice'));
    for(const row of rows)if(!dimensions.contains(row))marker.before(row);
  }
  const end=document.createElement('h3');end.className='sectionTitle';end.hidden=true;end.textContent='Overzicht';marker.before(end);
  const color=controls.get('prod_color_profile_exterior')||controls.get('aluminum_product_extirior_color');
  if(color){
    const sample=document.createElement('a');sample.className='sampleRequest textLink';sample.textContent='Kleurstaal aanvragen';
    function updateSample(){
      sample.href='mailto:info@rurakozijnen.nl?subject='+encodeURIComponent('Aanvraag kleurstaal – '+product.name)+'&body='+encodeURIComponent('Beste Rura,\n\nKunt u mij laten weten of u een gratis kleurstaal kunt opsturen voor '+product.name+'?\nBinnenzijde: '+(controls.get('prod_color_inside')?.value||controls.get('aluminum_product_interior_color')?.value||'in overleg')+'\nBuitenzijde: '+color.value+(controls.has('prod_color_moving_part_profile_exterior')?'\nVleugel: '+controls.get('prod_color_moving_part_profile_exterior').value:'')+'\n\nMijn naam en adres zijn:\n');
    }
    updateSample();form.addEventListener('input',updateSample);color.closest('.originalRow').append(sample);
  }
}
function setupDepth(product,controls,form,drawing,button,bar){
  let scene,renderer,camera,model,loader,version=0;
  const panel=document.createElement('div');panel.className='depthPanel';panel.hidden=true;
  const slider=document.createElement('input');slider.type='range';slider.min=-55;slider.max=55;slider.value=-24;slider.setAttribute('aria-label','3D-aanzicht draaien');
  panel.append(slider);bar.after(panel);
  const note=document.createElement('p');note.textContent='Draai het model met de schuifregelaar. Indicatieve weergave van profiel en beslag.';panel.append(note);
  const tilt=product.id===1181;
  let pose='closed',indoor=false;
  if(tilt){
    const modes=document.createElement('div');modes.className='tiltModes';
    for(const [key,text] of [['closed','Dicht'],['turn','Draaien'],['tilt','Kiepen'],['side','Binnenzijde']]){
      const option=document.createElement('button');option.type='button';option.textContent=text;
      option.dataset.pose=key;option.setAttribute('aria-pressed',String(key===pose));
      option.onclick=()=>{
        if(key==='side'){indoor=!indoor;option.textContent=indoor?'Buitenzijde':'Binnenzijde';}
        else pose=key;
        for(const b of modes.children)b.setAttribute('aria-pressed',String(b.dataset.pose==='side'?indoor:b.dataset.pose===pose));
        draw();
      };
      modes.append(option);
    }
    panel.prepend(modes);
  }
  function draw(){
    if(!model)return;
    model.rotation.y=Number(slider.value)*Math.PI/180+(indoor?Math.PI:0);
    if(tilt){
      model.userData.pose(pose);
      camera.position.z=pose==='turn'?5.15:pose==='tilt'?4.6:4.24;
    }
    model.rotation.x=studioModel(product.id)?.115:.075;
    if(studioModel(product.id))model.userData.turn?.(model.rotation.y);
    renderer.render(scene,camera);
  }
  slider.oninput=draw;
  function clear(){
    if(!model)return;
    scene.remove(model);
    model.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.map?.dispose();o.material.dispose();}});
    model=null;
  }
  async function rebuild(){
    const token=++version;
    const val=k=>controls.get(k)?.value||'';
    const w=Number(val('prod_external_width_in_mm')),h=Number(val('prod_external_height_in_mm'));
    if(!w||!h)return;
    const unit=2/Math.max(w,h),width=w*unit,height=h*unit;
    const values=Object.fromEntries([...controls].map(([key,c])=>[key,c.value]));
    if(studioModel(product.id)){
      const texture=await loader.loadAsync('assets/vast/tuin.webp');
      if(version!==token){texture.dispose();return;}
      clear();model=(tilt?buildTiltFrame:buildFixedFrame)(width,height,unit,values,texture);
      scene.add(model);draw();return;
    }
    const src=await rasterDrawing({id:product.id,values},'exterior');
    const texture=await loader.loadAsync(src);
    if(version!==token){texture.dispose();return;}
    clear();model=new THREE.Group();scene.add(model);
    const color=profileColor(val('prod_color_profile_exterior')||val('aluminum_product_extirior_color'))||'#d4d0c6';
    const depth=Math.min(.32,unit*(/verdiept/i.test(val('prod_profile_types'))?115:76));
    const rim=Math.min(width*.085,height*.085,unit*46);
    function block(x,y,z,a,b,c,finish){
      const mesh=new THREE.Mesh(new THREE.BoxGeometry(a,b,c),new THREE.MeshStandardMaterial({color:finish,roughness:.48,metalness:.14}));
      mesh.position.set(x,y,z);model.add(mesh);
    }
    const layers=/triple/i.test(val('type_of_glass'))?3:2;
    if(!/geen glas/i.test(val('type_of_glass')))for(let i=0;i<layers;i++)block(0,0,-depth*.6+i*.008,width-2*rim,height-2*rim,.005,'#8da5a6');
    texture.colorSpace=THREE.SRGBColorSpace;
    const face=new THREE.Mesh(new THREE.PlaneGeometry(2.375,2.375),new THREE.MeshStandardMaterial({map:texture,transparent:true,alphaTest:.15,roughness:.6}));
    face.position.z=-depth*.12;model.add(face);
    for(const sign of [-1,1]){
      block(sign*(width-rim)/2,0,-depth*.36,rim,height,depth,color);
      block(0,sign*(height-rim)/2,-depth*.36,width-2*rim,rim,depth,color);
      block(sign*(width-2*rim)/2,0,-depth*.06,rim*.13,height-2*rim,depth*.34,'#52554e');
    }
    if(val('prod_kruk')&&product.cat==='deuren'&&!controls.has('positie_van_zijlicht')){
      const size=Number(val('prod_kruk').match(/(\d+)mm/)?.[1]);
      const x=(/rechts/i.test(val('prod_draairichting__volgorde'))?1:-1)*(width/2-rim*1.6);
      block(x,0,depth*.15,rim*.52,rim*2,depth*.45,'#9b9e9a');
      block(x-Math.sign(x)*(size?0:rim),0,depth*.52,size?rim*.42:rim*2.35,size?size*unit:rim*.32,depth*.32,'#d7d9d4');
    }
    draw();
  }
  function closeDepth(){
    ++version;
    panel.hidden=true;
    renderer?.domElement.remove();
    drawing.classList.remove('inDepth');
    button.textContent='Bekijk in 3D';
    button.setAttribute('aria-pressed','false');
    clear();
  }
  button.onclick=async()=>{
    if(!panel.hidden){closeDepth();return;}
    button.disabled=true;
    try{
      await Promise.all([loadLibrary('drie.js'),studioModel(product.id)?loadLibrary('vast.js?v=59'):null]);
      if(!renderer){
        renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});renderer.setSize(900,900,false);
        loader=new THREE.TextureLoader();scene=new THREE.Scene();
        camera=new THREE.PerspectiveCamera(38,1,.1,20);camera.position.z=3.9;
        scene.add(new THREE.HemisphereLight(0xfffaf0,0xdedacc,1.8));
        const sun=new THREE.DirectionalLight(0xfff8ec,1.9);sun.position.set(-2,3,4);scene.add(sun);
      }
      if(studioModel(product.id)&&!renderer.domElement.dataset.drag){
        const canvas=renderer.domElement;canvas.dataset.drag='true';
        let drag;
        canvas.onpointerdown=e=>{drag=[e.clientX,Number(slider.value)];canvas.setPointerCapture(e.pointerId);};
        canvas.onpointermove=e=>{if(drag){slider.value=drag[1]+(e.clientX-drag[0])*140/canvas.clientWidth;draw();}};
        canvas.onlostpointercapture=()=>{drag=null;};
        slider.min=-70;slider.max=70;slider.value=-20;
        camera.position.z=4.04;
        scene.children[0].color.set(0xf6faff);
        scene.children[0].groundColor.set(0xdbd1c9);
        scene.children[1].color.set(0xfffcfa);
        const bounce=new THREE.DirectionalLight(0xdce9ff,.62);bounce.position.set(4,1,-1);scene.add(bounce);
      }
      slider.hidden=false;drawing.append(renderer.domElement);
      note.textContent=studioModel(product.id)?'Sleep om te draaien of gebruik de schuifregelaar.':'Draai het model met de schuifregelaar. Indicatieve weergave van profiel en beslag.';
      panel.hidden=false;drawing.classList.add('inDepth');button.textContent='Terug naar beelden';button.setAttribute('aria-pressed','true');await rebuild();
    }catch{
      closeDepth();
      note.textContent='3D is hier niet beschikbaar. U kunt de aanzichten in de galerij bekijken.';
      panel.hidden=false;slider.hidden=true;button.textContent='Melding sluiten';
    }
    finally{button.disabled=false;}
  };
  form.addEventListener('input',()=>{if(drawing.classList.contains('inDepth')&&renderer)rebuild().catch(()=>{note.textContent='Controleer de afmetingen van uw uitvoering.';});});
}

function useCards(row,select,buttons){
  select.closest('.woocommerce-input-wrapper').hidden=true;
  const label=row.querySelector('label');
  label.onclick=e=>{
    e.preventDefault();
    (buttons.querySelector('[aria-pressed=true]')||buttons.querySelector('button'))?.focus();
  };
}

function improveChoices(form,controls){
  const paths={
    product_scale:'M4 20V4h10v5h6v11H4Zm5-5h6M9 10v5',
    ventilation_grille:'M3 5h18v14H3zM6 9h12M6 12h12M6 15h12',
    prod_inzethor:'M4 3h16v18H4zM9 3v18m6-18v18M4 9h16M4 15h16',
    prod_kruk:'M8 3H4v18h4V3Zm0 8h11a2 2 0 0 1 0 4H8',
    pre_drilling_free:'M4 4h16v16H4zM8 8h.1M16 8h.1M8 16h.1M16 16h.1',
    prod_brievenbus:'M3 6h18v12H3zM3 6l9 7 9-7',
    type_cilinder:'M13 9a5 5 0 1 0-5 5l2-1 8 8 3-3-2-2 1-1-2-2-1 1-4-4Z',
    onderdorpel_types:'M5 18V4h14v14M2 21h20M3 17h18'
  };
  for(const [key,c] of controls){
    const row=c.closest('.originalRow');
    const label=row.querySelector('label');
    if(!label)continue;
    if(paths[key])label.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[key]+'"/></svg>');
    if(c.tagName!=='SELECT'||row.querySelector('.visualOptions,.swatches,.doorChoices')||c.options.length<2||c.options.length>4||[...c.options].some(o=>!o.value))continue;
    const group=document.createElement('div');group.className='optionSet';
    group.setAttribute('role','group');group.setAttribute('aria-label',label.textContent.trim());
    const options=[...c.options];
    if(options.some(o=>o.value.length>26))group.classList.add('longOptions');
    function sync(){
      for(const [i,button] of [...group.children].entries()){
        button.setAttribute('aria-pressed',String(options[i].selected));
        button.disabled=options[i].disabled;
      }
    }
    for(const option of options){
      const button=document.createElement('button');button.type='button';
      button.textContent=key==='product_scale'&&['Ja','Nee'].includes(option.value)
        ?(option.value==='Ja'?'Met aanslag':'Zonder aanslag'):option.value;
      button.onclick=()=>{c.selectedIndex=option.index;c.dispatchEvent(new Event('input',{bubbles:true}));};
      group.append(button);
    }
    row.querySelector('.form-row').after(group);
    useCards(row,c,group);sync();
    form.addEventListener('input',()=>queueMicrotask(sync));
    new MutationObserver(sync).observe(c,{subtree:true,attributes:true,attributeFilter:['disabled']});
  }
}
