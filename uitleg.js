function lichtVergelijking(control){
  const box=document.createElement('details');
  box.className='lightStudy';
  box.innerHTML='<summary>Uw kleur bij ander licht</summary><div></div><p></p>';
  const grid=box.querySelector('div');
  for(const light of ['Daglicht','Schaduw','Avondlicht']){
    const fig=document.createElement('figure');
    fig.innerHTML='<i aria-hidden="true"></i><figcaption>'+light+'</figcaption>';
    grid.append(fig);
  }
  function show(){
    const color=profileColor(control.value);
    box.hidden=!color;
    if(!color)return;
    grid.style.setProperty('--coat',color);
    grid.classList.toggle('grain',/houtnerf/i.test(control.value));
    box.querySelector('p').textContent=control.value+' · Lichtsimulatie. Beoordeel de definitieve kleur met een fysieke staal.';
  }
  control.closest('.originalRow').append(box);
  control.form.addEventListener('input',show);box.ontoggle=show;show();
}

function plaatsing(el,measure){
  const demo=document.createElement('div');demo.className='buildStudy';
  const lines=measure?
    ['Meet op drie hoogtes','Meet op drie breedtes']:
    ['Profiel naast de gevel','Kozijn in de opening','Rand over de buitenzijde'];
  demo.innerHTML=`<svg viewBox="0 0 360 174" aria-hidden="true">
    <rect x="0" width="360" height="174" fill="#efeee7"/>
    ${measure?`<rect x="86" y="12" width="188" height="150" fill="#a5b6b8" stroke="#39493e" stroke-width="9"/>
      <path d="M92 147L208 25H235L120 147" fill="white" opacity=".23"/>
      <g class="hMeasure" stroke="#946106" stroke-width="3"><path d="M87 44h186m-186 43h186m-186 43h186"/></g>
      <g class="vMeasure" stroke="#946106" stroke-width="3"><path d="M121 12v150M180 12v150M239 12v150"/></g>`:
    `<path fill="#ba9675" d="M0 64h110v98H0zM250 64h110v98H250z"/>
     <path stroke="#e9ddce" stroke-width="2" d="M0 89h110M0 113h110M0 137h110M250 89h110M250 113h110M250 137h110"/>
     <text x="180" y="14" font-size="11" text-anchor="middle" fill="#4d554c">Buiten</text>
     <g class="fitting"><path fill="#394b42" d="M115 62h30v73h-30zM215 62h30v73h-30z"/>
     <path stroke="#72959e" stroke-width="4" d="M145 90h70M145 103h70"/>
     <path class="lip" fill="#b4822b" d="M92 55h53v8H92zM215 55h53v8h-53z"/></g>`}
    </svg><div></div><p>${measure?'Noteer alle zes maten in millimeters.':'Schematische doorsnede met aanslag. Laat de aansluiting controleren aan de hand van de montagetekening.'}</p>`;
  const controls=demo.querySelector('div');
  lines.forEach((text,i)=>{
    const btn=document.createElement('button');btn.type='button';btn.textContent=text;
    btn.onclick=()=>choose(i);
    controls.append(btn);
  });
  function choose(step){
    demo.dataset.step=step;
    [...controls.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===step)));
  }
  choose(0);
  el.querySelector('summary').after(demo);
}
if(document.body.dataset.page==='advies'){
  plaatsing(document.querySelector('#montage'),false);
  plaatsing(document.querySelector('#inmeten'),true);
}
