// MediaPipe Magic Touch segments the object under the selected point locally.
let segmenterPromise;
async function detectOpening(photo,x=.5,y=.5){
  if(!segmenterPromise){
    segmenterPromise=import('./assets/vision/vision.js').then(async({InteractiveSegmenter,FilesetResolver})=>{
      const files=await FilesetResolver.forVisionTasks('./assets/vision');
      return InteractiveSegmenter.createFromOptions(files,{
        baseOptions:{modelAssetPath:'assets/vision/magic.tflite'},
        outputCategoryMask:true,outputConfidenceMasks:false
      });
    }).catch(error=>{segmenterPromise=null;throw error});
  }
  const segmenter=await segmenterPromise;
  const canvas=document.createElement('canvas');
  const scale=Math.min(1,768/Math.max(photo.naturalWidth,photo.naturalHeight));
  canvas.width=Math.round(photo.naturalWidth*scale);
  canvas.height=Math.round(photo.naturalHeight*scale);
  canvas.getContext('2d').drawImage(photo,0,0,canvas.width,canvas.height);
  // If a reflection cuts through the mask, try a nearby point. The fitted
  // window must still contain the original tap.
  for(const [dx,dy] of [[0,0],[.08,.06],[-.08,-.06]]){
    const u=x+dx,v=y+dy;
    if(u<0||u>1||v<0||v>1)continue;
    const result=segmenter.segment(canvas,{keypoint:{x:u,y:v}});
    try{
      const mask=result.categoryMask;
      const points=fitOpening(mask.getAsUint8Array(),mask.width,mask.height,u,v,canvas);
      if(points&&points.every(([a,b],i)=>{
        const [c,d]=points[(i+1)%4];
        return (c-a)*(y-b)>=(d-b)*(x-a);
      }))return points;
    }finally{result.close()}
  }
  return null;
}

// Convexity alone still allows a near-triangle. Check angles and opposite
// edge lengths in photo pixels, independent of the screen aspect ratio.
function stableOpening(points,w,h,automatic=false){
  const edges=points.map(([x,y],i)=>{
    const [u,v]=points[(i+1)%4];
    return [(u-x)*w,(v-y)*h];
  });
  const lengths=edges.map(([dx,dy])=>Math.hypot(dx,dy));
  return edges.every(([dx,dy],i)=>{
    const j=(i+1)%4,[ex,ey]=edges[j];
    const cross=dx*ey-dy*ex;
    if(automatic && (i%2 ? Math.abs(dx)>.48*Math.abs(dy) : Math.abs(dy)>.62*Math.abs(dx)))return false;
    return cross>.001*w*h && cross>(automatic ? .65 : .42)*lengths[i]*lengths[j]
      && lengths[i]>(automatic ? .52 : .32)*lengths[(i+2)%4];
  });
}

