// Look for long boundaries on both sides of a candidate opening.
// The tap narrows the search when the facade contains several windows.
function openingInPhoto(image,aspect,focus){
  const scale=180/Math.max(image.naturalWidth,image.naturalHeight);
  const c=document.createElement('canvas');
  c.width=Math.max(1,Math.round(image.naturalWidth*scale));
  c.height=Math.max(1,Math.round(image.naturalHeight*scale));
  const ctx=c.getContext('2d'),w=c.width,h=c.height;
  ctx.drawImage(image,0,0,w,h);
  const pixels=ctx.getImageData(0,0,w,h).data;
  const lum=new Float32Array(w*h);
  for(let i=0;i<lum.length;i++)lum[i]=pixels[i*4]*.299+pixels[i*4+1]*.587+pixels[i*4+2]*.114;
  const vertical=new Float32Array((h+1)*w),horizontal=new Float32Array((w+1)*h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=y*w+x;
    const dx=Math.abs(lum[i+(x<w-1?1:0)]-lum[i-(x?1:0)]);
    const dy=Math.abs(lum[i+(y<h-1?w:0)]-lum[i-(y?w:0)]);
    vertical[i+w]=vertical[i]+Math.min(85,Math.max(0,dx-.35*dy));
    horizontal[y*(w+1)+x+1]=horizontal[y*(w+1)+x]+Math.min(85,Math.max(0,dy-.35*dx));
  }
  let best=0,box;
  for(let x=1;x<w-8;x+=2)for(let y=1;y<h-8;y+=2){
    for(let b=Math.max(10,Math.round(w*.12));x+b<w;b+=3){
      if(focus&&(x>focus[0]*w||x+b<focus[0]*w))continue;
      for(let d=Math.max(10,Math.round(h*.13),Math.round(b/aspect*.65));y+d<h&&d<=b/aspect*1.6;d+=3){
        if(focus&&(y>focus[1]*h||y+d<focus[1]*h))continue;
        const sides=[x,x+b].map(k=>(vertical[(y+d)*w+k]-vertical[y*w+k])/d);
        for(const k of [y,y+d])sides.push((horizontal[k*(w+1)+x+b]-horizontal[k*(w+1)+x])/b);
        const area=b*d/(w*h);
        const score=(Math.min(...sides)*.55+sides.reduce((a,b)=>a+b)/4*.45)*Math.pow(area,.19)/(1+.4*Math.abs(Math.log(b/d/aspect)));
        if(score>best){best=score;box=[x/w,y/h,(x+b)/w,(y+d)/h];}
      }
    }
  }
  if(best<9||!box){
    const rw=Math.min(.52,.62*h*aspect/w),rh=rw*w/aspect/h;
    const x=Math.max(0,Math.min(1-rw,(focus?.[0]??.5)-rw/2));
    const y=Math.max(0,Math.min(1-rh,(focus?.[1]??.5)-rh/2));
    box=[x,y,x+rw,y+rh];
  }
  const [x,y,a,b]=box;
  return {points:[[x,y],[a,y],[a,b],[x,b]],detected:best>=9};
}

// Map each photo pixel back into the chosen model with the inverse homography.
// This uses the same four corners as the interactive preview.
async function makeFacadePhoto(photo,node,points){
  const frame=node.cloneNode(true);
  frame.setAttribute('width','1024');frame.setAttribute('height','1024');
  const model=new Image();
  model.src=await embeddedSvg(frame);
  await model.decode();
  const tile=document.createElement('canvas');tile.width=tile.height=1024;
  const tc=tile.getContext('2d');
  tc.drawImage(model,0,0);
  const source=tc.getImageData(0,0,1024,1024).data;
  const canvas=document.createElement('canvas'),s=Math.min(1,2400/Math.max(photo.naturalWidth,photo.naturalHeight));
  canvas.width=Math.max(1,Math.round(photo.naturalWidth*s));canvas.height=Math.max(1,Math.round(photo.naturalHeight*s));
  const ctx=canvas.getContext('2d');
  ctx.drawImage(photo,0,0,canvas.width,canvas.height);
  const target=points.map(([x,y])=>[x*canvas.width,y*canvas.height]);
  const m=new DOMMatrix(facadeProjection(target.map(([x,y])=>[x/100,y/100]))).inverse();
  const x0=Math.max(0,Math.floor(Math.min(...target.map(p=>p[0])))),y0=Math.max(0,Math.floor(Math.min(...target.map(p=>p[1]))));
  const w=Math.min(canvas.width,Math.ceil(Math.max(...target.map(p=>p[0]))))-x0;
  const h=Math.min(canvas.height,Math.ceil(Math.max(...target.map(p=>p[1]))))-y0;
  const patch=ctx.getImageData(x0,y0,Math.max(1,w),Math.max(1,h));
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const x=i+x0+.5,y=j+y0+.5,z=m.m14*x+m.m24*y+m.m44;
    const u=(m.m11*x+m.m21*y+m.m41)/(100*z),v=(m.m12*x+m.m22*y+m.m42)/(100*z);
    if(!(u>=0&&u<1&&v>=0&&v<1))continue;
    const index=4*(Math.floor(u*1024)+1024*Math.floor(v*1024));
    const a=source[index+3]/255;
    const dest=4*(i+w*j);
    for(let k=0;k<3;k++)patch.data[dest+k]=a*source[index+k]+(1-a)*patch.data[dest+k];
  }
  ctx.putImageData(patch,x0,y0);
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error()),'image/jpeg',.94));
}
