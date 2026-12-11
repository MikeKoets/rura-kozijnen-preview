// The private GitHub origin handles authentication and billing. No credentials
// or customer photos are stored by the public Pages site.
function facadeConnection(){
  const origin='https://supreme-giggle-6vgpxrqrv755f5j7x-8786.app.github.dev';
  const address=origin+'/gevel-verbinding.html?v=82';
  const frame=document.createElement('iframe');
  frame.title='Privéverbinding met GitHub';
  frame.hidden=true;
  frame.referrerPolicy='no-referrer';
  let ready=false, popup=null, waiting, notify;
  addEventListener('message',event=>{
    if(event.origin!==origin || event.data!=='rura-ready')return;
    if(event.source===frame.contentWindow){ready=true;notify?.();}
    if(popup && event.source===popup)waiting?.(popup);
  });
  frame.src=address;
  document.body.append(frame);
  function close(){
    waiting=null;
    if(popup&&!popup.closed)popup.close();
    popup=null;
  }
  function connect(signal){
    if(ready)return Promise.resolve(frame.contentWindow);
    // Safari can block third-party login cookies. Open directly on the click.
    popup=window.open(address,'_blank','popup,width=480,height=580');
    if(!popup)return Promise.resolve(null);
    return new Promise(resolve=>{
      const timer=setInterval(()=>{if(!popup || popup.closed)finish(null);},500);
      const timeout=setTimeout(()=>finish(null),90000);
      function finish(peer){
        clearInterval(timer);
        clearTimeout(timeout);
        waiting=null;
        resolve(peer);
      }
      waiting=finish;
      signal.addEventListener('abort',()=>finish(null),{once:true});
    });
  }
  async function edit(peerPromise,payload,signal){
    const peer=await peerPromise;
    if(!peer||signal.aborted)throw Error();
    return new Promise((resolve,reject)=>{
      const {port1,port2}=new MessageChannel();
      const timer=setTimeout(()=>{if(peer===frame.contentWindow)ready=false;},185000);
      const cleanup=()=>{clearTimeout(timer);port1.close();};
      signal.addEventListener('abort',()=>{cleanup();reject(Error());},{once:true});
      port1.onmessage=({data})=>{
        cleanup();
        resolve(data.bytes ? new Response(data.bytes,{headers:{'Content-Type':'image/jpeg'}}) :
          Response.json({error:data.error || 'De bewerking is mislukt.'},{status:502}));
      };
      peer.postMessage({type:'rura-edit',payload},origin,[port2]);
    });
  }
  return {connect,edit,close,onReady(fn){notify=fn;if(ready)fn();},preview:origin+'/product.html'};
}

// An invitation stays in this tab. The URL fragment is never sent to Pages.
function facadeInvitation(){
  const match=/^#gevel=([A-Za-z0-9_-]{43})$/.exec(location.hash);
  let token=match?.[1];
  try{
    if(token)sessionStorage.setItem('rura:gevel:84',token);
    else token=sessionStorage.getItem('rura:gevel:84');
  }catch{}
  if(match)history.replaceState(null,'',location.pathname+location.search+'#gevel');
  if(!token || !/^[A-Za-z0-9_-]{43}$/.test(token))return null;
  const url='https://supreme-giggle-6vgpxrqrv755f5j7x-8787.app.github.dev/edit';
  async function send(fields,signal){
    return fetch(url,{
      method:'POST',credentials:'omit',cache:'no-store',redirect:'error',
      referrerPolicy:'no-referrer',signal,headers:{Accept:'application/json, image/jpeg'},
      body:JSON.stringify({token,...fields})
    });
  }
  async function edit(data,signal){
    if(Date.now()>=1797112444000)return Response.json({error:'Deze testlink is verlopen.'},{status:410});
    let response=await send({action:'edit',payload:data},signal);
    if(response.status!==202)return response;
    const {job}=await response.json();
    // Only poll for this result. Never repeat a paid edit after a network error.
    while(!signal.aborted){
      await new Promise(resolve=>setTimeout(resolve,2000));
      response=await send({action:'result',job},signal);
      if(response.status!==202)return response;
    }
    throw Error();
  }
  return {invited:true,edit};
}
