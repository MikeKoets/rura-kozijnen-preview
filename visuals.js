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
  controls.get('prod_external_width_in_mm').closest('.originalRow').append(measure);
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
        const paint=()=>{button.innerHTML=configuredImage(product,variant,'interior','direction-'+option.index);button.append(label);};
        paint();form.addEventListener('input',paint);
      }
      button.append(label);cards.append(button);
      button.onclick=()=>{select.value=option.value;select.dispatchEvent(new Event('input',{bubbles:true}));};
    }
    const sync=()=>{for(const child of cards.children)child.setAttribute('aria-pressed',String(child.value===select.value));};
    sync();select.addEventListener('input',sync);
    if(cards.children.length)select.closest('.originalRow').append(cards);
  }
  const color=controls.get('prod_color_profile_exterior')||controls.get('aluminum_product_extirior_color');
  if(color){
    const sample=document.createElement('a');sample.className='sampleRequest textLink';sample.textContent='Gratis kleurstaal aanvragen';
    function updateSample(){
      sample.href='mailto:info@rurakozijnen.nl?subject='+encodeURIComponent('Aanvraag kleurstaal – '+product.name)+'&body='+encodeURIComponent('Beste Rura,\n\nKunt u mij laten weten of u een gratis kleurstaal kunt opsturen voor '+product.name+' in '+color.value+'?\n\nMijn naam en adres zijn:\n');
    }
    updateSample();color.addEventListener('input',updateSample);color.closest('.originalRow').append(sample);
  }
}
function setupDepth(product,controls,form,drawing,button,bar){
  let scene,renderer,camera,model,loader,version=0;
  const panel=document.createElement('div');panel.className='depthPanel';panel.hidden=true;
  const slider=document.createElement('input');slider.type='range';slider.min=-55;slider.max=55;slider.value=-24;slider.setAttribute('aria-label','3D-aanzicht draaien');
  panel.append(slider);bar.after(panel);
  const note=document.createElement('p');note.textContent='Draai het model met de schuifregelaar. Indicatieve weergave van profiel en beslag.';panel.append(note);
  function draw(){
    if(!model)return;
    model.rotation.y=Number(slider.value)*Math.PI/180;
    model.rotation.x=.075;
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
      await loadLibrary('drie.js');
      if(!renderer){
        renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});renderer.setSize(900,900,false);
        loader=new THREE.TextureLoader();scene=new THREE.Scene();
        camera=new THREE.PerspectiveCamera(38,1,.1,20);camera.position.z=3.9;
        scene.add(new THREE.HemisphereLight(0xfffaf0,0xdedacc,1.8));
        const sun=new THREE.DirectionalLight(0xfff8ec,1.9);sun.position.set(-2,3,4);scene.add(sun);
      }
      slider.hidden=false;drawing.append(renderer.domElement);
      note.textContent='Draai het model met de schuifregelaar. Indicatieve weergave van profiel en beslag.';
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
