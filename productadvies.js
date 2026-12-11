const modelCopy={
  2981:'Drie glasplaten en twee isolerende spouwen beperken warmteverlies. Controleer of uw kozijn geschikt is voor de dikte en het gewicht van triple glas.',
  2979:'HR++ glas bestaat uit twee glasplaten met een isolerende spouw. Kies de glasopbouw die past bij uw kozijn en de plek van de ruit.',
  2974:'Een folie tussen de glaslagen houdt bij breuk scherven bij elkaar. Dit gelaagde glas heeft geen isolerende spouw.',
  2730:'Eén glasplaat zonder isolerende spouw. Geschikt voor toepassingen waarbij warmte-isolatie geen belangrijke rol speelt.',
  487:'Dit vaste raam laat veel daglicht binnen en kan niet open. Een goede keuze voor een vrij uitzicht als u de ruimte op een andere manier ventileert.',
  1181:'Zet het raam op de kiepstand om te ventileren of draai het helemaal open. Houd aan de binnenkant ruimte vrij voor het draaiende raam.',
  1183:'De bovenkant van het raam kantelt naar binnen om te ventileren. Het raam draait niet zijwaarts open.',
  2673:'Het grote onderste raam is vast. Met het kleinere kiepraam erboven ventileert u de ruimte zonder het uitzicht op ooghoogte te onderbreken.',
  3345:'U kunt het onderste raam draaien of kiepen. Het aparte kiepraam erboven geeft u een tweede mogelijkheid om te ventileren.',
  3445:'Onder het draai-kiepraam zit een vast ondervak. De horizontale tussenregel bepaalt waar het opengaande deel begint.',
  3297:'Boven het draai-kiepraam zit een vast glasvak. Zo komt er ook boven het opengaande raam daglicht binnen.',
  3476:'Een horizontale tussenregel verdeelt dit kozijn in twee vaste glasvakken boven elkaar. Beide vakken blijven gesloten.',
  1056:'Twee vaste ruiten naast elkaar verdelen een brede opening in twee vakken. Geen van beide ramen kan open.',
  1177:'U kunt één raam draaien of kiepen. Het aangrenzende vaste glasvak zorgt voor extra daglicht.',
  1230:'Twee raamvleugels komen in het midden samen. Open beide vleugels voor een brede opening zonder vaste middenstijl.',
  3396:'Een draai-kiepraam en een vast raam staan naast elkaar. Boven elk raam zit een vast bovenlicht.',
  3262:'Het draai-kiepraam beslaat ongeveer een derde van de breedte. Het grotere vaste deel houdt het uitzicht zo vrij mogelijk.',
  3382:'Twee kiepramen naast elkaar laten u aan één of beide kanten ventileren. Ze draaien niet zijwaarts open.',
  3309:'Eén deel van het kozijn kiept naar binnen. Het glasvak ernaast blijft vast.',
  3416:'Onder het vaste bovenlicht zitten twee raamvleugels met een stolpsluiting. Als beide openstaan, blijft het midden vrij.',
  3424:'Naast het vaste raam zit een draai-kiepraam met een apart kiepend bovenlicht. U kunt dus ook hoog in het kozijn ventileren.',
  3325:'Dit kozijn combineert een draai-kiepraam met een vast bovenlicht en een vast glasvak ernaast.',
  3317:'De twee onderste glasvakken zijn vast. Een kiepend bovenlicht aan één kant zorgt voor ventilatie.',
  1167:'Twee verticale stijlen verdelen het kozijn in drie vaste glasvakken naast elkaar. Kies dit model voor daglicht zonder opengaande delen.',
  1244:'Het middelste raam is vast. De twee buitenste ramen kunt u onafhankelijk van elkaar draaien of kiepen.',
  1262:'Het middelste raam kan draaien en kiepen. De twee vaste zijvakken laten aan weerszijden licht binnen.',
  3369:'Onder drie vaste bovenlichten zit een draai-kiepraam tussen twee vaste zijvakken. U ventileert via het middelste raam.',
  3359:'De twee buitenste draai-kiepramen flankeren een vast middenraam. Daarboven loopt een rij van drie vaste bovenlichten.',
  3276:'Eén draai-kiepraam naast twee vaste ruiten geeft u een brede glaspartij met één opengaand deel.',
  3253:'Twee draai-kiepramen naast elkaar laten u per raam kiezen tussen ventileren en volledig openen.',
  3337:'Alle drie de ramen kunnen draaien en kiepen. U kiest zelf welk deel van de brede raamopening u gebruikt.',
  2567:'De twee middelste glasvakken zijn vast. Aan beide uiteinden kunt u een raam draaien of kiepen.',
  3289:'Vier draai-kiepramen naast elkaar geven u op vier plaatsen de keuze tussen ventileren en volledig openen.',
  1742:'Dit aluminium kozijn combineert een draai-kiepraam met een bovenlicht en een vast glasvak.',
  1325:'De schuivende deur beweegt langs het andere deel van de pui. Zo houdt u de ruimte voor de doorgang vrij, binnen en op het terras.',
  1331:'Deze dubbele schuifpui heeft twee schuivende delen voor een brede doorgang tussen uw woning en de tuin.',
  2120:'Met deze aluminium schuifpui verbindt u binnen en buiten zonder draaicirkel. Houd bij de indeling rekening met de looproute naar uw terras.',
  2298:'Voor het zagen van constructiehout en kunststof met een reciprozaag. Controleer voor gebruik of er spijkers of schroeven in het hout zitten.',
  2308:'Dit reciprozaagblad is bedoeld voor constructiehout met spijkers of schroeven, bijvoorbeeld bij het verwijderen van een oud kozijn.',
  2310:'Dit blad is bedoeld voor het zagen van metaal met een reciprozaag. Controleer of de aansluiting bij uw machine past.'
};
const sameLayout={1701:487,1719:1181,1741:1183,2446:3476,2451:1056,1720:1177,2414:3253,1745:1230,1743:3262,2441:1167,1740:1244,1744:1262,2442:3337};
function descriptionFor(p){
  if(modelCopy[p.id])return modelCopy[p.id];
  if(sameLayout[p.id])return modelCopy[sameLayout[p.id]];
  const name=p.name.toLowerCase();
  if(/^deur [a-z]+$/.test(name)&&!name.startsWith('deur met ')){
    const letterbox=maatwerk.models[p.id].some(i=>maatwerk.fields[i].key==='prod_brievenbus');
    return 'De '+p.name.slice(5)+' is een kunststof voordeur met kozijn op maat. '+(letterbox?'U kunt bij dit model ook een brievenbus kiezen.':'Stem de kleur van de binnenkant af op uw hal en de buitenkant op uw gevel.');
  }
  const lines=[];
  if(name.includes('dubbele'))lines.push('Met twee deurvleugels maakt u de doorgang breder wanneer u dat nodig hebt.');
  if(name.includes('zijlichten'))lines.push('De glasvakken aan beide zijden laten daglicht binnen als de deur gesloten is.');
  else if(name.includes('zijlicht'))lines.push('Het smalle glasvak naast de deur brengt extra daglicht naar binnen.');
  if(name.includes('borstwering'))lines.push('Een horizontale regel verdeelt de deur in een boven- en ondervak.');
  if(name.includes('bovenlicht'))lines.push('Via het glas boven de deur valt ook hoog in de ruimte licht binnen.');
  return lines.join(' ')||'Deze kunststof achterdeur met kozijn vormt een directe doorgang naar buiten. Controleer aan welke kant u ruimte hebt om de deur te openen.';
}
function relatedFamily(p){
  if(/schuifpui/i.test(p.name))return 'schuifpuien';
  return p.cat==='aluminium'?'kozijnen':p.cat;
}
function fixedWindowInfo(w,h){
  return `<div class="frameDescription">
    <h2>Vast kunststof kozijn</h2>
    <p>Met één grote ruit zonder middenstijl houdt u vrij zicht op de tuin of de straat. Het raam blijft dicht en heeft geen handgreep of scharnieren. Daardoor kunt u een bureau of bank vlak bij het raam zetten.</p>
    <h3>De vorm van uw uitzicht</h3>
    <p>Een vierkant kozijn van 1000 × 1000 mm past bijvoorbeeld boven een werkblad. Met 2000 × 1000 mm kijkt u over een breder deel van de tuin uit, terwijl de hoogte gelijk blijft.</p>
    <dl><dt>Materiaal</dt><dd>Kunststof</dd><dt>Indeling</dt><dd>Eén vast glasvak</dd>
    <dt>Breedte</dt><dd>${w.min} – ${w.max} mm</dd><dt>Hoogte</dt><dd>${h.min} – ${h.max} mm</dd></dl>
  </div>
  <div class="frameQuestions">
    <h2>Veelgestelde vragen</h2>
    <details><summary>Hoe bepaal ik de bestelmaat?</summary><p>Vul de buitenwerkse maat van het complete kozijn in, inclusief het profiel. Meet de opening op meerdere plaatsen. Hoeveel ruimte u voor montage moet vrijhouden, hangt af van de aansluiting op de gevel. Laat de bestelmaat bij twijfel controleren door uw monteur.</p></details>
    <details><summary>Kan ik binnen en buiten een andere kleur kiezen?</summary><p>Ja. Kies in de stap Kleur bijvoorbeeld wit aan de binnenkant en antraciet aan de buitenkant. Bekijk beide kanten in de galerij. Licht en scherminstellingen beïnvloeden de kleurweergave. Vraag een kleurstaal aan om de afwerking thuis te beoordelen.</p></details>
    <details><summary>Hoe ventileer ik met een vast raam?</summary><p>Dit raam kan niet open. Kijk bij Opties of u een ventilatierooster kunt toevoegen. Wilt u het raam ook kunnen openen om te luchten? Bekijk dan het <a href="product.html?id=1181">draaikiepkozijn</a>.</p></details>
    <details><summary>Welk glas past bij mijn woning?</summary><p>HR++ is dubbel isolatieglas. Triple glas heeft een extra glasplaat en is zwaarder. Bespreek bij een grote ruit of glas dicht bij de vloer met een vakman welke glasopbouw en veiligheidsbeglazing bij uw situatie passen.</p></details>
    <details><summary>Kan ik de montage laten verzorgen?</summary><p>U kunt <a href="https://rurakozijnen.nl/montage-formulier/">montage aanvragen bij Rura</a>. Vermeld de afmetingen, de verdieping en of het oude kozijn verwijderd moet worden. Spreek vooraf af wie inmeet en hoe de binnenzijde wordt afgewerkt.</p></details>
    <details><summary>Hoe onderhoud ik het kozijn?</summary><p>Verwijder los vuil met water. Maak het profiel schoon met een zachte doek en een mild sopje. Gebruik geen schuurspons en houd de afwateringsopeningen vrij.</p></details>
  </div>`;
}
function tiltWindowInfo(w,h){
  return `<div class="frameDescription">
    <h2>Kunststof draaikiepkozijn</h2>
    <p>Met één raamkruk kiest u hoe ver het raam opengaat. In de kiepstand komt de bovenkant een stukje naar binnen. Wilt u de kamer snel luchten of de buitenkant van de ruit schoonmaken? Dan draait u het raam naar binnen.</p>
    <h3>Links of rechts in uw kamer?</h3>
    <p>Ga binnen voor het raam staan. Bij een linksdraaiend raam zitten de scharnieren links en de kruk rechts. Houd bij uw keuze rekening met gordijnen, meubels en de ruimte boven de vensterbank.</p>
    <dl><dt>Materiaal</dt><dd>Kunststof</dd><dt>Indeling</dt><dd>Eén draaikiepraam</dd>
    <dt>Breedte</dt><dd>${w.min} – ${w.max} mm</dd><dt>Hoogte</dt><dd>${h.min} – ${h.max} mm</dd></dl>
  </div>
  <div class="frameQuestions">
    <h2>Veelgestelde vragen</h2>
    <details><summary>Hoe controleer ik de draairichting?</summary><p>Kies bij Model de kant waar u van binnenuit de scharnieren wilt zien. Open daarna de 3D-weergave en kies Binnenzijde en Draaien. Zo ziet u aan welke kant de kruk zit en hoe het raam de kamer in draait.</p></details>
    <details><summary>Wat is het verschil tussen het kozijn en de vleugel?</summary><p>Het kozijn is de vaste rand in de gevel. De vleugel is het deel dat met het glas meebeweegt. Aan de buitenkant kunt u beide delen apart kleuren. Kies voor allebei dezelfde afwerking als u één kleur wilt.</p></details>
    <details><summary>Hoe wissel ik tussen draaien en kiepen?</summary><p>Sluit het raam eerst helemaal en druk de vleugel zacht tegen het kozijn. Zet de kruk daarna in de gewenste stand. Zo voorkomt u dat het raam tegelijk probeert te draaien en te kiepen.</p></details>
    <details><summary>Kan ik een hor of ventilatierooster toevoegen?</summary><p>Bij Opties kunt u een inzethor of een ventilatierooster kiezen. De hor houdt insecten buiten als u het raam opent. Met een rooster kunt u ook ventileren als het raam dicht is.</p></details>
    <details><summary>Welke maat geef ik door voor de montage?</summary><p>Vul de buitenwerkse breedte en hoogte van het volledige kozijn in millimeters in. Meet de opening op meerdere plaatsen en laat de benodigde montageruimte controleren. U kunt ook <a href="https://rurakozijnen.nl/montage-formulier/">montage bij Rura aanvragen</a>.</p></details>
    <details><summary>Hoe onderhoud ik het draaikiepraam?</summary><p>Reinig de profielen en rubbers met een zachte doek en een mild sopje. Houd de afwateringsopeningen vrij. Volg voor het smeren van de scharnieren en sluitpunten de instructies van de beslagfabrikant.</p></details>
  </div>`;
}
function productHeading(p){
  const names={
    2981:'HR+++ triple glas op maat',2979:'HR++ isolatieglas op maat',2974:'Gelaagd enkel glas op maat',2730:'Enkel glas op maat',
    1325:'Kunststof schuifpui op maat',1331:'Dubbele kunststof schuifpui op maat',2120:'Aluminium schuifpui op maat',
    2298:'Reciprozaagblad voor hout en kunststof',2308:'Reciprozaagblad voor hout met spijkers en schroeven',2310:'Reciprozaagblad voor metaal'
  };
  if(names[p.id])return names[p.id];
  if(p.cat==='deuren'){
    if(/^Deur \w+$/.test(p.name))return p.name.replace('Deur ','Kunststof voordeur ');
    return 'Kunststof '+p.name.toLowerCase().replace('zijlicht met borstwering','zijlicht en borstwering').replace('bovenlicht (vast)','vast bovenlicht');
  }
  const material=p.cat==='aluminium'?'Aluminium':'Kunststof';
  const id=sameLayout[p.id]||p.id;
  if(id===487)return 'Vast '+material.toLowerCase()+' kozijn op maat';
  const windows={
    1181:'draaikiepkozijn op maat',1183:'kiepkozijn op maat',2673:'vast raam met kiepbovenlicht',
    3345:'draaikiepraam met kiepbovenlicht',3445:'draaikiepraam met vast ondervak',3297:'draaikiepraam met vast bovenlicht',
    3476:'kozijn met twee vaste ramen boven elkaar',1056:'kozijn met twee vaste ramen naast elkaar',
    1177:'draaikiepraam met vast zijvak',1230:'stolpkozijn met draai- en draaikiepraam',
    3396:'draaikiepraam met vast zijvak en twee bovenlichten',3262:'draaikiepraam met breed vast zijvak (1/3 – 2/3)',
    3382:'kozijn met twee kiepramen',3309:'kiepraam met vast zijvak',3416:'stolpkozijn met vast bovenlicht',
    3424:'draaikiepraam met kiepbovenlicht en vast zijvak',3325:'draaikiepraam met vast bovenlicht en zijvak',
    3317:'kozijn met twee vaste ramen en kiepbovenlicht',1167:'kozijn met drie vaste ramen',
    1244:'kozijn met twee draaikiepramen en vast middenvak',1262:'draaikiepraam met twee vaste zijvakken',
    3369:'draaikiepraam met twee zijvakken en drie bovenlichten',3359:'kozijn met twee draaikiepramen, vast middenvak en drie bovenlichten',
    3276:'draaikiepraam naast twee vaste ramen',3253:'kozijn met twee draaikiepramen',3337:'kozijn met drie draaikiepramen',
    2567:'kozijn met twee draaikiepramen en twee vaste middenvakken',3289:'kozijn met vier draaikiepramen',
    1742:'draaikiepraam met bovenlicht en vast glasvak'
  };
  return windows[id]?material+' '+windows[id]:p.name;
}

