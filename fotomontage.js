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
  const forward=m.inverse();
  const original=patch.data.slice();
  function photoIndex(u,v){
    const x=100*u,y=100*v,z=forward.m14*x+forward.m24*y+forward.m44;
    const px=Math.floor((forward.m11*x+forward.m21*y+forward.m41)/z)-x0;
    const py=Math.floor((forward.m12*x+forward.m22*y+forward.m42)/z)-y0;
    return 4*(Math.max(0,Math.min(h-1,py))*w+Math.max(0,Math.min(w-1,px)));
  }
  // Opposing parallel edges spanning most of a pane indicate an old mullion.
  // Interpolate its reflection from the glass immediately on either side.
  function findBars(horizontal){
    const steps=160,edges=[];
    for(let i=11;i<steps-11;i++){
      const diffs=[];
      for(let j=12;j<89;j+=2){
        const index=t=>horizontal?photoIndex(j/100,t):photoIndex(t,j/100);
        const left=index((i-1)/steps),right=index((i+1)/steps);
        diffs.push((original[right]-original[left])*.299+(original[right+1]-original[left+1])*.587+(original[right+2]-original[left+2])*.114);
      }
      diffs.sort((a,b)=>a-b);
      const lo=diffs[9],hi=diffs[diffs.length-10];
      const strength=lo>14?lo:hi< -14?hi:0;
      if(!strength)continue;
      const prev=edges.at(-1);
      if(prev&&i-prev.i<=2&&Math.sign(prev.strength)===Math.sign(strength)){
        if(Math.abs(strength)>Math.abs(prev.strength))Object.assign(prev,{i,strength});
      }else edges.push({i,strength});
    }
    const bars=[];
    for(let k=1;k<edges.length;k++){
      const a=edges[k-1],b=edges[k];
      if(b.i-a.i<2||b.i-a.i>15||a.strength*b.strength>=0)continue;
      bars.push([(a.i-2)/steps,(b.i+2)/steps]);k++;
    }
    return bars;
  }
  const horizontalBars=findBars(true),verticalBars=findBars(false);
  // Sample the photographed sill and jambs for the local illumination.
  const frameLight=[];
  for(const [u,v] of [[.035,.25],[.965,.25],[.035,.75],[.965,.75],[.25,.035],[.75,.965]]){
    const sample=m.inverse().transformPoint(new DOMPoint(100*u,100*v));
    const sx=Math.max(0,Math.min(w-1,Math.round(sample.x/sample.w)-x0));
    const sy=Math.max(0,Math.min(h-1,Math.round(sample.y/sample.w)-y0));
    const i=4*(sy*w+sx);
    frameLight.push(.299*patch.data[i]+.587*patch.data[i+1]+.114*patch.data[i+2]);
  }
  frameLight.sort((a,b)=>a-b);
  const median=frameLight[3];
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const x=i+x0+.5,y=j+y0+.5,z=m.m14*x+m.m24*y+m.m44;
    const u=(m.m11*x+m.m21*y+m.m41)/(100*z),v=(m.m12*x+m.m22*y+m.m42)/(100*z);
    if(!(u>=0&&u<1&&v>=0&&v<1))continue;
    const index=4*(Math.floor(u*1024)+1024*Math.floor(v*1024));
    const a=source[index+3]/255;
    const dest=4*(i+w*j);
    // Green in the model marks glass transmission. Retain the photographed
    // scene there and use the original frame luminance for detail and shadows.
    const red=source[index],green=source[index+1],blue=source[index+2];
    const glass=Math.max(0,(green-Math.max(red,blue))/255);
    const coverage=a*(1-glass);
    if(glass>.2){
      const hb=horizontalBars.find(([lo,hi])=>v>=lo&&v<=hi);
      const vb=verticalBars.find(([lo,hi])=>u>=lo&&u<=hi);
      if(hb||vb){
        const blend=(value,range)=>range?[[range[0],(range[1]-value)/(range[1]-range[0])],[range[1],(value-range[0])/(range[1]-range[0])]]:[[value,1]];
        const reflected=[0,0,0];
        for(const [su,wu] of blend(u,vb))for(const [sv,wv] of blend(v,hb)){
          const sample=photoIndex(su,sv);
          for(let k=0;k<3;k++)reflected[k]+=wu*wv*original[sample+k];
        }
        for(let k=0;k<3;k++)patch.data[dest+k]=reflected[k];
      }
    }
    if(coverage<.01)continue;
    const light=.299*patch.data[dest]+.587*patch.data[dest+1]+.114*patch.data[dest+2];
    const exposure=Math.min(1.05,Math.max(.60,.54+median/310));
    const shade=exposure*Math.max(.67,Math.min(1.21,1+(light-median)/300));
    for(let k=0;k<3;k++){
      const channel=(source[index+k]-(k===1?255*glass:0))/Math.max(.01,1-glass);
      patch.data[dest+k]=coverage*channel*shade+(1-coverage)*patch.data[dest+k];
    }
  }
  ctx.putImageData(patch,x0,y0);
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error()),'image/jpeg',.94));
}