function fitOpening(mask,w,h,x,y,canvas){
  const seed=Math.min(h-1,Math.floor(y*h))*w+Math.min(w-1,Math.floor(x*w));
  const category=mask[seed];
  const visited=new Uint8Array(mask.length),queue=new Int32Array(mask.length);
  const left=new Int32Array(h).fill(w),right=new Int32Array(h).fill(-1);
  const top=new Int32Array(w).fill(h),bottom=new Int32Array(w).fill(-1);
  let count=0;
  function visit(i){
    if(visited[i]||mask[i]!==category)return;
    visited[i]=1;queue[count++]=i;
  }
  visit(seed);
  for(let n=0;n<count;n++){
    const i=queue[n],u=i%w,v=Math.floor(i/w);
    left[v]=Math.min(left[v],u);right[v]=Math.max(right[v],u);
    top[u]=Math.min(top[u],v);bottom[u]=Math.max(bottom[u],v);
    if(u)visit(i-1);
    if(u<w-1)visit(i+1);
    if(v)visit(i-w);
    if(v<h-1)visit(i+w);
  }
  if(count<.012*w*h||count>.88*w*h)return null;

  // Fit each outer edge independently. Ignore broken corners and reflections
  // by taking the median slope across multiple pairs before intersecting lines.
  function edge(values,start,end,size){
    const samples=[];
    for(let i=0;i<41;i++){
      const index=Math.round(start+(end-start)*(.13+.74*i/40));
      if(values[index]>=0&&values[index]<size)samples.push([index,values[index]]);
    }
    const slopes=[];
    for(const [a,b] of samples)for(const [c,d] of samples){
      if(c-a>(end-start)*.25)slopes.push((d-b)/(c-a));
    }
    const median=list=>list.sort((a,b)=>a-b)[Math.floor(list.length/2)];
    const slope=median(slopes);
    return [slope,median(samples.map(([i,v])=>v-i*slope))];
  }
  const xmin=Math.min(...left),xmax=Math.max(...right),ymin=Math.min(...top),ymax=Math.max(...bottom);
  // Snap the approximate mask to continuous photographic edges. A profile
  // has a persistent contrast direction, unlike repeated brick joints.
  const pixels=canvas.getContext('2d').getImageData(0,0,w,h).data;
  const gray=new Uint8Array(w*h);
  for(let i=0;i<gray.length;i++)gray[i]=.299*pixels[4*i]+.587*pixels[4*i+1]+.114*pixels[4*i+2];
  function refine(line,start,end,vertical,side){
    const span=end-start,mid=(start+end)/2;
    const depth=vertical?xmax-xmin:ymax-ymin;
    const base=mid*line[0]+line[1];
    const radius=Math.max(4,Math.round(depth*.115));
    const offset=Math.max(1,Math.round(depth*.009));
    const stride=vertical?1:w;
    const limit=vertical?w:h;
    let best=0,fit=line;
    for(let drift=-radius;drift<=radius;drift+=2){
      const center=base+drift;
      for(let shift=-radius;shift<=radius;shift+=2){
        const slope=line[0]+shift*2/span;
        const intercept=center-slope*mid;
        let positive=0,negative=0;
        for(let j=0;j<52;j++){
          const along=Math.round(start+span*(.12+.76*j/51));
          const across=Math.round(slope*along+intercept);
          if(across<offset||across>=limit-offset)continue;
          const index=vertical?along*w+across:across*w+along;
          const diff=gray[index+stride*offset]-gray[index-stride*offset];
          positive+=Math.max(0,Math.min(65,diff));
          negative+=Math.max(0,Math.min(65,-diff));
        }
        // A sill or roof line often continues beyond the frame.
        let extension=0;
        for(const fraction of [-.08,-.05,-.03,1.03,1.05,1.08]){
          const along=Math.round(start+span*fraction);
          const across=Math.round(slope*along+intercept);
          if(along<0||along>=(vertical?h:w)||across<offset||across>=limit-offset)continue;
          const index=vertical?along*w+across:across*w+along;
          const diff=gray[index+stride*offset]-gray[index-stride*offset];
          if((positive>negative?diff:-diff)>20)extension++;
        }
        const weight=side<0
          ? 1-.20*Math.abs(drift)/radius+.24*side*drift/radius
          : 1-.33*Math.abs(drift)/radius+.10*side*drift/radius-.09*extension;
        const score=Math.max(positive,negative)*weight;
        if(score>best){best=score;fit=[slope,intercept];}
      }
    }
    return best>650?fit:line;
  }
  const l=refine(edge(left,ymin,ymax,w),ymin,ymax,true,-1);
  const r=refine(edge(right,ymin,ymax,w),ymin,ymax,true,1);
  const t=refine(edge(top,xmin,xmax,h),xmin,xmax,false,-1);
  let b=refine(edge(bottom,xmin,xmax,h),xmin,xmax,false,1);
  // Stop where both jambs end, even if the ledge below is a stronger edge.
  function jambEnd([slope,offset]){
    let end=0;
    for(let y=Math.round(ymin+.78*(ymax-ymin));y<=ymax;y++){
      const x=Math.round(y*slope+offset);
      const gap=Math.max(2,Math.round((xmax-xmin)*.012));
      if(x>=gap&&x<w-gap&&Math.abs(gray[y*w+x-gap]-gray[y*w+x+gap])>27)end=y;
    }
    return end;
  }
  const ends=[jambEnd(l),jambEnd(r)];
  if(ends.every(y=>y>0)&&Math.abs(ends[0]-ends[1])<.15*(ymax-ymin)){
    const gap=(xmin+xmax)*.5*b[0]+b[1]-(ends[0]+ends[1])*.5;
    if(gap>.025*(ymax-ymin)&&gap<.13*(ymax-ymin))b=[b[0],b[1]-gap];
  }
  function cross([a,b],[c,d]){
    const u=(a*d+b)/(1-a*c);
    return [u/w,(u*c+d)/h];
  }
  const points=[cross(l,t),cross(r,t),cross(r,b),cross(l,b)];
  if(!points.flat().every(v=>v>=-.015&&v<=1.015))return null;
  const clipped=points.map(pair=>pair.map(v=>Math.max(0,Math.min(1,v))));
  if(!stableOpening(clipped,w,h,true))return null;
  let area=0;
  for(let i=0;i<4;i++){
    const [u,v]=points[i],[a,b]=points[(i+1)%4],[c,d]=points[(i+2)%4];
    if((a-u)*(d-v)-(b-v)*(c-u)<.005)return null;
    area+=(u*b-v*a)/2;
  }
  if(count/(area*w*h)<.63||count/(area*w*h)>1.3)return null;
  return clipped;
}
