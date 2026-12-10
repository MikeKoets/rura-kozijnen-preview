const fieldGuidance = {
  product_scale:'Een aanslag is een rand aan de buitenzijde van het kozijn. Controleer op de montagetekening of uw aansluiting deze rand nodig heeft.',
  prod_profile_types:'Het profiel bepaalt hoe het kozijn er in de gevel uitziet. Bij een verdiept profiel ligt het glas verder naar binnen.',
  prod_verdeling:'De stijl is de balk tussen twee vakken. Bij een evenredige verdeling zijn de vakken even groot.',
  prod_draairichting__volgorde:'Lees bij elke optie vanaf welke kant u kijkt. Bepaal dan welk deel moet kunnen openen.',
  prod_color_moving_part_profile_exterior:'Dit is de buitenkleur van het raam of de deur die opengaat. Het vaste kader heeft een eigen kleurkeuze.',
  onderdorpel_types:'De onderdorpel is het deel waar u overheen stapt bij de deur.',
  pre_drilling_free:'Met voorboren laat u de gekozen bevestigingsgaten al in de fabriek aanbrengen.',
  prod_inzethor:'Een inzethor houdt insecten buiten wanneer het raam openstaat.',
  spouwbreedte:'De spouw is de ruimte tussen twee glasplaten. De breedte telt mee voor de totale dikte van uw ruit.',
  type_cilinder:'Gelijksluitend betekent dat meerdere bijpassende cilinders met dezelfde sleutel openen.',
  hart_stijl_vanaf_onderzijde_X:'Meet vanaf de onderzijde tot het midden van de tussenstijl. Kijk op de modeltekening waar maat X staat.'
};

function glassExplanation(value){
  if(/geen glas/i.test(value))return 'Deze uitvoering wordt zonder beglazing geleverd.';
  if(/paneel/i.test(value))return 'Een dicht paneel sluit dit vak af en laat geen licht door.';
  const notes=[];
  if(/triple|HR\+\+\+/i.test(value))notes.push('Drie glasplaten met twee isolerende tussenruimtes.');
  else if(/dubbel glas|HR\+\+/i.test(value))notes.push('Twee glasplaten met een isolerende tussenruimte.');
  if(/mat/i.test(value))notes.push('Mat glas laat licht door en beperkt de doorkijk.');
  if(/gelaagd/i.test(value))notes.push('Een folie tussen de glaslagen houdt bij breuk scherven bij elkaar.');
  if(/-sp-/i.test(value))notes.push('De cijfers beschrijven de glasopbouw. “sp” staat voor de spouw tussen de ruiten.');
  return notes.join(' ');
}

function installFieldGuide(field,control,row,product){
  let guide=fieldGuidance[field.key]||'';
  if(/^prod_external_(width|height)/.test(field.key)){
    const axis=field.key.includes('width')?'breedte':'hoogte';
    guide='Vul de '+axis+' van '+(product.cat==='glas'?'de te bestellen ruit':'het complete kozijn')+' in. Voor dit model is dat '+field.min+' tot '+field.max+' mm.';
  }
  const glass=field.key.endsWith('type_of_glass');
  if(!guide&&!glass)return;
  const note=document.createElement('p');note.className='fieldGuide';note.id='guide-'+field.key;
  row.append(note);
  control.setAttribute('aria-describedby',[control.getAttribute('aria-describedby'),note.id].filter(Boolean).join(' '));
  function explain(){note.textContent=glass?glassExplanation(control.value):guide;note.hidden=!note.textContent;}
  explain();if(!glass)return;
  control.addEventListener('input',explain);
  const wishes=[['Minder inkijk',/mat/i],['Drie glasplaten',/triple|HR\+\+\+/i],['Gelaagd glas',/gelaagd/i]];
  const options=Array.from(control.options);
  const available=wishes.filter(([,test])=>options.some(o=>test.test(o.text)));
  if(!available.length)return;
  const helper=document.createElement('details');helper.className='glassHelp';
  helper.innerHTML='<summary>Welk glas past bij mijn wensen?</summary><div class="wishList"></div><div class="wishResults"></div>';
  const list=helper.querySelector('.wishList'),results=helper.querySelector('.wishResults');
  for(const [label,test] of available){
    const button=document.createElement('button');button.type='button';button.textContent=label;button.setAttribute('aria-pressed','false');
    button.onclick=()=>{
      for(const peer of list.children)peer.setAttribute('aria-pressed',String(peer===button));
      results.replaceChildren();
      for(const option of options.filter(o=>test.test(o.text)&&!o.disabled)){
        const pick=document.createElement('button');pick.type='button';pick.textContent=option.text;
        pick.onclick=()=>{control.value=option.value;control.dispatchEvent(new Event('input',{bubbles:true}));helper.open=false;control.focus();};
        results.append(pick);
      }
    };
    list.append(button);
  }
  row.append(helper);
}
