// Explanatory controls deliberately have no name or value in the order form.
function installChoiceGuides(product,controls,form){
  function guide(field,title,labels,illustration,initial,describe){
    const row=field.closest('.originalRow');
    const box=document.createElement('details');
    box.className='choiceGuide';
    box.innerHTML='<summary><svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="9"/><path d="M10 8l6 4-6 4Z"/></svg>'+title+'</summary>'+
      '<div class="guideBody"><div class="guideStage" aria-hidden="true">'+illustration+'</div><div class="guideInfo"><div role="group" aria-label="Voorbeeld bekijken">'+labels.map(label=>'<button type="button">'+label+'</button>').join('')+'</div><p aria-live="polite"></p></div></div>';
    row.append(box);
    if(field.name==='prod_profile_types')box.classList.add('profileGuide');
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
  const profile=controls.get('prod_profile_types');
  if(profile&&Array.from(profile.options).some(o=>/vlak|verdiept/i.test(o.value))){
    const hasFlat=Array.from(profile.options).some(o=>/^Vlak/.test(o.value));
    const hasHvl=Array.from(profile.options).some(o=>/HVL/.test(o.value));
    guide(profile,'Vlak of verdiept profiel?',hasHvl?['Vlak','Verdiept','HVL']:['Vlak','Verdiept'],
      '<svg viewBox="0 0 240 172"><path d="M37 24h145l24 16H61Z" fill="#d8d5ca"/><path d="M182 24l24 16v106l-24-16Z" fill="#b9b7ac"/>'+
      '<path d="M61 40h145v106H61Z" fill="#b8c5c6"/><path d="M37 24h145v106H37Z" fill="#fffdf7"/>'+
      '<path d="M59 46h101v62H59Z" fill="#bbbcb3"/><path d="M59 46h101v62H59Z" fill="#49564c"/>'+
      '<g class="guideInset"><path d="M60 47h99v60H60Z" fill="#a2c2cb" stroke="#394a47" stroke-width="3"/><path d="M66 103l44-52h15l-44 52Zm26 0 44-52h6l-44 52Z" fill="#fff" opacity=".35"/></g>'+
      '<path class="guideRecess" d="M59 46l18 13v49H59Zm0 0h101v13H77Z" fill="#d2c7af" stroke="#8c8069" stroke-width=".8"/>'+
      '<path d="M37 24h145v106H37ZM59 46h101v62H59Z" fill="none" stroke="#787e72"/>'+
      '<path class="guideMitre" d="M37 24l22 22m101 0 22-22M37 130l22-22m101 0 22 22" stroke="#a08b5f" stroke-width="1.5"/>'+
      '<path class="guideJoint" d="M59 24v22m101 0V24M59 130v-22m101 0v22" stroke="#a27124" stroke-width="2.5"/>'+
      '<text x="120" y="165" text-anchor="middle" fill="#43554b" font-size="12">Buitenzijde</text></svg>',
      ()=>/HVL/.test(profile.value)?2:/Verdiept/.test(profile.value)?1:0,
      i=>['Het glas ligt dichter bij de voorkant van het kozijn. Dat geeft een vlakke aanblik.'+(!hasFlat?' Dit model is alleen verdiept verkrijgbaar.':''),
        'Het glas ligt verder naar binnen. De diepere rand zorgt voor meer schaduw rond de ruit.',
        'Ook hier ligt het glas dieper. De rechte hoekverbinding geeft de uitstraling van een houten kozijn.'][i]);
  }
  const glass=controls.get('type_of_glass');
  if(glass&&Array.from(glass.options).some(o=>/HR\+\+/.test(o.value))){
    const pane='<path d="M0 13 67 0v105L0 118Z" fill="#b1d5de" fill-opacity=".52" stroke="#477884" stroke-width="1.5"/><path d="M2 14 67 2M2 15v101" stroke="white" fill="none"/><path d="M8 80 46 12l10-2-42 76Z" fill="white" opacity=".48"/>';
    const spacer='<path d="M0 110l67-13 29 6-67 13Z" fill="#747d78"/><path d="M0 110l29 6v8l-29-6Z" fill="#43504b"/>';
    guide(glass,'Wat is het verschil tussen HR++ en triple?',['HR++','Triple'],
      '<svg viewBox="0 0 240 172"><g transform="translate(55 7)"><g>'+pane+spacer+'</g><g transform="translate(29 6)">'+pane+'</g><g class="guideThird">'+spacer+'<g transform="translate(29 6)">'+pane+'</g></g></g>'+
      '<text x="120" y="160" fill="#384e46" font-size="12" text-anchor="middle"><tspan class="guideDouble">2 glasplaten · 1 spouw</tspan><tspan x="120" class="guideTriple">3 glasplaten · 2 spouwen</tspan></text></svg>',
      ()=>/triple|HR\+\+\+/i.test(glass.value)?1:0,i=>{
        const available=Array.from(glass.options).some(o=>!o.disabled&&(i?/triple|HR\+\+\+/i:/HR\+\+(?!\+)/i).test(o.value));
        return (i?'Triple glas heeft een extra glasplaat en een tweede isolerende ruimte. Het is doorgaans dikker en zwaarder.':'Bij HR++ zit tussen twee glasplaten één isolerende ruimte. Deze ruimte heet de spouw.')+(available?'':' Deze variant is hier alleen ter vergelijking.');
      });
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
