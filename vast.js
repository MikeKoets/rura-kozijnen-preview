/* Fixed PVC window 487. Points in a profile section are [inset, depth] in mm.
   Each section sweeps around four mitred edges, independently of the glass. */
function buildFixedFrame(width,height,unit,values,garden,sash=false){
  const T=THREE,root=new T.Group();
  const front=profileColor(values.prod_color_profile_exterior)||'#eeeae2';
  const back=profileColor(values.prod_color_inside)||'#eeeae2';
  const deep=/verdiept/i.test(values.prod_profile_types);
  const glazing=values.type_of_glass||'';
  const depth=deep?115:76,lip=deep?42:16;
  const paneCount=/triple/i.test(glazing)?3:2;
  const glassDepth=paneCount===3?38:24;
  const glassZ=-lip-4;
  const satin=(color,k=1,roughness=.38)=>new T.MeshStandardMaterial({color:new T.Color(color).multiplyScalar(k),roughness,metalness:.035,side:2});
  const pvc=satin(front,1.09),slope=satin(front,.87),inside=satin(back),edge=satin(front,.63),seal=satin('#262b2c',1,.65),spacer=satin('#898f8c',1,.3);
  const put=(geometry,material)=>{
    const mesh=new T.Mesh(geometry,material);root.add(mesh);return mesh;
  };
  function rect([inset,z]){
    const x=width/2-inset*unit,y=height/2-inset*unit;
    return [[-x,y,z*unit],[x,y,z*unit],[x,-y,z*unit],[-x,-y,z*unit]];
  }
  function strip(a,b,c,d,material){
    const geometry=new T.PlaneGeometry(1,1);
    const pos=geometry.attributes.position;
    [a,b,c,d].forEach((v,i)=>pos.setXYZ(i,...v));geometry.computeVertexNormals();
    put(geometry,material);
  }
  function course(points,material,mitres=false){
    for(let i=1;i<points.length;i++){
      const a=rect(points[i-1]),b=rect(points[i]);
      for(let j=0;j<4;j++){
        const k=(j+1)%4;
        strip(a[j],a[k],b[j],b[k],material);
        if(mitres){
          const offset=v=>[v[0]+Math.sign(v[0])*unit*.8,v[1],v[2]+unit*.42];
          const raise=v=>[v[0],v[1],v[2]+unit*.42];
          strip(raise(a[j]),offset(a[j]),raise(b[j]),offset(b[j]),edge);
        }
      }
    }
  }
  course([[0,-depth],[0,-depth+4],[1,-depth+5],[1,-depth+9],[0,-depth+10],[0,-3],[.4,-1.7],[1.5,-.5],[3,0],[44,0]],pvc,true);
  course([[44,0],[45,-.04],[46,-.35],[48,-1.3],[57,-lip+2],[59,-lip],[62,-lip]],slope,true);
  course([[62,-lip],[64,-lip],[67,glassZ+.8],[67,glassZ-1],[62,glassZ-1]],seal);
  course([[0,-depth],[58,-depth],[62,-depth+3],[62,glassZ-glassDepth-3]],inside);
  course([[62,glassZ-glassDepth-3],[66,glassZ-glassDepth],[66,glassZ-glassDepth+2]],seal);
  course([[66,glassZ],[66,glassZ-glassDepth]],spacer);
  for(let i=0;i<paneCount;i++){
    const z=glassZ-i*glassDepth/(paneCount-1);
    course([[65,z],[67,z],[67,z-3]],seal);
  }
  if(values.product_scale==='Ja')course([[-10,-depth*.64],[-10,-depth*.55],[0,-depth*.55]],pvc);
  if(!/geen glas/i.test(glazing)){
    const matte=/mat|paneel/i.test(glazing);
    garden.colorSpace=T.SRGBColorSpace;
    const pane=new T.MeshStandardMaterial({map:garden,roughness:.16,metalness:.12,side:2});
    const angle={value:0},aspect={value:width/height};
    // Camera-dependent studio reflection over a separate, parallax-shifted garden.
    pane.onBeforeCompile=shader=>{
      shader.uniforms.viewAngle=angle;shader.uniforms.ratio=aspect;
      shader.fragmentShader='uniform float viewAngle;uniform float ratio;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
        vec2 uv0=vMapUv;
        vec2 uv1=(uv0-.5)*vec2(min(.82,.55*ratio),min(.86,1.23/ratio))+.5;
        uv1.x+=sin(viewAngle)*.085;
        vec3 landscape=texture2D(map,uv1,${matte?'6.5':'1.25'}).rgb;
        float t=uv0.x*.47-uv0.y*.85+.76+viewAngle*.54;
        float softbox=smoothstep(.33,.345,t)*(1.-smoothstep(.36,.52,t));
        float second=smoothstep(.26,.28,t)*(1.-smoothstep(.28,.315,t));
        float edge=min(min(uv0.x,1.-uv0.x),min(uv0.y,1.-uv0.y));
        vec3 shade=mix(vec3(.205,.256,.27),vec3(.65,.76,.84),uv0.y);
        vec3 light=mix(landscape,shade,${matte?'.82':'.39'}+.14*abs(sin(viewAngle)));
        light+=vec3(.28,.29,.30)*(softbox+.38*second);
        diffuseColor.rgb=light*(.44+.56*smoothstep(0.,.034,edge));
      `);
    };
    const glass=put(new T.PlaneGeometry(width-132*unit,height-132*unit),pane);
    glass.position.z=glassZ*unit;
    root.userData.turn=a=>{angle.value=a;};
  }else garden?.dispose();
  if(values.ventilation_grille==='Ja'){
    const bar=(y,h,z,color)=>{
      const item=put(new T.BoxGeometry(width-122*unit,h*unit,7*unit),color);
      item.position.set(0,height/2-y*unit,z*unit);
    };
    bar(97,72,-lip+2,pvc);
    for(let i=0;i<6;i++)bar(75+i*8,3,-lip+6,edge);
  }
  if(sash)return root;
  const canvas=document.createElement('canvas');canvas.width=768;canvas.height=96;
  const ctx=canvas.getContext('2d');
  for(const [blur,opacity,offset] of [[15,.34,38],[5,.49,0]]){
    ctx.filter='blur('+blur+'px)';ctx.fillStyle='rgba(53,42,29,'+opacity+')';
    ctx.fillRect(80+offset,28,608,38);
  }
  const shadow=put(new T.PlaneGeometry(width*1.25,.44),new T.MeshStandardMaterial({map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false,roughness:1,side:2}));
  shadow.position.set(.025,-height/2-.004,-depth*unit*.77);shadow.rotation.x=-1.53;
  return root;
}

// Seen from outside, the indoor left hinge is on the viewer's right.
function buildTiltFrame(width,height,u,values,garden){
  const T=THREE;
  const frame=buildFixedFrame(width,height,u,{...values,type_of_glass:'Geen glas',ventilation_grille:'Nee'},null);
  const sash=buildFixedFrame(width-136*u,height-136*u,u,{...values,
    prod_color_profile_exterior:values.prod_color_moving_part_profile_exterior,
    product_scale:'Nee',prod_profile_types:'Vlak profiel'},garden,true);
  const side=values.prod_draairichting__volgorde.startsWith('Links')?1:-1;
  const depth=/verdiept/i.test(values.prod_profile_types)?115:76;
  const edge=width/2-68*u,bottom=-height/2+68*u;
  const pivot=new T.Group();
  frame.add(pivot);pivot.add(sash);
  const finish=new T.MeshStandardMaterial({color:profileColor(values.prod_color_inside)||'#dededb',roughness:.36});
  const metal=new T.MeshStandardMaterial({color:0xbfc4c6,metalness:.45,roughness:.35});
  const grip=/aluminium/.test(values.prod_kruk)?metal:finish;
  const cylinder=(parent,r,h,x,y,z,mat,axial=false)=>{
    const part=new T.Mesh(new T.CylinderGeometry(r*u,r*u,h*u,24),mat);
    part.position.set(x,y,z*u);if(axial)part.rotation.x=Math.PI/2;
    parent.add(part);return part;
  };
  for(const y of [bottom+88*u,-bottom-88*u]){
    cylinder(frame,10,80,side*edge,y,-depth-12,finish);
    cylinder(frame,10.3,2,side*edge,y,-depth-12,metal);
  }
  const handle=new T.Group();sash.add(handle);
  handle.position.set(-side*(edge-30*u),0,-76*u);
  cylinder(handle,17,9,0,0,-4,grip,true);
  cylinder(handle,11,45,0,0,-25,grip,true);
  cylinder(handle,10,127,0,-55*u,-48,grip);
  if(/sleutel/.test(values.prod_kruk))cylinder(handle,6,3,0,0,-59,metal,true);
  frame.userData.pose=mode=>{
    const swing=mode==='turn',tilt=mode==='tilt';
    pivot.position.set(swing?side*edge:0,tilt?bottom:0,(-depth-12)*u);
    sash.position.set(-pivot.position.x,-pivot.position.y,76*u);
    pivot.rotation.set(tilt?-.19:0,swing?-side*.58:0,0);
    handle.rotation.z=tilt?Math.PI:swing?side*Math.PI/2:0;
  };
  frame.userData.turn=a=>sash.userData.turn?.(a+pivot.rotation.y);
  return frame;
}
