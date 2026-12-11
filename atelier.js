// Millimetres, centred on the outside face. X increases to the observer's right.
// The gallery and interactive viewer use the same frame, apertures and hinges.
function buildAssembly(p,v,textures){
  const T=THREE,root=new T.Group(),parts=[],paints=new Map();
  const W=+v.prod_external_width_in_mm,H=+v.prod_external_height_in_mm;
  const alu=p.cat==='aluminium',door=p.cat==='deuren',sliding=/schuifpui/i.test(p.name);
  const deep=/verdiept/i.test(v.prod_profile_types),D=sliding?158:deep?115:alu?86:76;
  const outside=v.prod_color_profile_exterior||v.aluminum_product_extirior_color||'Wit';
  const inner=v.prod_color_inside||v.aluminum_product_interior_color||'Wit';
  const leaf=v.prod_color_moving_part_profile_exterior||outside;
  const dir=v.prod_draairichting__volgorde||'',vent=v.ventilation_grille||'Nee';
  const read=s=>profileColor(s)||'#bbb9b1';
  const frame=read(outside),back=read(inner),sash=read(leaf);
  const rim=Math.min(alu?54:67,W*.12,H*.12);
  const clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
  const view={value:0},angle={value:0};
  function paint(c,k=1,metal=false){
    const key=c+'-'+k+'-'+metal;
    if(!paints.has(key)){
      const mat=new T.MeshStandardMaterial({color:new T.Color(c).multiplyScalar(k),roughness:metal?.26:.39,metalness:metal?.52:alu?.12:.035,side:2});
      if((c===frame&&/houtnerf/i.test(outside))||(c===sash&&/houtnerf/i.test(leaf))||(c===back&&/houtnerf/i.test(inner))){
        mat.onBeforeCompile=s=>{
          s.vertexShader='varying vec3 timber;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n timber=position;');
          s.fragmentShader='varying vec3 timber;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n float fibre=timber.x*2.7+sin(timber.y*.023+timber.x*.2);diffuseColor.rgb*=.965+.035*sin(fibre)+.022*sin(fibre*3.1);');
        };
      }
      paints.set(key,mat);
    }
    return paints.get(key);
  }
  const rubber=paint('#252928'),steel=paint('#bbc0c1',1,true),dark=paint('#555952',.8);
  function put(parent,geo,mat,x=0,y=0,z=0){
    const mesh=new T.Mesh(geo,mat);mesh.position.set(x,y,z);parent.add(mesh);return mesh;
  }
  function box(g,x,y,z,w,h,d,m){
    if(w>0&&h>0&&d>0)return put(g,new T.BoxGeometry(w,h,d),m,x,y,z);
  }
  // Mitred cross sections. Each strip has separate normals for the bevels.
  function ring(g,x,y,w,h,points){
    const batches=new Map();
    const corners=([a,z])=>[[-w/2+a,h/2-a,z],[w/2-a,h/2-a,z],[w/2-a,-h/2+a,z],[-w/2+a,-h/2+a,z]];
    for(let i=1;i<points.length;i++){
      const mat=points[i][2],a=corners(points[i-1]),b=corners(points[i]);
      if(!batches.has(mat))batches.set(mat,[]);
      for(let j=0;j<4;j++)batches.get(mat).push(a[j],b[j],a[(j+1)%4],b[(j+1)%4]);
    }
    for(const [mat,verts] of batches){
      const geo=new T.PlaneGeometry(1,1,1,verts.length/2-1),index=[];
      verts.forEach((point,i)=>geo.attributes.position.setXYZ(i,...point));
      for(let i=0;i<verts.length;i+=4)index.push(i,i+1,i+2,i+1,i+3,i+2);
      geo.setIndex(index);geo.computeVertexNormals();put(g,geo,mat,x,y);
    }
  }
  function profile(g,x,y,w,h,b,d,c,z=0){
    const f=paint(c),a=paint(c,.7),bck=paint(back),groove=paint(c,.43);
    ring(g,x,y,w,h,[[0,z-d],[0,z-d*.56,bck],[0,z-3,a],[1,z-1,f],[3,z,f],[b-7,z,f],[b-5,z-.8,a],[b-3,z-3,a],[b-1,z-10,a],[b,z-12,groove],[b,z-d+5,bck],[b-4,z-d,bck],[0,z-d,bck]]);
    for(const i of [-1,1])for(const j of [-1,1]){
      const straight=/HVL/.test(v.prod_profile_types);
      const seam=box(g,x+i*(w/2-(straight?b:b/2)),y+j*(h/2-b/2),z+.14,.7,b*(straight?1:1.28),.3,paint(c,.6));
      if(!straight)seam.rotation.z=-i*j*Math.PI/4;
    }
  }
  function bar(g,x,y,w,h,d,c=frame,z=0){
    box(g,x,y,z-d*.25,w,h,d/2,paint(c));
    box(g,x,y,z-d*.75,w,h,d/2,paint(back));
    for(const sign of [-1,1]){
      const tall=h>w;
      box(g,x+(tall?sign*(w/2-2):0),y+(tall?0:sign*(h/2-2)),z+.15,tall?3:w,tall?h:3,.4,paint(c,sign>0?.66:.84));
    }
  }
  const glasses=[];
  function glass(g,x,y,w,h,z,choice=v.type_of_glass,grille=false){
    if(w<6||h<6)return;
    const inset=Math.min(w*.09,h*.09,9),depth=/triple/i.test(choice)?38:23;
    const solid=/sandwich|rabat|paneel/i.test(choice),none=/geen glas/i.test(choice);
    const seal=paint('#282b29'),liner=paint('#767f7c');
    ring(g,x,y,w,h,[[0,z+12],[inset*.65,z+7,paint(sash,.75)],[inset,z+1,seal],[inset,z-depth,liner],[inset*.6,z-depth-4,seal],[0,z-depth-8,paint(back)]]);
    if(none)return;
    const a=w-2*inset,b=h-2*inset;
    if(solid){
      bar(g,x,y,a,b,depth,sash,z);
      if(/rabat/i.test(choice)){
        const vert=/verticaal/i.test(choice);
        for(let i=100;i<(vert?a:b);i+=100)box(g,x+(vert?i-a/2:0),y+(vert?0:i-b/2),z+.2,vert?2:a,vert?b:2,1,paint(sash,.42));
      }
      return;
    }
    const material=new T.MeshStandardMaterial({map:textures.garden,side:2,roughness:.22,metalness:.05});
    material.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,{lighting:view,turnAngle:angle,room:{value:textures.room},fog:{value:/mat|chinchilla/i.test(choice)?1:0},offsetXY:{value:[.5+(x+(g.userData.ox||0))/W,.5+(y+(g.userData.oy||0))/H]},paneSize:{value:[a/W,b/H]},aspect:{value:W/H}});
      shader.fragmentShader='uniform sampler2D room;uniform float lighting,turnAngle,fog,aspect;uniform vec2 offsetXY,paneSize;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
        vec2 st=vMapUv;
        vec2 uv=offsetXY+(st-.5)*paneSize;
        vec2 sampleUV=(uv-.5)*vec2(min(1.,aspect),min(1.,1./aspect))+.5;
        sampleUV.x+=sin(turnAngle)*.055;
        vec3 garden=texture2D(map,sampleUV,.8+fog*6.).rgb;
        vec3 roomLight=texture2D(room,sampleUV,.7+fog*6.).rgb;
        float t=uv.x*.83-uv.y*.6+turnAngle*.46;
        float beam=smoothstep(-.30,-.29,t)*(1.-smoothstep(-.28,.08,t))+.3*smoothstep(-.36,-.35,t)*(1.-smoothstep(-.34,-.31,t));
        float e=min(min(st.x,1.-st.x)*paneSize.x,min(st.y,1.-st.y)*paneSize.y);
        vec3 base=mix(vec3(.48,.50,.48),vec3(.78,.80,.79),uv.y);
        vec3 scene=lighting<.5?mix(base,garden,.215):lighting<1.5?mix(roomLight*.53,garden,.35):lighting<2.5?garden:mix(garden*.8,base,.27);
        scene=mix(scene,base,.76*fog)+vec3(.25,.25,.24)*beam*(lighting<.5?1.:.34);
        diffuseColor.rgb=scene*(.52+.48*smoothstep(0.,.016,e));
      `);
    };
    const plane=put(g,new T.PlaneGeometry(a,b),material,x,y,z);
    glasses.push([plane,z,depth]);
    if(depth>30)ring(g,x,y,w,h,[[inset-.5,z-17],[inset+.6,z-20,seal],[inset,z-22,liner]]);
    if(grille){
      const n=Math.min(62,h*.22);
      bar(g,x,y+h/2-n/2,w,n,42,sash,z+10);
      for(let i=1;i<6;i++)box(g,x,y+h/2-i*n/6,z+11,w*.98,2,2,dark);
    }
  }
  function cylinder(g,x,y,z,r,h,axis,mat){
    const m=put(g,new T.CylinderGeometry(r,r,h,20),mat,x,y,z);
    if(axis==='z')m.rotation.x=Math.PI/2;
    if(axis==='x')m.rotation.z=Math.PI/2;
    return m;
  }
  function hardware(g,x,y,z,side,isDoor,top=false,front=false){
    const sign=front?1:-1,rod=front&&/stanggreep/i.test(v.prod_kruk);
    const metal=isDoor||/aluminium|F1/i.test(v.prod_kruk)?steel:paint(back);
    if(rod){
      const length=/1800/.test(v.prod_kruk)?1800:800;
      for(const s of [-1,1])cylinder(g,x,y+s*(length/2-80),z+31,11,62,'z',steel);
      cylinder(g,x,y,z+62,16,length,'y',steel);return;
    }
    box(g,x,y-(isDoor?38:0),z+sign*3,32,isDoor?198:65,7,metal);
    cylinder(g,x,y,z+sign*27,12,52,'z',metal);
    cylinder(g,x+(top||isDoor?side*54:0),y-(top||isDoor?0:54),z+sign*53,10,127,top||isDoor?'x':'y',metal);
    if(isDoor||/sleutel/.test(v.prod_kruk))cylinder(g,x,y-(isDoor?83:0),z+sign*(isDoor?8:65),7,3,'z',dark);
  }
  function moving(x,y,w,h,kind,side,outward,active){
    const pivot=new T.Group(),group=new T.Group();
    root.add(pivot);pivot.add(group);
    const z=kind==='slide'?-D+8:outward?9:-D+77;
    const hinge=side*w/2,hingeZ=outward?z+9:z-84;
    group.userData.ox=x;group.userData.oy=y;
    const item={pivot,group,x,y,z,w,h,kind,side,hinge,hingeZ,active,outward};
    parts.push(item);
    if(kind!=='slide'&&kind!=='top')for(const s of [-1,1]){
      const Y=y+s*Math.max(0,h/2-102);
      cylinder(root,x+hinge,Y,hingeZ,10,78,'y',paint(outward?sash:back));
      cylinder(root,x+hinge,Y,hingeZ,10.4,2,'y',steel);
    }
    return group;
  }
  profile(root,0,0,W,H,rim,D,frame);
  if(v.product_scale==='Ja')ring(root,0,0,W+20,H+20,[[0,-D*.68],[0,-D*.56,paint(frame,.72)],[10,-D*.56,paint(frame)]]);
  const L=-W/2+rim,R=W/2-rim,B=-H/2+rim,U=H/2-rim,mid=rim*1.12;
  const glassZ=deep?-44:-20;
  function entrance(g,w,h,id,sideSign){
    // Position, size and rhythm of the individual glazed inserts.
    const windows={
      1845:[[-.08,.354,.48,.074],[-.08,.177,.48,.074],[-.08,-.012,.48,.074],[-.08,-.19,.48,.074],[-.08,-.377,.48,.074]],
      1849:[[.25,-.012,.089,.80]],1789:[[0,.318,.24,.10],[0,.052,.24,.374],[0,-.214,.24,.10],[0,-.348,.24,.112]],
      1850:[[0,-.006,.24,.74]],1847:[[0,.19,.24,.31],[0,-.10,.24,.202],[0,-.31,.24,.16]],
      1851:[[0,.28,.58,.21],[0,-.012,.58,.15],[0,-.30,.58,.20]],
      1844:[[0,.305,.36,.145],[0,.089,.36,.145],[0,-.12,.36,.132],[0,-.329,.36,.145]],
      1852:[[.09,.266,.36,.145],[-.09,.076,.36,.145],[.09,-.10,.36,.145],[-.09,-.29,.36,.145]]
    }[id];
    function panel(x,y,a,b){
      box(g,x,y,-29,a,b,28,paint(sash));box(g,x,y,-53,a,b,20,paint(back));
    }
    let top=h/2;
    for(const [x0,y0,fw,fh] of windows){
      const x=(sideSign>0?-x0:x0)*w,y=y0*h,a=w*fw,b=h*fh;
      panel(0,(top+y+b/2)/2,w,top-y-b/2);
      panel((-w/2+x-a/2)/2,y,w/2+x-a/2,b);
      panel((w/2+x+a/2)/2,y,w/2-x-a/2,b);
      profile(g,x,y,a+26,b+26,15,62,sash,-7);
      glass(g,x,y,a-4,b-4,-23);
      if(id===1847&&y0>0){
        for(const side of [-1,1]){
          const wedge=new T.BoxGeometry(a*.2,b+21,69);
          const pos=wedge.attributes.position;
          for(let j=0;j<pos.count;j++)if(pos.getY(j)>0)pos.setX(j,side*(a*.1));
          pos.needsUpdate=true;wedge.computeVertexNormals();
          put(g,wedge,paint(sash),x+side*a*.4,y,-35);
        }
      }
      top=y-b/2;
    }
    panel(0,(top-h/2)/2,w,top+h/2);
    if(/^ja/i.test(v.prod_brievenbus))box(g,0,-h*.23,-7,Math.min(w*.7,320),68,18,steel);
  }
  if(door){
    const two=/dubbele/i.test(p.name),both=/zijlichten/i.test(p.name);
    const side=v.positie_van_zijlicht||'',outer=/van buiten/i.test(dir);
    const left=/links/i.test(dir)===outer,outward=/buitendraaiend|naar buiten/i.test(dir);
    const sideWidth=both?W*(two?.18:.26):side?W*(two?.22:.32):0;
    let a=L,b=R,top=U;
    const panelId=doorPanels[v.door_types]||Object.values(doorPanels).find(id=>id===p.id);
    for(const sign of [-1,1]){
      if(!sideWidth||!both&&(/links/i.test(side)!==(sign===1)))continue;
      const x=sign*(W/2-sideWidth),outsideX=sign*R;
      bar(root,x,0,mid,U-B,D);
      glass(root,(x+outsideX+sign*mid/2)/2,0,Math.abs(outsideX-x)-mid/2,U-B,glassZ,v.hart_stijl_vanaf_onderzijde_X?v.type_of_glass:v.bottom_type_of_glass||v.type_of_glass,/zijlicht/i.test(vent));
      if(sign===-1)a=x+mid/2;else b=x-mid/2;
    }
    if(+v.hoogte_bovenlicht){
      const y=clamp(H/2-v.hoogte_bovenlicht,B+140,U-mid);
      bar(root,(a+b)/2,y,b-a,mid,D);
      glass(root,(a+b)/2,(U+y+mid/2)/2,b-a,U-y-mid/2,glassZ,v.third_type_of_glass||v.bottom_type_of_glass||v.type_of_glass,/bovenlicht/i.test(vent));
      top=y-mid/2;
    }
    const n=two?2:1,span=(b-a)/n;
    for(let i=0;i<n;i++){
      const sign=two?(i?1:-1):left?-1:1,active=!two||(i===0)===left;
      const w=span-6,h=top-B-6,rail=Math.min(92,w*.19);
      const g=moving(a+(i+.5)*span,(top+B)/2,w,h,'door',sign,outward,active);
      profile(g,0,0,w,h,rail,76,sash);
      const iw=w-2*rail,ih=h-2*rail;
      if(panelId)entrance(g,iw,ih,panelId,sign);
      else{
        let bottom=-ih/2;
        if(+v.hart_stijl_vanaf_onderzijde_X){
          const y=clamp(-H/2+Number(v.hart_stijl_vanaf_onderzijde_X)-(top+B)/2,bottom+mid,ih/2-mid);
          bar(g,0,y,iw,mid,76,sash);
          glass(g,0,(bottom+y-mid/2)/2,iw,y-mid/2-bottom,-18,v.bottom_type_of_glass);
          bottom=y+mid/2;
        }
        glass(g,0,(ih/2+bottom)/2,iw,ih/2-bottom,-18,v.type_of_glass,/beide|^ja$/i.test(vent)||/deur/i.test(vent)&&active!==/passieve/i.test(vent));
      }
      if(active)for(const front of [true,false])hardware(g,-sign*(w/2-rail/2),0,front?0:-76,sign,true,false,front);
    }
    if(!/doorlopend/i.test(v.onderdorpel_types))box(root,0,-H/2+rim*.45,3,W-2*rim,rim*.9,8,/aluminium/i.test(v.onderdorpel_types)?steel:dark);
  }else{
    const cols=windowLayouts[p.id],count=cols.length,reverse=sliding?/links/i.test(dir):/^rechts/i.test(dir);
    const ratio=+(v.prod_verdeling||'').match(/(\d+)\s*mm/i)?.[1]/W;
    let edges=Array.from({length:count+1},(_,i)=>i/count);
    if([3262,1743].includes(p.id))edges[1]=1/3;
    if(ratio&&count>1){
      if(count===2)edges[1]=clamp(ratio,.12,.88);
      else if(count===3&&/^f/.test(cols[0]))edges=[0,(1-ratio)/2,(1+ratio)/2,1];
      else{edges[1]=Math.min(.44,ratio);edges[count-1]=1-edges[1];}
    }
    if(sliding){
      for(const z of [-32,-D+25])box(root,0,B+3,z,R-L,8,7,steel);
    }
    const fromRoom=i=>reverse?count-1-i:i;
    const X=i=>(reverse?1:-1)*(edges[i]-.5)*W;
    for(let i=1;i<count&&!sliding;i++)bar(root,X(i),0,mid,U-B,D);
    cols.forEach((column,c)=>{
      const x0=Math.max(L,Math.min(X(c),X(c+1))+(sliding?-32:mid/2));
      const x1=Math.min(R,Math.max(X(c),X(c+1))-(sliding?-32:mid/2));
      const x=(x0+x1)/2,w=x1-x0;
      const split=clamp(+v.hart_stijl_vanaf_onderzijde_X?Number(v.hart_stijl_vanaf_onderzijde_X)-H/2:H/2-(+v.hoogte_bovenlicht||H*.27),B+mid,U-mid);
      if(column.length===2)bar(root,x,split,w,mid,D);
      [...column].forEach((kind,row)=>{
        const bottom=row===column.length-1?B:split+mid/2,top=row?split-mid/2:U;
        const y=(bottom+top)/2,h=top-bottom;
        if(w<20||h<20)return;
        const fixed=kind==='f'||kind==='b',pos=fromRoom(c);
        const grille=/^ja/i.test(vent)&&(!/bovenlicht/i.test(vent)||column.length>1&&!row)&&
          (!/vaste/i.test(vent)||fixed)&&(!/kiep/i.test(vent)||!fixed)&&
          (!/linker/i.test(vent)||pos===0)&&(!/rechter/i.test(vent)||pos===count-1)&&(!/middelste/i.test(vent)||pos===1)&&kind!=='b';
        if(fixed&&!sliding){glass(root,x,y,w,h,glassZ,kind==='b'?v.bottom_type_of_glass:v.type_of_glass,grille);return;}
        const side=sliding?(count===2?-Math.sign(x):Math.sign(x)):((kind==='l')!==reverse?1:-1);
        const action=sliding?'slide':kind==='t'?'top':/stolp/i.test(p.name)&&c===1?'turn':'tilt';
        const g=fixed?new T.Group():moving(x,y,w,h,action,side,false,true);
        if(fixed){root.add(g);g.position.set(x,y,-4);g.userData.ox=x;g.userData.oy=y;}
        const rail=Math.min(sliding?74:alu?46:57,w*.19,h*.19);
        profile(g,0,0,w-4,h-4,rail,76,fixed?frame:sash);
        glass(g,0,0,w-4-rail*2,h-4-rail*2,-19,v.type_of_glass,grille);
        if(!fixed){
          const topGrip=kind==='t',cx=topGrip?0:(sliding?side:-side)*(w/2-rail/2),cy=topGrip?h/2-rail/2:0;
          hardware(g,cx,cy,-76,side,false,topGrip);
        }
      });
    });
  }
  function pose(mode,amount=1){
    for(const {group,pivot,x,y,z,w,h,kind,side,hinge,hingeZ,active,outward} of parts){
      const turn=mode==='turn'&&['door','turn','tilt'].includes(kind);
      const tilt=mode==='tilt'&&['tilt','top'].includes(kind);
      const slide=mode==='slide'&&kind==='slide';
      const px=turn?hinge:0,py=tilt?-h/2:0,pz=turn||tilt?hingeZ:z;
      pivot.position.set(x+px+(slide?side*w*.78*amount:0),y+py,pz);
      group.position.set(-px,-py,z-pz);
      pivot.rotation.set(tilt?-.225*amount:0,turn?(outward?1:-1)*side*(active?.82:.61)*amount:0,0);
    }
  }
  pose('closed');
  root.userData={W,H,D,pose,parts,light:(mode,rotation)=>{
    view.value=mode;angle.value=rotation;
    for(const [mesh,z,d] of glasses)mesh.position.z=Math.cos(rotation)<0?z-d:z;
  }};
  return root;
}

function studioSignature(values){
  let h=2166136261;
  for(const ch of JSON.stringify(Object.entries(values).sort(([a],[b])=>a<b?-1:a>b?1:0))){h=Math.imul(h^ch.charCodeAt(0),16777619)}
  return (h>>>0).toString(36);
}

async function createStudio(p){
  await loadLibrary('drie.js');
  const T=THREE,renderer=new T.WebGLRenderer({alpha:true,antialias:true});
  const N=innerWidth<720?896:1152;
  renderer.setSize(N,N,false);
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(26,1,1,100000);
  const sky=new T.HemisphereLight(0xfffcfa,0xe6dbcf,1.66);
  const sun=new T.DirectionalLight(0xfffaf3,1.85),bounce=new T.DirectionalLight(0xe4f0ff,1.25);
  sun.position.set(-3,4,5);bounce.position.set(3,2,-4);scene.add(sky,sun,bounce);
  const loader=new T.TextureLoader(),textures={};
  await Promise.all(Object.entries({garden:'tuinlicht',room:'woonlicht',studio:'atelier',brick:'metselwerk',wall:'binnenwand'}).map(async([k,file])=>{
    const tex=await loader.loadAsync('assets/sfeer/'+file+'.webp');tex.colorSpace=T.SRGBColorSpace;textures[k]=tex;
  }));
  const environment=textures.room.clone();environment.mapping=303;environment.needsUpdate=true;
  scene.environment=environment;scene.environmentIntensity=.14;
  let model;
  function replace(values){
    const next=buildAssembly(p,values,textures);
    if(model){
      scene.remove(model);
      const mats=new Set();
      model.traverse(o=>{if(o.isMesh){o.geometry.dispose();mats.add(o.material)}});
      mats.forEach(m=>m.dispose());
    }
    model=next;scene.add(model);
    return model.userData;
  }
  function draw(view,rotation=0,mode='closed',amount=1){
    const {W,H,D,pose,light}=model.userData;
    const span=Math.max(W,H),detail=view==='source',free=view==='orbit',studio=view==='exterior';
    const scale=detail?Math.min(W,H)*.57:span*(free?(mode==='closed'?1.29:1.55):studio?1.245:1.20);
    const fov=free?36:studio?24:detail?22:6;
    camera.fov=fov;camera.updateProjectionMatrix();camera.position.z=scale/(2*Math.tan(fov*Math.PI/360));
    const a=free?rotation:view==='interior'?Math.PI:studio?-.22:detail?-.28:0;
    pose(mode,amount);light(free?3:view==='facade'?1:view==='interior'?2:0,a);
    model.rotation.set(free?.115:studio?.042:detail?.16:0,a,0,'YXZ');
    model.position.set(0,0,0);
    if(detail){
      const offset=Math.min(W,H)*.21;
      model.position.x=(W/2-offset)*Math.cos(a);
      model.position.y=-H/2+offset;
    }
    renderer.render(scene,camera);
    return {span,W,H,D,scale};
  }
  const output=document.createElement('canvas');output.width=output.height=N;
  const ctx=output.getContext('2d',{alpha:false});
  function picture(key){
    const {W,H,scale}=draw(key);
    const w=N*W/scale,h=N*H/scale,x=(N-w)/2,y=(N-h)/2;
    const facade=key==='facade',interior=key==='interior',studio=key==='exterior';
    ctx.save();
    if(studio){
      const floor=y+h+.018*N;
      const plate=textures.studio.image,cut=Math.round(plate.height*.875);
      ctx.drawImage(plate,0,0,plate.width,cut,0,0,N,floor);
      ctx.drawImage(plate,0,cut,plate.width,plate.height-cut,0,floor-.5,N,N-floor+1);
      for(const [rx,ry,opacity,ox] of [[.59,.033,.29,.035],[.50,.009,.52,.008]]){
        ctx.save();ctx.translate(N/2+ox*w,y+h-.003*N);ctx.rotate(.014);ctx.scale(w*rx,N*ry);
        const shade=ctx.createRadialGradient(0,0,0,0,0,1);
        shade.addColorStop(0,'rgba(49,38,28,'+opacity+')');shade.addColorStop(.55,'rgba(49,38,28,'+(opacity*.76)+')');shade.addColorStop(1,'rgba(49,38,28,0)');
        ctx.fillStyle=shade;ctx.fillRect(-1,-1,2,2);ctx.restore();
      }
    }else if(facade||interior){
      const plate=textures[facade?'brick':'wall'].image;
      if(interior&&(p.cat==='deuren'||/schuifpui/i.test(p.name))){
        const cut=Math.round(.94*plate.height);
        ctx.drawImage(plate,0,0,plate.width,cut,0,0,N,y+h);
        ctx.drawImage(plate,0,cut,plate.width,plate.height-cut,0,y+h-.5,N,N-y-h+1);
      }else ctx.drawImage(plate,0,0,N,N);
      const e=N*.018;
      ctx.fillStyle=facade?'#866c55':'#b4a492';ctx.fillRect(x-e,y-e,w+2*e,h+2*e);
      const poly=(fill,points)=>{ctx.beginPath();for(const [a,b] of points)ctx.lineTo(a,b);ctx.closePath();ctx.fillStyle=fill;ctx.fill()};
      poly('#0003',[[x-e,y-e],[x+w+e,y-e],[x+w,y],[x,y]]);
      poly('#fff5',[[x+w,y],[x+w+e,y-e],[x+w+e,y+h+e],[x+w,y+h]]);
      ctx.fillStyle='#302e29';ctx.fillRect(x-1,y-1,w+2,h+2);ctx.drawImage(textures[facade?'room':'garden'].image,x,y,w,h);
      ctx.shadowColor='#2c211780';ctx.shadowOffsetY=e*.55;ctx.shadowBlur=e*.65;
      ctx.fillStyle=facade?'#a69988':'#c6a785';ctx.fillRect(x-e*1.6,y+h,w+e*3.2,e*(p.cat==='deuren'||/schuifpui/i.test(p.name)?.42:1.24));
      ctx.shadowColor='transparent';ctx.fillStyle=facade?'#e1d6c6':'#ead5b6';ctx.fillRect(x-e*1.6,y+h,w+e*3.2,e*.5);
    }else ctx.drawImage(textures.studio.image,0,0,N,N);
    ctx.drawImage(renderer.domElement,0,0);
    if(facade||interior){
      const g=ctx.createLinearGradient(0,y,0,y+h);
      g.addColorStop(0,'#1b100b55');g.addColorStop(.065,'#1b100b08');g.addColorStop(.32,'#1b100b00');
      ctx.fillStyle=g;ctx.fillRect(x,y,w,h);
    }
    ctx.restore();
    return new Promise(resolve=>output.toBlob(blob=>resolve(URL.createObjectURL(blob)),'image/webp',.94));
  }
  return {replace,draw,picture,canvas:renderer.domElement};
}

function installStudio(p,controls,drawing,button,bar){
  let service,studio,revision=0,stamp='',timer,raf,open=false,pose='closed',inside=false,drag;
  const panel=document.createElement('div');panel.className='depthPanel';panel.hidden=true;
  panel.innerHTML='<div class="tiltModes"></div><input type="range" min="-78" max="78" value="-20" aria-label="3D-aanzicht draaien"><p>Sleep het model om het te draaien. Profielen en beslag zijn indicatief.</p>';
  bar.after(panel);
  const slider=panel.querySelector('input'),modes=panel.firstElementChild;
  const draw=(amount=1)=>{if(open&&studio)studio.draw('orbit',slider.value*Math.PI/180+(inside?Math.PI:0),pose,amount)};
  function buttons(parts){
    const kinds=parts.map(part=>part.kind);
    const choices=[];
    if(parts.length)choices.push(['closed','Dicht']);
    if(kinds.includes('slide'))choices.push(['slide','Openschuiven']);
    if(kinds.some(k=>['door','turn','tilt'].includes(k)))choices.push(['turn',kinds.includes('door')?'Openen':'Draaien']);
    if(kinds.some(k=>['tilt','top'].includes(k)))choices.push(['tilt','Kiepen']);
    choices.push(['side',inside?'Buitenzijde':'Binnenzijde']);
    modes.innerHTML=choices.map(([key,label])=>'<button type="button" data-pose="'+key+'" aria-pressed="'+(key==='side'?inside:key===pose)+'">'+label+'</button>').join('');
  }
  modes.onclick=e=>{
    const key=e.target.dataset.pose;if(!key)return;
    cancelAnimationFrame(raf);
    if(key==='side'){inside=!inside;e.target.textContent=inside?'Buitenzijde':'Binnenzijde'}
    else pose=key;
    for(const b of modes.children)b.setAttribute('aria-pressed',String(b.dataset.pose==='side'?inside:b.dataset.pose===pose));
    if(key==='side'||pose==='closed'||matchMedia('(prefers-reduced-motion: reduce)').matches){draw();return;}
    const start=performance.now();
    function play(t){const f=Math.min(1,Math.max(0,(t-start)/420));draw(f*f*(3-2*f));if(f<1)raf=requestAnimationFrame(play)}
    raf=requestAnimationFrame(play);
  };
  slider.oninput=()=>draw();
  const shots=new Map();
  function publish(key,url){
    const html='<img class="galleryRaster studioRender" alt="'+escapeText(p.name+' · '+({exterior:'Studio',interior:'Binnenzijde',facade:'In de gevel',source:'Profielhoek'})[key])+'" src="'+url+'">';
    const slide=drawing.querySelector('[data-shot="'+key+'"]');
    slide.innerHTML=html;
    drawing.closest('figure').querySelector('[data-view="'+key+'"] .viewImage').innerHTML=html;
    const old=shots.get(key);
    if(old&&old.url!==url&&old.url.startsWith('blob:'))URL.revokeObjectURL(old.url);
    shots.set(key,{url,html});
  }
  drawing.studioShot=key=>shots.get(key)?.html;
  async function prepare(){
    if(!service)service=createStudio(p).catch(error=>{service=null;throw error});
    const ready=await service;
    if(studio)return;
    studio=ready;
    const c=studio.canvas;
    c.onpointerdown=e=>{drag=[e.clientX,+slider.value];c.setPointerCapture(e.pointerId)};
    c.onpointermove=e=>{if(drag){slider.value=drag[1]+(e.clientX-drag[0])*150/c.clientWidth;draw()}};
    c.onlostpointercapture=()=>{drag=null};
  }
  async function rebuild(values,version){
    try{
      await prepare();
      if(version!==revision)return;
      const {parts}=studio.replace(values);
      buttons(parts);draw();
      const active=drawing.dataset.view;
      for(const key of new Set([active,'exterior','facade','interior','source'])){
        if(!key||key==='config')continue;
        const urlPromise=studio.picture(key);
        draw();
        const url=await urlPromise;
        if(version!==revision){URL.revokeObjectURL(url);return;}
        publish(key,url);
      }
      drawing.dataset.studio='ready';
    }catch(error){
      drawing.dataset.studio='fallback';
      console.warn('Studioweergave niet beschikbaar',error);
    }
  }
  function refresh(){
    const values=Object.fromEntries([...controls].map(([key,c])=>[key,c.value]));
    const next=studioSignature(values);drawing.dataset.signature=next;
    if(stamp===next){for(const [k,s] of shots)publish(k,s.url);return;}
    stamp=next;drawing.dataset.studio='pending';
    clearTimeout(timer);const version=++revision;
    for(const {url} of shots.values())if(url.startsWith('blob:'))URL.revokeObjectURL(url);
    shots.clear();
    if(+values.prod_external_width_in_mm<100||+values.prod_external_height_in_mm<100)return;
    if(typeof atelierDefaults!=='undefined'&&atelierDefaults[p.id]===next){
      for(const [key,file] of Object.entries({exterior:'studio',interior:'binnen',facade:'gevel',source:'detail'}))publish(key,'assets/atelier/'+p.id+'-'+file+'.webp');
      drawing.dataset.studio='ready';
      if(open&&studio){buttons(studio.replace(values).parts);draw()}
      return;
    }
    timer=setTimeout(()=>rebuild(values,version),65);
  }
  drawing.addEventListener('studio-update',refresh);refresh();
  button.onclick=async()=>{
    if(!panel.hidden){
      open=false;cancelAnimationFrame(raf);panel.hidden=true;studio?.canvas.remove();drawing.classList.remove('inDepth');
      button.textContent='Bekijk in 3D';button.setAttribute('aria-pressed','false');return;
    }
    button.disabled=true;button.textContent='3D laden…';button.setAttribute('aria-busy','true');
    try{
      await prepare();
      {
        const {parts}=studio.replace(Object.fromEntries([...controls].map(([key,c])=>[key,c.value])));
        buttons(parts);
      }
      slider.hidden=false;panel.querySelector('p').textContent='Sleep het model om het te draaien. Profielen en beslag zijn indicatief.';panel.hidden=false;open=true;drawing.append(studio.canvas);drawing.classList.add('inDepth');
      button.textContent='Terug naar beelden';button.setAttribute('aria-pressed','true');draw();
    }catch{
      panel.hidden=false;slider.hidden=true;panel.querySelector('p').textContent='3D is hier niet beschikbaar. Bekijk de aanzichten in de galerij.';button.textContent='Melding sluiten';
    }finally{button.disabled=false;button.removeAttribute('aria-busy')}
  };
}