function positionProductHeading(p){
  const title=screen.querySelector('h1.productTitle');
  if(!title)return;
  title.textContent=productHeading(p);
  document.title=title.textContent+' | Rura Kozijnen';
  const steps=screen.querySelector('#orderForm .stepTop'),layout=screen.querySelector('.productLayout');
  if(!steps)return;
  const desktop=matchMedia('(min-width:1000px)');
  const position=()=>desktop.matches?steps.prepend(title):layout.before(title);
  position();
  desktop.addEventListener('change',position);
}

function productAdvice(p){
  if(!p)return;
  positionProductHeading(p);
  const intro=document.createElement('section');intro.className='productIntro';
  const [w,h]=modelLimits(p);
  if(p.id===487||p.id===1181){
    intro.classList.add('fixedWindowInfo');
    intro.innerHTML=p.id===1181?tiltWindowInfo(w,h):fixedWindowInfo(w,h);
  }else{
    intro.innerHTML='<h2>Productbeschrijving</h2><p>'+escapeText(descriptionFor(p))+'</p>';
    if(w&&h)intro.insertAdjacentHTML('beforeend','<details><summary>Afmetingen en maatadvies</summary><dl><dt>Breedte</dt><dd>'+w.min+' – '+w.max+' mm</dd><dt>Hoogte</dt><dd>'+h.min+' – '+h.max+' mm</dd></dl><p>Heeft u een afwijkende maat? <a href="advies.html">Vraag Rura om advies</a>.</p></details>');
  }
  (screen.querySelector('.technicalDetails')||screen.querySelector('.productLayout')).after(intro);
  const family=relatedFamily(p),section=sections[p.cat].find(s=>belongs(p,s));
  const alternatives=products.filter(q=>q.id!==p.id&&relatedFamily(q)===family&&(maatwerk.models[q.id]?.length||q.cat==='zaagbladen'));
  if(!alternatives.length)return;
  const block=document.createElement('section');block.className='related';block.setAttribute('aria-labelledby','relatedTitle');
  productRail(block,'Gerelateerde producten');
  screen.append(block);
  const grid=block.querySelector('.grid'),form=$('orderForm');
  const reset=setupCarousel(grid);
  function update(){
    const size=dimensionKeys.map(k=>form?.elements.namedItem(k));
    const valid=size.every(c=>c?.validity.valid&&c.valueAsNumber>0);
    const [width,height]=size.map(c=>c?.valueAsNumber);
    const fits=q=>valid&&fitsModel(q,width,height);
    const score=q=>(fits(q)?100:0)+(q.cat===p.cat?10:0)+(section&&belongs(q,section)?5:0);
    const best=alternatives.slice().sort((a,b)=>score(b)-score(a)||Math.abs(a.price-p.price)-Math.abs(b.price-p.price)).slice(0,8);
    grid.innerHTML=best.map(q=>card(q)).join('');
    best.forEach((q,i)=>{
      const link=grid.children[i];
      link.href=itemUrl(q.id)+(fits(q)?'&breedte='+width+'&hoogte='+height:'');
      if(valid){
        const note=document.createElement('span');note.className='fitNote';
        note.textContent=fits(q)?'Past bij '+width+' × '+height+' mm':'Andere maat nodig';
        link.querySelector('h3').after(note);
      }
    });
    reset();
  }
  for(const key of dimensionKeys)form?.elements.namedItem(key)?.addEventListener('input',update);
  update();
}
