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
