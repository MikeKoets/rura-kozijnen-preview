// Explanatory controls deliberately have no name or value in the order form.
function installChoiceGuides(product,controls,form){
  function guide(field,title,labels,illustration,initial,describe){
    const row=field.closest('.originalRow');
    const box=document.createElement('details');
    box.className='choiceGuide';
    box.innerHTML='<summary><svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="9"/><path d="M10 8l6 4-6 4Z"/></svg>'+title+'</summary>'+
      '<div class="guideBody"><div class="guideStage" aria-hidden="true">'+illustration+'</div><div class="guideInfo"><div role="group" aria-label="Voorbeeld bekijken">'+labels.map(label=>'<button type="button">'+label+'</button>').join('')+'</div><p aria-live="polite"></p></div></div>';
    row.append(box);
    const buttons=[...box.querySelectorAll('button')];
    let last=field.value;
    function show(i){
      box.dataset.view=i;
      box.classList.toggle('hingeRight',field.value.startsWith('Rechts'));
      buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
      box.querySelector('p').textContent=describe(i);
    }
    buttons.forEach((button,i)=>button.onclick=()=>show(i));
    box.addEventListener('toggle',()=>{
      if(!box.open){show(0);return;}
      box.querySelector('.guideStage').getBoundingClientRect();
      show(initial());
    });
    form.addEventListener('input',()=>{
      if(last===field.value)return;
      last=field.value;
      if(box.open)show(initial());
    });
    show(0);
  }
  const scale=controls.get('product_scale');
  if(scale&&[...scale.options].some(o=>o.value==='Ja')){
    guide(scale,'Wat is een aanslag?',['Zonder','Met'],
      '<svg viewBox="0 0 240 164"><defs><pattern id="wallHatch" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0 8 8 0" stroke="#cec4b4"/></pattern></defs>'+
      '<g fill="#4a594e" font-size="12" text-anchor="middle"><text x="120" y="19">Buiten</text><text x="120" y="154">Binnen</text></g>'+
      '<path fill="url(#wallHatch)" stroke="#ad9e88" d="M10 49h90v78H10"/><text x="28" y="92" fill="#584e40" font-size="12">Gevel</text>'+
      '<path d="M184 78h48m-48 12h48" stroke="#89a8b5" stroke-width="4"/><path d="M109 35h75v30h10v39h-10v23h-75Z" fill="#fff" stroke="#415d51" stroke-width="2"/>'+
      '<path d="M118 45h56v72h-56Zm0 18h56m-56 39h56" stroke="#a1b3aa" fill="none"/><text x="146" y="87" fill="#314e41" font-size="12" text-anchor="middle">Kozijn</text>'+
      '<path class="guideLip" d="M110 35H70v13h40" fill="#d8ae58" stroke="#916619" stroke-width="2"/></svg>',
      ()=>scale.value==='Ja'?1:0,i=>i?'De goudkleurige rand valt aan de buitenkant over de gevel. Controleer op de montagetekening of u deze rand nodig heeft.':'Zonder aanslag heeft het kozijn een rechte buitenkant. Er valt geen rand over de gevel.');
  }
  const direction=controls.get('prod_draairichting__volgorde');
  if(direction&&[1181,1719].includes(product.id)){
    guide(direction,'Hoe opent dit raam?',['Dicht','Draaien','Kiepen'],
      '<div class="guideFrame"><div class="guideSash"><i></i></div></div>',
      ()=>1,i=>{
        const right=direction.value.startsWith('Rechts');
        return ['Van binnen gezien zitten de scharnieren '+(right?'rechts':'links')+' en de kruk '+(right?'links':'rechts')+'.',
          'Het raam draait naar binnen om de scharnieren '+(right?'rechts':'links')+'. Houd de ruimte voor het raam vrij.',
          'De bovenkant kantelt naar binnen om te ventileren. De onderkant blijft op zijn plaats.'][i];
      });
  }
}
