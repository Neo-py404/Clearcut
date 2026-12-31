import {createRoomBook, roomCode} from './coop-model.mjs';

const address=code=>'westkai-v1-'+code;
const failure=reason=>Object.assign(new Error(reason),{reason});
export const peerAvailable=()=>typeof globalThis.RTCPeerConnection?.prototype?.createDataChannel==='function';
let loading;
function loadPeer() {
  if(loading)return loading;
  loading=new Promise((resolve,reject)=>{
    const tag=document.createElement('script');
    tag.src='./vendor/peerjs-1.5.5/peerjs.min.js';
    const timer=setTimeout(unavailable,12000);
    function unavailable(){
      clearTimeout(timer);
      tag.onload=tag.onerror=null;
      tag.remove();
      loading=null;
      reject(failure('offline'));
    }
    tag.onload=()=>{
      if(typeof window.peerjs?.Peer!=='function')return unavailable();
      clearTimeout(timer);
      resolve(window.peerjs.Peer);
    };
    tag.onerror=unavailable;
    document.head.append(tag);
  });
  return loading;
}

function decode(data,limit) {
  if(typeof data!=='string' || data.length>limit)return null;
  try{return JSON.parse(data);}catch{return null;}
}

// PeerServer exchanges connection descriptions. The host tab owns the same
// ephemeral room logic as the HTTP service, with one private seat per guest.
export function peerTransport() {
  let peer,room,code,channel,pending,closed=false,opening,request=0,reconnect;
  const guests=new Set();
  const channels=new Map();
  function accept(conn) {
    if(closed||!room || guests.size>=8 || conn.serialization!=='raw'){conn.close();return;}
    guests.add(conn);
    let count=0,start=Date.now(),identity;
    const welcome=setTimeout(discard,15000);
    function forget(){
      clearTimeout(welcome);
      guests.delete(conn);
      if(channels.get(identity)===conn)channels.delete(identity);
    }
    function discard(){forget();conn.close();}
    conn.on('close',forget);
    conn.on('error',discard);
    conn.on('data',raw=>{
      if(closed||!guests.has(conn))return;
      if(Date.now()-start>=1000){start=Date.now();count=0;}
      const msg=decode(raw,4096);
      if(++count>30 || !Number.isSafeInteger(msg?.request) || msg.body?.code!==code ||
         !['join','sync','leave'].includes(msg.route) || (identity &&
         (msg.route==='join'||msg.body.key!==identity)))return discard();
      room.submit(msg.route,msg.body,(status,data)=>{
        if(status===200&&!identity){
          clearTimeout(welcome);
          identity=msg.route==='join'?data.key:msg.body.key;
          const prior=channels.get(identity);
          channels.set(identity,conn);
          if(prior&&prior!==conn)prior.close();
        }
        try{if(conn.open)conn.send(JSON.stringify({request:msg.request,status,data}));}
        catch{discard();}
        if(msg.route==='leave')forget();
      });
    });
  }

  async function connect(host) {
    if(!peerAvailable())throw failure('unsupported');
    const Peer=await loadPeer();
    if(closed)throw failure('closed');
    if(!peer || peer.destroyed){
      const id=host?address(code):address('guest-'+crypto.getRandomValues(new Uint32Array(4)).join('-'));
      peer=new Peer(id,{host:'0.peerjs.com',port:443,secure:true,debug:0,
        config:{iceServers:[{urls:'stun:stun.l.google.com:19302'}]}});
      peer.on('connection',accept);
      peer.on('call',call=>call.close());
      const current=peer;
      peer.on('error',e=>{
        if(current===peer)opening?.(failure(e.type==='peer-unavailable'?'missing':'offline'));
      });
      peer.on('disconnected',()=>{
        if(closed||current!==peer)return;
        clearTimeout(reconnect);
        reconnect=setTimeout(()=>{
          if(!closed && current===peer && !peer.destroyed && peer.disconnected)peer.reconnect();
        },1800);
      });
    }
    await new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>finish(failure('offline')),13000);
      let conn;
      function finish(error){
        if(opening!==finish)return;
        clearTimeout(timer);
        opening=null;
        if(error){
          if(conn&&channel===conn){channel=null;conn.close();}
          reject(error);
        }else resolve();
      }
      opening=finish;
      function ready(){
        if(opening!==finish)return;
        if(host){finish();return;}
        try{conn=channel=peer.connect(address(code),{serialization:'raw',reliable:true});}
        catch{return finish(failure('offline'));}
        if(!conn)return finish(failure('offline'));
        conn.on('open',()=>{if(conn===channel)finish();});
        conn.on('data',raw=>{
          if(conn!==channel)return;
          const msg=decode(raw,8192);
          if(msg?.status===410&&msg.data==='closed')return close();
          if(pending && msg?.request===pending.request)pending.finish(msg.status,msg.data);
        });
        const lost=()=>{
          if(conn!==channel)return;
          channel=null;
          finish(failure('offline'));
          pending?.finish(0,'offline');
        };
        conn.on('close',lost);
        conn.on('error',()=>{lost();conn.close();});
      }
      if(peer.open)ready();else peer.once('open',ready);
    });
  }

  async function send(route,body) {
    if(closed)throw failure('closed');
    if(pending||opening){
      if(route!=='leave')throw failure('offline');
      pending?.finish(0,'closed');
      opening?.(failure('closed'));
    }
    if(route==='create'){
      room=createRoomBook({limit:1,boundHost:true});
      let result;
      room.submit(route,body,(status,data)=>{if(status!==200)throw failure(data);result=data;});
      code=result.code;
      await connect(true);
      return result;
    }
    if(room){
      let result;
      room.submit(route,body,(status,data)=>{if(status!==200)throw failure(data);result=data;});
      return result;
    }
    if(!roomCode.test(body.code))throw failure('code');
    code=body.code;
    if(!channel?.open)await connect(false);
    if(closed)throw failure('closed');
    if(!channel?.open)throw failure('offline');
    return new Promise((resolve,reject)=>{
      const conn=channel;
      const call=pending={request:++request,finish(status,data){
        if(pending!==call)return;
        clearTimeout(timer);
        pending=null;
        if(status===200)resolve(data);
        else reject(failure(typeof data==='string'?data:'packet'));
      }};
      function interrupted(){
        call.finish(0,'offline');
        if(channel===conn)channel=null;
        conn.close();
      }
      const timer=setTimeout(interrupted,4500);
      try{conn.send(JSON.stringify({request,route,body}));}
      catch{interrupted();}
    });
  }
  function close(){
    if(closed)return;
    closed=true;
    clearTimeout(reconnect);
    pending?.finish(0,'closed');
    opening?.(failure('closed'));
    for(const conn of guests){
      try{if(conn.open)conn.send('{"status":410,"data":"closed"}');}
      catch{} // A peer that already disconnected needs no notice.
    }
    // Give an explicit close notification time to leave a live data
    // channel before PeerJS tears down its underlying connection.
    if(guests.size)setTimeout(()=>peer?.destroy(),120);
    else peer?.destroy();
    guests.clear();
    channels.clear();
  }
  return {send,close};
}
