function installMeasurements(form, product){
  const box=form.querySelector('.measureBox');
  const axes=box.querySelectorAll('button');
  const positions=[['Boven','Midden','Onder'],['Links','Midden','Rechts']];
  for(const [index,names] of positions.entries()){
    const group=document.createElement('div');
    group.className='measureReadings';
    group.hidden=index!==0;
    group.innerHTML=names.map(name=>'<label>'+name+'<input type="text" inputmode="numeric" maxlength="5" placeholder="mm"></label>').join('')+
      '<output aria-live="polite">Noteer drie metingen in mm.</output>';
    const output=group.querySelector('output');
    const inputs=[...group.querySelectorAll('input')];
    group.oninput=event=>{
      event.stopPropagation();
      const values=inputs.map(input=>input.value.trim());
      if(values.some(value=>value&&!/^[1-9]\d*$/.test(value))){
        output.textContent='Vul positieve, hele millimeters in.';
      }else if(values.includes('')){
        output.textContent='Vul alle drie de meetpunten in.';
      }else{
        const low=Math.min(...values),high=Math.max(...values);
        output.textContent=low===high?'Alle drie de maten zijn '+low+' mm.':
          'Kleinste maat '+low+' mm · verschil '+(high-low)+' mm. Laat de afwijking beoordelen.';
      }
    };
    group.onkeydown=event=>{if(event.key==='Enter')event.preventDefault();};
    axes.forEach((button,i)=>button.addEventListener('click',()=>{group.hidden=index!==i;}));
    box.append(group);
  }
  const note=document.createElement('small');
  note.textContent=product.cat==='glas'?'Laat de glaszetter de speling bepalen. Vul de definitieve bestelmaat hierboven in.':
    'Stem de montagevoeg af met uw monteur. Vul de definitieve buitenwerkse maat hierboven in.';
  box.append(note);
}

function installGlassAdvice(product,control){
  const panel=document.createElement('div');
  panel.className='glassEstimate';
  panel.innerHTML=`<strong aria-live="polite"></strong><details><summary>Isolatie en gasbesparing vergelijken</summary>
    <table><thead><tr><th>Glas</th><th>Ug (W/m²K)</th><th>Gas per jaar bespaard per m²</th></tr></thead><tbody></tbody></table>
    <p>Indicatie bij vervanging van enkel glas in een gemiddelde woning met standaard stookgedrag. Een lagere Ug betekent betere glasisolatie. De precieze waarde hangt af van de glasopbouw en spouw.</p>
    <a target="_blank" rel="noopener" href="https://www.eigenhuis.nl/kennisbank/hoe-kan-ik-enkel-glas-vervangen-door-gesoleerd-glas-met-behoud-van-mijn-bestaande-kozijnen-1415">Bron en rekenvoorbeeld bij Vereniging Eigen Huis</a></details>`;
  const estimates=[['Enkel','5,8','0'],['Dubbel','2,7–3,0','3–5'],['HR++','≤ 1,2','10–12'],['Triple','0,4–0,9','11–13']];
  panel.querySelector('tbody').innerHTML=estimates.map(([name,ug,gas])=>
    '<tr><th>'+name+'</th><td>'+ug+'</td><td>'+gas+' m³</td></tr>').join('');
  function update(){
    const value=control.value;
    let index=-1;
    if(/triple|HR\+\+\+/i.test(value))index=3;
    else if(/HR\+\+/i.test(value))index=2;
    else if(/dubbel glas/i.test(value))index=1;
    else if(/enkel glas/i.test(value)||product.id===2974)index=0;
    panel.hidden=index<0;
    if(panel.hidden)return;
    const [name,ug,gas]=estimates[index];
    panel.querySelector('strong').textContent=name+' · Ug '+ug+' W/m²K · '+(index?
      'circa '+gas+' m³ gasbesparing per m² per jaar t.o.v. enkel glas':'referentie voor de besparing');
    panel.querySelectorAll('tbody tr').forEach((row,i)=>row.classList.toggle('chosenGlass',i===index));
  }
  control.closest('.originalRow').append(panel);
  control.addEventListener('input',update);
  update();
}

function installSavedComparison(parent){
  const box=document.createElement('details');
  box.className='savedComparison';
  box.innerHTML=`<summary>Opgeslagen uitvoeringen vergelijken</summary>
    <div class="compareChoices"><label>Uitvoering A<select></select></label><label>Uitvoering B<select></select></label></div>
    <p role="status"></p><div class="compareResult"></div>`;
  parent.append(box);
  const selectors=[...box.querySelectorAll('select')];
  const status=box.querySelector('[role=status]'),result=box.querySelector('.compareResult');
  let entries=[],version=0;
  box.oninput=event=>event.stopPropagation();
  function load(){
    entries=projects().flatMap(project=>project.rows.flatMap((row,index)=>{
      if(!row?.values||!byId(row.id)||!maatwerk.models[row.id])return [];
      const size=dimensionKeys.map(key=>row.values[key]).join(' × ');
      return [{row,title:project.name+' · '+(index+1)+' · '+byId(row.id).name+' · '+size+' mm'}];
    }));
    box.querySelector('.compareChoices').hidden=entries.length<2;
    result.replaceChildren();
    if(entries.length<2){
      status.textContent='Bewaar twee uitvoeringen via Bewaren om hun keuzes en prijzen te vergelijken.';
      return;
    }
    selectors.forEach((select,index)=>{
      select.replaceChildren(...entries.map((entry,i)=>new Option((i+1)+'. '+entry.title,i)));
      select.selectedIndex=index;
      select.onchange=compare;
    });
    compare();
  }
  async function compare(){
    const current=++version;
    result.replaceChildren();
    const [a,b]=selectors.map(select=>entries[select.selectedIndex].row);
    if(selectors[0].value===selectors[1].value){
      status.textContent='Kies twee verschillende uitvoeringen.';
      return;
    }
    status.textContent='Prijzen controleren…';
    const prices=await Promise.allSettled([priceProject([a]),priceProject([b])]);
    if(current!==version)return;
    const [first,second]=prices.map(price=>price.value?.[0]?.unitCents);
    const table=document.createElement('table');
    table.innerHTML='<thead><tr><th>Kenmerk</th><th>A</th><th>B</th></tr></thead>';
    const body=table.createTBody();
    function line(label,left,right){
      const tr=body.insertRow();
      const th=document.createElement('th');th.scope='row';th.textContent=label;tr.append(th);
      for(const value of [left,right])tr.insertCell().textContent=value||'—';
      if(left!==right)tr.className='different';
    }
    line('Model',byId(a.id).name,byId(b.id).name);
    line('Per stuk incl. btw',first?money(first):'Op aanvraag',second?money(second):'Op aanvraag');
    line('Aantal',a.qty,b.qty);
    line('Totaal incl. btw',first?money(first*a.qty):'Op aanvraag',second?money(second*b.qty):'Op aanvraag');
    const labels=new Map([...maatwerk.models[a.id],...maatwerk.models[b.id]].map(index=>{
      const field=maatwerk.fields[index];
      return [field.key,field.label];
    }));
    for(const [key,label] of labels){
      if(a.values[key]||b.values[key])line(label,a.values[key],b.values[key]);
    }
    result.append(table);
    if(first&&second){
      const diff=second*b.qty-first*a.qty;
      status.textContent=diff?'B is in totaal '+money(Math.abs(diff))+(diff>0?' duurder':' goedkoper')+' dan A.':'Beide uitvoeringen hebben dezelfde totaalprijs.';
    }else status.textContent='Prijsverschil op aanvraag. Voor minstens één uitvoering ontbreekt een gecontroleerde prijs.';
  }
  box.ontoggle=()=>{version++;if(box.open)load();};
  return box;
}
