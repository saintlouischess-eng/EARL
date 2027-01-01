'use strict';
(async function(){
 const config={"root":"../library/211f780b3184823e/","dated":"snapshot-211f780b3184823e.html","meta":"edition.5db8621052c4bdf1.earl","integrity":"sha256-XbhiEFLEvfFnKRlvUigm8IHJ2g8JvjRWAIjIFFgYvVc="};
 const assets=new URL(config.root,document.baseURI);
 window.EARL_DATED_PAGE=new URL(config.dated,document.baseURI).href;
 async function loadBlob(url,signature,matrix=false){
  return archiveRead(url,signature,async data=>matrix?new Uint32Array(await data.arrayBuffer()):data.json());
 }
 const startup=await loadBlob(config.meta,config.integrity);
 const index=startup.packets;delete startup.packets;
 for(const key of Object.keys(startup))window[key]=startup[key];
 window.earlPacket=(key,src)=>{
  const digest=index[src];
  if(!/^(?:blitz|bullet|card-art|small)[a-z0-9\-/]*$/.test(src)||!digest)throw Error('Invalid data reference');
  const id=digest.slice(7).replaceAll('+','-').replaceAll('/','_').replaceAll('=','');
  const relative=src.includes('/')?'../shared/'+id.slice(0,2).toLowerCase()+'/'+id+'.earl':'data/'+src+'.earl';
  return loadBlob(new URL(relative,assets),digest,key.endsWith('-ci'))
 };
// Shared reader for the site and the release verification. Keep moves packed
// until needed, so a large export never builds all game strings in memory.
function compactArchive(meta, readBytes, order) {
  'use strict';
  const sq=Array.from({length:64},(_,i)=>'abcdefgh'[i%8]+(1+(i>>3)));
const ix=u=>u.charCodeAt(0)-97+(u.charCodeAt(1)-49)*8;
const take=' PNBRQK', units=' PNBRQK'.split('');
const base=new Array(65536);
function moveText(code){
 if(base[code])return base[code];
 const from=sq[code&63],to=sq[code>>6&63],capture=(code>>15)&1,p=take[code>>12&7];
 const prefix=p==='P'? (capture?from[0]:''):p;
 return base[code]=[prefix+(capture?'x':'')+to,from+to];
}
class Reader{
 constructor(a){this.a=a;this.p=0}
 u(){let x=0,k=1;for(let j=0;j<8;j++){const v=this.a[this.p++];if(v===undefined)throw Error('short input');x+=(v&127)*k;if(v<128)return x;k*=128}throw Error('bad varint')}
 i(){const x=this.u();return x%2?-(x+1)/2:x/2}
 str(){const n=this.u();if(n>32)throw Error('invalid move');let text='';for(let j=0;j<n;j++)text+=String.fromCharCode(this.a[this.p++]);return text}
 end(){if(this.p!==this.a.length)throw Error('unread bytes')}
}
function telemetryDecode(buf,increment,initial){
 const r=new Reader(buf),lengths=Array.from({length:7},()=>r.u());
 const parts=lengths.map(n=>{const start=r.p;r.p+=n;return new Reader(buf.subarray(start,r.p))});r.end();
 const [h,s,d,ns,lo,t,c]=parts, rows=[],count=h.u();if(count>50000)throw Error('telemetry rows');
 for(let i=0;i<count;i++){
  const n=h.u()-1;
  if(n<0){rows.push(null);continue}
  let ev=[],dep=[],nodes=[],tm=[],ct=[];
  for(let j=0;j<n;j++){
   const q=s.u()-2,prev=j>1&&typeof ev[j-2]==='number'?ev[j-2]:0;
   ev.push(q===-2?null:q===-1?'M'+s.i():prev+(q%2?-(q+1)/2:q/2));
   const v=d.i();dep.push(v===0?null:v-1);
   const hi=ns.u();nodes.push(hi?((hi-1)*65536+lo.a[lo.p++]+lo.a[lo.p++]*256):null);
   tm.push(t.i());ct.push((j>1?ct[j-2]:initial)+increment-tm[j]+c.i());
  }
  rows.push([ev,dep,nodes,tm,ct]);
 }
 for(const x of parts)x.end();return rows;
}

  const memo=new Map();
  function load(id,decode) {
    if(!/^[A-Za-z0-9_-]{43}$/.test(id))throw Error('Missing archive reference');
    if(memo.has(id)){
      const value=memo.get(id);memo.delete(id);memo.set(id,value);return value;
    }
    const task=readBytes(id).then(decode).catch(e=>{
      if(memo.get(id)===task)memo.delete(id);
      throw e;
    });
    memo.set(id,task);
    if(memo.size>24)memo.delete(memo.keys().next().value);
    return task;
  }
  function movePacket(data) {
    const r=new Reader(data),count=r.u(),offsets=new Map();
    let n=0,g=0;
    if(count>50000)throw Error('Invalid move index');
    for(let i=0;i<count;i++){
      g+=r.u();const length=r.u();
      offsets.set(g,[n,length]);n+=length;
    }
    const pos=[];
    for(let x=-1,d=r.u();d;d=r.u())pos.push(x+=d);
    const offset=r.p;
    r.p+=3*n;
    if(r.p>data.length)throw Error('Truncated move record');
    const flags=new Uint8Array(n),special=new Map();
    for(const i of pos){
      const t=r.u();
      if(t<1||t>4||i>=n)throw Error('Unexpected move');
      flags[i]=t;
      if(t>=3)special.set(i,[r.str(),t===4?r.str():null]);
    }
    r.end();
    return (j,expected)=>{
      const rec=offsets.get(j);
      if(!rec||rec[1]!==expected)throw Error('Missing scoresheet');
      const start=rec[0],san=[],uci=[];
      for(let x=start;x<start+expected;x++){
        const i=offset+x,t=flags[x];
        const code=data[i]+(data[i+n]<<6)+(data[i+2*n]<<12);
        let [s,u]=moveText(code);
        if(t===1)s+='+';
        else if(t===2)s+='#';
        else if(t>=3){const e=special.get(x);s=e[0];if(e[1])u=e[1]}
        san.push(s);uci.push(u);
      }
      return [san.join(' '),uci.join(' ')];
    };
  }
  function find(k,games,j) {
    const d=meta.EDITION[k],g=games[j],c=meta.compact[k];
    if(!g||g[9]===2)throw Error('Score only');
    const a=parseInt(d.items[g[0]].id.slice(0,4),16)%32,b=parseInt(d.items[g[1]].id.slice(0,4),16)%32;
    const block=c.blocks[Math.floor(j/d.block)];
    return c.groups[block.epoch][32*Math.min(a,b)+Math.max(a,b)];
  }
  async function select(k,games,indices,active=()=>true,progress=()=>{}) {
    const todo=[...new Set(indices.map(j=>find(k,games,j)))],groups=new Map();
    await order(todo);
    let at=0;
    async function next(){
      while(at<todo.length){
        if(!active())throw Error('Export cancelled');
        const id=todo[at++];
        groups.set(id,await load(id,movePacket));progress(groups.size,todo.length);
      }
    }
    await Promise.all(Array.from({length:Math.min(4,todo.length)},next));
    return j=>groups.get(find(k,games,j))(j,games[j][7]);
  }
  function clock(k,b) {
    const t=meta.EDITION[k].time;
    return load(meta.compact[k].blocks[b].clocks,buf=>telemetryDecode(buf,t.increment*1000,t.seconds*1000));
  }
  function join(k,j,games,moveAt,block) {
    const g=games[j];
    if(g[9]===2)return null;
    const data=block[j%meta.EDITION[k].block];
    if(!data||data.length!==5)throw Error('Incomplete analysis');
    return [...moveAt(j),...data];
  }
  async function frame(k,games,j) {
    if(games[j][9]===2)return null;
    const [get,stats]=await Promise.all([select(k,games,[j]),clock(k,Math.floor(j/meta.EDITION[k].block))]);
    return join(k,j,games,get,stats);
  }
  return {frame,select,clock,join};
}

// Install the compact transport without transmitting traffic to a third party.
const releases={"url":"https://github.com/saintlouischess-eng/EARL/releases/tag/earl-2027-01-01-0220-ct","tag":"earl-2027-01-01-0220-ct","prefix":"https://github.com/saintlouischess-eng/EARL/releases/download/earl-2027-01-01-0220-ct/","sha256":{"EARL-blitz-evidence.zip":"81205a9fc9497b34ead1d2255dd6225f2d43f18545995465d6d03f05e7170969","EARL-blitz-retained.pgn.gz":"fb379fee759335c34f460f889fdc36adc4b03838ac8450244bf41a12d7ecd4e2","EARL-blitz.csv":"e26f865455ac8f1d6cd15ce3f6ca174af41cbc3e9b27a92180977478c78ea09f","EARL-blitz.json":"caca098e5a5d7c68d9dc7a268d783b872a7f1caf8fbdaed8b892cc89776775a1","EARL-blitz.pgn.gz":"f1944fa259e45d2837a78149318042fabbd2ca514782c463ac1b3faa9962e307","EARL-bullet-evidence.zip":"e967bf30d0a2af05ab6a39b851e5b6ac24e70a05f46738c438028ec134a857fd","EARL-bullet.csv":"4484d7a9c86752abf83cc97fb43c21e0574bf4e74f91989fd8fd628268b340d1","EARL-bullet.json":"83a6cbf59610d213ac3a2192598a2727fe95c8d0aa7351de6eea7adfa6e827e3","EARL-bullet.pgn.gz":"ca90ebce97e8d0fb3ed8375e3686fb85c4ce62c680cbf6b407100c25986c9c36","EARL-calculators.zip":"2636eba433c30a43110d52ecf7574b6b71775bd513ddb2115d361426fe95b297","EARL-forward-check.zip":"251d2e0e8091099b33ea54cf04285e5ca77c45c12d61f34adfb8db6161f44360","checksums.txt":"211f780b3184823e37b038e6042c0013e9d8f5038cf7f60dd85cbbf9c038edea"}};
// Used by the bootloader and game reader. Never accept a replacement without
// its content digest. Retry short service outages without losing export state.
async function archiveRead(url,integrity,decode,container=false){
  for(let attempt=0;attempt<4;attempt++){
    let response;
    try{
      response=await fetch(url,{integrity,credentials:'omit',referrerPolicy:'no-referrer',
        cache:attempt?'reload':'default'});
      if(!response.ok)throw Error('EARL archive HTTP '+response.status);
      return await decode(container?response:new Response(response.body.pipeThrough(new DecompressionStream('gzip'))));
    }catch(error){
      const status=response?.status;
      if(attempt===3||status&&status<500&&![408,429].includes(status))throw error;
      const retry=response?.headers.get('Retry-After');
      const seconds=retry==null?0:(/^\d+$/.test(retry)?Number(retry):Math.max(0,(Date.parse(retry)-Date.now())/1000))||0;
      if(seconds>60)throw error;
      const delay=Math.max(seconds*1000, (status===429?2500:650)*(2**attempt))+Math.random()*320;
      await new Promise(resolve=>setTimeout(resolve,delay));
    }
  }
}
// Map the signed inventory to immutable 512 KiB containers. Cache raw
// containers briefly, inflate only the requested game data and verify both
// the full response and each extracted member.
function packTransport(readDirectory,readContainer) {
 const cache=new Map();
 let ready;
 const b64id=bytes=>btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
 function directory(){
  if(!ready)ready=readDirectory().then(data=>{
    if(data.format!=='EAR1'||data.limit!==524288)throw Error('Incompatible archive manifest');
    const map=new Map();
    for(const [pid,members] of data.containers){
      if(!/^[A-Za-z0-9_-]{43}$/.test(pid)||!members.length)throw Error('Invalid archive ID');
      for(const h of members){
        if(map.has(h)||!/^[A-Za-z0-9_-]{43}$/.test(h))throw Error('Invalid record ID');
        map.set(h,pid);
      }
    }
    if(data.count!==map.size)throw Error('Incomplete archive directory');
    return map;
  }).catch(e=>{ready=null;throw e});
  return ready;
 }
 function parse(buf){
  if(buf.byteLength<48||buf.byteLength>524288)throw Error('Bad archive size');
  const view=new DataView(buf),bytes=new Uint8Array(buf);
  if(view.getUint32(0,false)!==0x45415231)throw Error('Invalid archive');
  const n=view.getUint32(4,true),start=8+40*n,parts=new Map();
  if(n<1||start>=buf.byteLength)throw Error('Bad archive table');
  let end=0;
  for(let i=0;i<n;i++){
    const p=8+i*40,h=b64id(bytes.subarray(p,p+32)),offset=view.getUint32(p+32,true),length=view.getUint32(p+36,true);
    if(offset!==end||!length||start+offset+length>buf.byteLength||parts.has(h))throw Error('Invalid archive record');
    parts.set(h,bytes.subarray(start+offset,start+offset+length));end+=length;
  }
  if(end+start!==buf.byteLength)throw Error('Invalid archive length');
  return parts;
 }
 function load(pid){
  if(!pid)throw Error('Record not indexed');
  if(cache.has(pid)){const task=cache.get(pid);cache.delete(pid);cache.set(pid,task);return task}
  const sig='sha256-'+pid.replaceAll('-','+').replaceAll('_','/')+'=';
  const task=readContainer(pid,sig).then(parse).catch(e=>{if(cache.get(pid)===task)cache.delete(pid);throw e});
  cache.set(pid,task);
  if(cache.size>24)cache.delete(cache.keys().next().value);
  return task;
 }
 async function part(id) {
  const pid=(await directory()).get(id);
  const record=(await load(pid)).get(id);
  if(!record||b64id(new Uint8Array(await crypto.subtle.digest('SHA-256',record)))!==id){
    cache.delete(pid);throw Error('Record integrity check failed');
  }
  const stream=new Blob([record]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
 }
 async function order(list){
  if(list.length<2)return;
  const map=await directory();
  list.sort((a,b)=>map.get(a)<map.get(b)?-1:map.get(a)>map.get(b)?1:0);
 }
 return {part,order};
}

const packedFiles=packTransport(()=>loadBlob('pack-index.7a322275518ec2d4.earl','sha256-ejIidVGOwtQ2Diak8hkujxLCAv+vyMmp+TVb8F88sXw='),(id,sig)=>{
  const url=new URL('/library/packed/'+id.slice(0,2).toLowerCase()+'/'+id+'.earl','https://earl-replays.earl-replay-deployment.workers.dev');
  return archiveRead(url,sig,res=>res.arrayBuffer(),true);
});
const packed=compactArchive(startup,packedFiles.part,packedFiles.order);
function fixLinks(){
 for(const a of document.querySelectorAll('a[download][href^="downloads/"]')){
  const name=a.getAttribute('href').slice(10);
  if(!Object.hasOwn(releases.sha256,name))continue;
  a.href=releases.prefix+name;
  a.setAttribute('referrerpolicy','no-referrer');
  a.setAttribute('rel','noopener noreferrer');
 }
}
const links=new MutationObserver(fixLinks);
links.observe(document.body,{subtree:true,childList:true});

 // No remote script is loaded. Game resources are integrity-checked binary data.
 window.GLYPH={"Trophy":"<path d=\"M10 14.66v1.626a2 2 0 0 1-.976 1.696A5 5 0 0 0 7 21.978\"/><path d=\"M14 14.66v1.626a2 2 0 0 0 .976 1.696A5 5 0 0 1 17 21.978\"/><path d=\"M18 9h1.5a1 1 0 0 0 0-5H18\"/><path d=\"M4 22h16\"/><path d=\"M6 9a6 6 0 0 0 12 0V3a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1z\"/><path d=\"M6 9H4.5a1 1 0 0 1 0-5H6\"/>","Swords":"<polyline points=\"14.5 17.5 3 6 3 3 6 3 17.5 14.5\"/><line x1=\"13\" x2=\"19\" y1=\"19\" y2=\"13\"/><line x1=\"16\" x2=\"20\" y1=\"16\" y2=\"20\"/><line x1=\"19\" x2=\"21\" y1=\"21\" y2=\"19\"/><polyline points=\"14.5 6.5 18 3 21 3 21 6 17.5 9.5\"/><line x1=\"5\" x2=\"9\" y1=\"14\" y2=\"18\"/><line x1=\"7\" x2=\"4\" y1=\"17\" y2=\"20\"/><line x1=\"3\" x2=\"5\" y1=\"19\" y2=\"21\"/>","Gauge":"<path d=\"m12 14 4-4\"/><path d=\"M3.34 19a10 10 0 1 1 17.32 0\"/>","ChartNoAxesCombined":"<path d=\"M12 16v5\"/><path d=\"M16 14v7\"/><path d=\"M20 10v11\"/><path d=\"m22 3-8.646 8.646a.5.5 0 0 1-.708 0L9.354 8.354a.5.5 0 0 0-.707 0L2 15\"/><path d=\"M4 18v3\"/><path d=\"M8 14v7\"/>","ChartLine":"<path d=\"M3 3v16a2 2 0 0 0 2 2h16\"/><path d=\"m19 9-5 5-4-4-3 3\"/>","ChartColumn":"<path d=\"M3 3v16a2 2 0 0 0 2 2h16\"/><path d=\"M18 17V9\"/><path d=\"M13 17V5\"/><path d=\"M8 17v-3\"/>","ChartSpline":"<path d=\"M3 3v16a2 2 0 0 0 2 2h16\"/><path d=\"M7 16c.5-2 1.5-7 4-7 2 0 2 3 4 3 2.5 0 4.5-5 5-7\"/>","BookOpen":"<path d=\"M12 7v14\"/><path d=\"M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z\"/>","Library":"<path d=\"m16 6 4 14\"/><path d=\"M12 6v14\"/><path d=\"M8 8v12\"/><path d=\"M4 4v16\"/>","Database":"<ellipse cx=\"12\" cy=\"5\" rx=\"9\" ry=\"3\"/><path d=\"M3 5V19A9 3 0 0 0 21 19V5\"/><path d=\"M3 12A9 3 0 0 0 21 12\"/>","BookOpenCheck":"<path d=\"M12 21V7\"/><path d=\"m16 12 2 2 4-4\"/><path d=\"M22 6V4a1 1 0 0 0-1-1h-5a4 4 0 0 0-4 4 4 4 0 0 0-4-4H3a1 1 0 0 0-1 1v13a1 1 0 0 0 1 1h6a3 3 0 0 1 3 3 3 3 0 0 1 3-3h6a1 1 0 0 0 1-1v-1.3\"/>","Download":"<path d=\"M12 15V3\"/><path d=\"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4\"/><path d=\"m7 10 5 5 5-5\"/>","Search":"<path d=\"m21 21-4.34-4.34\"/><circle cx=\"11\" cy=\"11\" r=\"8\"/>","SlidersHorizontal":"<path d=\"M10 5H3\"/><path d=\"M12 19H3\"/><path d=\"M14 3v4\"/><path d=\"M16 17v4\"/><path d=\"M21 12h-9\"/><path d=\"M21 19h-5\"/><path d=\"M21 5h-7\"/><path d=\"M8 10v4\"/><path d=\"M8 12H3\"/>","Settings2":"<path d=\"M14 17H5\"/><path d=\"M19 7h-9\"/><circle cx=\"17\" cy=\"17\" r=\"3\"/><circle cx=\"7\" cy=\"7\" r=\"3\"/>","Star":"<path d=\"M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z\"/>","X":"<path d=\"M18 6 6 18\"/><path d=\"m6 6 12 12\"/>","CircleHelp":"<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3\"/><path d=\"M12 17h.01\"/>","Info":"<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"M12 16v-4\"/><path d=\"M12 8h.01\"/>","ArrowUpDown":"<path d=\"m21 16-4 4-4-4\"/><path d=\"M17 20V4\"/><path d=\"m3 8 4-4 4 4\"/><path d=\"M7 4v16\"/>","ChevronDown":"<path d=\"m6 9 6 6 6-6\"/>","ChevronUp":"<path d=\"m18 15-6-6-6 6\"/>","ChevronLeft":"<path d=\"m15 18-6-6 6-6\"/>","ChevronRight":"<path d=\"m9 18 6-6-6-6\"/>","ChevronsLeft":"<path d=\"m11 17-5-5 5-5\"/><path d=\"m18 17-5-5 5-5\"/>","ChevronsRight":"<path d=\"m6 17 5-5-5-5\"/><path d=\"m13 17 5-5-5-5\"/>","Check":"<path d=\"M20 6 9 17l-5-5\"/>","CheckCheck":"<path d=\"M18 6 7 17l-5-5\"/><path d=\"m22 10-7.5 7.5L13 16\"/>","Clock":"<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"M12 6v6l4 2\"/>","Clock3":"<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"M12 6v6h4\"/>","Timer":"<line x1=\"10\" x2=\"14\" y1=\"2\" y2=\"2\"/><line x1=\"12\" x2=\"15\" y1=\"14\" y2=\"11\"/><circle cx=\"12\" cy=\"14\" r=\"8\"/>","Zap":"<path d=\"M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z\"/>","Activity":"<path d=\"M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2\"/>","Target":"<circle cx=\"12\" cy=\"12\" r=\"10\"/><circle cx=\"12\" cy=\"12\" r=\"6\"/><circle cx=\"12\" cy=\"12\" r=\"2\"/>","Sun":"<circle cx=\"12\" cy=\"12\" r=\"4\"/><path d=\"M12 2v2\"/><path d=\"M12 20v2\"/><path d=\"m4.93 4.93 1.41 1.41\"/><path d=\"m17.66 17.66 1.41 1.41\"/><path d=\"M2 12h2\"/><path d=\"M20 12h2\"/><path d=\"m6.34 17.66-1.41 1.41\"/><path d=\"m19.07 4.93-1.41 1.41\"/>","Moon":"<path d=\"M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401\"/>","Laptop":"<path d=\"M18 5a2 2 0 0 1 2 2v8.526a2 2 0 0 0 .212.897l1.068 2.127a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45l1.068-2.127A2 2 0 0 0 4 15.526V7a2 2 0 0 1 2-2z\"/><path d=\"M20.054 15.987H3.946\"/>","Palette":"<path d=\"M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z\"/><circle cx=\"13.5\" cy=\"6.5\" r=\".5\" fill=\"currentColor\"/><circle cx=\"17.5\" cy=\"10.5\" r=\".5\" fill=\"currentColor\"/><circle cx=\"6.5\" cy=\"12.5\" r=\".5\" fill=\"currentColor\"/><circle cx=\"8.5\" cy=\"7.5\" r=\".5\" fill=\"currentColor\"/>","Radio":"<path d=\"M16.247 7.761a6 6 0 0 1 0 8.478\"/><path d=\"M19.075 4.933a10 10 0 0 1 0 14.134\"/><path d=\"M4.925 19.067a10 10 0 0 1 0-14.134\"/><path d=\"M7.753 16.239a6 6 0 0 1 0-8.478\"/><circle cx=\"12\" cy=\"12\" r=\"2\"/>","BarChart3":"<path d=\"M3 3v16a2 2 0 0 0 2 2h16\"/><path d=\"M18 17V9\"/><path d=\"M13 17V5\"/><path d=\"M8 17v-3\"/>","LayoutGrid":"<rect width=\"7\" height=\"7\" x=\"3\" y=\"3\" rx=\"1\"/><rect width=\"7\" height=\"7\" x=\"14\" y=\"3\" rx=\"1\"/><rect width=\"7\" height=\"7\" x=\"14\" y=\"14\" rx=\"1\"/><rect width=\"7\" height=\"7\" x=\"3\" y=\"14\" rx=\"1\"/>","Table2":"<path d=\"M9 3H5a2 2 0 0 0-2 2v4m6-6h10a2 2 0 0 1 2 2v4M9 3v18m0 0h10a2 2 0 0 0 2-2V9M9 21H5a2 2 0 0 1-2-2V9m0 0h18\"/>","Layers3":"<path d=\"M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z\"/><path d=\"M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12\"/><path d=\"M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17\"/>","Bookmark":"<path d=\"M17 3a2 2 0 0 1 2 2v15a1 1 0 0 1-1.496.868l-4.512-2.578a2 2 0 0 0-1.984 0l-4.512 2.578A1 1 0 0 1 5 20V5a2 2 0 0 1 2-2z\"/>","BookmarkCheck":"<path d=\"M17 3a2 2 0 0 1 2 2v15a1 1 0 0 1-1.496.868l-4.512-2.578a2 2 0 0 0-1.984 0l-4.512 2.578A1 1 0 0 1 5 20V5a2 2 0 0 1 2-2z\"/><path d=\"m9 10 2 2 4-4\"/>","Link2":"<path d=\"M9 17H7A5 5 0 0 1 7 7h2\"/><path d=\"M15 7h2a5 5 0 1 1 0 10h-2\"/><line x1=\"8\" x2=\"16\" y1=\"12\" y2=\"12\"/>","Copy":"<rect width=\"14\" height=\"14\" x=\"8\" y=\"8\" rx=\"2\" ry=\"2\"/><path d=\"M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2\"/>","Share2":"<circle cx=\"18\" cy=\"5\" r=\"3\"/><circle cx=\"6\" cy=\"12\" r=\"3\"/><circle cx=\"18\" cy=\"19\" r=\"3\"/><line x1=\"8.59\" x2=\"15.42\" y1=\"13.51\" y2=\"17.49\"/><line x1=\"15.41\" x2=\"8.59\" y1=\"6.51\" y2=\"10.49\"/>","CircleCheck":"<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"m9 12 2 2 4-4\"/>","CircleAlert":"<circle cx=\"12\" cy=\"12\" r=\"10\"/><line x1=\"12\" x2=\"12\" y1=\"8\" y2=\"12\"/><line x1=\"12\" x2=\"12.01\" y1=\"16\" y2=\"16\"/>","ExternalLink":"<path d=\"M15 3h6v6\"/><path d=\"M10 14 21 3\"/><path d=\"M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6\"/>","CalendarDays":"<path d=\"M8 2v4\"/><path d=\"M16 2v4\"/><rect width=\"18\" height=\"18\" x=\"3\" y=\"4\" rx=\"2\"/><path d=\"M3 10h18\"/><path d=\"M8 14h.01\"/><path d=\"M12 14h.01\"/><path d=\"M16 14h.01\"/><path d=\"M8 18h.01\"/><path d=\"M12 18h.01\"/><path d=\"M16 18h.01\"/>","CalendarClock":"<path d=\"M16 14v2.2l1.6 1\"/><path d=\"M16 2v4\"/><path d=\"M21 7.5V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h3.5\"/><path d=\"M3 10h5\"/><path d=\"M8 2v4\"/><circle cx=\"16\" cy=\"16\" r=\"6\"/>","Dice5":"<rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\" ry=\"2\"/><path d=\"M16 8h.01\"/><path d=\"M8 8h.01\"/><path d=\"M8 16h.01\"/><path d=\"M16 16h.01\"/><path d=\"M12 12h.01\"/>","FlaskConical":"<path d=\"M14 2v6a2 2 0 0 0 .245.96l5.51 10.08A2 2 0 0 1 18 22H6a2 2 0 0 1-1.755-2.96l5.51-10.08A2 2 0 0 0 10 8V2\"/><path d=\"M6.453 15h11.094\"/><path d=\"M8.5 2h7\"/>","Cpu":"<path d=\"M12 20v2\"/><path d=\"M12 2v2\"/><path d=\"M17 20v2\"/><path d=\"M17 2v2\"/><path d=\"M2 12h2\"/><path d=\"M2 17h2\"/><path d=\"M2 7h2\"/><path d=\"M20 12h2\"/><path d=\"M20 17h2\"/><path d=\"M20 7h2\"/><path d=\"M7 20v2\"/><path d=\"M7 2v2\"/><rect x=\"4\" y=\"4\" width=\"16\" height=\"16\" rx=\"2\"/><rect x=\"8\" y=\"8\" width=\"8\" height=\"8\" rx=\"1\"/>","HardDrive":"<path d=\"M10 16h.01\"/><path d=\"M2.212 11.577a2 2 0 0 0-.212.896V18a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-5.527a2 2 0 0 0-.212-.896L18.55 5.11A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z\"/><path d=\"M21.946 12.013H2.054\"/><path d=\"M6 16h.01\"/>","MemoryStick":"<path d=\"M12 12v-2\"/><path d=\"M12 18v-2\"/><path d=\"M16 12v-2\"/><path d=\"M16 18v-2\"/><path d=\"M2 11h1.5\"/><path d=\"M20 18v-2\"/><path d=\"M20.5 11H22\"/><path d=\"M4 18v-2\"/><path d=\"M8 12v-2\"/><path d=\"M8 18v-2\"/><rect x=\"2\" y=\"6\" width=\"20\" height=\"10\" rx=\"2\"/>","ShieldCheck":"<path d=\"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z\"/><path d=\"m9 12 2 2 4-4\"/>","ShieldAlert":"<path d=\"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z\"/><path d=\"M12 8v4\"/><path d=\"M12 16h.01\"/>","History":"<path d=\"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8\"/><path d=\"M3 3v5h5\"/><path d=\"M12 7v5l4 2\"/>","Menu":"<path d=\"M4 5h16\"/><path d=\"M4 12h16\"/><path d=\"M4 19h16\"/>","Filter":"<path d=\"M10 20a1 1 0 0 0 .553.895l2 1A1 1 0 0 0 14 21v-7a2 2 0 0 1 .517-1.341L21.74 4.67A1 1 0 0 0 21 3H3a1 1 0 0 0-.742 1.67l7.225 7.989A2 2 0 0 1 10 14z\"/>","RefreshCw":"<path d=\"M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8\"/><path d=\"M21 3v5h-5\"/><path d=\"M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16\"/><path d=\"M8 16H3v5\"/>","RotateCcw":"<path d=\"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8\"/><path d=\"M3 3v5h5\"/>","RotateCw":"<path d=\"M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8\"/><path d=\"M21 3v5h-5\"/>","Dices":"<rect width=\"12\" height=\"12\" x=\"2\" y=\"10\" rx=\"2\" ry=\"2\"/><path d=\"m17.92 14 3.5-3.5a2.24 2.24 0 0 0 0-3l-5-4.92a2.24 2.24 0 0 0-3 0L10 6\"/><path d=\"M6 18h.01\"/><path d=\"M10 14h.01\"/><path d=\"M15 6h.01\"/><path d=\"M18 9h.01\"/>","Eye":"<path d=\"M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0\"/><circle cx=\"12\" cy=\"12\" r=\"3\"/>","EyeOff":"<path d=\"M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49\"/><path d=\"M14.084 14.158a3 3 0 0 1-4.242-4.242\"/><path d=\"M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143\"/><path d=\"m2 2 20 20\"/>","FileDown":"<path d=\"M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z\"/><path d=\"M14 2v5a1 1 0 0 0 1 1h5\"/><path d=\"M12 18v-6\"/><path d=\"m9 15 3 3 3-3\"/>","FileText":"<path d=\"M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z\"/><path d=\"M14 2v5a1 1 0 0 0 1 1h5\"/><path d=\"M10 9H8\"/><path d=\"M16 13H8\"/><path d=\"M16 17H8\"/>","FileJson":"<path d=\"M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z\"/><path d=\"M14 2v5a1 1 0 0 0 1 1h5\"/><path d=\"M10 12a1 1 0 0 0-1 1v1a1 1 0 0 1-1 1 1 1 0 0 1 1 1v1a1 1 0 0 0 1 1\"/><path d=\"M14 18a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1 1 1 0 0 1-1-1v-1a1 1 0 0 0-1-1\"/>","FileSpreadsheet":"<path d=\"M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z\"/><path d=\"M14 2v5a1 1 0 0 0 1 1h5\"/><path d=\"M8 13h2\"/><path d=\"M14 13h2\"/><path d=\"M8 17h2\"/><path d=\"M14 17h2\"/>","CircleUserRound":"<path d=\"M17.925 20.056a6 6 0 0 0-11.851.001\"/><circle cx=\"12\" cy=\"11\" r=\"4\"/><circle cx=\"12\" cy=\"12\" r=\"10\"/>","MessagesSquare":"<path d=\"M16 10a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 14.286V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z\"/><path d=\"M20 9a2 2 0 0 1 2 2v10.286a.71.71 0 0 1-1.212.502l-2.202-2.202A2 2 0 0 0 17.172 19H10a2 2 0 0 1-2-2v-1\"/>","ScanSearch":"<path d=\"M3 7V5a2 2 0 0 1 2-2h2\"/><path d=\"M17 3h2a2 2 0 0 1 2 2v2\"/><path d=\"M21 17v2a2 2 0 0 1-2 2h-2\"/><path d=\"M7 21H5a2 2 0 0 1-2-2v-2\"/><circle cx=\"12\" cy=\"12\" r=\"3\"/><path d=\"m16 16-1.9-1.9\"/>","TrendingUp":"<path d=\"M16 7h6v6\"/><path d=\"m22 7-8.5 8.5-5-5L2 17\"/>","TrendingDown":"<path d=\"M16 17h6v-6\"/><path d=\"m22 17-8.5-8.5-5 5L2 7\"/>","Equal":"<line x1=\"5\" x2=\"19\" y1=\"9\" y2=\"9\"/><line x1=\"5\" x2=\"19\" y1=\"15\" y2=\"15\"/>","CircleDot":"<circle cx=\"12\" cy=\"12\" r=\"10\"/><circle cx=\"12\" cy=\"12\" r=\"1\"/>","Blend":"<circle cx=\"9\" cy=\"9\" r=\"7\"/><circle cx=\"15\" cy=\"15\" r=\"7\"/>","Plus":"<path d=\"M5 12h14\"/><path d=\"M12 5v14\"/>","PlusCircle":"<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"M8 12h8\"/><path d=\"M12 8v8\"/>","Minus":"<path d=\"M5 12h14\"/>","CirclePlus":"<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"M8 12h8\"/><path d=\"M12 8v8\"/>","SquarePlus":"<rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\"/><path d=\"M8 12h8\"/><path d=\"M12 8v8\"/>","CheckSquare":"<path d=\"M21 10.656V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h12.344\"/><path d=\"m9 11 3 3L22 4\"/>","PanelRightOpen":"<rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\"/><path d=\"M15 3v18\"/><path d=\"m10 15-3-3 3-3\"/>","ListFilter":"<path d=\"M2 5h20\"/><path d=\"M6 12h12\"/><path d=\"M9 19h6\"/>","Play":"<path d=\"M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z\"/>","Pause":"<rect x=\"14\" y=\"3\" width=\"5\" height=\"18\" rx=\"1\"/><rect x=\"5\" y=\"3\" width=\"5\" height=\"18\" rx=\"1\"/>","SkipBack":"<path d=\"M17.971 4.285A2 2 0 0 1 21 6v12a2 2 0 0 1-3.029 1.715l-9.997-5.998a2 2 0 0 1-.003-3.432z\"/><path d=\"M3 20V4\"/>","SkipForward":"<path d=\"M21 4v16\"/><path d=\"M6.029 4.285A2 2 0 0 0 3 6v12a2 2 0 0 0 3.029 1.715l9.997-5.998a2 2 0 0 0 .003-3.432z\"/>","StepBack":"<path d=\"M13.971 4.285A2 2 0 0 1 17 6v12a2 2 0 0 1-3.029 1.715l-9.997-5.998a2 2 0 0 1-.003-3.432z\"/><path d=\"M21 20V4\"/>","StepForward":"<path d=\"M10.029 4.285A2 2 0 0 0 7 6v12a2 2 0 0 0 3.029 1.715l9.997-5.998a2 2 0 0 0 .003-3.432z\"/><path d=\"M3 4v16\"/>","Repeat2":"<path d=\"m2 9 3-3 3 3\"/><path d=\"M13 18H7a2 2 0 0 1-2-2V6\"/><path d=\"m22 15-3 3-3-3\"/><path d=\"M11 6h6a2 2 0 0 1 2 2v10\"/>","FlipVertical2":"<path d=\"m17 3-5 5-5-5h10\"/><path d=\"m17 21-5-5-5 5h10\"/><path d=\"M4 12H2\"/><path d=\"M10 12H8\"/><path d=\"M16 12h-2\"/><path d=\"M22 12h-2\"/>","ArrowLeftRight":"<path d=\"M8 3 4 7l4 4\"/><path d=\"M4 7h16\"/><path d=\"m16 21 4-4-4-4\"/><path d=\"M20 17H4\"/>","ArrowDownUp":"<path d=\"m3 16 4 4 4-4\"/><path d=\"M7 20V4\"/><path d=\"m21 8-4-4-4 4\"/><path d=\"M17 4v16\"/>","ChevronsUpDown":"<path d=\"m7 15 5 5 5-5\"/><path d=\"m7 9 5-5 5 5\"/>","Sigma":"<path d=\"M18 7V5a1 1 0 0 0-1-1H6.5a.5.5 0 0 0-.4.8l4.5 6a2 2 0 0 1 0 2.4l-4.5 6a.5.5 0 0 0 .4.8H17a1 1 0 0 0 1-1v-2\"/>","FolderArchive":"<circle cx=\"15\" cy=\"19\" r=\"2\"/><path d=\"M20.9 19.8A2 2 0 0 0 22 18V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h5.1\"/><path d=\"M15 11v-1\"/><path d=\"M15 17v-2\"/>","Focus":"<circle cx=\"12\" cy=\"12\" r=\"3\"/><path d=\"M3 7V5a2 2 0 0 1 2-2h2\"/><path d=\"M17 3h2a2 2 0 0 1 2 2v2\"/><path d=\"M21 17v2a2 2 0 0 1-2 2h-2\"/><path d=\"M7 21H5a2 2 0 0 1-2-2v-2\"/>","TableProperties":"<path d=\"M15 3v18\"/><rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\"/><path d=\"M21 9H3\"/><path d=\"M21 15H3\"/>","ChevronsUp":"<path d=\"m17 11-5-5-5 5\"/><path d=\"m17 18-5-5-5 5\"/>","Ellipsis":"<circle cx=\"12\" cy=\"12\" r=\"1\"/><circle cx=\"19\" cy=\"12\" r=\"1\"/><circle cx=\"5\" cy=\"12\" r=\"1\"/>","CircleX":"<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"m15 9-6 6\"/><path d=\"m9 9 6 6\"/>","Crown":"<path d=\"M11.562 3.266a.5.5 0 0 1 .876 0L15.39 8.87a1 1 0 0 0 1.516.294L21.183 5.5a.5.5 0 0 1 .798.519l-2.834 10.246a1 1 0 0 1-.956.734H5.81a1 1 0 0 1-.957-.734L2.02 6.02a.5.5 0 0 1 .798-.519l4.276 3.664a1 1 0 0 0 1.516-.294z\"/><path d=\"M5 21h14\"/>","ChartScatter":"<circle cx=\"7.5\" cy=\"7.5\" r=\".5\" fill=\"currentColor\"/><circle cx=\"18.5\" cy=\"5.5\" r=\".5\" fill=\"currentColor\"/><circle cx=\"11.5\" cy=\"11.5\" r=\".5\" fill=\"currentColor\"/><circle cx=\"7.5\" cy=\"16.5\" r=\".5\" fill=\"currentColor\"/><circle cx=\"17.5\" cy=\"14.5\" r=\".5\" fill=\"currentColor\"/><path d=\"M3 3v16a2 2 0 0 0 2 2h16\"/>","PanelLeftOpen":"<rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\"/><path d=\"M9 3v18\"/><path d=\"m14 9 3 3-3 3\"/>","MousePointer2":"<path d=\"M4.037 4.688a.495.495 0 0 1 .651-.651l16 6.5a.5.5 0 0 1-.063.947l-6.124 1.58a2 2 0 0 0-1.438 1.435l-1.579 6.126a.5.5 0 0 1-.947.063z\"/>","Ruler":"<path d=\"M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z\"/><path d=\"m14.5 12.5 2-2\"/><path d=\"m11.5 9.5 2-2\"/><path d=\"m8.5 6.5 2-2\"/><path d=\"m17.5 15.5 2-2\"/>","GitBranch":"<path d=\"M15 6a9 9 0 0 0-9 9V3\"/><circle cx=\"18\" cy=\"6\" r=\"3\"/><circle cx=\"6\" cy=\"18\" r=\"3\"/>","Globe":"<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20\"/><path d=\"M2 12h20\"/>","GitCompareArrows":"<circle cx=\"5\" cy=\"6\" r=\"3\"/><path d=\"M12 6h5a2 2 0 0 1 2 2v7\"/><path d=\"m15 9-3-3 3-3\"/><circle cx=\"19\" cy=\"18\" r=\"3\"/><path d=\"M12 18H7a2 2 0 0 1-2-2V9\"/><path d=\"m9 15 3 3-3 3\"/>","ChartColumnBig":"<path d=\"M3 3v16a2 2 0 0 0 2 2h16\"/><rect x=\"15\" y=\"5\" width=\"4\" height=\"12\" rx=\"1\"/><rect x=\"7\" y=\"8\" width=\"4\" height=\"9\" rx=\"1\"/>","Boxes":"<path d=\"M2.97 12.92A2 2 0 0 0 2 14.63v3.24a2 2 0 0 0 .97 1.71l3 1.8a2 2 0 0 0 2.06 0L12 19v-5.5l-5-3-4.03 2.42Z\"/><path d=\"m7 16.5-4.74-2.85\"/><path d=\"m7 16.5 5-3\"/><path d=\"M7 16.5v5.17\"/><path d=\"M12 13.5V19l3.97 2.38a2 2 0 0 0 2.06 0l3-1.8a2 2 0 0 0 .97-1.71v-3.24a2 2 0 0 0-.97-1.71L17 10.5l-5 3Z\"/><path d=\"m17 16.5-5-3\"/><path d=\"m17 16.5 4.74-2.85\"/><path d=\"M17 16.5v5.17\"/><path d=\"M7.97 4.42A2 2 0 0 0 7 6.13v4.37l5 3 5-3V6.13a2 2 0 0 0-.97-1.71l-3-1.8a2 2 0 0 0-2.06 0l-3 1.8Z\"/><path d=\"M12 8 7.26 5.15\"/><path d=\"m12 8 4.74-2.85\"/><path d=\"M12 13.5V8\"/>","ChartPie":"<path d=\"M21 12c.552 0 1.005-.449.95-.998a10 10 0 0 0-8.953-8.951c-.55-.055-.998.398-.998.95v8a1 1 0 0 0 1 1z\"/><path d=\"M21.21 15.89A10 10 0 1 1 8 2.83\"/>","Map":"<path d=\"M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z\"/><path d=\"M15 5.764v15\"/><path d=\"M9 3.236v15\"/>","Pin":"<path d=\"M12 17v5\"/><path d=\"M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z\"/>","PinOff":"<path d=\"M12 17v5\"/><path d=\"M15 9.34V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H7.89\"/><path d=\"m2 2 20 20\"/><path d=\"M9 9v1.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h11\"/>","Sparkles":"<path d=\"M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z\"/><path d=\"M20 2v4\"/><path d=\"M22 4h-4\"/><circle cx=\"4\" cy=\"20\" r=\"2\"/>","CodeXml":"<path d=\"m18 16 4-4-4-4\"/><path d=\"m6 8-4 4 4 4\"/><path d=\"m14.5 4-5 16\"/>","Ban":"<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"M4.929 4.929 19.07 19.071\"/>","Volume2":"<path d=\"M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z\"/><path d=\"M16 9a5 5 0 0 1 0 6\"/><path d=\"M19.364 18.364a9 9 0 0 0 0-12.728\"/>","VolumeX":"<path d=\"M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z\"/><line x1=\"22\" x2=\"16\" y1=\"9\" y2=\"15\"/><line x1=\"16\" x2=\"22\" y1=\"9\" y2=\"15\"/>","StarOff":"<path d=\"m10.344 4.688 1.181-2.393a.53.53 0 0 1 .95 0l2.31 4.679a2.12 2.12 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.237 3.152\"/><path d=\"m17.945 17.945.43 2.505a.53.53 0 0 1-.771.56l-4.618-2.428a2.12 2.12 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.12 2.12 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a8 8 0 0 0 .4-.099\"/><path d=\"m2 2 20 20\"/>","ChartCandlestick":"<path d=\"M9 5v4\"/><rect width=\"4\" height=\"6\" x=\"7\" y=\"9\" rx=\"1\"/><path d=\"M9 15v2\"/><path d=\"M17 3v2\"/><rect width=\"4\" height=\"8\" x=\"15\" y=\"5\" rx=\"1\"/><path d=\"M17 13v3\"/><path d=\"M3 3v16a2 2 0 0 0 2 2h16\"/>","Network":"<rect x=\"16\" y=\"16\" width=\"6\" height=\"6\" rx=\"1\"/><rect x=\"2\" y=\"16\" width=\"6\" height=\"6\" rx=\"1\"/><rect x=\"9\" y=\"2\" width=\"6\" height=\"6\" rx=\"1\"/><path d=\"M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3\"/><path d=\"M12 12V8\"/>","BookMarked":"<path d=\"M10 2v8l3-3 3 3V2\"/><path d=\"M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20\"/>","ChessKnight":"<path d=\"M5 20a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v1a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1z\"/><path d=\"M16.5 18c1-2 2.5-5 2.5-9a7 7 0 0 0-7-7H6.635a1 1 0 0 0-.768 1.64L7 5l-2.32 5.802a2 2 0 0 0 .95 2.526l2.87 1.456\"/><path d=\"m15 5 1.425-1.425\"/><path d=\"m17 8 1.53-1.53\"/><path d=\"M9.713 12.185 7 18\"/>","ChessKing":"<path d=\"M4 20a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v1a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z\"/><path d=\"m6.7 18-1-1C4.35 15.682 3 14.09 3 12a5 5 0 0 1 4.95-5c1.584 0 2.7.455 4.05 1.818C13.35 7.455 14.466 7 16.05 7A5 5 0 0 1 21 12c0 2.082-1.359 3.673-2.7 5l-1 1\"/><path d=\"M10 4h4\"/><path d=\"M12 2v6.818\"/>","BrainCircuit":"<path d=\"M12 5a3 3 0 1 0-5.997.125 4 4 0 0 0-2.526 5.77 4 4 0 0 0 .556 6.588A4 4 0 1 0 12 18Z\"/><path d=\"M9 13a4.5 4.5 0 0 0 3-4\"/><path d=\"M6.003 5.125A3 3 0 0 0 6.401 6.5\"/><path d=\"M3.477 10.896a4 4 0 0 1 .585-.396\"/><path d=\"M6 18a4 4 0 0 1-1.967-.516\"/><path d=\"M12 13h4\"/><path d=\"M12 18h6a2 2 0 0 1 2 2v1\"/><path d=\"M12 8h8\"/><path d=\"M16 8V5a2 2 0 0 1 2-2\"/><circle cx=\"16\" cy=\"13\" r=\".5\"/><circle cx=\"18\" cy=\"3\" r=\".5\"/><circle cx=\"20\" cy=\"21\" r=\".5\"/><circle cx=\"20\" cy=\"8\" r=\".5\"/>","Medal":"<path d=\"M7.21 15 2.66 7.14a2 2 0 0 1 .13-2.2L4.4 2.8A2 2 0 0 1 6 2h12a2 2 0 0 1 1.6.8l1.6 2.14a2 2 0 0 1 .14 2.2L16.79 15\"/><path d=\"M11 12 5.12 2.2\"/><path d=\"m13 12 5.88-9.8\"/><path d=\"M8 7h8\"/><circle cx=\"12\" cy=\"17\" r=\"5\"/><path d=\"M12 18v-2h-.5\"/>","Hash":"<line x1=\"4\" x2=\"20\" y1=\"9\" y2=\"9\"/><line x1=\"4\" x2=\"20\" y1=\"15\" y2=\"15\"/><line x1=\"10\" x2=\"8\" y1=\"3\" y2=\"21\"/><line x1=\"16\" x2=\"14\" y1=\"3\" y2=\"21\"/>","PackageOpen":"<path d=\"M12 22v-9\"/><path d=\"M15.17 2.21a1.67 1.67 0 0 1 1.63 0L21 4.57a1.93 1.93 0 0 1 0 3.36L8.82 14.79a1.655 1.655 0 0 1-1.64 0L3 12.43a1.93 1.93 0 0 1 0-3.36z\"/><path d=\"M20 13v3.87a2.06 2.06 0 0 1-1.11 1.83l-6 3.08a1.93 1.93 0 0 1-1.78 0l-6-3.08A2.06 2.06 0 0 1 4 16.87V13\"/><path d=\"M21 12.43a1.93 1.93 0 0 0 0-3.36L8.83 2.2a1.64 1.64 0 0 0-1.63 0L3 4.57a1.93 1.93 0 0 0 0 3.36l12.18 6.86a1.636 1.636 0 0 0 1.63 0z\"/>","ScanFace":"<path d=\"M3 7V5a2 2 0 0 1 2-2h2\"/><path d=\"M17 3h2a2 2 0 0 1 2 2v2\"/><path d=\"M21 17v2a2 2 0 0 1-2 2h-2\"/><path d=\"M7 21H5a2 2 0 0 1-2-2v-2\"/><path d=\"M8 14s1.5 2 4 2 4-2 4-2\"/><path d=\"M9 9h.01\"/><path d=\"M15 9h.01\"/>","ClipboardCheck":"<rect width=\"8\" height=\"4\" x=\"8\" y=\"2\" rx=\"1\" ry=\"1\"/><path d=\"M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2\"/><path d=\"m9 14 2 2 4-4\"/>","Camera":"<path d=\"M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4z\"/><circle cx=\"12\" cy=\"13\" r=\"3\"/>","Crosshair":"<circle cx=\"12\" cy=\"12\" r=\"10\"/><line x1=\"22\" x2=\"18\" y1=\"12\" y2=\"12\"/><line x1=\"6\" x2=\"2\" y1=\"12\" y2=\"12\"/><line x1=\"12\" x2=\"12\" y1=\"6\" y2=\"2\"/><line x1=\"12\" x2=\"12\" y1=\"22\" y2=\"18\"/>","Wind":"<path d=\"M12.8 19.6A2 2 0 1 0 14 16H2\"/><path d=\"M17.5 8a2.5 2.5 0 1 1 2 4H2\"/><path d=\"M9.8 4.4A2 2 0 1 1 11 8H2\"/>","Hexagon":"<path d=\"M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z\"/>","Flame":"<path d=\"M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4\"/>","Rocket":"<path d=\"M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5\"/><path d=\"M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09\"/><path d=\"M9 12a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.4 22.4 0 0 1-4 2z\"/><path d=\"M9 12H4s.55-3.03 2-4c1.62-1.08 5 .05 5 .05\"/>","Snowflake":"<path d=\"m10 20-1.25-2.5L6 18\"/><path d=\"M10 4 8.75 6.5 6 6\"/><path d=\"m14 20 1.25-2.5L18 18\"/><path d=\"m14 4 1.25 2.5L18 6\"/><path d=\"m17 21-3-6h-4\"/><path d=\"m17 3-3 6 1.5 3\"/><path d=\"M2 12h6.5L10 9\"/><path d=\"m20 10-1.5 2 1.5 2\"/><path d=\"M22 12h-6.5L14 15\"/><path d=\"m4 10 1.5 2L4 14\"/><path d=\"m7 21 3-6-1.5-3\"/><path d=\"m7 3 3 6h4\"/>","Origami":"<path d=\"M12 12V4a1 1 0 0 1 1-1h6.297a1 1 0 0 1 .651 1.759l-4.696 4.025\"/><path d=\"m12 21-7.414-7.414A2 2 0 0 1 4 12.172V6.415a1.002 1.002 0 0 1 1.707-.707L20 20.009\"/><path d=\"m12.214 3.381 8.414 14.966a1 1 0 0 1-.167 1.199l-1.168 1.163a1 1 0 0 1-.706.291H6.351a1 1 0 0 1-.625-.219L3.25 18.8a1 1 0 0 1 .631-1.781l4.165.027\"/>","Mountain":"<path d=\"m8 3 4 8 5-5 5 15H2L8 3z\"/>","Waves":"<path d=\"M2 6c.6.5 1.2 1 2.5 1C7 7 7 5 9.5 5c2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1\"/><path d=\"M2 12c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1\"/><path d=\"M2 18c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1\"/>","Orbit":"<path d=\"M20.341 6.484A10 10 0 0 1 10.266 21.85\"/><path d=\"M3.659 17.516A10 10 0 0 1 13.74 2.152\"/><circle cx=\"12\" cy=\"12\" r=\"3\"/><circle cx=\"19\" cy=\"5\" r=\"2\"/><circle cx=\"5\" cy=\"19\" r=\"2\"/>","Castle":"<path d=\"M10 5V3\"/><path d=\"M14 5V3\"/><path d=\"M15 21v-3a3 3 0 0 0-6 0v3\"/><path d=\"M18 3v8\"/><path d=\"M18 5H6\"/><path d=\"M22 11H2\"/><path d=\"M22 9v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9\"/><path d=\"M6 3v8\"/>","Fish":"<path d=\"M6.5 12c.94-3.46 4.94-6 8.5-6 3.56 0 6.06 2.54 7 6-.94 3.47-3.44 6-7 6s-7.56-2.53-8.5-6Z\"/><path d=\"M18 12v.5\"/><path d=\"M16 17.93a9.77 9.77 0 0 1 0-11.86\"/><path d=\"M7 10.67C7 8 5.58 5.97 2.73 5.5c-1 1.5-1 5 .23 6.5-1.24 1.5-1.24 5-.23 6.5C5.58 18.03 7 16 7 13.33\"/><path d=\"M10.46 7.26C10.2 5.88 9.17 4.24 8 3h5.8a2 2 0 0 1 1.98 1.67l.23 1.4\"/><path d=\"m16.01 17.93-.23 1.4A2 2 0 0 1 13.8 21H9.5a5.96 5.96 0 0 0 1.49-3.98\"/>","Feather":"<path d=\"M12.67 19a2 2 0 0 0 1.416-.588l6.154-6.172a6 6 0 0 0-8.49-8.49L5.586 9.914A2 2 0 0 0 5 11.328V18a1 1 0 0 0 1 1z\"/><path d=\"M16 8 2 22\"/><path d=\"M17.5 15H9\"/>","Shield":"<path d=\"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z\"/>","Bolt":"<path d=\"M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z\"/><circle cx=\"12\" cy=\"12\" r=\"4\"/>","EqualApproximately":"<path d=\"M5 15a6.5 6.5 0 0 1 7 0 6.5 6.5 0 0 0 7 0\"/><path d=\"M5 9a6.5 6.5 0 0 1 7 0 6.5 6.5 0 0 0 7 0\"/>","Triangle":"<path d=\"M13.73 4a2 2 0 0 0-3.46 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z\"/>","CircleDashed":"<path d=\"M10.1 2.182a10 10 0 0 1 3.8 0\"/><path d=\"M13.9 21.818a10 10 0 0 1-3.8 0\"/><path d=\"M17.609 3.721a10 10 0 0 1 2.69 2.7\"/><path d=\"M2.182 13.9a10 10 0 0 1 0-3.8\"/><path d=\"M20.279 17.609a10 10 0 0 1-2.7 2.69\"/><path d=\"M21.818 10.1a10 10 0 0 1 0 3.8\"/><path d=\"M3.721 6.391a10 10 0 0 1 2.7-2.69\"/><path d=\"M6.391 20.279a10 10 0 0 1-2.69-2.7\"/>","Aperture":"<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"m14.31 8 5.74 9.94\"/><path d=\"M9.69 8h11.48\"/><path d=\"m7.38 12 5.74-9.94\"/><path d=\"M9.69 16 3.95 6.06\"/><path d=\"M14.31 16H2.83\"/><path d=\"m16.62 12-5.74 9.94\"/>","Tornado":"<path d=\"M21 4H3\"/><path d=\"M18 8H6\"/><path d=\"M19 12H9\"/><path d=\"M16 16h-6\"/><path d=\"M11 20H9\"/>","Compass":"<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"m16.24 7.76-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265z\"/>","Gem":"<path d=\"M10.5 3 8 9l4 13 4-13-2.5-6\"/><path d=\"M17 3a2 2 0 0 1 1.6.8l3 4a2 2 0 0 1 .013 2.382l-7.99 10.986a2 2 0 0 1-3.247 0l-7.99-10.986A2 2 0 0 1 2.4 7.8l2.998-3.997A2 2 0 0 1 7 3z\"/><path d=\"M2 9h20\"/>","Bird":"<path d=\"M16 7h.01\"/><path d=\"M3.4 18H12a8 8 0 0 0 8-8V7a4 4 0 0 0-7.28-2.3L2 20\"/><path d=\"m20 7 2 .5-2 .5\"/><path d=\"M10 18v3\"/><path d=\"M14 17.75V21\"/><path d=\"M7 18a6 6 0 0 0 3.84-10.61\"/>","Shell":"<path d=\"M14 11a2 2 0 1 1-4 0 4 4 0 0 1 8 0 6 6 0 0 1-12 0 8 8 0 0 1 16 0 10 10 0 1 1-20 0 11.93 11.93 0 0 1 2.42-7.22 2 2 0 1 1 3.16 2.44\"/>","TowerControl":"<path d=\"M18.2 12.27 20 6H4l1.8 6.27a1 1 0 0 0 .95.73h10.5a1 1 0 0 0 .96-.73Z\"/><path d=\"M8 13v9\"/><path d=\"M16 22v-9\"/><path d=\"m9 6 1 7\"/><path d=\"m15 6-1 7\"/><path d=\"M12 6V2\"/><path d=\"M13 2h-2\"/>","Leaf":"<path d=\"M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z\"/><path d=\"M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12\"/>","SwatchBook":"<path d=\"M11 17a4 4 0 0 1-8 0V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2Z\"/><path d=\"M16.7 13H19a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H7\"/><path d=\"M 7 17h.01\"/><path d=\"m11 8 2.3-2.3a2.4 2.4 0 0 1 3.404.004L18.6 7.6a2.4 2.4 0 0 1 .026 3.434L9.9 19.8\"/>","ChartBar":"<path d=\"M3 3v16a2 2 0 0 0 2 2h16\"/><path d=\"M7 16h8\"/><path d=\"M7 11h12\"/><path d=\"M7 6h3\"/>","ClockAlert":"<path d=\"M12 6v6l4 2\"/><path d=\"M20 12v5\"/><path d=\"M20 21h.01\"/><path d=\"M21.25 8.2A10 10 0 1 0 16 21.16\"/>","TrendingUpDown":"<path d=\"M14.828 14.828 21 21\"/><path d=\"M21 16v5h-5\"/><path d=\"m21 3-9 9-4-4-6 6\"/><path d=\"M21 8V3h-5\"/>","SlidersVertical":"<path d=\"M10 8h4\"/><path d=\"M12 21v-9\"/><path d=\"M12 8V3\"/><path d=\"M17 16h4\"/><path d=\"M19 12V3\"/><path d=\"M19 21v-5\"/><path d=\"M3 14h4\"/><path d=\"M5 10V3\"/><path d=\"M5 21v-7\"/>","ChevronsRightLeft":"<path d=\"m20 17-5-5 5-5\"/><path d=\"m4 17 5-5-5-5\"/>","Columns3":"<rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\"/><path d=\"M9 3v18\"/><path d=\"M15 3v18\"/>","ArrowDownWideNarrow":"<path d=\"m3 16 4 4 4-4\"/><path d=\"M7 20V4\"/><path d=\"M11 4h10\"/><path d=\"M11 8h7\"/><path d=\"M11 12h4\"/>","BadgeCheck":"<path d=\"M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z\"/><path d=\"m9 12 2 2 4-4\"/>","Puzzle":"<path d=\"M15.39 4.39a1 1 0 0 0 1.68-.474 2.5 2.5 0 1 1 3.014 3.015 1 1 0 0 0-.474 1.68l1.683 1.682a2.414 2.414 0 0 1 0 3.414L19.61 15.39a1 1 0 0 1-1.68-.474 2.5 2.5 0 1 0-3.014 3.015 1 1 0 0 1 .474 1.68l-1.683 1.682a2.414 2.414 0 0 1-3.414 0L8.61 19.61a1 1 0 0 0-1.68.474 2.5 2.5 0 1 1-3.014-3.015 1 1 0 0 0 .474-1.68l-1.683-1.682a2.414 2.414 0 0 1 0-3.414L4.39 8.61a1 1 0 0 1 1.68.474 2.5 2.5 0 1 0 3.014-3.015 1 1 0 0 1-.474-1.68l1.683-1.682a2.414 2.414 0 0 1 3.414 0z\"/>","Binoculars":"<path d=\"M10 10h4\"/><path d=\"M19 7V4a1 1 0 0 0-1-1h-2a1 1 0 0 0-1 1v3\"/><path d=\"M20 21a2 2 0 0 0 2-2v-3.851c0-1.39-2-2.962-2-4.829V8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v11a2 2 0 0 0 2 2z\"/><path d=\"M 22 16 L 2 16\"/><path d=\"M4 21a2 2 0 0 1-2-2v-3.851c0-1.39 2-2.962 2-4.829V8a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v11a2 2 0 0 1-2 2z\"/><path d=\"M9 7V4a1 1 0 0 0-1-1H6a1 1 0 0 0-1 1v3\"/>","Flag":"<path d=\"M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.333 2q2 0 3.067-.8A1 1 0 0 1 20 4v10a1 1 0 0 1-.4.8A6 6 0 0 1 16 16c-3 0-5-2-8-2a6 6 0 0 0-4 1.528\"/>","CopyCheck":"<path d=\"m12 15 2 2 4-4\"/><rect width=\"14\" height=\"14\" x=\"8\" y=\"8\" rx=\"2\" ry=\"2\"/><path d=\"M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2\"/>","Rows3":"<rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\"/><path d=\"M21 9H3\"/><path d=\"M21 15H3\"/>","PanelTop":"<rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\"/><path d=\"M3 9h18\"/>","Maximize":"<path d=\"M8 3H5a2 2 0 0 0-2 2v3\"/><path d=\"M21 8V5a2 2 0 0 0-2-2h-3\"/><path d=\"M3 16v3a2 2 0 0 0 2 2h3\"/><path d=\"M16 21h3a2 2 0 0 0 2-2v-3\"/>","Minimize":"<path d=\"M8 3v3a2 2 0 0 1-2 2H3\"/><path d=\"M21 8h-3a2 2 0 0 1-2-2V3\"/><path d=\"M3 16h3a2 2 0 0 1 2 2v3\"/><path d=\"M16 21v-3a2 2 0 0 1 2-2h3\"/>","MoveDiagonal2":"<path d=\"M19 13v6h-6\"/><path d=\"M5 11V5h6\"/><path d=\"m5 5 14 14\"/>","BookText":"<path d=\"M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20\"/><path d=\"M8 11h8\"/><path d=\"M8 7h6\"/>","TableOfContents":"<path d=\"M16 5H3\"/><path d=\"M16 12H3\"/><path d=\"M16 19H3\"/><path d=\"M21 5h.01\"/><path d=\"M21 12h.01\"/><path d=\"M21 19h.01\"/>","FilterX":"<path d=\"M12.531 3H3a1 1 0 0 0-.742 1.67l7.225 7.989A2 2 0 0 1 10 14v6a1 1 0 0 0 .553.895l2 1A1 1 0 0 0 14 21v-7a2 2 0 0 1 .517-1.341l.427-.473\"/><path d=\"m16.5 3.5 5 5\"/><path d=\"m21.5 3.5-5 5\"/>","FileArchive":"<path d=\"M13.659 22H18a2 2 0 0 0 2-2V8a2.4 2.4 0 0 0-.706-1.706l-3.588-3.588A2.4 2.4 0 0 0 14 2H6a2 2 0 0 0-2 2v11.5\"/><path d=\"M14 2v5a1 1 0 0 0 1 1h5\"/><path d=\"M8 12v-1\"/><path d=\"M8 18v-2\"/><path d=\"M8 7V6\"/><circle cx=\"8\" cy=\"20\" r=\"2\"/>","Presentation":"<path d=\"M2 3h20\"/><path d=\"M21 3v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V3\"/><path d=\"m7 21 5-5 5 5\"/>"};
;
'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)], escapeHTML=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),h=escapeHTML;
const ico=(key,size=18)=>`<svg class="ico" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${GLYPH[key]||''}</svg>`;
const nf=new Intl.NumberFormat('en-US');const num=v=>Number.isFinite(v)?nf.format(v):'—',pct=(a,b)=>b?(100*a/b).toFixed(1)+'%':'—',score=v=>v.g?100*(v.w+v.d/2)/v.g:null;
const speed=n=>!n?'—':n>=1e6?(n/1e6).toFixed(2)+'M':n>=1e3?(n/1e3).toFixed(1)+'k':num(n);
const E=v=>v==null?'—':String(Math.round(v)),signed=(v,d=1)=>v==null?'—':(v>=0?'+':'−')+Math.abs(v).toFixed(d);
const date=(x,full=false)=>x==null?'—':new Date(typeof x==='number'?x*1000:x).toLocaleDateString('en-US',{timeZone:'America/Chicago',month:'short',day:'numeric',year:full?'numeric':undefined});
const storage={get(key,def){try{return JSON.parse(localStorage.getItem('earl.1.'+key))??def}catch{return def}},set(key,v){try{localStorage.setItem('earl.1.'+key,JSON.stringify(v))}catch{}}};
const themes={arena:'Arena Dark',midnight:'Midnight',wood:'Grandmaster',light:'Classic Light'};
const S={percent:storage.get('percent',false),k:'blitz',view:'rankings',scope:'pool',mode:'best',counts:{},search:'',stars:new Set(storage.get('stars',[])),onlyStar:false,kind:'all',roster:'active',sort:'elo',dir:-1,page:1,size:storage.get('size',25),theme:storage.get('theme','arena'),cols:new Set(storage.get('cols',['ci','trend','g','score','wdl','draw','speed'])),compact:storage.get('compact',false),anchor:'',picks:[],matchGames:100,engine:-1,tab:'overview',ga:null,op:null};
const D=()=>EDITION[S.k],clName=k=>k==='blitz'?'Blitz':'Bullet',tc=k=>k==='blitz'?'3+2':'45s+0.5s',other=()=>S.k==='blitz'?'bullet':'blitz';
const pool=()=>S.scope==='event'&&S.k==='blitz'?'event':'pool';
const info=e=>e[pool()],eventStats=e=>e.event||e.pool,historyOf=e=>e.history[pool()==='pool'?0:1];
const readID=(id,k=S.k)=>EDITION[k].items.find(x=>x.id===id||x.id.slice(0,12)===id),short=e=>e.id.slice(0,12);
const engine=i=>D().items[+i],fam=e=>e.f.toLowerCase(),sameFamily=e=>D().items.filter(x=>fam(x)===fam(e));
const estimate=e=>info(e).elo,bench=()=>readID(S.anchor)||engine(D().anchor);
const defaultMin=k=>k==='blitz'?300:50;
const labelScore=x=>x===null?'—':x.toFixed(1)+'%';
const cleanName=e=>e.n.replace('dev-','dev ').replace(/([0-9]{8})-([0-9a-f]{7,9})$/i,'$1 · $2');
const displayName=e=>{if(e.f==='Astra 6'&&e.n==='Astra 6')return ['Astra 6','Maughan benchmark'];const n=cleanName(e);const f=e.f;if(n.toLowerCase().startsWith(f.toLowerCase()))return [f,n.slice(f.length).replace(/^[\s\-]+/,'')];return [f,n]};
const tone=['#68add6','#c9a0f8','#58c4ad','#ff997c','#d2b17a','#87a4ff','#ef89b1','#99c76f'];
const emblemMap={stockfish:['Fish','#73c1fc'],shashchess:['Shield','#c89aff'],'kayra tr':['Mountain','#76d2b8'],integral:['Sigma','#eeb572'],don:['Crown','#ff9386'],triumviratus:['Triangle','#92a6ff'],plentychess:['Waves','#4ed3db'],alexandria:['Castle','#e0b575'],cinder:['Flame','#fb8468'],berserk:['Swords','#e395c6'],pawnocchio:['Feather','#70c3bf'],coda:['CodeXml','#aab9ff'],gaia:['Globe','#88c688'],reckless:['Zap','#ffb659'],obsidian:['Gem','#a890ed'],nightjar:['Bird','#87c8bf'],stormphrax:['Tornado','#9db7fd'],viridithas:['Leaf','#ade39a'],'novag super constellation':['Orbit','#fa9b79']};
function emblem(e,sz=36){const seed=[...fam(e)].reduce((v,c)=>(v*31+c.charCodeAt(0))>>>0,0),[key,c]=emblemMap[fam(e)]||['',tone[seed%tone.length]];return `<span aria-hidden="true" class="badge-logo" style="--hue:${c};--sz:${sz}px">${key?ico(key,Math.round(sz*.57)):h(e.f.slice(0,2).toUpperCase())}</span>`}
function engineText(e,sub=''){const [name,v]=displayName(e);return `<span class="names"><strong>${h(name)}</strong><small>${h(sub||v||e.id.slice(0,8))}</small></span>`}
function engineBtn(e,sub='',size=36){return `<button type="button" class="engineLink" data-a="engine" data-i="${e.i}" title="${h(e.n)}" aria-label="View ${h(e.n)}">${emblem(e,size)}${engineText(e,sub)}</button>`}
function star(e){const on=S.stars.has(e.id);return `<button class="tiny star ${on?'on':''}" data-a="star" data-i="${e.i}" title="${on?'Remove favorite':'Add favorite'}" aria-label="Favorite ${h(e.n)}" aria-pressed="${on}">${ico('Star',16)}</button>`}
function button(a,content,cl='',extra=''){return `<button type="button" class="btn ${cl}" data-a="${a}" ${extra}>${content}</button>`}
function opts(v,options){return options.map(([k,l])=>`<option value="${h(k)}" ${String(k)===String(v)?'selected':''}>${h(l)}</option>`).join('')}
function select(key,label,now,options,ic=''){return `<label class="sel" title="${h(label)}">${ic?ico(ic,16):''}<select data-s="${key}" aria-label="${h(label)}">${opts(now,options)}</select>${ico('ChevronDown',14)}</label>`}
function clockTabs(){return `<div class="clocks" aria-label="Time control">${['blitz','bullet'].map(k=>`<button data-a="clock" data-k="${k}" aria-pressed="${k===S.k}">${ico(k==='blitz'?'Zap':'Timer',18)} ${clName(k)} <small>${tc(k)}</small></button>`).join('')}${S.view==='rankings'?dualSwitch():''}</div>`}
function pills(key,choices,on){return `<div class="pills">${choices.map(([v,l])=>`<button data-a="${key}" data-k="${v}" aria-pressed="${v===on}">${l}</button>`).join('')}</div>`}
function outcome(w,d,l,show=true){const n=w+d+l;return `<span class="out" title="${num(w)} wins (${pct(w,n)}) · ${num(d)} draws (${pct(d,n)}) · ${num(l)} losses (${pct(l,n)})"><span class="rail" aria-label="${w} wins, ${d} draws, ${l} losses">${[w,d,l].map((q,i)=>q?`<i style="flex:${q};background:var(--${['win','draw','loss'][i]})"></i>`:'').join('')}</span>${show?`<span class="wdl"><span>${S.percent?pct(w,n):num(w)}</span><span>${S.percent?pct(d,n):num(d)}</span><span>${S.percent?pct(l,n):num(l)}</span></span>`:''}</span>`}
function stat(label,value,sub=''){return `<div class="metric"><span>${label}</span><strong>${value}</strong>${sub?`<small>${sub}</small>`:''}</div>`}
function empty(head,sub='',act=''){return `<div class="empty">${ico('Search',24)}<strong>${head}</strong><span>${sub}</span>${act}</div>`}
function busy(text){return `<div class="busy"><span></span>${text}</div>`}
function pagebar(n,pg,size,key='page'){const last=Math.max(1,Math.ceil(n/size)),p=Math.min(pg,last);return `<div class="pager"><span>${n?num((p-1)*size+1)+'–'+num(Math.min(p*size,n)):'0'} of ${num(n)}</span>${key==='page'?select('pagesize','Rows per page',size,[10,25,50,100].map(x=>[x,x+' rows'])):''}<div>${[['ChevronsLeft',1,'First'],['ChevronLeft',p-1,'Previous'],['ChevronRight',p+1,'Next'],['ChevronsRight',last,'Last']].map(([i,v,s],j)=>(j===2?`<span>${p} / ${last}</span>`:'')+button(key,ico(i,16),'pg',`data-i="${v}" aria-label="${s} page" ${v<1||v===p||v>last?'disabled':''}`)).join('')}</div></div>`}
let toastID;
function toast(m){const v=$('#toast');v.textContent=m;v.classList.add('visible');clearTimeout(toastID);toastID=setTimeout(()=>v.classList.remove('visible'),3300)}
function saveFile(name,txt,type='text/plain;charset=utf-8'){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type}));a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),45000)}
function csvExport(name,table){saveFile(name+'.csv','\ufeff'+table.map(row=>row.map(x=>'"'+String(x??'').replaceAll('"','""')+'"').join(',')).join('\r\n'),'text/csv;charset=utf-8')}
async function copy(s,msg='Copied to clipboard'){try{await navigator.clipboard.writeText(s);toast(msg)}catch{openDialog('Copy text',`<textarea class="copybox" readonly>${h(s)}</textarea>`);$('.copybox').select()}}
function openDialog(title,body,cl=''){const d=$('#dialog');d.className=cl;d.innerHTML=`<div class="dialogtop"><h2 id="dialog-title">${title}</h2>${button('dismiss',ico('X'),'sq','aria-label="Close"')}</div><div class="dialogbody">${body}</div>`;if(!d.open)d.showModal()}
const closeDialog=()=>{if($('#dialog').open)$('#dialog').close()};
function benchDelta(e){const r=bench();return estimate(e)!=null&&estimate(r)!=null?estimate(e)-estimate(r):null}
const palette=['#edba62','#76b8fa','#65c7a2','#cb93ee'];
const fetches=new Map(),pending=new Map();
window.EARL={receive(key,base64){const entry=pending.get(key);if(!entry)return;pending.delete(key);
 try{const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(base64):Uint8Array.from(atob(base64),c=>c.charCodeAt(0)),stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')),r=new Response(stream);
 (key.endsWith('-ci')?r.arrayBuffer().then(b=>new Uint32Array(b)):r.json()).then(entry.ok,entry.fail)}catch(e){entry.fail(e)}}};
function getData(key,src=key){
 if(fetches.has(key))return fetches.get(key);
 let task=window.earlPacket?window.earlPacket(key,src).catch(err=>{fetches.delete(key);throw err}):new Promise((ok,fail)=>{const el=document.createElement('script');
 const reject=e=>{pending.delete(key);fetches.delete(key);fail(e)};
 pending.set(key,{ok,fail:reject});el.src='data/'+src+'.js';el.async=true;
 el.onload=()=>{el.remove();if(pending.has(key))reject(Error('Missing data'))};
 el.onerror=()=>{el.remove();reject(Error('Could not open this part of the current edition.'))};document.head.append(el)});
 fetches.set(key,task);
 // Replays and engine downloads are disposable, even after a long browsing session.
 const big=[...fetches.keys()].filter(k=>/-(?:p)?\d+$/.test(k));if(big.length>12)fetches.delete(big[0]);return task
}
const getRows=(k=S.k)=>getData(k+'-games'),getBook=(k=S.k)=>getData(k+'-openings');
const ciMatrix=(k=S.k)=>getData(k+'-'+(k==='bullet'?'pool':S.scope)+'-ci');
const frames=async(j,k=S.k)=>packed.frame(k,await getRows(k),j);
const reasons=['Checkmate','Threefold repetition','Insufficient material','Fifty-move rule','Stalemate','Time forfeit','Engine crash','Engine hang','Illegal move','Startup timeout','Readiness timeout','Protocol error','Interrupted'];
const resultOf=g=>['0–1','½–½','1–0'][g[2]], myScore=(g,i)=>g[0]===i?g[2]:2-g[2];
function where(k){return k==='blitz'?'3 min + 2 sec':'45 sec + 0.5 sec'}
function horange(val,err){return val==null?'Unranked':!err?'—':E(val-err)+' – '+E(val+err)}
function route(href,replace=false){const dest='#'+href;if(location.hash===dest||replace){history.replaceState(null,'',dest);renderPage()}else location.hash=href}
function linkToEngine(e,k=S.k){return 'engine/'+k+'/'+short(e)}
function goGames(e='',opp='',query=''){return 'games/'+S.k+'?'+new URLSearchParams({...(e?{engine:short(e)}:{}),...(opp?{opp:short(opp)}:{}),...query})}
function titleLine(eyebrow,title,description){return `<div class="wrap subhero"><div><div class="kicker">${eyebrow}</div><h1>${title}</h1><p>${description}</p></div>${clockTabs()}</div>`}
function nameForClock(e,k){return readID(e.id,k)}
function searchText(e){return (e.n+' '+e.f).toLowerCase()}
function searchRule(query){
 const parts=query.trim().toLowerCase().split(/\s+/),byTitle=e=>parts.every(p=>searchTerm(e,p));
 if(D().items.some(byTitle))return byTitle;
 return e=>parts.every(p=>searchTerm(e,p)||[creditOf(e).author,creditOf(e).uci].some(v=>v&&v.toLowerCase().includes(p)))
}
function searchTerm(e,part){
 const all=searchText(e);
 if(/^[a-f0-9]{6,64}$/.test(part)&&e.id.startsWith(part))return true;
 if(/^\d+(?:\.\d+)*$/.test(part))return all.split(/[^a-z0-9.]+/).some(t=>t.replace(/^v(?=\d)/,'').startsWith(part));
 return all.includes(part)
}
function fmtUTC(t){return new Date(t*1000).toISOString().slice(0,10).replaceAll('-','.')}
function errorBox(){return empty('This section couldn’t load.','Keep the EARL folder together and use a current version of Edge, Chrome, Firefox or Safari.',button('retry','Try again'))}


function npsCaution(e){return e.speed!=null&&e.speed>=1e9}
function npsCell(e){return npsCaution(e)?`<span title="Unverified node counter. This engine reports over one billion nodes per measured second. The original unit is preserved." class="counterAlert">${(e.speed/1e9).toFixed(2)}B ${ico('CircleAlert',14)}</span>`:speed(e.speed)}


// Show the capture instant. A visit or an asset redeployment does not change it.
const centralTime=new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',hour:'numeric',minute:'2-digit',hour12:true});
const utcStamp=x=>new Date(x).toISOString().slice(0,16).replace('T',' ')+' UTC';
const asOfText=x=>date(x,true)+' · '+centralTime.format(new Date(x)).replace(/\s+/g,' ')+' CT';
function asOfLabel(x,also=null){
 const label=asOfText(x), different=also&&asOfText(also)!==label;
 const details=also?'Blitz '+utcStamp(x)+' · Bullet '+utcStamp(also):'Games captured '+utcStamp(x);
 const value=(v,prefix='')=>`<time datetime="${h(v)}">${prefix}${h(asOfText(v))}</time>`;
 return `<span class="asOf${different?' twoDates':''}" title="${h(details)}"><span class="stampPrefix">As of </span>${different?value(x,'Blitz ')+value(also,'Bullet '):value(x)}</span>`
}

;
'use strict';
// A game range limits the rows shown. It never changes the rating pool.
const gameCounts=(()=>{
 const keys=['blitz','bullet'],any={min:0,max:null};
 const active=new Map(keys.map(k=>[k,new Map(EDITION[k].items.filter(e=>e.active).map(e=>[e.id,e]))]));
 const standard=k=>({min:defaultMin(k),max:null});
 const fits=(n,r)=>n>=r.min&&(r.max===null||n<=r.max);
 const same=(a,b)=>a.min===b.min&&a.max===b.max;
 const label=r=>r.max===null?r.min?num(r.min)+'+':'Any':r.min===r.max?num(r.min):r.min?num(r.min)+'–'+num(r.max):'≤'+num(r.max);
 const value=(e,hist)=>!e.active||hist?e.pool.g:eventStats(e).g;
 const onBoth=id=>id==='bothMin'||id==='crossSet';
 const clocks=id=>onBoth(id)?keys:[S.k];
 const current=id=>id==='crossSet'?cross.counts:id==='patternFloor'?patternState.counts:S.counts;
 const source=id=>id==='bothMin'?both.show:id==='minimum'&&S.k==='blitz'?S.scope:id==='crossSet'?'pool':'event';
 const mode=id=>id==='bothMin'?both.mode:id==='minimum'?S.mode:'best';
 function resolve(counts,m,scope){
  const r={history:!!counts.history&&scope==='pool',match:!!counts.match};
  for(const k of keys)r[k]=counts[k]??(m==='best'?standard(k):any);
  return r
 }
 const ranges=id=>resolve(current(id),mode(id),source(id));
 function qualifies(e,k,r,requireBoth=false){
  if(!fits(value(e,r.history),r[k]))return false;
  if(!requireBoth)return true;
  const other=k==='blitz'?'bullet':'blitz',peer=active.get(other).get(e.id);
  return !!peer&&fits(value(peer,r.history),r[other])
 }
 function stats(k,hist){
  const g=Array.from(active.get(k).values(),e=>value(e,hist)).sort((a,b)=>a-b);
  const n=g.length,median=n?Math.ceil((g[(n-1)>>1]+g[n>>1])/2):0;
  return {g,median,high:g[Math.floor(n*.75)]||0,peak:g.at(-1)||0}
 }
 function presets(id){
  const dual=onBoth(id),cfg=ranges(id),kk=clocks(id),values=kk.map(k=>stats(k,cfg.history));
  const choices=[];
  function add(code,text,limits){choices.push({code,text,limits})}
  add(id==='crossSet'?'qualified':'standard',dual?keys.map(defaultMin).join(' / ')+' games':defaultMin(S.k)+'+ games',kk.map(standard));
  add(id==='crossSet'?'finite':'0',id==='crossSet'?'All rated builds':'Any games',kk.map(()=>any));
  for(const [key,desc] of [['median','Median'],['high','75th percentile']]){
   const cuts=values.map(x=>x[key]);
   add(key,desc+' · '+cuts.map(n=>num(n)+'+').join(' / '),cuts.map(min=>({min,max:null})))
  }
  // Offer progressively larger steps as the snapshot grows, plus arbitrary
  // integer bounds in the editor. The largest quick pick is never a cap.
  const peak=Math.max(...values.map(x=>x.peak));
  const quick=[10,25,50,75,100,150,200,250,300,400,500,600,700,800,900];
  for(let scale=1000;scale<=peak;scale*=10)for(const mult of [1,1.25,1.5,2,2.5,3,4,5,6,7.5,9])quick.push(scale*mult);
  for(const n of quick)if(n<=peak){
   if(!dual&&n===defaultMin(S.k)){choices[0].code=String(n);continue}
   add(String(n),num(n)+'+ '+(dual?'both':'games'),kk.map(()=>({min:n,max:null})))
  }
  const actual=kk.map(k=>cfg[k]),match=choices.find(x=>x.limits.every((r,i)=>same(r,actual[i])));
  const title=kk.map((k,i)=>clName(k)+' '+label(actual[i])).join(' · ');
  const short=dual&&!same(...actual)?actual.map(label).join(' / '):label(actual[0]);
  const summary=short==='Any'?'Any games':short+(dual&&!same(...actual)?'':short==='1'?' game':' games');
  return {choices,match,summary,title}
 }
 function control(id){
  const {choices,match,summary,title}=presets(id);
  const items=[['custom','Custom range…'],...choices.map(x=>[x.code,x.text])];
  if(!match)items.splice(1,0,['current',title]);
  const desc=({minimum:'Minimum games',bothMin:'Minimum sample',crossSet:'Comparison set',patternFloor:'Minimum active games'})[id];
  const cfg=ranges(id),custom=clocks(id).some(k=>!same(cfg[k],mode(id)==='best'?standard(k):any))||cfg.history||(id==='bothMin'&&cfg.match);
  return `<div class="countPicker${custom?' changed':''}" data-count="${id}">
   <label class="countFace" title="${h(title)} games · ${cfg.history?'Includes retained Blitz games':'Active tournament games'}">${ico('Filter',16)}<span>${h(summary)}</span>${ico('ChevronDown',14)}
   <select data-s="${id}" aria-label="${desc}">${opts(match?.code??'current',items)}</select></label>
   <button type="button" data-count-edit="${id}" title="Custom game range" aria-label="Custom game range" aria-haspopup="dialog">${ico('SlidersVertical',16)}<span>Custom</span></button></div>`
 }
 function sync(id){
  const el=$('[data-count="'+id+'"]');
  if(!el)return;
  const focus=el.contains(document.activeElement)?(document.activeElement.tagName==='SELECT'?'select':'button'):null;
  el.outerHTML=control(id);
  if(focus)$('[data-count="'+id+'"] '+focus).focus({preventScroll:true})
 }
 function apply(id,next){
  if(id==='crossSet'){cross.counts=next;sync(id);refreshCross();return}
  if(id==='patternFloor'){patternState.counts=next;patternState.page=1;sync(id);patternTable();return}
  S.counts=next;S.page=1;
  if(both){both.blitz=both.bullet=1}
  if(id==='bothMin'){both.focus='';drawBoth(true)}
  else{sync(id);drawRanks()}
 }
 function parse(s,blank){
  if(s==null||s.trim()==='')return blank;
  if(!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(s.trim()))return NaN;
  const n=Number(s.replaceAll(',',''));
  return Number.isSafeInteger(n)?n:NaN
 }
 function fromParams(p,dual=false){
  const obj={};
  for(const k of dual?keys:[S.k]){
   const suffix=dual?clName(k):'';
   const min=parse(p.get('min'+suffix),0),max=parse(p.get('max'+suffix),null);
   if((p.has('min'+suffix)||p.has('max'+suffix))&&Number.isFinite(min)&&(max===null||max>=min))obj[k]={min,max}
  }
  if(dual&&p.get('match')==='1')obj.match=true;
  if(p.get('history')==='1')obj.history=true;
  return obj
 }
 function params(p,id){
  const v=ranges(id);
  for(const k of clocks(id)){
   const suffix=onBoth(id)?clName(k):'';
   p.set('min'+suffix,v[k].min);
   if(v[k].max!==null)p.set('max'+suffix,v[k].max)
  }
  if(v.history)p.set('history','1');
  if(id==='bothMin'&&v.match)p.set('match','1');
  return p
 }
 function card(k,r){
  const title=clName(k);
  const field=(key,name,initial,placeholder)=>`<label>${name}<input type="text" aria-label="${title} ${name.toLowerCase()} games" inputmode="numeric" autocomplete="off" spellcheck="false" data-bound="${key}" placeholder="${placeholder}" value="${initial??''}" aria-describedby="err-${k}"></label>`;
  return `<section class="countCard" data-clock="${k}">
   <div class="countHead">${ico(k==='blitz'?'Zap':'Timer',19)}<h3>${title}</h3><span>${tc(k)}</span></div>
   <div class="countFields">${field('min','Minimum',r.min||'','0')}${field('max','Maximum',r.max,'No limit')}</div>
   <div id="err-${k}" class="countError" role="alert"></div>
   <div class="countBars" role="img"></div><div class="countScale"></div>
   <div class="countQuick"><button type="button" data-cut="any">Any</button><button type="button" data-cut="median">Median+</button><button type="button" data-cut="high">75th percentile</button></div>
   <div class="countTotal"></div></section>`
 }
 function edit(id){
  const dual=onBoth(id),kk=clocks(id),cfg=ranges(id),ranking=id==='minimum'||id==='bothMin';
  const toggle=(name,text,on)=>`<label class="check"><input id="${name}" type="checkbox" ${on?'checked':''}>${text}</label>`;
  openDialog('Games per build',`<form id="gameBounds">
   <p class="countLead">Set an inclusive range. Leave the maximum blank for no upper limit.</p>
   ${dual?toggle('countLink','Use the same range for both lists',same(cfg.blitz,cfg.bullet)&&current(id).linked!==false):''}
   <div class="countGrid">${kk.map(k=>card(k,cfg[k])).join('')}</div>
   ${id==='bothMin'?toggle('countMatch','Only show builds that qualify on both lists',cfg.match):''}
   ${source(id)==='pool'?toggle('countHistory','Include retained Blitz games in the count',cfg.history):''}
   <p class="countHelp"></p><div class="countsLive" role="status"></div>
   <div class="actions"><button type="button" class="btn ghost" id="countDefault">Reset</button>${button('dismiss','Cancel')}<button type="submit" class="btn primary">Apply filters</button></div></form>`,dual?'countDialog doubleCount':'countDialog');
  const form=$('#gameBounds'),link=$('#countLink'),match=$('#countMatch'),history=$('#countHistory');
  const section=k=>form.querySelector('[data-clock="'+k+'"]');
  const field=(k,key)=>section(k).querySelector('[data-bound="'+key+'"]');
  function set(k,r){field(k,'min').value=r.min||'';field(k,'max').value=r.max??''}
  function update(driver){
   if(link?.checked&&driver)for(const key of ['min','max'])field(driver==='blitz'?'bullet':'blitz',key).value=field(driver,key).value;
   const next={...current(id)};
   if(link)next.linked=link.checked;
   if(match)next.match=match.checked;
   if(history)next.history=history.checked;
   let valid=true;
   const hist=!!next.history&&source(id)==='pool';
   for(const k of kk){
    const min=parse(field(k,'min').value,0),max=parse(field(k,'max').value,null);
    const err=Number.isNaN(min)||Number.isNaN(max)?'Enter whole numbers of zero or more.':max!==null&&max<min?'Maximum must be at least the minimum.':'';
    $('#err-'+k).textContent=err;
    for(const key of ['min','max'])field(k,key).setAttribute('aria-invalid',String(!!err));
    const r=next[k]={min,max},box=section(k),{g,peak,median,high}=stats(k,hist);
    const bins=Array.from({length:Math.min(32,peak+1)},()=>[0,0]);
    let total=0;
    for(const n of g){const bin=bins[Math.floor(n*bins.length/(peak+1))];bin[0]++;if(!err&&fits(n,r)){bin[1]++;total++}}
    const scale=Math.max(1,...bins.map(b=>b[0]));
    const chart=box.querySelector('.countBars');
    chart.setAttribute('aria-label',titleText(g,median,peak));
    const edge=i=>Math.ceil(i*(peak+1)/bins.length);
    chart.innerHTML=bins.map(([n,m],i)=>`<i title="${num(edge(i))}–${num(edge(i+1)-1)} games · ${m} of ${n} builds in range" style="height:${n?Math.max(6,n*100/scale):0}%"><b style="height:${n?100*m/n:0}%"></b></i>`).join('');
    box.querySelector('.countScale').innerHTML=`<span>0</span><span>Median <b>${num(median)}</b></span><span>Max <b>${num(peak)}</b></span>`;
    for(const b of box.querySelectorAll('[data-cut]')){
     const n=({any:0,median,high})[b.dataset.cut];b.dataset.min=n;
     b.title=n?'At least '+num(n)+' games':'Remove both limits';b.setAttribute('aria-pressed',String(!err&&min===n&&max===null))
    }
    box.querySelector('.countTotal').innerHTML=err?'Check range':`<b>${num(total)}</b> of ${num(g.length)} active builds`;
    if(err)valid=false
   }
   const countNote=hist?'Blitz counts include retained games.':'Counts use active tournament games.';
   const note=ranking?' Totals are before search and family grouping.':'';
   const extra=id==='minimum'&&S.roster==='all'&&S.k==='blitz'&&S.scope==='pool'?' Retired builds use their pool totals.':id==='crossSet'?' The comparison requires two active ratings.':match?.checked&&both.mode!=='all'?' Use All builds for an identical field.':'';
   form.querySelector('.countHelp').textContent=countNote+note+extra;
   let message='';
   if(valid&&dual){
    const resolved=resolve(next,mode(id),source(id));
    const paired=Array.from(active.get('blitz').values()).filter(e=>qualifies(e,'blitz',resolved,true)).length;
    const rated=sharedRanks(resolved).all.length;
    message=num(paired)+' '+(paired===1?'build meets':'builds meet')+' both ranges'+(rated===paired?'':' · '+num(rated)+' rated in both')
   }
   form.querySelector('.countsLive').textContent=message;
   if(!dual)form.querySelector('.countTotal').setAttribute('role','status');
   form.querySelector('[type=submit]').disabled=!valid;
   return valid?next:null
  }
  function titleText(g,median,peak){return 'Games per active build. Minimum '+num(g[0])+', median '+num(median)+', maximum '+num(peak)+'.'}
  form.oninput=e=>update(e.target.closest('[data-clock]')?.dataset.clock||(e.target===link?'blitz':null));
  form.onclick=e=>{
   const b=e.target.closest('[data-cut]');
   if(b){const k=b.closest('[data-clock]').dataset.clock;set(k,{min:b.dataset.min});update(k)}
   if(e.target.id==='countDefault'){
    if(link)link.checked=false;if(match)match.checked=false;if(history)history.checked=false;
    for(const k of kk)set(k,mode(id)==='best'?standard(k):any);update()
   }
  };
  form.onsubmit=e=>{e.preventDefault();const v=update();if(v){closeDialog();apply(id,v)}};
  update();
  if(!matchMedia('(pointer:coarse)').matches)field(kk[0],'min').select()
 }
 document.addEventListener('click',e=>{
  const trigger=e.target.closest('[data-count-edit]');
  if(trigger)edit(trigger.dataset.countEdit)
 });
 document.addEventListener('change',({target:t})=>{
  if(!t.closest('[data-count]'))return;
  const id=t.dataset.s,choice=t.value,{match,choices}=presets(id);
  if(choice==='custom'){t.value=match?.code??'current';edit(id);return}
  const item=choices.find(x=>x.code===choice);
  if(!item)return;
  const next={...current(id)};
  if(onBoth(id))next.linked=same(...item.limits);
  clocks(id).forEach((k,i)=>next[k]=item.limits[i]);
  apply(id,next)
 });
 return {resolve,qualifies,control,sync,ranges,label,fromParams,params,standard,same}
})();

;
'use strict';
const isSuperwide=()=>innerWidth>=2480;
let both=null;
function dualSwitch(active=false){
 return `<button class="bothToggle" data-a="dual" aria-pressed="${active}" title="Display both clocks together">${ico('Columns3',17)} Both lists</button>`
}
function showDual(reset=false,params=null){
 document.body.classList.add('dualMode');
 const x=EDITION.blitz,y=EDITION.bullet;
 const shared=params?.has('rankview');
 if(reset||!both||shared){
  both={mode:'best',order:'elo',dir:-1,query:'',blitz:1,bullet:1,starred:false,show:'pool',focus:''};
  if(reset)S.counts={};
  else if(shared){
   const mode=params.get('rankview'),order=params.get('sort');
   if(modeLabels.some(([k])=>k===mode))both.mode=mode;
   if(['elo','name','ci','trend','g','score','wdl','draw','speed'].includes(order))both.order=order;
   both.dir=params.get('dir')==='up'?1:-1;
   both.show=params.get('scope')==='event'?'event':'pool';
   both.query=(params.get('q')||'').slice(0,140);
   for(const k of ['blitz','bullet'])both[k]=Math.max(1,parseInt(params.get(k+'Page'))||1);
   if(params.has('focus'))both.focus=readID(params.get('focus'))?.id||'';
   S.counts=gameCounts.fromParams(params,true);
   S.percent=params.get('pct')==='1';document.body.classList.toggle('percent',S.percent)
  }else Object.assign(both,{mode:S.mode,show:S.scope,query:S.search,starred:S.onlyStar})
 }
 const lead=S.k;
 $('#content').innerHTML=`<section class="hero doubleHero"><div class="wrap dualHeroContent">
 <div class="hero-in"><div class="eyeline"><span class="prov">${ico('FlaskConical',14)} Provisional</span><span class="edition">${ico('CalendarDays',15)} ${asOfLabel(x.stamp,y.stamp)}</span></div>
 <h1>Engine rankings</h1><div class="figures"><div>${ico('Cpu',19)}<span><strong>${x.active}</strong><small>Builds per clock</small></span></div><div>${ico('Swords',19)}<span><strong>${num(x.official+y.official)}</strong><small>Active games</small></span></div><div>${ico('Repeat2',19)}<span><strong>${num(x.complete+y.complete)}</strong><small>Active pairs</small></span></div></div></div>
 ${tournamentProgress()}<div class="dualAside"></div></div></section>
 <div class="wrap home dualBody"><div class="dualTools"><div class="clocks"><button data-a="clock" data-k="blitz">${ico('Zap',17)} Blitz</button><button data-a="clock" data-k="bullet">${ico('Timer',17)} Bullet</button>${dualSwitch(true)}</div>
 <div class="searchBox">${ico('Search',18)}<input type="search" autocomplete="off" placeholder="Search both rating lists" id="bothQuery" aria-label="Search both lists"><kbd>/</kbd></div>
 ${pills('bothMode',modeLabels,both.mode)}
 ${gameCounts.control('bothMin')}
 ${select('bothScope','Data source','pool',[['pool','Rating Center'],['event','Active only']])}
 ${button('bothStar',ico('Star',17)+' Saved','','aria-pressed="false"')}${button('share',ico('Link2',16),'sq','title="Copy both filtered lists" aria-label="Copy both lists link"')}${button('bothReset',ico('RotateCcw',16),'sq','title="Reset this view" aria-label="Reset this view"')}</div>
 <div id="dualInfo"></div><div class="dualTables"><section id="duo-blitz" class="panel"></section><section id="duo-bullet" class="panel"></section></div>
 <div class="under"><p>${ico('Info',15)} Click a build to inspect its games. Use the target symbol to isolate that configuration on both lists. The two clocks are rated independently. <a href="#method/${lead}">Testing method</a></p><a id="compareCounts" href="#insights/${lead}/clocks">Compare ranks across clocks ${ico('ChevronRight',14)}</a></div></div>`;
 $('#bothQuery').value=both.query;drawBoth();
 for(const k of ['blitz','bullet']){const view=$('#duo-'+k+' .scroller');if(view&&both.scroll?.[k]){view.scrollTop=both.scroll[k][0];view.scrollLeft=both.scroll[k][1]}}both.scroll=null
}
function atClock(k,fn){
 const save={...S};
 try{
  Object.assign(S,{k,mode:both.mode,search:both.query,onlyStar:both.starred,kind:'all',roster:'active',scope:both.show,sort:both.order,dir:both.dir});
  return fn()
 }finally{Object.assign(S,save)}
}
function bothHead(k,label){
 const on=both.order===k;
 return `<th class="c-${k}" aria-sort="${!on?'none':both.dir<0?'descending':'ascending'}"><button data-bothsort="${k}" class="${on?'sorted':''}">${label}${ico(on?both.dir<0?'ChevronDown':'ChevronUp':'ArrowUpDown',13)}</button></th>`
}
function bothBoard(k){
 atClock(k,()=>{
  const d=D(),box=$('#duo-'+k),rows=showRows().rows.filter(({e})=>!both.focus||e.id===both.focus);
  const page=both[k]=Math.max(1,Math.min(both[k],Math.ceil(rows.length/25))),start=(page-1)*25,keys=['ci','trend','g','score','wdl','draw','speed'];
  box.innerHTML=`<div class="duoHeader"><div class="flex"><a href="#rankings/${k}" data-single="${k}" title="Open ${clName(k)} rankings">${ico(k==='blitz'?'Zap':'Timer',21)}<h2>${clName(k)}</h2></a><span class="tag">${tc(k)}</span><span class="minor">${num(scopeTotals(k,both.show).g)} ${scopeTotals(k,both.show).history?'pool':'event'} games · ${pct(scopeTotals(k,both.show).draws,scopeTotals(k,both.show).g)} draws</span></div><div class="actions"><span class="minor">${num(rows.length)} ${S.mode==='all'?(rows.length===1?'build':'builds'):(rows.length===1?'family':'families')}</span>${button('dualExport',ico('FileDown',16),'sq',`data-k="${k}" aria-label="Download ${clName(k)} ranking"`)}</div></div>
  ${!rows.length?empty('No matches in '+clName(k),both.starred?'There are no saved builds that match these filters.':both.focus?'This exact active configuration is unavailable here.':'Check the name, build selection and game range.'):`<div class="scroller rankscroller"><table class="ranktbl"><thead><tr><th class="c-rank">Rank</th>${bothHead('name','Engine')}${bothHead('elo','Elo')}${keys.map(m=>bothHead(m,columns[m][0])).join('')}<th class="c-pick">${ico('Focus',16)}</th></tr></thead><tbody>
  ${rows.slice(start,start+25).map(({e,rank})=>`<tr data-dkey="${k}" data-which="${e.i}" data-engineid="${e.id}"><td class="c-rank">${rankTag(rank)}</td><td class="c-name"><div class="namebox">${star(e)}${engineBtn(e)}${publicRow(e)}${eventStats(e).g<defaultMin(k)?'<span class="marker" title="Small sample"></span>':''}</div></td>
  <td class="c-elo">${E(estimate(e))}</td>${keys.map(m=>`<td class="c-${m}">${dataCell(e,m)}</td>`).join('')}<td class="c-pick">${button('dualPin',ico(both.focus?'X':'Focus',16),'sq ghost',`title="Find on both lists" aria-label="Isolate ${h(e.n)}"`)}</td></tr>`).join('')}
  </tbody></table></div>${pagebar(rows.length,page,25,k==='blitz'?'stepBlitz':'stepBullet')}`}`
 })
}
function drawBoth(reset=false){
 if(reset){both.blitz=1;both.bullet=1}
 const notes=[];
 notes.push(both.show==='pool'?'Blitz ratings include '+num(EDITION.blitz.extra+EDITION.blitz.missing)+' retained results. Bullet uses the active event.':'Both ratings use only their active tournament.');if(both.focus)notes.push('Matching one configuration');
 $('#bothQuery').value=both.query;
 gameCounts.sync('bothMin');$('[data-s=bothScope]').value=both.show;
 const r=gameCounts.ranges('bothMin');
 const summary=$('.dualAside'),stamp=JSON.stringify([S.k,r]);
 if(summary.dataset.current!==stamp){
  const {all,tau}=sharedRanks(r),n=Math.min(25,all.length);
  const common=all.filter(e=>e.xr<=n&&e.yr<=n).length;
  const link='#insights/'+S.k+'/clocks?'+gameCounts.params(new URLSearchParams(),'bothMin');
  $('#compareCounts').href=link;
  summary.dataset.current=stamp;
  summary.innerHTML=`<a href="${link}" title="Matched builds with active ratings before search or family grouping"><div class="kicker">${ico('ChartScatter',18)} Across clocks ${ico('ChevronRight',15)}</div><div class="dualStats"><span><b>${num(all.length)}</b><small>Matched builds</small></span><span><b>${Number.isFinite(tau)?tau.toFixed(3):'—'}</b><small>Rank correlation</small></span><span><b>${n?common+' / '+n:'—'}</b><small>${n===25?'In both top 25s':'In both lists'}</small></span></div><p>${gameCounts.label(r.blitz)} Blitz · ${gameCounts.label(r.bullet)} Bullet · ${r.history?'Pool':'Active'} games</p></a>`;
 }
 if(r.match)notes.push(both.mode==='all'?'Must qualify at both clocks':'Both ranges required before family selection');
 if(r.history)notes.push('Game counts include retained results');
 const starred=$('[data-a=bothStar]');starred.setAttribute('aria-pressed',both.starred);starred.classList.toggle('lit',both.starred);
 $$('[data-a=bothMode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===both.mode));
 const extra=both.query.trim()&&!both.focus&&!both.starred&&['blitz','bullet'].some(k=>atClock(k,()=>{
  const found=new Set(showRows().rows.map(r=>r.e.id)),match=searchRule(both.query);
  return D().items.some(e=>e.active&&!found.has(e.id)&&match(e))
 }));
 if(both.starred)notes.push('Saved configurations');
 if(both.mode==='latest'&&!both.query)notes.push('Most recent first game in each family');
 if(r.blitz.min<defaultMin('blitz')||r.bullet.min<defaultMin('bullet'))notes.push('Includes small samples');
 $('#dualInfo').innerHTML=notes.length||extra?`<div class="chips">${extra?'<button data-action="expandBoth">Include matches outside these filters</button>':''}${notes.map(t=>`<span>${t}</span>`).join('')}${(both.focus||both.query||both.starred||Object.keys(S.counts).length||both.mode!=='best'||both.show!=='pool')?'<button data-action="clearFocus">Clear filters</button>':''}</div>`:'';
 bothBoard('blitz');bothBoard('bullet')
}
function soloClock(k){
 storage.set('layout','single');
 Object.assign(S,{k,page:1,mode:both.mode,scope:both.show,search:both.query,onlyStar:both.starred,roster:'active',kind:'all'});
 route('rankings/'+k)
}
function dualClick(event){
 if(S.view!=='dual')return false;
 let el=event.target;if(el.closest('a.publisherIcon'))return false;
 if(el.closest('[data-single]')){event.preventDefault();soloClock(el.closest('[data-single]').dataset.single);return true}
 let row=el.closest('[data-dkey]'),node=el.closest('[data-a]'),sort=el.closest('[data-bothsort]');
 if(row){
  let k=row.dataset.dkey,e=EDITION[k].items[+row.dataset.which];
  if(node?.dataset.a==='star'){
   S.stars.has(e.id)?S.stars.delete(e.id):S.stars.add(e.id);storage.set('stars',[...S.stars]);
   if(both.starred)drawBoth();else $$('[data-engineid="'+e.id+'"] .star').forEach(b=>{const r=b.closest('[data-dkey]');b.outerHTML=star(EDITION[r.dataset.dkey].items[+r.dataset.which])})
  }else if(node?.dataset.a==='dualPin'){if(!both.focus){both.previous={mode:both.mode,counts:S.counts};both.focus=e.id;both.mode='all';S.counts={}}else {both.focus='';if(both.previous){both.mode=both.previous.mode;S.counts=both.previous.counts}}drawBoth(true)}
  else {both.scroll={};for(let name of ['blitz','bullet']){let x=$('#duo-'+name+' .scroller');if(x)both.scroll[name]=[x.scrollTop,x.scrollLeft]}route(linkToEngine(e,k)+'?scope='+both.show)}
  return true
 }
 if(sort){const key=sort.dataset.bothsort;both.dir=both.order===key?-both.dir:key==='name'||key==='ci'?1:-1;both.order=key;drawBoth(true);return true}
 if(el.closest('[data-action=expandBoth]')){both.focus='';both.mode='all';S.counts={};drawBoth(true);return true}
 if(el.closest('[data-action=clearFocus]')){showDual(true);return true}
 if(!node)return false;
 const {a,k,i}=node.dataset;
 if(a==='clock')soloClock(k);
 else if(a==='bothMode'){
  both.mode=k;both.focus='';drawBoth(true)
 }else if(a==='bothStar'){both.starred=!both.starred;if(both.starred){both.prevStars=both.mode;both.mode='all';both.focus=''}else both.mode=both.prevStars||'best';node.setAttribute('aria-pressed',both.starred);node.classList.toggle('lit',both.starred);drawBoth(true)}
 else if(a==='stepBlitz'||a==='stepBullet'){const key=a==='stepBlitz'?'blitz':'bullet';both[key]=+i;bothBoard(key);$('#duo-'+key).scrollIntoView({block:'start'})}
 else if(a==='bothReset')showDual(true);
 else if(a==='dualExport')atClock(k,exportRanks);
 else if(a!=='dual')return false;
 return true
}
document.addEventListener('input',({target:t})=>{if(t.id==='bothQuery'){both.query=t.value;both.focus='';drawBoth(true)}});
document.addEventListener('change',({target:t})=>{if(t.dataset.s==='bothScope'){both.show=t.value;drawBoth(true)}});
document.addEventListener('keydown',e=>{if(S.view==='dual'&&e.key==='/'&&!e.ctrlKey&&!e.altKey&&!$('#dialog').open&&!/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)){e.preventDefault();$('#bothQuery').focus()}});

;
'use strict';
const peerStats=e=>PEERS[S.k][pool()][e.i];
function scopeCaption(k=S.k,which=pool()){
 return k==='blitz'&&which==='pool'?'Rating Center · includes retained history':'Active tournament'
}
function scopeTotals(k=S.k,which=pool()){
 const d=EDITION[k],wide=which==='pool'&&k==='blitz';
 return {g:wide?d.pool:d.official,pairs:wide?d.pairs:d.complete,draws:wide?d.items.reduce((n,e)=>n+e.pool.d,0)/2:d.outcomes[1],history:wide}
}
function scopeGuide(){
 const d=D(),x=scopeTotals();
 return `<span>${ico('Database',14)} ${x.history?num(d.official)+' active + '+num(d.pool-d.official)+' retained = '+num(d.pool)+' Rating Center games':'Active tournament · '+num(x.g)+' official games'} · ${num(d.fit[pool()==='pool'?0:1].used)} fitted pairs</span>${S.k==='blitz'?button('scopeToggle',x.history?'Use active games only':'Include retained history','asText'):''}`
}
function profileSummary(e){
 const a=info(e),d=D(),[average,rated,near,missing,past,live]=peerStats(e);
 const tags=[['Opponent average',E(average),num(rated)+' games vs. rated builds'],['Within 200 Elo',a.elo==null?'—':num(near),a.elo==null?'No finite estimate':'Games against nearby rivals'],['Replayable games',num(a.g-missing),num(live)+' active · '+num(past)+' retained']];
 const context=`${clName(S.k)} ${tc(S.k)} | ${scopeCaption()} | ${asOfText(d.stamp)}`;
 return `<section class="panel pad sectionGap provenance"><div class="line wrapline"><h2>Opposition & evidence</h2>${button('cite',ico('Copy',15)+' Copy citation')}</div>
 <p class="hint">${h(context)}</p><div class="threeReadings">${tags.map(row=>stat(...row)).join('')}</div>
 <p class="hint">Opponent average weights each official game once when the opponent has a finite rating. ${num(a.g-rated)} games are outside that average. ${num(a.samples-a.used)} complete pairs are outside the finite fit. ${num(a.g-2*a.samples)} unmatched results count in the record.</p>
 <div class="actions">${e.active?`<a class="btn" href="#insights/${S.k}/nearby">Opponent coverage</a>`:''}${a.fail?`<a class="btn" href="#games/${S.k}?engine=${short(e)}&scope=${pool()}&out=3&end=faults">Inspect fault losses</a>`:''}<a class="btn" href="downloads/EARL-${S.k}-evidence.zip" download>${ico('Download',16)} Verify results</a></div></section>`
}
function citationText(){
 const e=engine(S.engine),d=D(),a=info(e);
 const first=`${e.n} [${short(e)}] — EARL ${clName(S.k)} ${tc(S.k)}. ${a.elo==null?'No finite Elo':E(a.elo)+(a.err?' ±'+E(a.err)+' Elo (approx. 95%)':' Elo (fixed reference)')}. ${num(a.g)} official games (+${a.w} =${a.d} −${a.l}), ${num(a.opp)} opposing builds, ${num(a.used)} fitted pairs. ${scopeCaption()}.`;
 const hardware=`AMD Ryzen Threadripper 7970X. ${e.threads?e.threads+' reported thread'+(e.threads===1?'':'s'):'Thread count unverified'}. ${e.hash?e.hash+' MB hash':'Hash unverified'}.${e.device==='gpu'?' GPU identity unverified.':''} Berserk 13 fixed at 3586. Provisional edition captured ${d.stamp}.`;
 const address=location.protocol==='https:'&&!document.querySelector('meta[name="robots"][content*="noindex"]')?'\n'+location.href.split('#')[0]+'#'+linkToEngine(e)+'?scope='+pool():'';
 return first+'\n'+hardware+address
}
function restoreRankOptions(p){
 const known=(name,choices,fallback)=>choices.includes(p.get(name))?p.get(name):fallback;
 if(!p.has('rankview'))return;S.priorLink=p.get('edition')&&p.get('edition')!==D().stamp?p.get('edition').slice(0,32):'';
 S.scope=p.get('scope')==='event'?'event':'pool';
 S.roster=S.k==='blitz'&&S.scope==='pool'&&p.get('retained')==='1'?'all':'active';
 S.onlyStar=false;
 S.mode=known('rankview',['best','latest','all'],'best');
 S.search=(p.get('q')||'').slice(0,140);
 S.kind=known('versions',['all','dev','release'],'all');
 S.sort=known('sort',['elo','name',...Object.keys(columns)],'elo');
 S.dir=p.get('dir')==='up'?1:-1;
 S.counts=gameCounts.fromParams(p);
 S.size=+known('rows',['10','25','50','100'],'25');
 S.page=Math.max(1,parseInt(p.get('page'))||1);
 S.anchor=readID(p.get('ref'))?.id||'';
 if(p.has('cols'))S.cols=new Set(p.get('cols').split(',').filter(c=>c in columns));
 S.percent=p.get('pct')==='1';S.compact=p.get('compact')==='1'
}
function rankingHash(){
 const p=new URLSearchParams({rankview:S.mode,edition:D().stamp,scope:pool(),sort:S.sort,dir:S.dir===1?'up':'down',rows:S.size,page:S.page,cols:[...S.cols].join(',')});
 gameCounts.params(p,'minimum');
 if(S.search)p.set('q',S.search);if(S.kind!=='all')p.set('versions',S.kind);
 if(S.roster==='all')p.set('retained','1');
 if(S.percent)p.set('pct','1');if(S.compact)p.set('compact','1');
 if(S.anchor)p.set('ref',short(bench()));
 return '#rankings/'+S.k+'?'+p
}
function viewURL(){
 if(S.view==='dual'){
  if(both.starred){toast('Saved builds stay private. Turn off Saved to copy a link.');return null}
  const p=gameCounts.params(new URLSearchParams({rankview:both.mode,scope:both.show,sort:both.order,dir:both.dir===1?'up':'down',blitzPage:both.blitz,bulletPage:both.bullet}),'bothMin');
  if(both.query)p.set('q',both.query);
  if(both.focus)p.set('focus',both.focus);
  if(S.percent)p.set('pct','1');
  return location.href.split('#')[0]+'#dual/'+S.k+'?'+p
 }
 if(S.view==='rankings'){
  if(S.onlyStar){toast('Saved builds stay private. Use Compare to link a specific selection.');return null}
  return location.href.split('#')[0]+rankingHash()
 }
 if(S.view==='compare')return location.href.split('#')[0]+'#'+compareLink();
 if(S.view==='engine')return location.href.split('?')[0]+'?scope='+S.scope;
 return location.href
}
function plainList(){
 const k=S.k,d=D(),rows=d.items.filter(e=>e.active).sort((a,b)=>(b.pool.elo??-Infinity)-(a.pool.elo??-Infinity)||a.n.localeCompare(b.n));
 const pad=(x,w)=>String(x).padStart(w),str=v=>v==null?'—':v;
 let width=rows.reduce((n,e)=>Math.max(n,e.n.length),5)+2;
 const lines=['EARL / Engine Arena Rating List — Provisional',clName(k)+' / '+where(k)+' / '+scopeCaption(k,'pool'),'Snapshot '+d.stamp+' / all active configurations / no minimum','Berserk 13 = 3586. Elo intervals are approximate 95% half-widths.','W/D/L includes all official results. Fit pairs count both colors with finite opponents.','', 'Rank  '+'Engine'.padEnd(width)+'  Elo   ±95  Games   Win  Draw  Loss   Score   Opp.  Pairs   Fit  Configuration'];
 let rank=0,last=null;
 for(let [i,e]of rows.entries()){
  const a=e.pool;if(last!==a.elo)rank=i+1;last=a.elo;
  lines.push(pad(a.elo==null?'—':rank,4)+'  '+e.n.padEnd(width)+pad(E(a.elo),5)+pad(a.err?E(a.err):e.i===d.anchor?'Fixed':'—',6)+pad(a.g,7)+pad(a.w,6)+pad(a.d,6)+pad(a.l,6)+pad(labelScore(score(a)),8)+pad(a.opp,7)+pad(a.samples,7)+pad(a.used,6)+'  '+short(e))
 }
 saveFile('EARL-'+k+'-active.txt','\ufeff'+lines.join('\r\n')+'\r\n','text/plain;charset=utf-8')
}
document.addEventListener('click',e=>{
 const a=e.target.closest('[data-a]')?.dataset.a;
 if(a==='cite')copy(citationText());
 if(a==='textList')plainList()
})


const spreadIndex=Object.fromEntries(Object.entries(MODELS).map(([key,d])=>[key,new Map(d.scores.map(([id,...v])=>[id,Math.max(...v)-Math.min(...v)]))]));
function modelSpread(e){return spreadIndex[S.k+'-'+pool()]?.get(short(e))??null}


function tournamentProgress(){
 return `<aside class="eventProgress" aria-label="Active tournament progress"><div class="progressCaption"><span>${ico('ChartColumn',17)} Tournament progress</span><small title="Tournament snapshot in UTC">${utcStamp(D().stamp).slice(11)}</small></div>${['blitz','bullet'].map(k=>{
  const d=EDITION[k],frac=pct(d.official,d.max);
  return `<a class="clockProgress clock-${k}" href="#insights/${k}/coverage" title="Open the ${clName(k)} matchup map"><div><span class="progressClock">${ico(k==='blitz'?'Zap':'Timer',18)} ${clName(k)} <small>${tc(k)}</small></span><span class="progressCount">${num(d.official)} <small>/ ${num(d.max)}</small></span><b>${frac}</b></div><div class="statusRail" role="img" aria-label="${frac} of scheduled games complete"><i style="width:${frac}"></i></div></a>`
 }).join('')}</aside>`
}

;
'use strict';
const columns={ci:['95% CI','Half-width of the approximate 95% interval in Elo'],trend:['Trend','Cumulative refits on a per-engine scale. Open a profile for dates and exact estimates.'],g:['Games','Official games in the selected evidence pool'],score:['Score','Wins plus half a point per draw, divided by games'],wdl:['W / D / L','Wins, draws and losses. Sorts by wins.'],draw:['Draw %','Share of games drawn'],speed:['NPS','Engine-reported nodes per measured second in the active event. Node definitions can vary.'],opp:['Opponents','Distinct opposing configurations'],avg:['Opp. Elo','Average opponent rating, weighted by games with a rated opponent'],near:['Near','Games against a rated build within 200 Elo'],author:['Author','Self-reported UCI author'],models:['Spread','Largest minus smallest of the three displayed calculator results, in Elo'],pairs:['Pairs','All complete color-reversed pairs, including those outside the finite fit'],used:['Fitted','Complete pairs used to estimate this rating'],tf:['TF','Official time forfeits'],fail:['Faults','All official losses attributed to engine failures, including time forfeits'],depth:['Depth','Mean reported search depth in plies, excluding book moves'],threads:['Threads','Verified engine thread setting, when available'],hash:['Hash','Hash setting in MB, when reported'],diff:['Gap','Rating difference to the display reference'],last:['Last game','Latest recorded result in the selected pool']};
const modeLabels=[['best','Family leaders'],['latest','Latest tested'],['all','All builds']];
function baseRows(){
 let x=D().items.filter(e=>e.active||S.roster==='all'&&pool()==='pool');
 const r=gameCounts.resolve(S.counts,S.mode,S.scope);
 x=x.filter(e=>gameCounts.qualifies(e,S.k,r,S.view==='dual'&&r.match)&&(S.kind==='all'||(S.kind==='dev')===e.dev));
 const ordered=(a,b)=>(estimate(b)??-Infinity)-(estimate(a)??-Infinity)||info(b).samples-info(a).samples||info(b).g-info(a).g||a.n.localeCompare(b.n);
 x.sort(ordered);
 if(S.mode!=='all'){
  const groups=new Map();for(const e of x){if(S.mode==='best'&&estimate(e)==null)continue;const key=fam(e),prev=groups.get(key);if(!prev||S.mode==='latest'&&info(e).first>info(prev).first)groups.set(key,e)}
  x=[...groups.values()].sort(ordered)
 }
 let rank=0,last=null;
 return x.map((e,i)=>{if(estimate(e)!==last)rank=i+1;last=estimate(e);return {e,rank:last==null?null:rank}})
}
function rankValue(e,key){
 const q=info(e),hist=historyOf(e),prev=hist.at(-2);
 return ({elo:q.elo,name:e.n,ci:q.err,trend:prev!=null&&q.elo!=null?q.elo-prev:null,g:q.g,score:score(q),wdl:q.w,draw:q.g?q.d/q.g:null,speed:e.speed,opp:q.opp,avg:peerStats(e)[0],near:q.elo==null?null:peerStats(e)[2],author:creditOf(e).author||null,models:modelSpread(e),pairs:q.samples,used:q.used,tf:q.tf,fail:q.fail,depth:e.depth,threads:e.threads,hash:e.hash,diff:benchDelta(e),last:q.last})[key]
}
function showRows(){
 let base=baseRows(),rows=base;
 if(S.search){const match=searchRule(S.search);rows=base.filter(({e})=>match(e))}
 if(S.view==='dual'&&both?.focus)rows=rows.filter(({e})=>e.id===both.focus);
 if(S.onlyStar)rows=rows.filter(({e})=>S.stars.has(e.id));
 if(S.sort!=='elo'||S.dir===1)rows.sort(({e:a},{e:b})=>{const v=rankValue(a,S.sort),w=rankValue(b,S.sort);return v==null?(w==null?0:1):w==null?-1:S.dir*(typeof v==='string'?v.localeCompare(w):v-w)});
 return {rows,total:base.length}
}
function sliver(e){
 const history=historyOf(e),nums=history.filter(Number.isFinite);
 if(nums.length<2)return `<span class="new" title="Too few dated estimates for a trend">New</span>`;
 let lo=Math.min(...nums),hi=Math.max(...nums),points=nums.map((v,i)=>[2+i*76/(nums.length-1),hi===lo?14:24-(v-lo)/(hi-lo)*20]),s=points.map(a=>a.join(',')).join(' '),end=points.at(-1);
 let label=`${date(D().dates[history.findIndex(Number.isFinite)])} to ${date(D().stamp,true)} · ${nums.map(E).join(' / ')}`;
 return `<svg class="spark ${nums.at(-1)>nums[0]+.49?'pos':nums.at(-1)<nums[0]-.49?'neg':''}" viewBox="0 0 82 29" role="img" aria-label="${label}"><title>${label}</title><polygon points="2,28 ${s} 78,28" fill="currentColor" opacity=".09"/><polyline points="${s}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${end[0]}" cy="${end[1]}" r="2.4" fill="currentColor"/></svg>`
}
function rankTag(r){return !r?'—':r<=3?`<span class="podium podium${r}">${r}</span>`:num(r)}
function dataCell(e,k){
 const a=info(e);
 switch(k){
  case 'ci':return e.i===D().anchor?'<span class="tag">Fixed</span>':a.err==null?'—':`<span title="${horange(a.elo,a.err)} Elo">±${E(a.err)}</span>`;
  case 'score':return labelScore(score(a));case 'wdl':return outcome(a.w,a.d,a.l);case 'draw':return pct(a.d,a.g);case 'speed':return npsCell(e);
  case 'trend':return sliver(e);case 'diff':return signed(benchDelta(e));case 'last':return date(a.last,true);
  case 'avg':return E(peerStats(e)[0]);case 'near':return a.elo==null?'—':num(peerStats(e)[2]);case 'author':return '<span class="clipAuthor" title="'+h(creditOf(e).author)+'">'+h(creditOf(e).author||'—')+'</span>';case 'models':return modelSpread(e)?.toFixed(2)??'—';case 'pairs':return num(a.samples);case 'depth':return e.depth?.toFixed(1)??'—';case 'threads':return e.threads??'—';case 'hash':return num(e.hash);
  default:return num(a[k])
 }
}
function sorthead(key,label,title=''){const active=S.sort===key;return `<th class="c-${key}" scope="col" title="${h(title||label)}" aria-sort="${!active?'none':S.dir===-1?'descending':'ascending'}"><button data-a="sort" data-k="${key}" class="${active?'sorted':''}">${label}${ico(active?(S.dir<0?'ChevronDown':'ChevronUp'):'ArrowUpDown',13)}</button></th>`}
function addPick(e){
 const on=S.picks.includes(e.id);
 return `<button class="tiny pick ${on?'on':''}" title="${on?'Remove from comparison':'Add to comparison'}" aria-label="${on?'Remove':'Compare'} ${h(e.n)}" aria-pressed="${on}" data-a="pick" data-i="${e.i}">${ico(on?'Check':'Plus',16)}</button>`
}
function rankingPage(){
 const d=D(),scope=scopeTotals();
 $('#content').innerHTML=`<section class="hero"><div class="wrap"><div class="hero-in">
 <div class="eyeline"><span class="prov">${ico('FlaskConical',14)} Provisional</span><span class="edition">${ico('CalendarDays',15)} ${asOfLabel(d.stamp)}<span class="heroSource"> · ${clName(S.k)} / ${scope.history?'Rating Center':'Active event'}</span></span></div>
 <h1>Engine rankings</h1>
 <div class="figures">${[['Cpu',d.active,'Active builds'],['Swords',num(scope.g),scope.history?'Pool games':'Event games'],['Repeat2',num(scope.pairs),'Complete pairs'],['Equal',pct(scope.draws,scope.g),'Draw rate']].map(([icon,n,l],i)=>`<div><button data-a="heroGo" data-i="${i}" title="${['Show all active builds','Browse games','Explore the matchup map','Explore field outcomes'][i]}">${ico(icon,19)}<span><strong>${n}</strong><small>${l}</small></span></button></div>`).join('')}</div>
 </div>${tournamentProgress()}</div></section>
 <div class="wrap home"><section id="clockrow">${clockTabs()}${pills('mode',modeLabels,S.mode)}</section>
 <section class="panel ranking"><h2 id="printScope"></h2>
 <div class="tools"><div class="searchBox">${ico('Search',18)}<input type="search" id="rankingSearch" value="${h(S.search)}" placeholder="Engine, version or author" aria-label="Search engines or versions" autocomplete="off"><kbd>/</kbd></div>
 <div class="push active-info" id="numberShown"></div><div class="toolbuttons">
 ${gameCounts.control('minimum')}
 ${button('favorites',ico('Star',17)+'<span>Saved</span>',S.onlyStar?'lit':'',`aria-label="Saved engines" aria-pressed="${S.onlyStar}"`)}
 ${button('filters',ico('SlidersHorizontal',17)+'<span>Filters</span>'+((pool()!=='pool'||S.roster!=='active'||S.kind!=='all')?'<i class="marker"></i>':''),'','aria-label="Filters and display"')}
 ${button('share',ico('Link2',16),'sq','title="Copy this filtered ranking view" aria-label="Copy ranking link"')}${button('export',ico('Download',17),'sq','title="Export this selection to CSV" aria-label="Export this selection to CSV"')}
 </div></div>
 <div class="scopeNotice">${scopeGuide()}</div>
 <div id="rankNotes"></div><div id="rankTable"></div></section>
 <div class="under"><p>${ico('Info',15)} ${pool()==='pool'&&S.k==='blitz'?'Rating Center includes retained results.':'Current tournament only.'} The reference is Berserk 13 at 3586. ${pool()==='pool'&&S.k==='blitz'?'Games and win totals can include history.':''} <a href="#method/${S.k}">How ratings work</a></p><p>${ico('Star',15)} Saved on this device</p></div>
 </div>`;
 drawRanks()
}
function drawRanks(){
 const {rows,total}=showRows(),keys=Object.keys(columns).filter(k=>S.cols.has(k)&&k!=='diff');if(S.cols.has('diff'))keys.unshift('diff');
 S.page=Math.min(S.page,Math.max(1,Math.ceil(rows.length/S.size)));
 const top=(S.page-1)*S.size;
 const notes=[];
 if(S.priorLink)notes.push('Requested edition '+S.priorLink+' differs from the one open. Figures are from '+D().stamp+'.');
 if(pool()==='event')notes.push('Active tournament refit');if(S.percent)notes.push('W / D / L percentages');
 if(S.kind!=='all')notes.push(S.kind==='dev'?'Development labels':'No dev label');
 if(S.roster==='all'&&pool()==='pool'&&S.k==='blitz')notes.push('Including retired builds');
 if(S.cols.has('diff'))notes.push('Gap vs '+bench().n);
 const range=gameCounts.ranges('minimum'),bound=range[S.k];
 if(range.history&&S.k==='blitz'&&pool()==='pool')notes.push('Count includes retained games');
 if(!gameCounts.same(bound,S.mode==='best'?gameCounts.standard(S.k):{min:0,max:null}))notes.push(gameCounts.label(bound)+' '+(S.k==='blitz'&&!range.history&&S.roster!=='all'?'active ':'')+'games');
 if(bound.min<defaultMin(S.k))notes.push('Includes small samples');
 if(S.mode==='latest')notes.push('Most recently introduced qualifying build per family');
 const match=searchRule(S.search);
 const hidden=S.search.trim()&&!S.onlyStar?D().items.filter(e=>e.active&&match(e)&&!rows.some(r=>r.e===e)).length:0;
 $('#rankNotes').innerHTML=notes.length||hidden?`<div class="chips">${hidden?`<button data-a="matches">Show ${hidden} more matching build${hidden===1?'':'s'} outside these filters ${ico('ChevronRight',14)}</button>`:''}${notes.map(t=>`<span>${h(t)}</span>`).join('')}<button data-a="reset">Reset view</button></div>`:'';
 $('#numberShown').textContent=(rows.length===total?'':rows.length+' / ')+total+(S.mode==='all'?(total===1?' build':' builds'):(total===1?' family':' families'));
 const page=rows.slice(top,top+S.size);const printEl=$('#printScope');if(printEl)printEl.textContent=clName(S.k)+' · '+tc(S.k)+' · '+modeLabels.find(x=>x[0]===S.mode)[1]+' · '+gameCounts.label(bound)+(range.history?' pool':' active')+' games'+(S.search?' · Search '+S.search:'')+(S.onlyStar?' · Saved':'')+' · Showing '+(rows.length?top+1:0)+'–'+(top+page.length)+' of '+num(rows.length)+' · '+asOfText(D().stamp);
 $('#rankTable').innerHTML=!rows.length?empty('No engines in this view',S.onlyStar?'Star a build or change the active filters.':'Check the game range or search all builds.',hidden?button('matches','Search all builds','primary'):button('showall','Show all builds','primary')):`<div class="scroller rankscroller" tabindex="0" aria-label="Scrollable engine rankings"><table class="ranktbl"><thead><tr><th class="c-rank">Rank</th>${sorthead('name','Engine')}${sorthead('elo','Elo','Opponent-adjusted rating')}${keys.map(k=>sorthead(k,...columns[k])).join('')}<th class="c-pick" title="Add up to four builds to Compare">${ico('GitCompareArrows',17)}</th></tr></thead>
 <tbody>${page.map(({e,rank})=>{
 const a=info(e),small=eventStats(e).g<defaultMin(S.k)&&e.active;
 return `<tr data-state="${e.active?'active':'retired'}" data-open="${e.i}" class="${S.picks.includes(e.id)?'chosen':''}"><td class="c-rank">${rankTag(rank)}</td><td class="c-name"><div class="namebox">${star(e)}<div class="rankLabel">${engineBtn(e)}<span class="mobileSample">${num(a.g)} games${S.cols.has('ci')?' · 95% CI':''}</span></div>${e.active?publicRow(e):''}${!e.active?'<span class="tag">Past</span>':small?'<span class="marker" title="Small sample" aria-label="Small sample"></span>':''}</div></td><td class="c-elo" title="${a.elo==null?'Awaiting a finite rating':a.elo.toFixed(2)}">${E(a.elo)}${S.cols.has('ci')?`<small class="ciSmall">${dataCell(e,'ci')}<span class="srDesc"> 95% confidence interval</span></small>`:''}</td>${keys.map(k=>`<td class="c-${k}">${dataCell(e,k)}</td>`).join('')}<td class="c-pick">${addPick(e)}</td></tr>`
 }).join('')}</tbody></table></div>${pagebar(rows.length,S.page,S.size)}`;
 drawTray()
}
function filters(){
 openDialog('Ranking display',`<div class="settings">
 ${S.k==='blitz'?`<div><label>Rating evidence</label>${select('evidence','Rating evidence',S.scope,[['pool','Rating Center · includes history'],['event','Active tournament only']])}<small>Use the full pool for the values in Engine Arena. The alternative refits only the current field.</small></div>`:''}
 <div><label>Build filter</label>${select('kind','Build filter',S.kind,[['all','All builds'],['dev','Development label'],['release','Without development label']])}</div>
 ${S.k==='blitz'&&pool()==='pool'?`<div><label>Roster</label>${select('roster','Roster',S.roster,[['active','Active entries'],['all','Active and retained entries']])}</div>`:''}
 <div><label>Reference for the gap column</label>${select('anchor','Display reference',bench().id,D().items.filter(e=>estimate(e)!=null).sort(byName).map(e=>[e.id,e.n]))}<small>Changes the displayed gap only. The rating model stays anchored to Berserk 13.</small></div>
 <div><label>Visible columns</label><div class="checks">${Object.entries(columns).map(([k,[l,t]])=>`<label title="${h(t)}"><input type="checkbox" data-col="${k}" ${S.cols.has(k)?'checked':''}>${l}</label>`).join('')}</div></div>
 <label class="check"><input type="checkbox" data-s="percent" ${S.percent?'checked':''}> Show W / D / L as percentages</label>
 <label class="check"><input type="checkbox" data-s="compact" ${S.compact?'checked':''}> Compact rows</label>
 <p class="hint">Use Custom game range in the rankings toolbar to set a minimum or maximum. Counts use active games by default. Retired entries use their pool totals. Search and saved filters keep the ranking numbers.</p></div>
 <div class="actions">${button('reset','Restore defaults')}${button('dismiss','Done','primary')}</div>`)
}
function exportRanks(){
 const {rows}=showRows();
 if(!rows.length)return toast('Select some engines before exporting.');
 csvExport('EARL-'+S.k+'-'+S.mode+'-'+pool(),[['Rank','Build','Family','Elo','95% half width','Games','W','D','L','Score %','Opponents','Time losses','Faults','Event nodes per second','Active games completed','Gap vs '+bench().n,'Configuration','Snapshot','Evidence','Opponent Elo','Nearby games','Fitted pairs','UCI author','Release or commit','Calculator spread'],...rows.map(({rank,e})=>{const a=info(e);return [rank,e.n,e.f,a.elo,a.err,a.g,a.w,a.d,a.l,score(a)?.toFixed(2),a.opp,a.tf,a.fail,e.speed,eventStats(e).g,benchDelta(e)?.toFixed(1),e.id,D().stamp,scopeCaption(),peerStats(e)[0],a.elo==null?'':peerStats(e)[2],a.used,creditOf(e).author,creditOf(e).link,modelSpread(e)?.toFixed(2)]})])
}
function byName(a,b){return a.n.localeCompare(b.n,'en',{numeric:true,sensitivity:'base'})}
function jumpRank(){drawRanks();$('.ranking').scrollIntoView({block:'start'})}
function resetRanking(all=false){Object.assign(S,{priorLink:'',mode:all?'all':'best',search:'',onlyStar:false,kind:'all',roster:'active',scope:'pool',page:1,dir:-1,sort:'elo',anchor:''});S.counts={};closeDialog();rankingPage()}
function drawTray(){
 const rows=S.picks.map(x=>readID(x)).filter(Boolean),t=$('#tray');t.hidden=S.view!=='rankings'||!rows.length;
 t.innerHTML=t.hidden?'':`<div class="compareTray"><span>${ico('Swords',17)} ${rows.length}/4</span><div class="tags">${rows.map(e=>`<button data-a="pick" data-i="${e.i}" title="Remove ${h(e.n)}"><span>${h(e.n)}</span> ${ico('X',14)}</button>`).join('')}</div>${button('compare','Compare','primary')}${button('clearpicks',ico('X'),'sq','aria-label="Clear selection"')}</div>`
}


function syncPicks(){
 for(const b of $$('#rankTable .pick')){
  const e=engine(b.dataset.i),on=S.picks.includes(e.id);
  b.closest('tr').classList.toggle('chosen',on);b.classList.toggle('on',on);
  b.setAttribute('aria-pressed',String(on));b.title=on?'Remove from comparison':'Add to comparison';b.setAttribute('aria-label',(on?'Remove ':'Compare ')+e.n);
  b.innerHTML=ico(on?'Check':'Plus',16)
 }
 drawTray()
}


document.addEventListener('focusin',event=>{
 const target=event.target;
 const wrap=target.closest('.rankscroller');if(!wrap)return;
 if(target.closest('.c-name,.c-pick'))return;
 const sticky=wrap.querySelector('th.c-name'),action=wrap.querySelector('th.c-pick');
 if(!sticky)return;
 const l=sticky.getBoundingClientRect().right+6,r=action&&getComputedStyle(action).right!=='auto'?action.getBoundingClientRect().left-6:wrap.getBoundingClientRect().right-5,b=target.getBoundingClientRect();
 if(b.left<l)wrap.scrollLeft+=b.left-l;
 else if(b.right>r)wrap.scrollLeft+=b.right-r
});

;
'use strict';
// Render the same dated data used on the profile, without any network request.
async function cardFor(e){
 const mode=S.scope,exact=['blitz','bullet'].map(k=>readID(e.id,k));
 const selected=exact.map((x,i)=>!x||mode==='event'&&!x.active?null:(mode==='event'?eventStats(x):x.pool));
 const preview=document.createElement('canvas');preview.width=1800;preview.height=1012;
 const ctx=preview.getContext('2d'),accent='#f3c26b',blue='#82c6ff',green='#55c6a3',red='#f0867e',gray='#98a8bf',text='#f6f7f9',sub='#b2bdcd';
 const drawText=(value,x,y,size,weight=510,color=text,font='InterT',align='left',max=3000)=>{
  const s=String(value);ctx.textAlign=align;ctx.font=weight+' '+size+'px '+font+', sans-serif';
  while(ctx.measureText(s).width>max&&size>16)ctx.font=weight+' '+(--size)+'px '+font+', sans-serif';
  ctx.fillStyle=color;ctx.fillText(s,x,y)
 };
 function rect(x,y,w,h,r,c,stroke=''){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=c;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=2;ctx.stroke()}}
 const art=await getData('card-art');
 async function make(pic,mime){const im=new Image();im.src='data:image/'+mime+';base64,'+art[pic];await im.decode();return im}
 const [knight,logo]=await Promise.all([make('knight.webp','webp'),make('arena.svg','svg+xml'),document.fonts.load('650 30px InterT'),document.fonts.load('680 70px Space')]);
 rect(0,0,1800,1012,0,'#0d1014');
 ctx.drawImage(knight,550,-3,1250,417);
 let grad=ctx.createLinearGradient(525,0,1190,0);grad.addColorStop(0,'#0d1014');grad.addColorStop(1,'#0d101400');rect(520,0,680,430,0,grad);
 grad=ctx.createLinearGradient(0,247,0,397);grad.addColorStop(0,'#0d101400');grad.addColorStop(1,'#0d1014');rect(0,246,1800,175,0,grad);
 ctx.drawImage(logo,69,56,81,81);
 drawText('EARL',169,119,62,700,text,'Space');rect(339,69,2,55,0,'#38414c');
 drawText('Engine Arena Rating List',367,108,30,520,sub);
 drawText(e.n.replace(/dev-(\d+)/,'dev $1'),68,251,82,665,text,'Space','left',1155);
 rect(71,286,223,45,9,'#241f16','#735a31');drawText('PROVISIONAL',182,317,24,670,accent,'InterT','center');
 drawText(date(D().stamp,true),318,318,27,510,sub);drawText('·',507,318,27,510,sub);
 drawText(mode==='event'?'Active tournaments':'Rating Center',535,318,27,500,sub);
 for(let i=0;i<2;i++){
  const x=i?919:70,v=selected[i],z=exact[i],ink=i?blue:accent,k=i?'bullet':'blitz';
  rect(x,392,809,504,24,'#161b22','#303742');
  rect(x+38,428,7,37,3,ink);
  drawText(i?'Bullet':'Blitz',x+65,460,40,650,ink,'Space');
  drawText(where(k),x+763,459,29,510,sub,'InterT','right');
  if(!v){drawText('No identical configuration',x+38,612,39,600,sub);continue}
  drawText(v.elo==null?'Unranked':E(v.elo),x+38,589,v.elo==null?68:105,700,text,'Space');
  if(v.err)drawText('±'+E(v.err),x+310,581,39,560,sub);
  if(z.i===EDITION[k].anchor)drawText('Fixed',x+310,581,36,560,sub);
  drawText(labelScore(score(v)),x+763,578,62,645,text,'Space','right');
  drawText(v.elo==null?'No finite Elo estimate':v.err?'Elo · 95% interval':'Elo',x+43,635,25,510,sub);
  drawText('Score',x+763,635,25,510,sub,'InterT','right');
  rect(x+42,673,722,2,0,'#2d3540');
  drawText(num(v.g)+(v.g===1?' game':' games'),x+42,729,31,620,text);
  drawText(num(v.opp)+(v.opp===1?' opponent':' opponents'),x+763,729,27,530,sub,'InterT','right');
  let left=x+42;
  for(const [j,n]of [v.w,v.d,v.l].entries()){
   const width=v.g?720*n/v.g:0,col=[green,gray,red][j];
   if(width)rect(left,764,Math.max(2,width-2),16,Math.min(3,width/2),col);left+=width;
   drawText(num(n)+' '+(n===1?['win','draw','loss'][j]:['wins','draws','losses'][j]),x+[43,402,763][j],843,29,610,col,'InterT',['left','center','right'][j])
  }
 }
 drawText('Berserk 13 at 3586   ·   Separate rating pools   ·   Score counts half a point per draw',72,960,25,485,sub);
 drawText(short(e).toUpperCase(),1724,960,23,510,'#8591a2','IBM','right');
 return preview
}
async function previewCard(){
 const e=engine(S.engine);
 openDialog('Rating card',`<div id="artboard">${busy('Rendering rating card')}</div><div class="line wrapline"><span class="hint">1800 × 1012 PNG · Saved locally</span><button id="downloadCard" class="btn primary" disabled>${ico('Camera',16)} Save PNG</button></div>`,'artDialog');
 const box=$('#artboard'),btn=$('#downloadCard');
 try{
  let canvas=await cardFor(e);if(!box.isConnected)return;box.replaceChildren(canvas);
  canvas.setAttribute('aria-label','Rating card for '+e.n);
  const file=await new Promise(res=>canvas.toBlob(res,'image/png'));if(!file)throw Error('PNG unavailable');
  btn.disabled=false;btn.onclick=()=>saveFile('EARL-'+e.n.replace(/[^a-zA-Z0-9]+/g,'-').slice(0,50)+'.png',file,'image/png')
 }catch(err){console.error(err);box.innerHTML=empty('Unable to render the card','The rating information is still available in the engine profile.')}
}
document.addEventListener('click',e=>{if(e.target.closest('[data-a="ratingCard"]'))previewCard()});

;
'use strict';
let activeRecords=null;
function profileLedger(e,games){
 const a=info(e),seen=[],spot={},hist=[0,0,0,0,0],type=[0,0,0],openings=new Map(),classes=new Map();
 const lengths=[],actual=Array(2).fill(0);
 let unpaired=0,missing=0,split=0,uniform=0;
 const bands=[3800,3600,3500,3400,3200,3000,2800,2600,2400,2200,2000,-Infinity];
 const label=n=>n===3800?'3800+':n===-Infinity?'Below 2000':n+'–'+(bands[bands.indexOf(n)-1]-1);
 let add=(key,g,o,v,caption)=>{if(!spot[key]||spot[key].v<v||spot[key].v===v&&spot[key].g[4]<g[4])spot[key]={g,o,v,caption}};
 for(let j=0;j<games.length;j++){
  const g=games[j];if((g[9]&&pool()==='event')||g[0]!==e.i&&g[1]!==e.i)continue;
  const rival=engine(g[0]===e.i?g[1]:g[0]),sc=myScore(g,e.i),r=info(rival);
  seen.push(g);type[sc]++;
  if(g[10]<0)unpaired++;
  if(g[10]>j){
   const p=sc+myScore(games[g[10]],e.i);hist[p]++;
   if(p===2){if(sc===1)uniform++;else split++}
  }
  const bucket=r.elo==null?'unrated':bands.find(n=>r.elo>=n);
  if(!classes.has(bucket))classes.set(bucket,{label:bucket==='unrated'?'Unranked':label(bucket),g:0,w:0,d:0,l:0,sum:0,faults:0,valid:0});
  const band=classes.get(bucket);band.g++;band[['l','d','w'][sc]]++;if(g[3]>=5)band.faults++;
  if(a.elo!=null&&r.elo!=null){band.sum+=1/(1+10**((r.elo-a.elo)/400));band.valid++}
  if(g[9]===2){missing++;continue}
  if(g[3]>=5)continue;
  const plies=g[7],cap=num(plies)+' plies';
  lengths.push(plies);const typeName=['loss','draw','win'][sc];
  add('Shortest '+typeName,g,rival,-plies,cap);
  add('Longest '+typeName,g,rival,plies,cap);
  if(r.elo!=null&&(rival.active?eventStats(rival).g:r.g)>=defaultMin(S.k)){
   const title=['Loss to lowest-rated opponent','Draw vs. highest-rated opponent','Win vs. highest-rated opponent'][sc];
   add(title,g,rival,sc?r.elo:-r.elo,E(r.elo)+' Elo')
  }
 }
 const pairs=hist.reduce((a,b)=>a+b,0);
 if(seen.length!==a.g||type[2]!==a.w||type[1]!==a.d||type[0]!==a.l||pairs*2+unpaired!==a.g)throw Error('Build totals did not reconcile');
 const groups=[...bands,'unrated'].filter(c=>classes.has(c)).map(n=>classes.get(n));
 return {groups,hist,pairs,split,uniform,missing,unpaired,spot,mean:lengths.length?lengths.reduce((a,b)=>a+b,0)/(lengths.length*2):null}
}
function profileRecords(e){
 const box=$('#profileData');
 Promise.all([getRows(),getData(S.k+'-style')]).then(([games,patterns])=>{
  if(!box.isConnected)return;
  const p=activeRecords=profileLedger(e,games),{groups,hist,pairs,split,uniform,unpaired,spot,missing,mean}=p;
  const totals=info(e);
  let show=['win','draw','loss'].flatMap((w,i)=>[['Win vs. highest-rated opponent','Draw vs. highest-rated opponent','Loss to lowest-rated opponent'][i],'Shortest '+w,'Longest '+w]).filter(a=>spot[a]);
  const hl=show.map(label=>{
   const {v,o,g,caption}=spot[label];
   return `<a href="#${gameLink(g)}" class="panel recordCard">
   <div class="line"><span>${label}</span>${ico('Play',15)}</div><div class="line">${emblem(o,35)}<div class="recordName"><strong>${h(o.n)}</strong><small>${g[0]===e.i?'As White':'As Black'} · ${reasons[g[3]]} · ${resultOf(g)}</small></div><b>${caption}</b></div></a>`
  }).join('');
  box.innerHTML=`<div class="split equal">
  <section class="panel pad"><div class="line wrapline"><h2>Opening pair scores</h2><span class="tag">${num(pairs)} complete</span></div>
  <div class="penta">${hist.slice().reverse().map((v,i)=>`<div><strong>${num(v)}</strong><div><i style="height:${100*v/(Math.max(...hist)||1)}%;background:${cellColor(4-i)}"></i></div><span>${['2–0','1½–½','1–1','½–1½','0–2'][i]}</span></div>`).join('')}</div>
  <p class="hint">A 1–1 pair can mean two draws (${num(uniform)}) or a win for each engine (${num(split)}). ${unpaired?num(unpaired)+' games lack a matching result.':''}</p></section>
  <section class="panel pad"><h2>Match record</h2>
  <div class="kpis">${stat('Pairs won',num(hist[4]+hist[3]),pct(hist[4]+hist[3],pairs)+' of complete pairs')+stat('Level pairs',num(hist[2]),pct(hist[2],pairs)+' of complete pairs')+stat('Pairs lost',num(hist[0]+hist[1]),pct(hist[0]+hist[1],pairs)+' of complete pairs')+stat('Mean game length',mean==null?'—':mean.toFixed(1),'Moves · excludes faults')}</div>
  <p class="hint">Pair counts include all completed pairs in the selected pool. The average counts both sides’ plies, including the book, divided by two. ${missing?num(missing)+' results without moves are omitted from lengths and replays.':''}</p></section></div>
  <section class="panel pad sectionGap"><div class="line wrapline"><h2>Results by opponent rating</h2>${button('bandsCSV',ico('FileDown',16)+' Export')}</div>
  <p class="hint">Expected score uses each opponent’s Elo in this fit. The residual is the actual score minus that expectation, in percentage points. This describes games used in the rating list itself.</p>
  <div class="scroller"><table><thead><tr><th>Opponent Elo</th><th>Games</th><th>W / D / L</th><th>Draw rate</th><th>Actual</th><th>Expected</th><th>Residual</th><th>Fault games</th></tr></thead><tbody>
  ${groups.map(r=>{const expected=r.valid?100*r.sum/r.valid:null,diff=expected==null?null:score(r)-expected;return `<tr><td>${r.label}</td><td>${r.g}</td><td>${outcome(r.w,r.d,r.l)}</td><td>${pct(r.d,r.g)}</td><td class="elo">${labelScore(score(r))}</td><td>${labelScore(expected)}</td><td class="${diff>.05?'pos':diff<-.05?'neg':''}">${diff==null?'—':signed(diff)+' pp'}</td><td>${r.faults}</td></tr>`}).join('')}</tbody></table></div>
  <p class="hint">All ${num(totals.g)} official results count, including faults on either side. The bands reflect current opponent ratings. Smaller samples can move sharply.</p></section>
  ${e.active&&patterns.data[e.i]?.n?patternMetrics(null,patterns.data[e.i]):''}<div class="recordsIntro"><h2>Games to replay</h2><p class="hint">Opponent records require ${defaultMin(S.k)}+ games and a finite rating for the opponent. Game lengths include the opening. Fault endings are excluded. The most recent game wins an exact tie.</p></div>
  <div class="profileReels">${hl||empty('No games with recorded moves yet')}</div>`
 }).catch(e=>{console.error(e);if(box.isConnected)box.innerHTML=errorBox()})
}
document.addEventListener('click',ev=>{
 const a=ev.target.closest('[data-a]')?.dataset.a;
 if(a==='bandsCSV'&&activeRecords){
  const e=engine(S.engine);
  csvExport('EARL-'+S.k+'-'+short(e)+'-bands',[['Engine','Configuration','Clock','Pool','Opponent Elo','Games','Wins','Draws','Losses','Score %','Expected %','Fault games','Snapshot'],...activeRecords.groups.map(t=>[e.n,e.id,S.k,pool(),t.label,t.g,t.w,t.d,t.l,score(t),t.valid?100*t.sum/t.valid:null,t.faults,D().stamp])])
 }
})

;
'use strict';
// The website carries metadata only. Links always lead to the publisher's
// page. Engine files never run in the browser or come from this directory.
const accessTypes={
 record:['Release on file','Release page','The tested file matches a saved installation record. A publisher package also responded to the link check. The exact build inside today’s package may differ.'],
 version:['Matching version','Version page','The publisher lists a package for this version. A different compiler, CPU target, network or configuration can produce a different executable.'],
 other:['Different release','Other release','The tested file was not verified for download. This link opens a different release from the same project. Its rating may differ.'],
 publisher:['Publisher page','Publisher page','The publisher page was reachable. The exact tested executable or version may no longer be listed.'],
 source:['Code or release notes','Source page','This reference identifies the project or source revision. No corresponding ready-to-play file was verified.'],
 project:['Project only','Project page','This is a verified project page. Check the developer’s instructions for source, releases and any network files.'],
 store:['Commercial','Publisher store','The publisher offers commercial software. Check the edition and license terms on the publisher’s page.'],
 none:['Unverified','No verified link','We could not verify a public destination for this build. This does not establish whether the engine is private.']
};
function getAccess(e){return creditOf(e).access||{kind:'none'}}
function acquisitionLink(e){
 const a=getAccess(e),kind=a.kind;
 if(!a.url)return '<span class="minor">Unverified</span>';
 let label=accessTypes[kind][1];
 return `<a class="refLink accessLink ${kind}" href="${h(a.url)}" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer" title="${h(accessTypes[kind][2])}">${h(label)} ${ico('ExternalLink',14)}</a>${a.tag?`<small class="accessTag" title="${h(a.tag)}">${h(a.tag)}</small>`:''}`
}
function getEngineBox(e){
 const a=getAccess(e),v=creditOf(e),kind=a.kind,[label,action,explain]=accessTypes[kind];
 const reference=v.link&&v.link!==a.url?v.link:null;
 return `<section class="panel pad getEngine" id="access"><div class="line wrapline"><div><div class="kicker">${ico('PackageOpen',16)} Engine software</div><h2>${h(e.n)}</h2></div><span class="tag access-${kind}">${h(label)}</span></div>
 <p class="hint">${h(explain)}</p>${a.file?`<div class="packageMeta"><span>Publisher’s version</span><b>${h(a.tag)}</b><span>Example file checked</span><code>${h(a.file)}</code></div>`:''}
 <div class="actions">${a.url?`<a class="btn primary" href="${h(a.url)}" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">${kind==='record'||kind==='version'?'Open download options':kind==='other'?'View different release':'Open '+action.toLowerCase()} ${ico('ExternalLink',16)}</a>`:''}
 ${reference?`<a class="btn" target="_blank" href="${h(reference)}" rel="noopener noreferrer">${v.type==='Commit'?'Source commit':'Tested release record'} ${ico('ExternalLink',16)}</a>`:''}
 ${e.sha?button('exeCopy',ico('Copy',15)+' Tested SHA-256','',`data-i="${e.i}"`):''}</div>
 ${a.url?`<p class="minor">Checked ${h(a.checked)}. EARL links to the publisher. A link check confirms availability at the time of review and cannot guarantee file safety or compatibility. Choose the version for your system.</p>`:''}</section>`
}
function publicRow(e){
 const a=getAccess(e);
 if(!a.url)return '';
 return `<a class="publisherIcon ${a.kind}" href="${h(a.url)}" rel="noopener noreferrer" referrerpolicy="no-referrer" target="_blank" aria-label="${h(accessTypes[a.kind][1]+' for '+e.n)}" title="${h(accessTypes[a.kind][0]+' · '+e.n)}">${ico(a.kind==='record'||a.kind==='version'?'Download':a.kind==='source'?'CodeXml':'ExternalLink',15)}</a>`
}
document.addEventListener('click',ev=>{const btn=ev.target.closest('[data-a=exeCopy]');if(btn)copy(engine(btn.dataset.i).sha)});

;
'use strict';
let directory=null;
const creditOf=e=>CATALOG[e.id]||{};
function sourceLink(e,compact=false){
 const c=creditOf(e),target=c.link||c.repo||c.access?.url;
 if(!target)return '<span class="minor">—</span>';
 const tag=c.link?(c.type==='Commit'?c.tag.slice(0,9):c.tag):'';
 const value=c.link?c.type+(compact?'':' '+tag):c.repo?'Family project':accessTypes[getAccess(e).kind][1];
 return `<a class="refLink" rel="noopener noreferrer" referrerpolicy="no-referrer" href="${h(target)}" target="_blank" title="${c.link?'Release or source reference':'Project or publisher page'}">${h(value)} ${ico('ExternalLink',13)}</a>`
}
function creditLine(e){
 const v=creditOf(e);
 return `<div class="buildCredit"><span>${v.author?'UCI author · '+h(v.author):'No verified public author field'}</span>${v.link?sourceLink(e):''}${getAccess(e).url?button('engineFiles',ico('PackageOpen',15)+' Get engine','engineAction',`data-i="${e.i}"`):''}${v.date?`<span>${h(v.date)}</span>`:''}<a href="#directory/${S.k}?q=${encodeURIComponent(e.f)}">Family directory</a></div>`
}
function inlineModel(e){
 const key=S.k+'-'+pool(),report=MODELS[key],row=report?.scores.find(r=>r[0]===short(e));
 if(!row)return '';
 const [,x,b,c]=row;
 return `<section class="panel pad sectionGap"><div class="line wrapline"><h2>Three calculations, same games</h2><a href="#checks/${S.k}?scope=${pool()}">Rating checks ${ico('ChevronRight',14)}</a></div>
 <div class="threeReadings">${stat('EARL',x.toFixed(2),'Paired Elo')+stat('Chess Rating Studio Pro',b.toFixed(2),'Logistic MLE')+stat('ORDO',c.toFixed(2),'400-point scale')}</div>
 <p class="hint">The spread is ${modelSpread(e).toFixed(2)} Elo. ${e.threads?e.threads+' reported thread'+(e.threads===1?'':'s'):'Thread count unverified'} · ${where(S.k)} · Threadripper 7970X. These are point estimates from the same ${num(report.pairs)} fitted pairs across the ${pool()==='event'?'active field':'rating pool'}. Extra decimals expose numerical differences. Strength estimates are much less precise.</p>
 <div class="otherFit"><span class="tag">Different model</span><b>BayesElo · ${ALTERNATIVE[key].byId[short(e)]}</b><span class="hint">Recentered at Berserk 13. This model treats draws differently and uses a prior.</span><a href="downloads/EARL-calculators.zip" download>Inputs & settings</a></div></section>`
}
function directoryPage(params){
 directory={q:(params.get('q')||'').slice(0,180),filter:['source','release','commit','project','thread','unknown','past','packages','alternate','authorPage','store','unverified','sourceOnly'].includes(params.get('show'))?params.get('show'):'all',page:Math.max(1,parseInt(params.get('page'))||1)};
 const active=D().items.filter(e=>e.active),credits=active.map(creditOf);
 $('#content').innerHTML=titleLine('Software & provenance','Engine directory','Find an engine by name, author, version or build ID. Publisher links open in a new tab.')+`<div class="wrap">
 <section class="panel pad"><div class="kpis">${stat('Active builds',active.length,clName(S.k))+stat('Families',new Set(active.map(fam)).size,'Grouped by name')+stat('Linked pages',active.filter(e=>getAccess(e).url).length,'Publisher or project')+stat('Version packages',active.filter(e=>['record','version'].includes(getAccess(e).kind)).length,'Publisher file responded')}</div>
 <p class="hint">“Release page” means our installation record identifies the release. “Version page” matches the version name only. “Other release” is a different build. Open a profile for the file check and the publisher page for system requirements. Author fields come from the engines. An unverified link does not establish that an engine is private.</p></section>
 <section class="panel sectionGap"><div class="tools wrapline"><div class="searchBox">${ico('Search',16)}<input id="directorySearch" placeholder="Engine, version or author" aria-label="Search engines and authors" type="search" value="${h(directory.q)}"></div>
 ${select('directoryMode','Filter directory',directory.filter,[['all','Active builds'],['packages','Matching packages'],['alternate','Different releases'],['authorPage','Publisher pages'],['store','Commercial pages'],['sourceOnly','Code or project only'],['unverified','No verified link'],['source','Release or commit link'],['release','Release record'],['commit','Commit record'],['project','Any project link'],['thread','One thread reported'],['unknown','Threads unverified'],...(S.k==='blitz'?[['past','Retained builds']]:[])])}
 <span class="push minor" id="dirNum"></span>${button('share',ico('Link2',15),'sq','aria-label="Copy directory link"')}${button('exportDir',ico('FileDown',16)+' Export')}</div>
 <div id="directoryRows"></div></section><p class="hint">Links go to the publisher or project. Check its file names, processor requirements and licensing. A successful link check is not a software safety assessment. First game is taken from this edition’s recorded results. The CSV also includes the executable hash and the full configuration identifier.</p></div>`;
 directoryRows()
}
function directoryData(){
 const {filter,q}=directory,parts=q.toLowerCase().trim().split(/\s+/);
 return D().items.filter(e=>{
  const x=creditOf(e),data=getAccess(e);
  return e.active!==(filter==='past')&&parts.every(p=>searchTerm(e,p)||[x.author,x.uci,x.repo,x.tag,e.sha].some(s=>s&&s.toLowerCase().includes(p)))&&
  (filter==='all'||filter==='past'||filter==='packages'&&['record','version'].includes(data.kind)||filter==='alternate'&&data.kind==='other'||filter==='authorPage'&&data.kind==='publisher'||filter==='store'&&data.kind==='store'||filter==='sourceOnly'&&['project','source'].includes(data.kind)||filter==='unverified'&&data.kind==='none'||filter==='thread'&&e.threads===1||filter==='unknown'&&!e.threads||filter==='source'&&x.link||filter==='project'&&x.repo||filter===x.type?.toLowerCase())
 }).sort(byName)
}
function directoryRows(){
 const a=directoryData();directory.page=Math.max(1,Math.min(directory.page,Math.ceil(a.length/25)));const start=(directory.page-1)*25;
 const query=new URLSearchParams();if(directory.q)query.set('q',directory.q);if(directory.filter!=='all')query.set('show',directory.filter);if(directory.page>1)query.set('page',directory.page);
 const uri='#directory/'+S.k+(query.size?'?'+query:'');if(uri!==location.hash)history.replaceState(null,'',uri);
 $('#dirNum').textContent=a.length+(a.length===1?' build':' builds');
 $('#directoryRows').innerHTML=!a.length?empty('No matching builds','Search another engine, author or reference.'):`<div class="scroller"><table class="catalogue"><thead><tr><th class="left">Build</th><th class="left">Author reported via UCI</th><th>Threads</th><th>Hash</th><th>First game</th><th>Configuration</th><th>Engine software</th></tr></thead><tbody>
 ${a.slice(start,start+25).map(e=>{const c=creditOf(e);return `<tr><td class="left">${engineBtn(e)}</td><td class="left dirAuthor">${h(c.author||'—')}</td><td>${e.threads??'—'}</td><td>${e.hash?e.hash+' MB':'—'}</td><td>${e.pool.first?date(e.pool.first,true):'—'}</td><td><button data-a="cfgCopy" data-i="${e.i}" title="Copy the full configuration ID">${short(e)} ${ico('Copy',13)}</button></td><td>${acquisitionLink(e)}</td></tr>`}).join('')}</tbody></table></div>${pagebar(a.length,directory.page,25,'dirPage')}`
}
function exportDirectory(){
 csvExport('EARL-'+S.k+'-directory',[['Build','Family','UCI name','UCI author','Active','Reported threads','Hash MB','First result','Executable SHA-256','Configuration','Family project','Release or source reference','Reference type','Tag or commit','Source date','Snapshot','Availability','Publisher URL','Example file','Page checked'],...directoryData().map(e=>{const o=creditOf(e);return [e.n,e.f,o.uci,o.author,e.active,e.threads,e.hash,e.pool.first?date(e.pool.first,true):'',e.sha,e.id,o.repo,o.link,o.type,o.tag,o.date,D().stamp,accessTypes[getAccess(e).kind][0],getAccess(e).url,getAccess(e).file,getAccess(e).checked]})])
}
document.addEventListener('input',({target:t})=>{if(t.id==='directorySearch'){directory.q=t.value;directory.page=1;directoryRows()}});
document.addEventListener('change',({target:t})=>{if(t.dataset.s==='directoryMode'){directory.filter=t.value;directory.page=1;directoryRows()}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;
 if(b.dataset.a==='engineFiles')openDialog('Get the engine',getEngineBox(engine(b.dataset.i)));
 if(b.dataset.a==='cfgCopy')copy(engine(b.dataset.i).id);
 if(b.dataset.a==='exportDir')exportDirectory();
 if(b.dataset.a==='dirPage'){directory.page=+b.dataset.i;directoryRows();$('#directorySearch').scrollIntoView()}
})


function familyChronology(e){
 const rows=sameFamily(e).filter(a=>a.active||pool()==='pool').sort((x,y)=>info(y).first-info(x).first||byName(x,y)),k2=other();
 return `<section class="panel pad sectionGap"><div class="line wrapline"><h2>Versions across both clocks</h2>${button('familyCSV',ico('FileDown',16)+' Versions CSV')}</div>
 <p class="hint">Newest first by first recorded game at ${clName(S.k)}, which can differ from release order. The change compares the next older tested version on this clock. No predecessor’s results transfer to the current build.</p>
 <div class="scroller"><table><thead><tr><th class="left">Build</th><th>Source date</th><th>First game</th><th>${clName(S.k)} Elo</th><th>Change</th><th>Games</th><th>${clName(k2)} Elo</th><th>Games</th><th>Source</th></tr></thead>
 <tbody>${rows.map((v,i)=>{
  const x=info(v),z=rows[i+1],r=readID(v.id,k2),otherQ=r&&(S.scope==='event'?eventStats(r):r.pool),change=z&&estimate(z)!=null&&x.elo!=null&&info(z).first!==x.first?x.elo-estimate(z):null;
  return `<tr class="${v===e?'chosen':''}"><td class="left">${engineBtn(v)}</td><td>${h(creditOf(v).date||'—')}</td><td>${date(x.first,true)}</td><td class="elo">${E(x.elo)}</td><td>${z&&change!=null?`<a title="Compare with ${h(z.n)}" href="#compare/${S.k}/${short(v)},${short(z)}?scope=${pool()}">${signed(change)}</a>`:'—'}</td><td>${num(x.g)}</td><td>${r&&otherQ?`<a href="#${linkToEngine(r,k2)}?scope=${S.scope}">${E(otherQ.elo)}</a>`:'—'}</td><td>${num(otherQ?.g)}</td><td>${sourceLink(v,true)}</td></tr>`
 }).join('')}</tbody></table></div><p class="hint">Select a change for the pairwise uncertainty and any direct encounters. The version rows use the same configuration ID at both clocks.</p></section>`
}
function familyCSV(){
 const e=engine(S.engine),rows=sameFamily(e).filter(a=>a.active||pool()==='pool').sort((x,y)=>info(y).first-info(x).first||byName(x,y));
 csvExport('EARL-'+S.k+'-'+short(e)+'-versions',[['Build','Configuration','Source date','First game UTC','Selected clock','Evidence','Elo','Games','Other clock','Other Elo','Other games','UCI author','Release or commit','Family project'],...rows.map(v=>{const c=creditOf(v),x=info(v),rev=readID(v.id,other()),p=rev&&(S.scope==='event'?eventStats(rev):rev.pool);return[v.n,v.id,c.date,x.first?new Date(x.first*1000).toISOString():'',S.k,scopeCaption(),x.elo,x.g,other(),p?.elo,p?.g,c.author,c.link,c.repo]})])
}
function opponentPerformance(r){
 const opp=estimate(engine(r.id)),p=score(r)/100;
 return opp==null||p<=0||p>=1?null:opp+400*Math.log10(p/(1-p))
}
function oppCSV(){
 const e=engine(S.engine),q=$('#opSearch').value.trim().toLowerCase(),rows=oppList.filter(r=>searchText(engine(r.id)).includes(q));
 csvExport('EARL-'+S.k+'-'+short(e)+'-opponents',[['Build','Configuration','Opponent','Opponent configuration','Opponent Elo','Games','W','D','L','Pair count','Performance estimate','Losses by fault','Opponent fault losses','Games with moves','Clock','Scope'],...rows.map(o=>[e.n,e.id,engine(o.id).n,engine(o.id).id,estimate(engine(o.id)),o.g,o.w,o.d,o.l,o.pairs,opponentPerformance(o)?.toFixed(1),o.own,o.rival,o.ready,tc(S.k),scopeCaption()])])
}
document.addEventListener('click',e=>{
 const a=e.target.closest('[data-a]')?.dataset.a;
 if(a==='familyCSV')familyCSV();
 if(a==='oppCSV')oppCSV()
})

;
'use strict';
function linePlot(series,labels,caption,options={}){
 const pts=series.flatMap(x=>x.values.filter(Number.isFinite));
 if(!pts.length)return empty('No finite history yet','More completed pairs may connect this build to the reference.');
 const w=840,H=238,L=58,R=22,T=16,F=32,span=Math.max(12,Math.max(...pts)-Math.min(...pts)),step=span<36?5:span<92?10:span<220?25:span<440?50:100;
 const lo=Math.floor((Math.min(...pts)-2)/step)*step,hi=Math.max(lo+step*2,Math.ceil((Math.max(...pts)+2)/step)*step),x=i=>Math.round((L+(w-L-R)*i/Math.max(1,labels.length-1))*10)/10,y=t=>Math.round((H-F-(H-T-F)*(t-lo)/(hi-lo))*10)/10;
 const grid=Array.from({length:5},(_,i)=>{let v=lo+(hi-lo)*i/4;return `<path class="gridline" d="M${L} ${y(v)}H${w-R}"/><text x="${L-10}" y="${y(v)+5}" text-anchor="end">${Math.round(v)}</text>`}).join('');
 let traces=series.map(({values:a,color,name},ix)=>{
  const pts=a.map((v,i)=>v==null?null:[x(i),y(v),v,i]),c=color||palette[ix];
  let path=pts.map((v,i)=>v?(pts[i-1]?'L':'M')+v.slice(0,2).join(' '):'').join(' ');
  return `<path d="${path}" stroke="${c}" fill="none" stroke-linejoin="round" stroke-width="2.5"/>${pts.filter(Boolean).map(([X,Y,t,i])=>`<circle cx="${X}" cy="${Y}" r="4.5" fill="${c}" stroke="var(--panel)" stroke-width="1.5"><title>${h(name)} · ${h(labels[i])} · ${t.toFixed(1)}</title></circle>`).join('')}`
 }).join('');
 return `<div class="plot"><svg viewBox="0 0 ${w} ${H}" role="img" aria-label="${h(caption)}">${grid}${labels.map((s,i)=>`<text x="${x(i)}" y="${H-7}" text-anchor="${!i?'start':i===labels.length-1?'end':'middle'}">${h(s)}</text>`).join('')}${traces}</svg></div>
 <div class="legend">${series.map((s,i)=>`<span><i style="--mark:${s.color||palette[i]}"></i>${h(s.name)}</span>`).join('')}</div>
 <p class="hint">${h(caption)}</p><details class="points"><summary>View values by date</summary><div class="scroller"><table><thead><tr><th>Date · CT</th>${series.map(s=>`<th>${h(s.name)}</th>`).join('')}</tr></thead><tbody>${labels.map((s,i)=>`<tr><td>${h(s)}</td>${series.map(v=>`<td>${v.values[i]?.toFixed(1)??'—'}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`
}
function historyPlot(items){
 const labels=D().dates.map(v=>S.k==='blitz'?date(v):v.slice(5,7)+'/'+v.slice(8,10)+' '+(+v.slice(11,13)<12?'AM':'PM'));
 return linePlot(items.map(e=>({name:e.n,values:historyOf(e)})),labels,`${S.k==='blitz'?'Weekly':'Twice-daily'} cumulative Elo refits using surviving records. An estimate starts when the build has a finite rating. Each line is one build.${S.k==='bullet'?' AM and PM are Central time.':''}`)
}
function badgeStatus(e){
 const a=info(e);if(!a.g)return 'Awaiting first result';if(a.elo==null)return e.pool.status==='disconnected'&&pool()==='pool'?'Disconnected':'No finite fit';
 if(e.i===D().anchor)return 'Fixed reference';
 return (e.active?eventStats(e).g:a.g)<defaultMin(S.k)?'Small sample':'Provisional'
}
function byElo(a,b){return (estimate(b)??-Infinity)-(estimate(a)??-Infinity)||info(b).g-info(a).g||byName(a,b)}
function familyTable(e){
 const members=sameFamily(e).filter(q=>pool()==='pool'||q.active).sort(byElo);
 return `<div class="panel"><div class="head"><h2>${h(e.f)} · ${num(members.length)} ${members.length===1?'build':'builds'}</h2><span class="hint">In this rating pool</span></div>
 <div class="scroller"><table><thead><tr><th>Configuration</th><th>Elo</th><th>95% interval</th><th>Games</th><th>Score</th><th>Draw %</th><th>First result</th><th>Compare</th></tr></thead><tbody>${members.map(v=>`<tr class="${v.i===e.i?'chosen':''}"><td>${engineBtn(v,v.active?'':'Retained · '+v.n)} ${v.i===e.i?'<span class="tag">Selected</span>':''}</td><td class="elo">${E(estimate(v))}</td><td>${horange(estimate(v),info(v).err)}</td><td>${num(info(v).g)}</td><td>${labelScore(score(info(v)))}</td><td>${pct(info(v).d,info(v).g)}</td><td>${date(info(v).first,true)}</td><td>${v===e?'—':button('duel',ico('Swords',16)+' Compare','',`data-i="${v.i}"`)}</td></tr>`).join('')}</tbody></table></div></div>`
}
function profilePerformance(e){
 const a=info(e),r=eventStats(e),otherK=other(),peer=nameForClock(e,otherK);
 const onOther=peer&&((S.scope==='event'&&peer.event)||peer.pool);
 return `<div class="split equal"><section class="panel pad"><h2>Results by color</h2><div class="stack">${[['White',a.ww,a.wd,a.wg],['Black',a.w-a.ww,a.d-a.wd,a.g-a.wg]].map(([s,w,d,g])=>`<div><div class="line"><span>${s} · ${num(g)} games</span><strong>${pct(w+d/2,g)} score</strong></div>${outcome(w,d,g-w-d)}</div>`).join('')}</div>
 <div class="legend"><span><i style="--mark:var(--win)"></i>Wins</span><span><i style="--mark:var(--draw)"></i>Draws</span><span><i style="--mark:var(--loss)"></i>Losses</span></div></section>
 <section class="panel pad"><h2>Across both clocks</h2><div class="stack">${[[S.k,e,a],[otherK,peer,onOther]].map(([k,x,b])=>`<div class="line"><div><strong>${clName(k)} · ${tc(k)}</strong><small>${b?num(b.g)+' games':'No identical configuration'}</small></div>${b?`<a class="clockElo" href="#${linkToEngine(x,k)}">${E(b.elo)} <small>${b.err?'±'+E(b.err):''}</small></a>`:'—'}</div>`).join('')}</div><p class="hint">Same build identity. Each clock has its own field and fit.</p></section></div>
 <div class="split equal"><section class="panel pad"><h2>Technical performance</h2><div class="kpis">${stat('Reported NPS',npsCell(e),num(e.nmoves)+' searches')+stat('Mean depth',e.depth==null?'—':e.depth.toFixed(1),num(e.dmoves)+' depth reports')+stat('Hash',e.hash?num(e.hash)+' MB':'—')+stat('Threads',e.threads||'Unknown',e.device==='gpu'?'GPU unverified':'')}</div><p class="hint">Measured in active tournament games. Engines count nodes differently. Only searches reporting the metric contribute. ${npsCaution(e)?'This extreme counter is unverified. Its reported scale has been preserved.':''}</p></section>
 <section class="panel pad"><h2>Reliability</h2><div class="kpis">${stat('Time forfeits',num(a.tf),pct(a.tf,a.g)+' of games')+stat('Other fault losses',num(a.fail-a.tf),pct(a.fail-a.tf,a.g)+' of games')}</div><p class="hint">${Object.entries(a.issues).map(([n,count])=>h(n.replaceAll('_',' '))+' × '+count).join(' · ')||'No official engine fault losses recorded.'} Official losses count toward both players’ results.</p>
 ${a.g!==r.g?`<p class="hint">This pool includes ${num(a.g-r.g)} retained games for this build.</p>`:''}</section></div>
 <details class="panel pad technical"><summary>Build identification and test conditions</summary>
 <dl>${[['Configuration ID',e.id],['Executable SHA-256',e.sha?e.sha+' · This may identify a shared launcher. Use the full configuration ID to distinguish builds.':'Unverified'],['Network hashes',e.net.join(', ')||'No separate network fingerprint recorded'],['Name',e.n],['Name reported over UCI',creditOf(e).uci||'Unverified'],['Author reported over UCI',creditOf(e).author||'No public field'],['Installation record',creditOf(e).link||'No stored source or release receipt'],['First recorded game',date(a.first,true)],['Latest recorded game',date(a.last,true)],['Pool',clName(S.k)+' · '+where(S.k)],['Thread evidence',e.threads?e.threads+' reported':'Unverified'],['Device',e.device==='gpu'?'GPU identity unverified':'CPU']].map(([l,r])=>`<dt>${h(l)}</dt><dd>${h(r)}</dd>`).join('')}</dl></details>`
}
function selectedOpp(e,rows){
 const a=new Map();
 for(const [j,g]of rows.entries()){
  if(pool()==='event'&&g[9]||e.i!==g[0]&&e.i!==g[1])continue;
  let id=g[0]===e.i?g[1]:g[0],v=a.get(id);
  if(!v){v={id,g:0,w:0,d:0,l:0,pairs:0,ready:0,own:0,rival:0};a.set(id,v)}
  v.g++;v[['l','d','w'][myScore(g,e.i)]]++;if(g[10]>j)v.pairs++;if(g[9]!==2)v.ready++;if(g[3]>=5){if(myScore(g,e.i)===0)v.own++;else if(myScore(g,e.i)===2)v.rival++}
 }
 return [...a.values()].sort((x,y)=>byElo(engine(x.id),engine(y.id)))
}
let oppList=[],oppPage=1;
function showOpp(){
 const e=engine(S.engine),q=$('#opSearch').value.trim().toLowerCase(),a=oppList.filter(r=>searchText(engine(r.id)).includes(q));
 $('#opbody').innerHTML=!a.length?empty('No matching opponents'):`<div class="scroller"><table><thead><tr><th>Opponent</th><th>Elo</th><th>Games</th><th>W / D / L</th><th>Score</th><th>Pairs</th><th>Perf.</th><th>Fault losses</th><th>Replay</th><th>Compare</th></tr></thead><tbody>${a.slice((oppPage-1)*20,oppPage*20).map(z=>`<tr><td>${engineBtn(engine(z.id))}</td><td>${E(estimate(engine(z.id)))}</td><td>${z.g}</td><td>${z.w} / ${z.d} / ${z.l}</td><td>${labelScore(score(z))}</td><td>${z.pairs}</td><td>${E(opponentPerformance(z))}</td><td>${z.own} / ${z.rival}</td><td>${z.ready?`<a href="#${goGames(e,engine(z.id),{scope:pool()})}">${num(z.ready)} games</a>`:'Ledger only'}</td><td>${button('duel',ico('Swords',16),'sq',`aria-label="Compare ${h(engine(z.id).n)}" data-i="${z.id}"`)}</td></tr>`).join('')}</tbody></table></div>${pagebar(a.length,oppPage,20,'oppage')}`
}
function profile(e,tab){
 if(!e){$('#content').innerHTML=empty('This build has no matching profile at this clock.','',button('home','View rankings'));return}
 if(!e.active)S.scope='pool';S.engine=e.i;S.tab=tab;const a=info(e);
 let box=`<div class="wrap subhero pro"><div><a class="breadcrumb" href="#rankings/${S.k}">${ico('ChevronLeft',14)} Rankings</a><div class="flex">${emblem(e,60)}<div><h1>${h(e.n)}</h1><p>${h(e.f)} · ${e.active?'Active':'Retained'} · ${badgeStatus(e)} · ${pool()==='pool'?'Rating Center':'Active tournament'}</p></div>${star(e)}</div></div>${clockTabs()}</div>
 <div class="wrap profile">${creditLine(e)}<div class="profilehead"><div class="kpis panel">
 ${stat('Rating',E(a.elo),e.i===D().anchor?'Fixed reference':a.err?'±'+E(a.err)+' Elo · 95%':'Provisional')}
 ${stat('Games',num(a.g),num(a.samples)+' complete pairs · '+num(a.used)+' fitted')+stat('Score',labelScore(score(a)),num(a.opp)+' opponents')+stat('Draw rate',pct(a.d,a.g),a.w+' W · '+a.d+' D · '+a.l+' L')}
 </div></div><div class="tools bare">${pills('prof',[['overview','Overview'],['family','Versions ('+sameFamily(e).filter(r=>pool()==='pool'||r.active).length+')'],['opponents','Opponents'],['records','Game records']],tab)}
 <div class="actions push">${a.noMoves===a.g?'':'<a class="btn" href="#tree/'+S.k+'?engine='+short(e)+'&scope='+pool()+'">Opening tree</a><a class="btn" href="#similarity/'+S.k+'?engine='+short(e)+'&scope='+pool()+'">Observed Game Similarity</a>'}${button('ratingCard',ico('Camera',17)+'<span>Rating card</span>','','title="Download rating card" aria-label="Download rating card"')}${button('share',ico('Link2',16),'sq','title="Copy link" aria-label="Copy link"')}${button('duel',ico('Swords',17)+' Compare')}${a.noMoves===a.g?`<a class="btn primary" href="downloads/EARL-${S.k}-evidence.zip" download>${ico('Download',16)} Results ZIP</a>`:`<a class="btn primary" href="#${goGames(e,'',{scope:pool()})}">${ico('Play',16)} Games & PGN</a>`}</div></div>`;
 if(a.noMoves)box+=`<div class="panel ledgerNotice"><p>${num(a.noMoves)} of ${num(a.g)} results for this build have no recorded moves. ${a.noMoves===a.g?'There are no scoresheets to replay.':num(a.g-a.noMoves)+' games are available for replay.'} All official results count in W/D/L.</p><a href="downloads/EARL-${S.k}-evidence.zip" download>Download result ledger</a></div>`;
 if(tab==='family'){
  const m=sameFamily(e).filter(x=>x.id!==e.id&&estimate(x)!=null&&(pool()==='pool'||x.active)).sort(byElo).slice(0,3);
  box+=`<section class="panel pad"><h2>Family history</h2>${historyPlot([e,...m])}</section>${familyTable(e)}${familyChronology(e)}`
 }else if(tab==='records'){
  box+='<div id="profileData">'+busy('Reconciling results and opening pairs')+'</div>'
 }else if(tab==='opponents'){
  box+=`<section class="panel"><div class="head wrapline"><h2>Results against ${num(a.opp)} opponents</h2><div class="actions"><input id="opSearch" type="search" placeholder="Search opponents" aria-label="Search opponents">${button('oppCSV',ico('Download',16)+' CSV')}</div></div><p class="hint rivalGuide">Performance uses the opponent’s Elo plus 400 × log₁₀(score / (1 − score)). An all-win or all-loss record has no finite estimate. Small matches can be volatile. Faults are listed as this build’s losses / rival’s losses.</p><div id="opbody">${busy('Loading official results')}</div></section>`
 }else{
  box+=`<div class="split"><section class="panel pad"><div class="line"><h2>Rating history</h2><span class="tag">${clName(S.k)}</span></div>${historyPlot([e])}</section><section class="panel pad"><h2>Compare a nearby build</h2><div class="stack">${D().items.filter(x=>x.i!==e.i&&x.active&&estimate(x)!=null&&eventStats(x).g>=defaultMin(S.k)&&fam(x)!==fam(e)).sort((x,y)=>Math.abs(estimate(x)-(a.elo||3586))-Math.abs(estimate(y)-(a.elo||3586))).slice(0,4).map(x=>`<div class="line">${engineBtn(x)}<span class="elo push">${E(estimate(x))}</span>${button('duel',ico('Swords',16),'sq',`data-i="${x.i}" aria-label="Compare against ${h(x.n)}"`)}</div>`).join('')}</div></section></div>${profilePerformance(e)}${getEngineBox(e)}${profileSummary(e)}${inlineModel(e)}`
 }
 $('#content').innerHTML=box+'</div>';
 if(tab==='records')profileRecords(e);
 if(tab==='opponents'){
  const target=$('#opbody');oppPage=1;oppList=[];
  getRows().then(r=>{if(!target.isConnected)return;oppList=selectedOpp(e,r);showOpp()}).catch(()=>{if(target.isConnected)target.innerHTML=errorBox()})
 }
}

;
'use strict';
let contrast=[0,1],commonFilter='all';
function selectContrast(){
 const zone=$('#pairDiff');if(!zone||!sharedRows.length)return;
 const players=chosen(),[a,b]=contrast,count=sharedRows.length,pts=sharedRows.map(r=>r.pts[a]-r.pts[b]),s=pts.reduce((v,w)=>v+w,0);
 const counts=[pts.filter(x=>x>0).length,pts.filter(x=>!x).length,pts.filter(x=>x<0).length];
 const [lo,hi]=[s-Math.max(...pts),s-Math.min(...pts)];
 const names=[players[a],players[b]].map(e=>h(e.n));
 let choices=players.flatMap((e,i)=>players.slice(i+1).map((r,j)=>[i+','+(i+1+j),e.n+'  vs  '+r.n]));
 zone.innerHTML=`<div class="deltaPanel"><div class="line wrapline"><h3>Where the points came from</h3>${choices.length>1?select('duelFace','Pair to compare',contrast.join(','),choices):''}</div>
 <div class="line wrapline describeDelta"><span>${s===0?'Level on the shared field':`<strong>${s>0?names[0]:names[1]}</strong> scored <strong class="elo">${Math.abs(s).toFixed(1)} more point${Math.abs(s)===1?'':'s'}</strong>`} against ${num(count)} common opponent${count===1?'':'s'}.</span></div>
 <div class="duelBar">${counts.map((n,i)=>n?`<span style="flex:${n};background:${[palette[a],'var(--draw)',palette[b]][i]}"></span>`:'').join('')}</div>
 <div class="duelKeys">${[names[0]+' better','Level scores',names[1]+' better'].map((s,i)=>`<button data-filterpoints="${['first','even','second'][i]}" aria-pressed="${commonFilter===['first','even','second'][i]}"><i style="background:${[palette[a],'var(--draw)',palette[b]][i]}"></i><strong>${num(counts[i])}</strong><span>${s}</span></button>`).join('')}</div>
 <p class="hint">${count>1?`Leave out any one opponent and the point difference for ${names[0]} ranges from ${signed(lo)} to ${signed(hi)}. That range measures sensitivity to one opponent. `:''}Select a group above to filter the games.</p></div>
 <div class="line wrapline sharedFilters">${pills('resultsSubset',[['all','All opponents'],['decide','Different scores']],commonFilter)}<span class="minor" id="sharedCount"></span></div>`
}
function commonSelection(){
 if(!$('#sharedSearch'))return [];
 const query=$('#sharedSearch').value.trim().toLowerCase(),[a,b]=contrast,delta=o=>o.pts[a]-o.pts[b];
 let ans=sharedRows.filter(o=>searchText(engine(o.i)).includes(query)&&({all:true,first:delta(o)>0,even:!delta(o),second:delta(o)<0,decide:!!delta(o)})[commonFilter]);
 if(commonFilter!=='all')ans.sort((x,y)=>Math.abs(delta(y))-Math.abs(delta(x)));
 return ans
}
function changeCommon(mode){
 commonFilter=mode;sharedPage=1;selectContrast();sharedTable()
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-filterpoints]'),s=e.target.closest('[data-a="resultsSubset"]');
 if(b)changeCommon(commonFilter===b.dataset.filterpoints?'all':b.dataset.filterpoints);
 if(s)changeCommon(s.dataset.k)
});
document.addEventListener('change',({target:t})=>{if(t.dataset.s==='duelFace'){contrast=t.value.split(',').map(Number);changeCommon('all')}});

;
'use strict';
const pairKey=(a,b)=>Math.min(a,b)+'/'+Math.max(a,b);
const defaultEngines=()=>['Stockfish 19','PlentyChess 8.0.0','Reckless 0.9.0'].map(n=>D().items.find(e=>e.n===n));
const chosen=()=>S.picks.map(x=>readID(x)).filter(Boolean);
function gotoCompare(list){
 const good=list.filter(e=>e&&e.pool.g);
 S.picks=[...new Set(good.map(e=>e.id))].slice(0,4);
 route(compareLink())
}
function addToCompare(e){
 const on=S.picks.indexOf(e.id);
 if(on>=0)S.picks.splice(on,1);
 else if(S.picks.length<4)S.picks.push(e.id);
 else return toast('Compare up to four builds at once.');
 syncPicks()
}
function selectEngine(purpose,skip=[]){
 const pickerInfo=e=>purpose.startsWith('game')?(!e.active||S.ga.scope==='pool'?e.pool:eventStats(e)):info(e);
 const rows=D().items.filter(e=>!skip.includes(e.i)&&(e.active||pool()==='pool'||purpose.startsWith('game'))).sort((a,b)=>(pickerInfo(b).elo??-Infinity)-(pickerInfo(a).elo??-Infinity)||byName(a,b));
 openDialog('Select a build',`<input type="search" id="pickerSearch" autofocus placeholder="Search by engine, version or build ID" aria-label="Search builds"><div id="pickerList" class="pickerList"></div>`,'selection');
 const el=$('#pickerSearch');
 const list=()=>{const keys=el.value.trim().toLowerCase().split(/\s+/);
 let filtered=rows.filter(e=>keys.every(p=>searchTerm(e,p))).sort((a,b)=>Number(b.n.toLowerCase()===keys.join(' '))-Number(a.n.toLowerCase()===keys.join(' ')));
 $('#pickerList').innerHTML=filtered.length?filtered.map(e=>`<button data-a="picked" data-s="${purpose}" data-i="${e.i}">${emblem(e,32)}<span>${h(e.n)}<small>${e.active?'Active':'Retained'} · ${num(pickerInfo(e).g)} games${pickerInfo(e).noMoves?' · '+num(pickerInfo(e).g-pickerInfo(e).noMoves)+' with moves':''}</small></span><strong class="push">${E(pickerInfo(e).elo)}</strong></button>`).join(''):empty('No matching build')};
 list();el.oninput=list;el.focus()
}
function compareLink(){return 'compare/'+S.k+'/'+chosen().map(short).join(',')+'?scope='+pool()+'&games='+S.matchGames}
function pairMap(players,games){
 const pset=new Set(players.map(p=>p.i)),vs=new Map(players.map(p=>[p.i,new Map()]));
 const direct=new Map();
 for(let j=0;j<games.length;j++){
  const g=games[j];if(pool()==='event'&&g[9])continue;
  if(pset.has(g[0])&&pset.has(g[1])){
   const pair=pairKey(g[0],g[1]);if(!direct.has(pair))direct.set(pair,[]);
   direct.get(pair).push(j)
  }
  if(g[10]<=j||g[9])continue;
  const b=games[g[10]];
  for(let i=0;i<2;i++)if(pset.has(g[i])&&!pset.has(g[1-i])){
   const rec=vs.get(g[i]);let id=g[1-i];let points=(myScore(g,g[i])+myScore(b,g[i]))/2;
   if(!rec.has(id))rec.set(id,{p:0,n:0});
   const a=rec.get(id);a.p+=points;a.n++
  }
 }
 const common=players.length<2?[]:[...vs.get(players[0].i).keys()].filter(i=>players.every(e=>vs.get(e.i).has(i)));
 const details=common.map(i=>({i,pts:players.map(e=>{const x=vs.get(e.i).get(i);return x.p/x.n})})).sort((x,y)=>byElo(engine(x.i),engine(y.i)));
 return {details,direct}
}
let sharedRows=[],sharedPage=1,duelCI;
function sharedTable(){
 const box=$('#sharedTable');if(!box)return;
 const players=chosen(),data=commonSelection();$('#sharedCount').textContent=data.length+' of '+sharedRows.length+' opponents';
 box.innerHTML=!data.length?empty('No common opponents in this selection') :`<div class="scroller"><table><thead><tr><th>Opponent</th><th>Elo</th>${players.map((p,i)=>`<th title="${h(p.n)}">${h(p.f)} · ${i+1}</th>`).join('')}</tr></thead><tbody>${data.slice((sharedPage-1)*15,sharedPage*15).map(r=>`<tr><td>${engineBtn(engine(r.i))}</td><td>${E(estimate(engine(r.i)))}</td>${r.pts.map((p,j)=>`<td><a class="${p===Math.max(...r.pts)&&p!==Math.min(...r.pts)?'pos':''}" href="#${goGames(players[j],engine(r.i))}" title="View games against ${h(engine(r.i).n)}">${p.toFixed(1)} / 2</a></td>`).join('')}</tr>`).join('')}</tbody></table></div>${pagebar(data.length,sharedPage,15,'sharedpage')}`
}
function predictor(){
 const o=$('#prediction');if(!o)return;
 const [a,b]=chosen();if(!a||!b||estimate(a)==null||estimate(b)==null)return;
 let d=estimate(a)-estimate(b),n=S.matchGames,scoreFor=v=>1/(1+10**(-v/400)),p=scoreFor(d);
 let err=duelCI?.[a.i*D().items.length+b.i]/100;
 o.innerHTML=`<div class="splitPred"><div><b>${h(a.n)}</b><span>${(p*n).toFixed(1)} pts · ${pct(p,1)}</span></div><div><b>${h(b.n)}</b><span>${((1-p)*n).toFixed(1)} pts · ${pct(1-p,1)}</span></div></div><div class="splitbar"><i style="width:${100*p}%"></i></div><p class="hint">Logistic expected points over ${num(n)} games, with a draw worth half a point. ${err?`The first build’s approximate 95% Elo interval for this difference maps to ${(scoreFor(d-err)*n).toFixed(1)}–${(scoreFor(d+err)*n).toFixed(1)} expected points. `:''}Actual match scores can vary more.</p>`
}
function compareView(){
 let players=chosen();S.lastCompared=players.map(e=>e.id);duelCI=null;
 if(players.some(p=>!p.active)){S.scope='pool';pageTop()}
 $('#content').innerHTML=titleLine('Analysis','Compare engines','Choose up to four builds. Direct encounters and shared opposition are shown separately.')+`<div class="wrap"><div class="line wrapline"><div class="actions">${players.length>=2?`<a class="btn" href="#similarity/${S.k}?engine=${short(players[0])}&other=${short(players[1])}&scope=${pool()}">${ico('Layers3',16)} ${players.length>2?'Move similarity · first two':'Move similarity'}</a><a class="btn" href="#lab/${S.k}?base=${pool()}&rule=keep&field=${players.map(short).join(',')}&ref=${short(players[0])}">${ico('FlaskConical',16)} Rate just these builds</a>${players.every(e=>e.active)?`<a class="btn" href="#lab/${S.k}?base=event&against=shared&rule=keep&field=${players.map(short).join(',')}&ref=${short(players[0])}">Rate against common field</a>`:'<span class="hint">Common-field refits require active builds.</span>'}`:''}${S.k==='blitz'?select('compScope','Rating evidence',pool(),[['pool','Rating Center'],['event','Active tournament only']]):''}${button('comparedefault','Load example')}${button('share',ico('Link2',16)+' Copy link')}</div>${players.length?button('clearcompare','Clear selection','ghost'):''}</div>
 <div class="compareCards">${players.map((e,j)=>`<article class="panel pad rival" style="--mark:${palette[j]}"><div class="line">${engineBtn(e)}${button('removecomp',ico('X',16),'sq ghost',`data-i="${e.i}" aria-label="Remove ${h(e.n)}"`)}</div><strong class="giant">${E(estimate(e))}</strong><span class="unc">${info(e).err?'±'+E(info(e).err):badgeStatus(e)}</span><div class="line summary"><span>${num(info(e).g)} games</span><span>${labelScore(score(info(e)))} score</span></div>${outcome(info(e).w,info(e).d,info(e).l)}${button('swapcomp',ico('RefreshCw',15)+' Change build','ghost',`data-i="${j}"`)}</article>`).join('')}${players.length===4?'':button('addcomp',ico('PlusCircle',26)+' Add engine','addslot')}</div>
 <div id="comparison">${players.length<2?empty('Select at least two engines','The example compares Stockfish 19, PlentyChess 8 and Reckless 0.9.',button('comparedefault','Load example','primary')):busy('Matching completed opening pairs')}</div></div>`;
 if(players.length<2)return;
 let box=$('#comparison');
 Promise.all([getRows(),ciMatrix()]).then(([games,ci])=>{
 if(!box.isConnected)return;duelCI=ci;
 const {direct,details}=pairMap(players,games);sharedRows=details;sharedPage=1;contrast=[0,1];commonFilter='all';
 const rows=[];
 for(const [j,a]of players.entries())for(const b of players.slice(j+1)){
  const matches=direct.get(pairKey(a.i,b.i))||[],w=matches.filter(i=>myScore(games[i],a.i)===2).length,l=matches.filter(i=>myScore(games[i],a.i)===0).length;
  const gap=estimate(a)!=null&&estimate(b)!=null?estimate(a)-estimate(b):null;
  const err=ci[a.i*D().items.length+b.i]/100;
  const close=gap!==null&&err>0&&Math.abs(gap)<=err;
  const replays=matches.filter(i=>games[i][9]!==2).length;
  rows.push(`<tr><td class="duelname"><span>${h(a.n)}</span><span>vs ${h(b.n)}</span></td><td class="elo">${signed(gap)}</td><td>${err?signed(gap-err)+' to '+signed(gap+err):'—'}</td><td>${!err?'Unavailable':close?'Includes zero':gap>0?'First ahead':'Second ahead'}</td><td>${matches.length?`${w} / ${matches.length-w-l} / ${l}`:'No games'}</td><td>${replays?`<a href="#${goGames(a,b,{scope:pool()})}">Replay ${replays}</a>`:'—'}</td></tr>`)
 }
 const totals=players.map((e,j)=>details.reduce((v,r)=>v+r.pts[j],0));
 const commonHTML=details.length?`<div class="kpis sharedKPIs">${players.map((e,j)=>stat(h(e.f)+' · '+(j+1),totals[j].toFixed(1)+' / '+2*details.length,pct(totals[j],details.length*2)+' score')).join('')}</div>
 <p class="hint">Only completed, reversed-color pairs from the active tournament. Each opponent configuration has a weight of two games. Different pairings may start with different openings. Click a score to see the games.</p><div id="pairDiff"></div><div class="line wrapline"><input type="search" id="sharedSearch" placeholder="Find an opponent" aria-label="Find a shared opponent">${button('commoncsv',ico('Download',16)+' Export shared results')}</div><div id="sharedTable"></div>`:empty('No shared completed matchups yet','One or more builds have yet to finish a color pair against the same opponent in the active event.');
 box.innerHTML=`<section class="panel pad"><h2>Head to head</h2><p class="hint">Pool estimate for the first build minus the second, allowing for shared rating uncertainty. W / D / L reports their actual encounters from the first build’s perspective.</p><div class="scroller"><table><thead><tr><th>Matchup</th><th>Gap</th><th>95% gap interval</th><th>Interval check</th><th>Direct W / D / L</th><th>Games</th></tr></thead><tbody>${rows.join('')}</tbody></table></div></section>
 <section class="panel pad sectionGap"><div class="line wrapline"><h2>Common opponents</h2><span class="tag">${details.length} shared builds</span></div>${commonHTML}</section>
 <div class="split equal"><section class="panel pad"><h2>Rating history</h2>${historyPlot(players)}</section>
 <section class="panel pad"><div class="line wrapline"><h2>Match forecast</h2>${select('matchSize','Projected games',S.matchGames,[10,50,100,200,400,1000,5000].map(n=>[n,num(n)+' games']))}</div><p class="hint">First two selected builds · ${clName(S.k)}</p><div id="prediction">${players.slice(0,2).some(x=>estimate(x)==null)?empty('Both ratings must be finite'):''}</div></section></div>`;
 if(details.length){selectContrast();sharedTable()}predictor()
 }).catch(err=>{console.error(err);if(box.isConnected)box.innerHTML=errorBox()})
}

;
'use strict';
// Generate annotated PGN locally from the matched replay packets. Blocks are
// read once even when a filter selects scattered records across the edition.
let tagSelection=null;
function tagDialog(ids,games,openings,k,heading){
 if(!ids.length)return toast('No scoresheets match this selection.');
 const count=ids.length,b=EDITION[k].block,blocks=new Set(ids.map(i=>Math.floor(i/b))).size;
 tagSelection={ids:ids.slice().sort((x,y)=>x-y),games,openings,k};
 openDialog('Tagged PGN',`<h3>${h(heading)}</h3><p>${num(count)} ${count===1?'game':'games'}. Includes book moves and available clocks, elapsed time, search depth, nodes and engine evaluations from White’s perspective.</p>
 <p class="hint">The browser combines the selected moves with ${num(blocks)} replay ${blocks===1?'packet':'packets'}. ${blocks>75?'This can take several minutes on a slow connection. Choose a smaller part to reduce memory use.':''} Only complete move records are included. Game order follows the archive index.</p>
 <div id="tagProgress"></div><div class="actions" id="tagBtns">${count<=3500?button('saveTags',ico('FileDown',16)+' Plain PGN') :''}${button('zipTags',ico('FileArchive',16)+' PGN.GZ','primary')}${button('dismiss','Cancel')}</div>`)
}
async function downloadAnnotated(zip){
 if(!tagSelection)return;
 const {ids,games,openings,k}=tagSelection;tagSelection=null;
 const box=$('#tagProgress'),btns=$('#tagBtns'),limit=EDITION[k].block;
 const active=()=>$('#dialog').open&&box.isConnected;
 if(!active())return;
 btns.innerHTML=button('dismiss','Cancel export');
 const stream=zip?new CompressionStream('gzip'):new TransformStream(),writer=stream.writable.getWriter(),sink=new Response(stream.readable).blob(),encode=new TextEncoder();
 sink.catch(()=>{});let count=0,lastUpdate=0;
 try{
  const movesAt=await packed.select(k,games,ids,active,(n,t)=>{box.textContent='Loading moves '+n+' / '+t});
  for(let at=0;at<ids.length;){
   if(!active()){await writer.abort();return}
   const b=Math.floor(ids[at]/limit);
   if(count===0||performance.now()-lastUpdate>120){box.innerHTML=`<div class="progress"><i style="width:${100*count/ids.length}%"></i></div><p class="hint">${num(count)} of ${num(ids.length)} games</p>`;lastUpdate=performance.now()}
   const chunk=await packed.clock(k,b);
   const items=[];
   while(at<ids.length&&Math.floor(ids[at]/limit)===b){
    const j=ids[at++],g=games[j],o=openings[g[8]],z=packed.join(k,j,games,movesAt,chunk);
    if(!z||g[9]===2)throw Error('Incomplete archive record');
    items.push(pgn(g,o,z[0],z,k));count++
   }
   if(!active()){await writer.abort();return}
   await writer.write(encode.encode(items.join('')))
  }
  if(count!==ids.length)throw Error('Export count check failed');
  await writer.close();const blob=await sink;
  if(!active())return;
  const name='EARL-'+k+'-'+games[ids[0]][5]+'-'+count+'-tagged.pgn'+(zip?'.gz':'');
  saveFile(name,blob,zip?'application/gzip':'application/x-chess-pgn');closeDialog();toast(num(count)+' annotated games exported')
 }catch(e){try{await writer.abort()}catch{}if(active()){box.textContent='Export stopped before the file was complete. Your selection is unchanged.';btns.innerHTML=button('dismiss','Return to archive');console.error(e)}}
}
function tagDownloads(){
 const k=S.k,d=D(),options=[];
 const sections=[['event','Active games',d.official],['retained','Retained games',d.extra]];
 for(const [key,title,n]of sections){
  if(!n)continue;
  options.push([key+'-all',title+' · all '+num(n)]);
  for(let i=0;i<n;i+=10000)options.push([key+'-'+i,title+' · '+num(i+1)+'–'+num(Math.min(n,i+10000))])
 }
 return `<section class="panel pad copy sectionGap"><h2>Games with engine analysis</h2><p>Generate a compressed PGN with the available per-move search data. Choose a 10,000-game part for a smaller download, or a complete set. For a single engine, pairing or opening, choose Tagged PGN in the game archive.</p>
 <div class="actions">${select('tagScope','Annotated scoresheets','event-0',options)}${button('tagAll',ico('FileDown',16)+' Prepare tagged PGN')}</div><p class="hint">Part numbers refer to positions in this edition’s game index. They are independent of scheduled game numbers. Complete sets can be hundreds of megabytes.</p></section>`
}
async function chooseTagged(b){
 const k=S.k,[type,start]=$('[data-s=tagScope]').value.split('-');
 b.disabled=true;try{
  const [r,ops]=await Promise.all([getRows(k),getBook(k)]);
  if(!b.isConnected)return;
  const all=[];for(let j=0;j<r.length;j++)if(r[j][9]===(type==='event'?0:1))all.push(j);
  tagDialog(start==='all'?all:all.slice(+start,+start+10000),r,ops,k,clName(k)+' · '+(type==='event'?'Active tournament':'Retained records'))
 }catch(e){toast('The selected game archive is unavailable.')}finally{b.disabled=false}
}
document.addEventListener('click',ev=>{
 const b=ev.target.closest('[data-a]');if(!b)return;
 if(b.dataset.a==='tagAll')chooseTagged(b);
 if(b.dataset.a==='tagGroup')tagDialog(filteredGames,gallery.games,gallery.openings,S.k,clName(S.k)+' · current selection');
 if(['saveTags','zipTags'].includes(b.dataset.a))downloadAnnotated(b.dataset.a==='zipTags')
});
$('#dialog').addEventListener('close',()=>{if(!$('#dialog').open)tagSelection=null});

;
'use strict';
const returnTo={};
function archiveOptions(params){
 const get=(id,allowed,other)=>allowed.includes(params.get(id))?params.get(id):other;
 const term=params.get('q')||'',legalType=['all','complete','waiting','white','black','decisive','two','draws','split','edge'];
 const x=S.ga;
 x.term=term.slice(0,160);
 x.page=Math.max(1,parseInt(params.get('page'))||1);
 x.end=get('end',['all','faults',...reasons.map((_,i)=>String(i))],'all');
 x.order=get('order',['recent','old','short','long'],'recent');
 x.pairType=get('type',legalType,'all');
 x.color=x.a?get('color',['any','white','black'],'any'):'any';
 x.out=get('out',['0','1','2','3','4'],'0');
 if(!Number.isInteger(x.opening)||x.opening<0)x.opening=-1;
 if(x.a&&x.b&&x.a.id===x.b.id)x.b=null;
 if(!/^[A-E]\d\d$/.test(x.eco))x.eco=''
}
function archiveLink(){
 const x=S.ga,p=new URLSearchParams();
 if(x.a)p.set('engine',short(x.a));if(x.b)p.set('opp',short(x.b));
 if(x.scope==='pool'&&S.k==='blitz')p.set('scope','pool');
 if(x.eco)p.set('eco',x.eco);if(x.opening>=0)p.set('op',x.opening);
 if(x.color!=='any')p.set('color',x.color);
 if(x.out!=='0')p.set('out',x.out);
 if(x.order!=='recent')p.set('order',x.order);
 if(x.end!=='all')p.set('end',x.end);
 if(x.pairType!=='all')p.set('type',x.pairType);
 if(x.page>1)p.set('page',x.page);
 if(x.term)p.set('q',x.term);
 let target='#games/'+S.k+(p.size?'?'+p:'');
 returnTo[S.k]=target;if(location.hash!==target)history.replaceState(null,'',target)
}
function pairTypeChoice(x){
 return select('gtype','Result of the opening pair',x.pairType,[['all','All pair outcomes'],['complete','Complete pairs'],['waiting','Missing a leg'],['draws','Two draws'],['split','Split wins'],['white','White won both'],['black','Black won both'],['two','Same build won both'],['edge','One win and a draw'],['decisive','One build scored more']])
}
function pairTypeOK(g,games,kind){
 if(kind==='all')return true;
 if(g[10]<0)return kind==='waiting';
 const a=g[2],b=games[g[10]][2];
 switch(kind){
  case 'complete':return true;
  case 'waiting':return false;
  case 'draws':return a===1&&b===1;
  case 'white':return a===2&&b===2;
  case 'black':return a===0&&b===0;
  case 'split':return a===b&&a!==1;
  case 'two':return Math.abs(a-b)===2;
  case 'decisive':return a!==b;
  case 'edge':return Math.abs(a-b)===1;
  default:return true
 }
}
function bulkDialog(){
 const d=D(),k=S.k,all=filteredGames.length===d.official&&S.ga.scope==='event';
 openDialog('Save selected games',`<p>${num(filteredGames.length)} ${clName(k)} games. ${all?'The full archive is already prepared.':'This export includes exactly the games in the current filters. Larger files are grouped by White’s build and compressed as PGN.GZ.'}</p>
 <div id="bulkStatus"></div><div class="actions" id="bulkActions">${all?`<a class="btn primary" href="downloads/${d.files[0].file}" download>${ico('FileDown',16)} Full ${clName(k)} PGN.GZ</a>`:button('bulkPGN',ico('FileDown',16)+' Create PGN.GZ','primary')+button('bulkPlain','Plain PGN')}${button('dismiss','Back to filters')}</div>`)
}
async function bulkPGN(compress){
 const {games,openings}=gallery,requested=filteredGames.slice(),k=S.k,byWhite=new Map();
 const container=$('#bulkStatus'),buttons=$('#bulkActions');
 if(!container)return;
 const ok=()=>container.isConnected&&$('#dialog').open;
 let written=0;
 buttons.innerHTML=button('dismiss','Cancel export');
 const update=()=>{container.innerHTML=`<div class="progress"><i style="width:${100*written/requested.length}%"></i></div><p class="hint">${num(written)} / ${num(requested.length)} games</p>`};
 update();
 for(const j of requested){const w=games[j][0];if(!byWhite.has(w))byWhite.set(w,[]);byWhite.get(w).push(j)}
 try{
  const stream=compress?new CompressionStream('gzip'):new TransformStream();
  const writer=stream.writable.getWriter(),result=new Response(stream.readable).blob(),enc=new TextEncoder();
  result.catch(()=>{});
  const scores=await packed.select(k,games,requested,ok,(n,t)=>{container.textContent='Loading moves '+n+' / '+t});
  for(const [w,ids]of byWhite){
   if(!ok()){await writer.close();return}
   let pg=[];
   for(const j of ids){
    const g=games[j];
    pg.push(pgn(g,openings[g[8]],scores(j)[0],null,k));written++
   }
   await writer.write(enc.encode(pg.join('')));update()
  }
  await writer.close();const payload=await result;
  if(!ok())return;
  if(written!==requested.length)throw Error('Game count changed');
  saveFile('EARL-'+k+'-selection-'+written+'.pgn'+(compress?'.gz':''),payload,compress?'application/gzip':'application/x-chess-pgn');
  closeDialog();toast(num(written)+' games exported')
 }catch(e){console.error(e);if(ok()){container.textContent='Could not finish this export. The selection has been kept.';buttons.innerHTML=button('dismiss','Return to games')}}
}
document.addEventListener('click',e=>{
 const a=e.target.closest('[data-a]')?.dataset.a;
 if(a==='bulkPGN'||a==='bulkPlain')bulkPGN(a==='bulkPGN')
});

;
'use strict';
let filteredGames=[],gallery=null,gameFrames=[],gameTick=null,gameSpeed=850,gameFlip=false,gameSlide=0,gameFocus=0;
const outcomeNames=['All results','White wins','Draws','Black wins','Decisive'];
const labelFor=e=>e?e.n:'Any engine';
function gamePicker(mode,e,label){
 return `<div class="pickgroup">${button('chooseGame',ico('Search',15)+`<span>${e?h(e.n):label}</span>`,'',`data-k="${mode}" title="${h(e?.n||label)}"`)}${e?button('clearGame',ico('X',15),'ghost sq',`data-k="${mode}" aria-label="Remove ${h(e.n)}"`):''}</div>`
}
function gamesView(params){
 const badID=['engine','opp'].some(p=>params.has(p)&&!readID(params.get(p)))||params.has('engine')&&params.get('engine')===params.get('opp');
 if(badID||params.has('op')&&!/^\d+$/.test(params.get('op'))){
  S.ga=null;gallery=null;$('#content').innerHTML=titleLine('Game archive','Games','Your selection could not be resolved for this edition.')+'<div class="wrap">'+empty('Unavailable build or opening','Open the archive to make a new selection.',button('archive','Open unfiltered archive','primary'))+'</div>';return
 }
 S.ga={a:readID(params.get('engine')),b:readID(params.get('opp')),scope:S.k==='blitz'&&params.get('scope')==='pool'?'pool':'event',eco:params.get('eco')||'',opening:params.has('op')?Number(params.get('op')):-1,out:'0',color:'any',end:'all',pairs:false,page:1,order:'recent',term:''};
 archiveOptions(params);
 $('#content').innerHTML=titleLine('Game archive','Games','Replay both colors or download PGNs. Game dates are Central time. PGN dates use UTC.')+'<div class="wrap" id="gamesList">'+busy('Reading the game index')+'</div>';
 const dom=$('#gamesList');gallery=null;
 Promise.all([getRows(),getBook()]).then(([games,openings])=>{if(!dom.isConnected)return;if(S.ga.opening>=openings.length){dom.innerHTML=empty('Opening unavailable','This line is outside the current edition.',button('archive','Browse all games'));return}gallery={games,openings};gameControls()}).catch(err=>{console.error(err);if(dom.isConnected)dom.innerHTML=errorBox()})
}
function gameControls(){
 const x=S.ga,d=D();
 if(x.a&&!x.a.active||x.b&&!x.b.active)x.scope='pool';if(S.k==='bullet')x.scope='event';
 const op=gallery.openings[x.opening];
 $('#gamesList').innerHTML=`<section class="panel pad gamefilters ${x.expand?'opened':''}"><button class="mobileFilters" data-a="toggleGameFilters" aria-expanded="${!!x.expand}">${ico('SlidersHorizontal',16)} Filter games${ico('ChevronDown',15)}</button>
 <div id="filterStrip"></div><div class="actions">${gamePicker('a',x.a,'Choose an engine')}<span class="hint">vs.</span>${gamePicker('b',x.b,'Any opponent')}
 ${x.a?select('gcolor','Color of first build',x.color,[['any','Either color'],['white','As White'],['black','As Black']]):''}
 ${S.k==='blitz'?([x.a,x.b].some(e=>e&&!e.active)?'<span class="tag">Retained games included</span>':select('gscope','Game sources',x.scope,[['event','Active field'],['pool','Include retained']])):''}
 ${button('gclear','Clear filters','ghost push')}</div>
 <div class="actions">${select('gresult','Result',x.out,(x.a?['All results','Wins','Draws','Losses','Decisive']:outcomeNames).map((s,i)=>[i,s]))}
 ${select('gender','Game ending',x.end,[['all','All endings'],['faults','All fault losses'],...reasons.map((r,i)=>[i,r]).filter(([i])=>d.endings[d.reasons[i]]||x.scope==='pool'||String(i)===x.end)])}
 ${select('gorder','Order games',x.order,[['recent','Newest first'],['old','Oldest first'],['short','Shortest first'],['long','Longest first']])}
 ${pairTypeChoice(x)}
 <input type="search" id="gameSearch" class="push" placeholder="ECO, opening or game #" value="${h(x.term)}" aria-label="Search opening or game number"></div>
 ${op||x.eco?`<div class="actions">${button('clearOpening',h(op?op[0]+' · '+op[1]+' · Line '+(x.opening+1):x.eco)+ico('X',14),'lit')}</div>`:''}
 </section><section class="panel sectionGap"><div class="head wrapline"><div><h2 id="gameCount"></h2><p class="hint" id="gamedetail"></p></div><div class="actions">${button('share',ico('Link2',16),'sq','title="Copy filtered link" aria-label="Copy filtered link"')}${button('gpgn',ico('FileDown',17)+' Save PGN','', 'id="saveGames"')}${button('tagGroup',ico('Activity',16)+' Tagged PGN','','id="tagGames"')}<a href="#downloads/${S.k}" class="btn">All downloads</a></div></div><div id="gameResults"></div></section>`;
 filterGames()
}
function filterGames(){
 const {a,b,scope,opening,eco,out,color,end,pairType,order,term}=S.ga,{games,openings}=gallery;let z=[],stats=[0,0,0];
 const lookup=term.toLowerCase().trim().replace(/^#/,'');
 const matched=lookup?openings.map(o=>(o[0]+' '+o[1]+' '+o[2]).toLowerCase().includes(lookup)):null;
 for(let i=0;i<games.length;i++){
  const g=games[i];
  if(g[9]===2||(scope==='event'&&g[9])||!pairTypeOK(g,games,pairType))continue;
  if(a&&a.i!==g[0]&&a.i!==g[1]||b&&b.i!==g[0]&&b.i!==g[1])continue;
  if(a&&color!=='any'&&g[color==='white'?0:1]!==a.i)continue;
  if(opening>=0&&opening!==g[8]||eco&&openings[g[8]][0]!==eco)continue;
  if(matched&&(term.trim().startsWith('#')||!matched[g[8]])&&String(g[5])!==lookup)continue;
  if(end!=='all'&&(end==='faults'?g[3]<5:+end!==g[3]))continue;
  let result=a?myScore(g,a.i):g[2];
  if(+out&&(+out===4?result===1:result!==3-(+out)))continue;
  stats[2-result]++;z.push(i)
 }
 if(D().archiveOrder==='oldest-first')z.reverse();
 if(datesNeedOrdering())z.sort((i,j)=>games[j][4]-games[i][4]);
 if(order==='old')z.reverse();
 if(order==='short'||order==='long')z.sort((i,j)=>(order==='short'?1:-1)*(games[i][7]-games[j][7]));
 filteredGames=z;
 $('#gameCount').textContent=num(z.length)+' game'+(z.length!==1?'s':'');
 $('#gamedetail').textContent=(a?a.n+' · W / D / L':'White / Draw / Black')+'   '+stats.map(num).join(' / ')+'  ·  '+(scope==='pool'?'Includes retained games with moves':'Active event');
 const hiddenCount=scope==='pool'?games.filter(g=>g[9]===2&&(!a||g[0]===a.i||g[1]===a.i)&&(!b||g[0]===b.i||g[1]===b.i)).length:0;
 if(hiddenCount&& (a||b))$('#gamedetail').textContent+=' · '+num(hiddenCount)+' ledger-only before filters';
 const selected=[a?.n,b?'vs '+b.n:'',color!=='any'?color:'',+out?(a?['','Wins','Draws','Losses','Decisive']:outcomeNames)[+out]:'',end==='faults'?'Faults':end!=='all'?reasons[+end]:'',xPairFilter(pairType),scope==='pool'?'Retained included':'',opening>=0?'Line '+(opening+1):eco,term].filter(Boolean);
 $('#filterStrip').textContent=selected.join(' · ');
 $('#saveGames').disabled=$('#tagGames').disabled=!z.length;
 listGames();if(!z.length&&hiddenCount&&(a||b))$('#gameResults').innerHTML=empty('No matching scoresheets',num(hiddenCount)+' results for these builds have no move record. The complete result ledger is available in the evidence ZIP.',`<a class="btn" href="downloads/EARL-${S.k}-evidence.zip" download>Results ZIP</a>`)
}
function xPairFilter(value){return value==='all'?'':$('[data-s=gtype]').selectedOptions[0]?.textContent||''}
function datesNeedOrdering(){return Object.keys(D().ledgerDates||{}).length>0}
function gameLink(g){return 'game/'+S.k+'/'+g[5]}
function gameTable(rows,ids,openings){
 return `<div class="scroller"><table class="games"><thead><tr><th>Game</th><th class="left">White</th><th>Result</th><th class="left">Black</th><th class="left">Opening</th><th>Moves</th><th class="left">Ending</th><th>Replay</th></tr></thead><tbody>${ids.map(i=>{
 const g=rows[i],w=engine(g[0]),b=engine(g[1]),o=openings[g[8]];
 return `<tr data-a="game" data-i="${g[5]}"><td><a href="#${gameLink(g)}">#${g[5]}</a><small>${date(g[4])}${g[9]?' · Retained':''}</small></td><td class="left">${engineBtn(w,'',30)}</td><td><span class="result">${resultOf(g)}</span></td><td class="left">${engineBtn(b,'',30)}</td><td class="left"><div class="clip" title="${h(o[1])}">${h(o[1])}</div><small>${o[0]} · ${o[3].split(' ').length} book plies</small></td><td>${Math.ceil(g[7]/2)}</td><td class="left">${reasons[g[3]]}<small>${g[10]<0?'Waiting for pair':g[11]===0?'First leg':'Return leg'}</small></td><td>${button('game',ico('Play',16),'sq',`data-i="${g[5]}" aria-label="Play game ${g[5]}"`)}</td></tr>`
 }).join('')}</tbody></table></div>`
}
function listGames(){const pg=S.ga.page=Math.min(S.ga.page,Math.max(1,Math.ceil(filteredGames.length/20)));archiveLink();$('#gameResults').innerHTML=filteredGames.length?gameTable(gallery.games,filteredGames.slice((pg-1)*20,pg*20),gallery.openings)+pagebar(filteredGames.length,pg,20,'gpage'):empty('No games found','Change the result or choose another opponent.',button('gclear','Clear filters','primary'))}
function clockStr(ms){if(ms==null)return '—';let a=Math.max(0,Math.round(ms/100));return Math.floor(a/600)+':'+String(Math.floor(a/10)%60).padStart(2,'0')+'.'+a%10}
function pgnTime(ms){let a=Math.max(0,Math.round(ms)),pad=n=>String(n).padStart(2,'0');return Math.floor(a/3600000)+':'+pad(Math.floor(a/60000)%60)+':'+pad(Math.floor(a/1000)%60)+'.'+String(a%1000).padStart(3,'0')}
function evalStr(x){return x==null?'—':typeof x==='string'?x:signed(x/100,2)}
function pgn(g,o,moves,telemetry,k=S.k){
 const d=EDITION[k],res=['0-1','1/2-1/2','1-0'][g[2]],p=o[3]?o[3].split(' ').length:0,white=d.items[g[0]],black=d.items[g[1]];
 const fields={Event:'EARL '+clName(k)+(g[9]?' (retained)':''),Site:'Engine Arena',Date:fmtUTC(g[4]),Round:g[5],White:white.n,Black:black.n,Result:res,TimeControl:k==='blitz'?'180+2':'45+0.5',ECO:o[0],Opening:o[1],BookPlyCount:p,PlyCount:g[7],OpeningPair:g[6],OpeningLeg:g[11],Termination:d.reasons[g[3]],WhiteID:short(white),BlackID:short(black)};
 if(d.ledgerDates?.[g[5]]){fields.OfficialEndUTC=new Date(g[4]*1000).toISOString().replace('.000Z','Z');fields.LedgerUTC=new Date(d.ledgerDates[g[5]]*1000).toISOString().replace('.000Z','Z')}
 if(telemetry)fields.ScorePerspective='White';
 const tags=Object.entries(fields).map(([key,v])=>'['+key+' "'+String(v).replace(/([\\"])/g,'\\$1')+'"]').join('\n');
 const a=moves?moves.split(' '):[];let seq=[];
 for(let i=0;i<a.length;i++){
  if(i%2===0)seq.push(1+i/2+'.');
  seq.push(a[i]);if(i===p-1&&telemetry)seq.push('{End of opening book}');
  const idx=i-p;
  if(telemetry&&idx>=0){
   const [, ,ev,depth,nodes,ms,cl]=telemetry,cp=ev[idx],parts=[];
   if(cp!=null)parts.push('[%eval '+(typeof cp==='string'?cp.replace('M','#'):(cp/100).toFixed(2))+']');
   if(depth[idx]!=null)parts.push('[%depth '+depth[idx]+']');
   if(ms[idx]!=null)parts.push('[%emt '+pgnTime(ms[idx])+']');
   if(cl[idx]!=null)parts.push('[%clk '+pgnTime(cl[idx])+']');
   if(nodes[idx]!=null)parts.push('[%nodes '+nodes[idx]+']');
   if(parts.length)seq.push('{',...parts,'}')
  }
 }
 let line='',body='';for(const word of [...seq,res]){if(line.length+1+word.length>79){body+=line+'\n';line=''}line+=(line?' ':'')+word}
 return tags+'\n\n'+body+line+'\n\n'
}
async function saveFiltered(){
 const {a,b,scope}=S.ga,k=S.k,side=a||b,ids=filteredGames,gl=gallery,btn=$('#saveGames');
 if(!ids.length)return;
 if(!side&&ids.length>250)return bulkDialog()
 btn.disabled=true;try{
 let arr=[];const scores=await packed.select(k,gl.games,ids,()=>btn.isConnected,(n,t)=>{btn.textContent='Loading '+n+' / '+t});
 for(let j=0;j<ids.length;j++){
  if(!btn.isConnected)return;
  if(j%5===0)btn.textContent=`Preparing ${j+1} / ${ids.length}`;
  let id=ids[j],g=gl.games[id],text=scores(id)[0];
  if(text==null)throw Error('Score missing');
  arr.push(pgn(g,gl.openings[g[8]],text,null,k))
 }
 saveFile('EARL-'+k+'-'+(side?short(side):'selection')+'-'+ids.length+'.pgn',arr.join(''),'application/x-chess-pgn')
 }catch(err){console.error(err);toast('Could not export the complete selection.')}finally{btn.disabled=false;btn.innerHTML=ico('FileDown',17)+' Save PGN'}
}
const posIndex=s=>8*(8-Number(s[1]))+s.charCodeAt(0)-97,asSquare=i=>'abcdefgh'[i%8]+(8-Math.floor(i/8));
const initialBoard='rnbqkbnrpppppppp'+' '.repeat(32)+'PPPPPPPPRNBQKBNR';
function decodePositions(uci){
 const out=[{state:initialBoard,turn:'w',ep:'-',rights:'KQkq',half:0,full:1,move:[]}];
 let a=initialBoard.split(''),rights='KQkq',half=0;
 for(const [j,u]of uci.entries()){
  let from=posIndex(u),to=posIndex(u.slice(2)),p=a[from],q=a[to],white=j%2===0,pawn=p.toLowerCase()==='p',king=p.toLowerCase()==='k';
  if(!p||p===' '||q==null)throw Error('Missing replay piece at '+j);
  half=pawn||q!==' '?0:half+1;
  if(pawn&&from%8!==to%8&&q===' ')a[to+(white?8:-8)]=' ';
  if(king&&Math.abs(to-from)===2){
   const src=to>from?from+3:from-4;
   a[(from+to)/2]=a[src];a[src]=' '
  }
  if(king)rights=rights.replace(white?/[KQ]/g:/[kq]/g,'');
  for(let v of [from,to])if([0,7,56,63].includes(v))rights=rights.replace(({0:'q',7:'k',56:'Q',63:'K'})[v],'');
  a[to]=u.length===5?(white?u[4].toUpperCase():u[4].toLowerCase()):p;a[from]=' ';
  out.push({state:a.join(''),move:[from,to],rights:rights||'-',turn:white?'b':'w',half,full:1+Math.floor((j+1)/2),ep:pawn&&Math.abs(to-from)===16?asSquare((to+from)/2):'-'})
 }
 return out
}
function fenFor(b){return b.state.match(/.{8}/g).map(r=>r.replace(/ +/g,s=>s.length)).join('/')+' '+[b.turn,b.rights,b.ep,b.half,b.full].join(' ')}
function boardHTML(pos,flip=false){
 let a='';for(let i=0;i<64;i++){
  let sq=flip?63-i:i,p=pos.state[sq],symbol=p===' '?'':(p===p.toUpperCase()?'w':'b')+p.toUpperCase();
  a+=`<div class="square ${(i+Math.floor(i/8))%2?'dark':''} ${pos.move.includes(sq)?'marked':''}">${i%8===0?' <small>'+asSquare(sq)[1]+'</small>':''}${i>=56?'<small>'+asSquare(sq)[0]+'</small>':''}${symbol?`<img src="assets/pieces/${symbol}.svg" alt="${symbol} on ${asSquare(sq)}" draggable="false">`:''}</div>`
 }
 return a
}
function makeGame(rows,j,raw,ops,k=S.k){
 const g=rows[j],op=ops[g[8]],list=raw[0]?raw[0].split(' '):[],moves=raw[1]?raw[1].split(' '):[],positions=decodePositions(moves),book=op[3]?op[3].split(' ').length:0;
 if(list.length!==g[7]||moves.length!==g[7])throw Error('Incomplete score');
 return {j,g,op,list,positions,book,raw,k,otherGame:g[10]>=0?rows[g[10]][5]:null}
}
function notation(x){
 const pairs=[];for(let i=0;i<x.list.length;i+=2){
  let a=`<span>${i/2+1}.</span>`;
  for(let m=i;m<i+2&&m<x.list.length;m++)a+=`<button class="move ${m<x.book?'book':''}" data-a="ply" data-i="${m+1}" title="${m<x.book?'Opening book':evalStr(x.raw[2][m-x.book])+' · depth '+(x.raw[3][m-x.book]??'—')}">${h(x.list[m])}</button>`;
  pairs.push('<div>'+a+'</div>')
 }
 return pairs.join('')+`<p>${resultOf(x.g)} · ${reasons[x.g[3]]}</p>`
}
function chartEval(x){
 let width=Math.max(1,x.list.length),bars=[];
 for(const [j,t]of x.raw[2].entries()){
  if(t==null)continue;
  let cp=(typeof t==='string'?(t.startsWith('M-')?-800:800):t),height=Math.min(800,Math.abs(cp))*32/800;
  bars.push(`<rect x="${j+x.book}" width="1.05" y="${cp>=0?33-height:33}" height="${height}" fill="${cp>=0?'var(--win)':'var(--loss)'}"><title>${j+x.book+1} · ${evalStr(t)}</title></rect>`)
 }
 return `<svg class="evalChart" viewBox="0 0 ${width} 66" preserveAspectRatio="none" role="img" aria-label="Recorded White perspective evaluations, clipped to eight pawns"><path d="M0 33H${width}" stroke="var(--low)" stroke-width=".6"/>${bars.join('')}<line class="cursor" x1="0" x2="0" y1="0" y2="66" stroke="var(--acc)" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`
}
function playerName(x,side){
 const e=EDITION[x.k].items[x.g[side]];
 return `<div class="line playerName"><span class="pieceDot ${side?'black':''}"></span>${engineBtn(e,'',26)}<span class="clock push" data-clock="${side}">—</span></div>`
}
function gamePanel(x,i){
 return `<article class="panel gamepanel" data-frompool="${x.g[9]?'pool':'event'}" data-clockset="${x.k}" data-gameindex="${i}"><div class="gameTop"><span>${differentClocks()?`<strong class="clocktag ${x.k}">${clName(x.k)} ${tc(x.k)}</strong> · `:''}Game #${x.g[5]} · ${resultOf(x.g)} · ${reasons[x.g[3]]}</span><span class="tag">${x.g[11]?'Return':'First'} leg</span></div>
 ${EDITION[x.k].ledgerDates?.[x.g[5]]?`<div class="replayDates">Replacement game · finished ${date(x.g[4],true)} CT · original ledger credit ${date(EDITION[x.k].ledgerDates[x.g[5]],true)} CT</div>`:''}<div class="boardGrid"><div class="boardCentre">${playerName(x,gameFlip?0:1)}<div class="board" aria-label="Chess position"></div>${playerName(x,gameFlip?1:0)}</div>
 <div class="scorecard"><div class="line"><h3>Moves</h3><span class="tag">${x.book} book plies</span></div><div class="notations">${notation(x)}</div><div class="atPly"></div><div class="evalBlock">${chartEval(x)}<small>Evaluation · White’s perspective · ±8 pawns</small></div>
 <div class="actions">${button('fen','Copy FEN','',`data-i="${i}"`)}${button('pgn','PGN','',`data-i="${i}"`)}${button('annotated','Tagged PGN','',`data-i="${i}" title="Includes available evaluation, clock, elapsed time, depth and nodes"`)}</div></div></div></article>`
}
function endTick(){if(gameTick)clearInterval(gameTick);gameTick=null}
function gameMax(){return Math.max(...gameFrames.map(z=>z.list.length))}
function redrawPos(ply,stop=true){
 if(!gameFrames.length)return;
 if(stop)endTick();
 gameSlide=Math.max(0,Math.min(ply,gameMax()));
 if(gameSlide===gameMax())endTick();
 $('#plyrange').value=gameSlide;$('#prog').textContent=gameSlide+' / '+gameMax()+' plies';
 $('#autoplay').innerHTML=ico(gameTick?'Pause':'Play',18);
 $('#autoplay').setAttribute('aria-label',gameTick?'Pause replay':'Auto play');
 for(const [i,x] of gameFrames.entries()){
  const el=$('[data-gameindex="'+i+'"]'),p=Math.min(gameSlide,x.list.length),b=x.positions[p],q=p-x.book-1;
  el.querySelector('.board').innerHTML=boardHTML(b,gameFlip);
  const [,,ev,dep,nod,tm,cl]=x.raw;
  for(const s of [0,1]){
   const turn=p%2===1?0:1,last=q-(turn!==s?1:0);
   el.querySelector('[data-clock="'+s+'"]').textContent=last>=0?clockStr(cl[last]):clockStr(EDITION[x.k].time.seconds*1000)
  }
  el.querySelectorAll('.move.here').forEach(y=>y.classList.remove('here'));
  const active=el.querySelector('.move[data-i="'+p+'"]'),wrap=el.querySelector('.notations');
  if(active){active.classList.add('here');const r=active.getBoundingClientRect(),t=wrap.getBoundingClientRect();if(r.bottom>t.bottom-5||r.top<t.top+5)wrap.scrollTop+=r.top-t.top-t.height/2}
  else wrap.scrollTop=0;
  const cursor=el.querySelector('.cursor');cursor.setAttribute('x1',p);cursor.setAttribute('x2',p);
  el.querySelector('.atPly').innerHTML=`<div class="line"><strong>${p?Math.ceil(p/2)+(p%2?'. ':'… ')+h(x.list[p-1]):'Start position'}</strong><span>${p===x.list.length?resultOf(x.g):p<=x.book?'Book':b.turn==='w'?'White to play':'Black to play'}</span></div><div class="kpis">${stat('Eval',q<0?'—':evalStr(ev[q]))+stat('Depth',dep[q]??'—')+stat('Time',tm[q]!=null?(tm[q]/1000).toFixed(2)+'s':'—')+stat('Nodes',nod[q]!=null?num(nod[q]):'—')}</div>`
 }
}
function renderBoards(){
 const paired=gameFrames.length===2;
 $('#boards').className='boardSet'+(paired?' twin':'');
 $('#boards').innerHTML=gameFrames.map(gamePanel).join('');redrawPos(gameSlide)
}
function stepPlay(){
 if(gameTick){redrawPos(gameSlide);return}
 if(gameSlide>=gameMax())gameSlide=0;
 gameTick=setInterval(()=>redrawPos(gameSlide+1,false),gameSpeed);redrawPos(gameSlide,false)
}
async function replay(numID,pair,ply,clocks=false){
 const k=S.k;
 $('#content').innerHTML=`<div class="wrap" id="replay">${busy('Loading the game and clocks')}</div>`;const box=$('#replay');
 try{
  let [rows,ops]=await Promise.all([getRows(),getBook()]);let j=rows.findIndex(r=>r[5]===numID&&r[9]<2);
  if(j<0){box.innerHTML=empty('Game unavailable','This snapshot has no scoresheet with that number.',button('archive','Browse games'));return}
  const g=rows[j],mate=g[10],ids=pair&&!clocks&&mate>=0?[j,mate]:[j],loaded=await Promise.all(ids.map(i=>frames(i,k)));
  if(!box.isConnected)return;
  const boards=ids.map((n,i)=>makeGame(rows,n,loaded[i],ops,k));
  if(clocks){
   const index=await clockMeetings(),rec=index.mapped[k].get(numID);
   if(rec){const target=k==='blitz'?'bullet':'blitz',r=target==='bullet'?rec.j:rec.i,loc=index.locations[target];boards.push(makeGame(loc[0],r,await frames(r,target),loc[1],target))}
   else if(box.isConnected)toast('This game does not have a completed match at both clocks.')
  }
  if(!box.isConnected)return;
  gameFrames=boards;gameSlide=ply||0;gameFlip=false;
  const z=gameFrames[0],atTwo=differentClocks(),delta=firstDifference();
  box.innerHTML=`<div class="line wrapline"><a class="breadcrumb" href="${h(atTwo?matchedReturn||'#insights/'+S.k+'/matches':returnTo[S.k]||'#games/'+S.k)}">${ico('ChevronLeft',15)} ${atTwo?'Matched games':'Game archive'}</a><span class="kicker">${atTwo?'Same builds · Same colors · Both clocks':clName(k)+' · '+tc(k)+' · Pair '+g[6]}${g[9]?' · retained':''}</span></div>
  <div class="line wrapline replayhead"><div><h2>${h(z.op[1])}</h2><p class="hint">${z.op[0]} · ${h(z.op[2])}</p></div><div class="actions">${button('share',ico('Link2',16),'sq','title="Copy link to this move" aria-label="Copy link to this move"')}${atTwo?button('bothReturn',ico('Repeat2',16)+' Reverse colors'):''}<span id="crossPlayLink">${atTwo?button('crossplay','Single board','primary'):''}</span>${atTwo?'':mate>=0?button('pair',ico('Repeat2',16)+(ids.length===2?'Single board':'Compare pair'),'primary'):`<span class="tag">${g[11]?'First leg':'Return leg'} not in snapshot</span>`}</div></div>
  <div class="panel playerTools">${[['start','SkipBack','Start'],['back','ChevronLeft','Previous move'],['play','Play','Auto play'],['next','ChevronRight','Next move'],['end','SkipForward','Final position']].map(([a,ic,txt])=>button(a,ico(ic,18),a==='play'?'sq primary':'sq',`${a==='play'?'id="autoplay"':''} aria-label="${txt}" title="${txt}"`)).join('')}<input type="range" min="0" max="${gameMax()}" id="plyrange" aria-label="Position in game"><span id="prog"></span>${button('book','End of book')}${delta>0?button('difference','First difference','','title="Jump to the first different move"'):''}${button('flip',ico('FlipVertical2',17)+' Flip')}${select('speed','Playback speed',gameSpeed,[[1700,'0.5×'],[850,'1×'],[425,'2×'],[200,'4×'],[106,'8×']])}</div>
  <div id="boards"></div><p class="hint replayNote">Clocks show the last recorded time after a move. An engine can flag before its next move is recorded. Use left and right keys to step through moves. ${boards.length===2?'Both boards follow the same ply. A shorter game holds its final position. ':''}Tagged PGN includes available search evaluations from White’s perspective. These are the playing engines’ own scores.</p>`;
  renderBoards();recordBook.attach();
  if(!atTwo&&mate>=0&&ids.length===1){
   const act=$('#crossPlayLink');
   matchedAtClocks(k,numID).then(match=>{if(act.isConnected&&match)act.innerHTML=button('crossplay',ico('Columns3',16)+' Compare clocks')}).catch(()=>{})
  }
 }catch(e){if(box.isConnected)box.innerHTML=errorBox();console.error(e)}
}

;
'use strict';
/* Only match two complete reversed-color pairs, on both clocks, by BOTH
   full build IDs and the exact book move sequence. */
let clockIndexPromise=null,matchedGames=null,matchedReturn='';
function clockMeetings(){
 if(clockIndexPromise)return clockIndexPromise;
 clockIndexPromise=Promise.all([getRows('blitz'),getRows('bullet'),getBook('blitz'),getBook('bullet')]).then(([a,b,A,B])=>{
  const left=EDITION.blitz.items,right=EDITION.bullet.items,byKey=new Map(left.map(e=>[e.id,e.i]));
  const keys=right.map(e=>byKey.get(e.id)),lookup=new Map(),mapped={blitz:new Map(),bullet:new Map()},list=[];
  const n=left.length;
  for(let i=0;i<b.length;i++){
   const g=b[i],w=keys[g[0]],c=keys[g[1]];
   if(g[9]||g[10]<0||w==null||c==null)continue;
   const k=w*n+c;if(!lookup.has(k))lookup.set(k,[]);lookup.get(k).push(i)
  }
  for(let i=0;i<a.length;i++){
   const g=a[i];if(g[9]||g[10]<0)continue;
   const eq=lookup.get(g[0]*n+g[1]);if(!eq)continue;
   const j=eq.find(j=>B[b[j][8]][3]===A[g[8]][3]&&!mapped.bullet.has(b[j][5]));
   if(j==null)continue;
   const f=b[j];
   const rec={g,f,i,j,book:A[g[8]],w:left[g[0]],bl:left[g[1]],fault:g[3]>=5||f[3]>=5||a[g[10]][3]>=5||b[f[10]][3]>=5};
   list.push(rec);mapped.blitz.set(g[5],rec);mapped.bullet.set(f[5],rec)
  }
  for(const r of list)if(mapped.blitz.get(a[r.g[10]][5])?.j!==r.f[10])throw Error('Matched return leg inconsistent');
  return {list,mapped,locations:{blitz:[a,A],bullet:[b,B]}}
 }).catch(e=>{clockIndexPromise=null;throw e});
 return clockIndexPromise
}
function matchedAtClocks(k,numID){return clockMeetings().then(index=>index.mapped[k].get(numID))}
function crossScore(v){return ['0–1','½–½','1–0'][v]}
function matchStudy(){
 $('#content').innerHTML=titleLine('Like-for-like comparisons','Same opening, different clocks','Both builds, their colors and every book move match. Replay the searches side by side.')+mapTabs()+`<div class="wrap" id="study">${busy('Matching build IDs and opening moves at both clocks')}</div>`;
 const box=$('#study');
 clockMeetings().then(idx=>{
  if(!box.isConnected)return;
  const options=new URLSearchParams(location.hash.split('?')[1]||'');
  const result=['all','flip','changed','decided','draw','same','0','1','2','3','4','5','6','7','8'].includes(options.get('out'))?options.get('out'):'all';
  matchedGames={index:idx,page:Math.max(1,parseInt(options.get('page'))||1),result,term:(options.get('q')||'').slice(0,160),clean:options.get('omit')==='1',rows:[],games:[]};
  box.innerHTML=`<div class="studyGrid"><section class="panel pad"><div class="line wrapline"><h2>Matched game sample</h2>
  <label class="check"><input type="checkbox" data-s="matchClean"> Omit sets with faults</label></div><div id="samplePair"></div></section><section class="panel pad"><h2>Result at each clock</h2><p class="hint">Choose a count to see those games below.</p><div id="matchPivot"></div></section></div>
  <section class="panel sectionGap"><div class="tools wrapline"><div class="searchBox">${ico('Search',16)}<input id="matchFind" type="search" aria-label="Find a game at both clocks" placeholder="Build, opening, ECO or game #"></div>
  ${select('sameResult','Outcome across clocks','all',[['all','All results'],['flip','Opposite winners'],['changed','Different result'],['decided','Draw to win'],['draw','Win to draw'],['same','Same result'],...Array.from({length:9},(_,r)=>[String(r),crossScore(Math.floor(r/3))+' → '+crossScore(r%3)])])}
  <span id="matchingTotal" class="minor push"></span>${button('matchDownload',ico('Download',16)+' Game index')}</div><div id="matchingTable"></div></section>
  <section class="panel pad copy sectionGap"><h2>Why use these games?</h2><p>Each matchup contributes the same two engines playing both colors at Blitz and Bullet. This holds the field and the opening moves constant inside this sample. Results can also change with ordinary search variation, time losses and other faults. The comparison describes these games and does not isolate the effect of the clock.</p><p>Removing a set with a fault removes all four games together. The filters below the summary apply to individual color comparisons. Neither list changes.</p></section>`;
  $('#matchFind').value=matchedGames.term;$('[data-s=matchClean]').checked=matchedGames.clean;$('[data-s=sameResult]').value=matchedGames.result;matchSummary()
 }).catch(e=>{console.error(e);if(box.isConnected)box.innerHTML=errorBox()})
}
function matchSummary(){
 const x=matchedGames;const rows=x.games=x.index.list.filter(v=>!x.clean||!v.fault),n=rows.length;
 const matrix=Array(9).fill(0);for(let r of rows)matrix[3*r.g[2]+r.f[2]]++;
 const draws=matrix[3]+matrix[4]+matrix[5],otherDraws=matrix[1]+matrix[4]+matrix[7],same=matrix[0]+matrix[4]+matrix[8],opposites=matrix[2]+matrix[6];
 $('#samplePair').innerHTML=`<div class="kpis">${stat('Opening pairs',num(n/2),'Both colors at both clocks')+stat('Comparisons',num(n),num(n*2)+' games in total')+stat('Same result',pct(same,n),num(same)+' comparisons')+stat('Winners reversed',num(opposites),pct(opposites,n)+' of comparisons')}</div>
 ${[['Blitz',draws],['Bullet',otherDraws]].map(([s,d])=>`<div class="studyRail"><span>${s} draws</span><div><i style="width:${n?d*100/n:0}%"></i></div><strong>${num(d)} · ${pct(d,n)}</strong></div>`).join('')}
 <p class="hint">${x.clean?num((x.index.list.length-n)/2)+' four-game sets with at least one fault omitted.':'Official results include faults. You can omit affected sets to check sensitivity.'}</p>`;
 const order=[2,1,0],names=['Black win','Draw','White win'];
 $('#matchPivot').innerHTML=`<div class="transitions"><small>Blitz ↓<br>Bullet →</small>${order.map(d=>`<span>${names[d]}</span>`).join('')}${order.map(c=>`<span>${names[c]}</span>${order.map(d=>`<button type="button" data-choice="${c*3+d}" title="Blitz ${crossScore(c)} · Bullet ${crossScore(d)}" style="--tone:${d===c?'var(--win)':Math.abs(c-d)===2?'var(--loss)':'var(--draw)'};--intensity:${12+Math.round(45*matrix[c*3+d]/(Math.max(...matrix)||1))}%">${num(matrix[c*3+d])}</button>`).join('')}`).join('')}</div>`;
 matchList()
}
function matchList(){
 const x=matchedGames,term=x.term.toLowerCase().trim().replace(/^#/,''),mode=x.result;
 const data=x.rows=x.games.filter(r=>{
  const a=r.g[2],b=r.f[2];
  if(mode!=='all'&&!(mode==='flip'?Math.abs(a-b)===2:mode==='changed'?a!==b:mode==='decided'?a===1&&b!==1:mode==='draw'?a!==1&&b===1:mode==='same'?a===b:3*a+b===+mode))return false;
  if(x.term.trim().startsWith('#'))return String(r.g[5])===term||String(r.f[5])===term;
  return !term||String(r.g[5])===term||String(r.f[5])===term||(r.w.n+' '+r.bl.n+' '+r.book[0]+' '+r.book[1]).toLowerCase().includes(term)
 });
 const pg=x.page=Math.min(x.page,Math.max(1,Math.ceil(data.length/20)));
 const query=new URLSearchParams();if(x.term)query.set('q',x.term);if(mode!=='all')query.set('out',mode);if(x.clean)query.set('omit','1');if(pg>1)query.set('page',pg);
 matchedReturn='#insights/'+S.k+'/matches'+(query.size?'?'+query:'');
 if(location.hash!==matchedReturn)history.replaceState(null,'',matchedReturn);
 $$('[data-choice]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.choice===mode));
 $('#matchingTotal').textContent=num(data.length)+' comparisons';
 $('#matchingTable').innerHTML=!data.length?empty('No comparisons found','Select another outcome or clear the search.'):`<div class="scroller"><table class="sameTable"><thead><tr><th class="left">White</th><th class="left">Black</th><th class="left">Book position</th><th>Blitz</th><th>Bullet</th><th>At both clocks</th></tr></thead><tbody>
 ${data.slice((pg-1)*20,pg*20).map(r=>`<tr><td class="left">${engineBtn(readID(r.w.id))}</td><td class="left">${engineBtn(readID(r.bl.id))}</td><td class="left"><div class="clip" title="${h(r.book[1])}">${h(r.book[1])}</div><small>${r.book[0]} · ${r.book[3].split(' ').length} plies</small></td>${[r.g,r.f].map((g,i)=>`<td><a href="#game/${i?'bullet':'blitz'}/${g[5]}">${resultOf(g)}</a><small>${Math.ceil(g[7]/2)} moves</small></td>`).join('')}<td><a class="btn" href="#game/blitz/${r.g[5]}?clocks=1&ply=${r.book[3].split(' ').length}">${ico('Columns3',15)} Compare clocks</a></td></tr>`).join('')}
 </tbody></table></div>${pagebar(data.length,pg,20,'matchPage')}`
}
function matchDownload(){
 csvExport('EARL-matched-clocks',[['White','White ID','Black','Black ID','Book moves','Handoff FEN','Blitz game','Blitz return','Blitz result','Blitz ending','Bullet game','Bullet return','Bullet result','Bullet ending','Fault in set'],...matchedGames.rows.map(r=>[r.w.n,r.w.id,r.bl.n,r.bl.id,r.book[2],r.book[4],r.g[5],matchedGames.index.locations.blitz[0][r.g[10]][5],['0-1','1/2-1/2','1-0'][r.g[2]],reasons[r.g[3]],r.f[5],matchedGames.index.locations.bullet[0][r.f[10]][5],['0-1','1/2-1/2','1-0'][r.f[2]],reasons[r.f[3]],r.fault])])
}
function twinURL(){return gameLink(gameFrames[0].g)+'?clocks=1&ply='+gameSlide}
function firstDifference(){
 if(gameFrames.length<2)return -1;
 const [a,b]=gameFrames.map(x=>x.raw[1].split(' '));
 for(let j=0;j<Math.min(a.length,b.length);j++)if(a[j]!==b[j])return j+1;
 return a.length===b.length?-1:Math.min(a.length,b.length)+1
}
function differentClocks(){return gameFrames.length===2&&gameFrames[0].k!==gameFrames[1].k}
document.addEventListener('click',ev=>{
 const pivot=ev.target.closest('[data-choice]');
 if(pivot){matchedGames.result=matchedGames.result===pivot.dataset.choice?'all':pivot.dataset.choice;matchedGames.page=1;$('[data-s=sameResult]').value=matchedGames.result;matchList();return}
 const el=ev.target.closest('[data-a]');if(!el)return;
 const {a,i}=el.dataset;
 if(a==='matchPage'){matchedGames.page=+i;matchList();$('#matchFind').scrollIntoView()}
 if(a==='matchDownload')matchDownload();
 if(a==='crossplay')route(differentClocks()?gameLink(gameFrames[0].g)+'?ply='+gameSlide:twinURL());
 if(a==='difference'&&firstDifference()>0)redrawPos(firstDifference());
 if(a==='bothReturn'&&differentClocks())route('game/'+S.k+'/'+gameFrames[0].otherGame+'?clocks=1&ply='+gameFrames[0].book);
});
document.addEventListener('change',({target:t})=>{if(t.dataset.s==='matchClean'){matchedGames.clean=t.checked;matchedGames.page=1;matchSummary()}if(t.dataset.s==='sameResult'){matchedGames.result=t.value;matchedGames.page=1;matchList()}});
document.addEventListener('input',({target:t})=>{if(t.id==='matchFind'){matchedGames.term=t.value;matchedGames.page=1;matchList()}});

;
'use strict';
let patternState=null;
function moveExample(o,label){
 if(!o)return '';
 return `<a class="playcase" href="#game/${S.k}/${o[0]}?ply=${o[1]}">${ico('Play',15)}<span>${h(label)}</span><b>${Math.ceil(o[1]/2)}${o[1]%2?'.':'…'} ${h(o[2])}</b><small>Game ${o[0]}</small></a>`
}
function patternMetrics(section,r){
 const avg=r.timed?(r.millis/1000/r.timed).toFixed(2)+'s':'—';
 return `<section class="panel pad sectionGap"><div class="line wrapline"><h2>Over the board</h2><a href="#insights/${S.k}/patterns">Explore playing patterns ${ico('ChevronRight',15)}</a></div>
 <p class="hint">Active tournament only · ${num(r.g)} games without fault endings · ${num(r.n)} moves played by this build after book</p>
 <div class="kpis">${stat('Checks',pct(r.checks,r.n),num(r.checks)+' moves, including mates')+stat('Captures',pct(r.captures,r.n),num(r.captures)+' moves')+stat('Underpromotions',num(r.under),num(r.promo)+' total promotions')+stat('Mean move time',avg,num(r.timed)+' measured moves')}</div>
 <div class="caseGroup">${r.longest?moveExample(r.longest.slice(1),'Longest think · '+(r.longest[0]/1000).toFixed(2)+'s'):''}${r.example?moveExample(r.example,'Underpromotion'):''}${r.mate?moveExample([r.mate[1],r.mate[0],'Mate'],'Fastest mate'):''}</div>
 <p class="hint">A checking capture counts in both categories. These figures describe the played positions. Opponents and opening lines affect the averages.</p></section>`
}
function patternsPage(){
 $('#content').innerHTML=titleLine('Move-by-move statistics','Playing patterns','Explore checks, captures, promotions and thinking time. Open an example directly on the move that earned its place.')+mapTabs()+`<div class="wrap" id="patternPage">${busy('Loading move summaries')}</div>`;
 const box=$('#patternPage');getData(S.k+'-style').then(set=>{
  if(!box.isConnected)return;
  const s=set.summary;patternState={...set,all:D().items.filter(e=>e.active).map(e=>({e,r:set.data[e.i]})),q:'',sort:'checks',counts:{},page:1};
  const examples=patternState.all.filter(x=>x.r.example).sort((a,b)=>Number(b.r.example[2].includes('#'))-Number(a.r.example[2].includes('#'))||b.r.under-a.r.under).slice(0,3);
  box.innerHTML=`<section class="panel pad"><div class="line wrapline"><h2>Moves after the opening book</h2><span class="tag">${num(s.g)} games</span></div>
  <div class="kpis">${stat('Moves',num(s.n),'Both colors')+stat('Checks',pct(s.checks,s.n),num(s.mates)+' checkmates')+stat('Captures',pct(s.captures,s.n),num(s.captures)+' captures')+stat('Underpromotions',num(s.under),pct(s.under,s.promo)+' of all promotions')}</div>
  <p class="hint">Each rate divides the recorded count by that build’s own moves after book, excluding games with a fault ending. The game range uses active games. This is descriptive evidence. A high check rate alone cannot establish playing style, accuracy or strength.</p>
  <div class="caseGroup">${examples.map(x=>moveExample(x.r.example,x.e.n)).join('')}</div></section>
  <section class="panel sectionGap"><div class="tools wrapline"><div class="searchBox">${ico('Search',16)}<input type="search" id="patternFind" placeholder="Find an engine" aria-label="Find a playing pattern"></div>${select('patternOrder','Order by','checks',[['checks','Highest check rate'],['captures','Highest capture rate'],['time','Mean move time'],['promo','Most promotions'],['under','Most underpromotions'],['mate','Fastest mate'],['name','Engine name']])}
  ${gameCounts.control('patternFloor')}${button('patternsCSV',ico('FileDown',16)+' Export','push')}</div><div id="patternsTable"></div></section>
  <p class="hint">A capture with check is counted in both columns. Checks include mate. Mean time uses the elapsed time recorded for each move with a measurement. Select an underpromotion or the shortest checkmate to replay it.</p>`;
  patternTable()
 }).catch(e=>{console.error(e);if(box.isConnected)box.innerHTML=errorBox()})
}
function patternRows(){
 const v=patternState;
 const metric=r=>v.sort==='mate'?-(r.mate?.[0]??1e6):v.sort==='time'?r.millis/(r.timed||1):v.sort==='promo'||v.sort==='under'?r[v.sort]:r[v.sort]/r.n;
 const r=gameCounts.ranges('patternFloor');
 return v.all.filter(x=>x.r.n&&gameCounts.qualifies(x.e,S.k,r)&&searchText(x.e).includes(v.q)).sort((a,b)=>(v.sort==='name'?0:metric(b.r)-metric(a.r))||byName(a.e,b.e))
}
function patternTable(){
 const v=patternState,rows=patternRows(),start=(v.page-1)*25;
 $('#patternsTable').innerHTML=!rows.length?empty('No qualifying builds','Lower the game minimum or try a different name.'):`<div class="scroller"><table><thead><tr><th class="left">Build</th><th>Games used</th><th>Moves</th><th>Checks</th><th>Captures</th><th>Time / move</th><th>Promotions</th><th>Underpromotions</th><th>Fastest mate</th></tr></thead>
 <tbody>${rows.slice(start,start+25).map(({e,r})=>`<tr><td class="left">${engineBtn(e)}</td><td>${num(r.g)}</td><td>${num(r.n)}</td><td>${pct(r.checks,r.n)}</td><td>${pct(r.captures,r.n)}</td><td>${r.timed?(r.millis/r.timed/1000).toFixed(2)+'s':'—'}</td><td>${num(r.promo)}</td><td>${r.example?`<a title="Replay an underpromotion" href="#game/${S.k}/${r.example[0]}?ply=${r.example[1]}">${num(r.under)} ${ico('Play',13)}</a>`:'0'}</td><td>${r.mate?`<a href="#game/${S.k}/${r.mate[1]}?ply=${r.mate[0]}">${r.mate[0]} plies</a>`:'—'}</td></tr>`).join('')}</tbody></table></div>${pagebar(rows.length,v.page,25,'patternsPage')}`
}
document.addEventListener('input',({target:t})=>{if(t.id==='patternFind'){patternState.q=t.value.trim().toLowerCase();patternState.page=1;patternTable()}});
document.addEventListener('change',({target:t})=>{if(t.dataset.s==='patternOrder'){patternState.sort=t.value;patternState.page=1;patternTable()}});
document.addEventListener('click',ev=>{
 const b=ev.target.closest('[data-a]');if(!b)return;
 if(b.dataset.a==='patternsPage'){patternState.page=+b.dataset.i;patternTable();$('#patternFind').scrollIntoView()}
 if(b.dataset.a==='patternsCSV')csvExport('EARL-'+S.k+'-playing-patterns',[['Engine','Configuration','Games used','Post-book moves','Checks','Captures','Castles','Promotions','Underpromotions','Mates','Time in milliseconds','Measured moves','Longest think ms','Game','Ply','Snapshot'],...patternRows().map(({e,r})=>[e.n,e.id,r.g,r.n,r.checks,r.captures,r.castle,r.promo,r.under,r.mates,r.millis,r.timed,r.longest?.[0],r.longest?.[1],r.longest?.[2],D().stamp])])
})

;
'use strict';
let audits=null,library=null,depthStats=null;
function trendsPage(view){
 const head={
  nearby:['Opponent coverage','Find builds that have met many rivals overall but few opponents close to their own rating.'],
  reliability:['Reliability audit','Check every recorded attempt and see which result entered the standings.'],
  updates:['Edition history','Track new builds, changes in sample size and movement since a dated EARL snapshot.']
 }[view];
 $('#content').innerHTML=titleLine('Testing evidence',head[0],head[1])+mapTabs()+`<div class="wrap" id="auditBody">${busy('Checking the edition')}</div>`;
 const holder=$('#auditBody');
 if(view==='nearby'){
  Promise.all([getRows(),getBook()]).then(([g,o])=>{if(holder.isConnected)buildCoverage(g,o)}).catch(e=>{console.error(e);if(holder.isConnected)holder.innerHTML=errorBox()});return
 }
 getData(S.k+'-activity').then(meta=>{
  if(!holder.isConnected)return;
  if(view==='updates'){library={snap:meta.prior,source:'pool',page:1,term:'',order:'games',select:0};showEdition()}else{audits=meta;reliability()}
 }).catch(e=>{console.error(e);if(holder.isConnected)holder.innerHTML=errorBox()})
}
function coverageRows(edition,games,ops){
 const data=edition.items.map(e=>({e,all:0,near:0,next:0,field:new Set(),families:new Set(),book:new Set(),estimated:0,wait:0}));
 for(let j=0;j<games.length;j++){
  const g=games[j];if(g[9]||g[10]>=0&&g[10]<j)continue;
  for(const s of [0,1]){
   const a=data[g[s]],b=data[g[1-s]];
   if(g[10]<0){a.wait++;continue}
   a.all++;a.field.add(b.e.id);a.families.add(fam(b.e));a.book.add(ops[g[8]][4].split(' ').slice(0,4).join(' '));
   const x=eventStats(a.e).elo,y=eventStats(b.e).elo;
   if(x==null||y==null)continue;
   const gap=Math.abs(x-y);a.estimated++;if(gap<=200)a.near++;if(gap<=400)a.next++
  }
 }
 // The event retains both sides of completed pairs even after a withdrawal.
 // Validate the full event first. Only the displayed rows use today's roster.
 if(data.reduce((n,m)=>n+m.all,0)!==2*edition.complete)throw Error('Complete pairs inconsistent');
 return data.filter(r=>r.e.active)
}
function buildCoverage(games,ops){
 const act=coverageRows(D(),games,ops);
 const finite=act.filter(a=>eventStats(a.e).elo!=null),n=finite.length;
 const median=key=>{const s=finite.map(a=>a[key]).sort((a,b)=>a-b);return(s[Math.floor((n-1)/2)]+s[Math.floor(n/2)])/2};
 depthStats={all:act,term:'',page:1,sort:'near'};
 $('#auditBody').innerHTML=`<section class="panel pad"><div class="line wrapline"><h2>Who needs closer competition?</h2><span class="tag">Active-event ratings</span></div>
 <div class="kpis">${stat('Median within 200 Elo',num(median('near')),'Complete pairs per build')+stat('Median within 400 Elo',num(median('next')),'Includes the inner band')+stat('No rival within 200',num(finite.filter(a=>!a.near).length),'Of '+n+' finite ratings')+stat('No finite rating',act.length-n,'All results kept')}</div>
 <p class="hint">The table lists active builds. Completed pairs against opponents that later withdrew still count. Each opponent is an exact build. Identical opening positions count once per build, even against different opponents.</p>
 <div class="actions"><a class="btn" href="#lab/${S.k}?band=200">Rate within ±200</a><a class="btn" href="#lab/${S.k}?band=400">Rate within ±400</a><a href="#insights/${S.k}/coverage" class="btn">Matchup map</a></div></section>
 <section class="panel sectionGap"><div class="tools wrapline"><div class="searchBox">${ico('Search',17)}<input id="depthSearch" aria-label="Search coverage" type="search" placeholder="Find a build"></div>${select('depthSort','Coverage order','near',[['near','Fewest within 200'],['next','Fewest within 400'],['all','Fewest completed pairs'],['err','Widest 95% intervals'],['gaps','Most games outside 400'],['elo','Highest ratings'],['books','Fewest book positions'],['name','Name']])}${button('depthCSV',ico('Download',16)+' Export','push')}</div><div id="depthTable"></div></section>
 <section class="panel pad sectionGap copy"><h2>What the counts mean</h2><p>A complete color pair represents two official games. Both builds need active-event Elo estimates for a pair to enter a rating band. A dash means the band cannot be measured. “Families” counts distinct family names among completed opponents. A shared opening is counted once per configuration in “Positions”.</p><p>Changing the opponent band in Rating Lab refits the selected games at full precision. It uses the original estimates to select pairs, so this is an exploratory sensitivity check. It does not change the official list.</p></section>`;
 coverageStatsTable()
}
function coverageData(){
 const key=depthStats.sort;
 return depthStats.all.filter(x=>searchText(x.e).includes(depthStats.term)).sort((x,y)=>{
  const a=eventStats(x.e),b=eventStats(y.e);
  const compare=({all:x.all-y.all,near:(a.elo!=null?x.near:Infinity)-(b.elo!=null?y.near:Infinity),next:(a.elo!=null?x.next:Infinity)-(b.elo!=null?y.next:Infinity),gaps:(y.estimated-y.next)-(x.estimated-x.next),err:(b.err??-1)-(a.err??-1),elo:(b.elo??-Infinity)-(a.elo??-Infinity),books:x.book.size-y.book.size,name:byName(x.e,y.e)})[key];
  return compare||x.all-y.all||byName(x.e,y.e)
 })
}
function coverageStatsTable(){
 const rows=coverageData(),i=(depthStats.page-1)*25;
 $('#depthTable').innerHTML=!rows.length?empty('No matching builds'):`<div class="scroller"><table class="auditList"><thead><tr><th class="left">Engine</th><th>Elo</th><th>95% CI</th><th>Pairs</th><th>Opponents</th><th>Families</th><th>Within 200</th><th>Within 400</th><th>Positions</th><th>Unpaired</th></tr></thead><tbody>${rows.slice(i,i+25).map(a=>{
  const e=eventStats(a.e);
  return `<tr><td class="left">${engineBtn(a.e)}</td><td class="elo">${E(e.elo)}</td><td>${e.err?'±'+E(e.err):a.e.i===D().anchor?'Fixed':'—'}</td><td>${a.all}</td><td>${a.field.size}</td><td>${a.families.size}</td><td>${e.elo==null?'—':a.near}</td><td>${e.elo==null?'—':a.next}</td><td>${a.book.size}</td><td>${a.wait}</td></tr>`
 }).join('')}</tbody></table></div>${pagebar(rows.length,depthStats.page,25,'depthPage')}`
}
function exportCoverageStats(){
 csvExport('EARL-coverage-'+S.k,[['Configuration','Build','Active Elo','95% half width','Pairs','Opponent builds','Families','Opponents with comparable ratings','Within 200','Within 400','Unique opening FENs','Unpaired legs','Snapshot'],...coverageData().map(a=>{const x=eventStats(a.e);return[a.e.id,a.e.n,x.elo,x.err,a.all,a.field.size,a.families.size,a.estimated,x.elo==null?null:a.near,x.elo==null?null:a.next,a.book.size,a.wait,D().stamp]})])
}
function auditCounts(r){
 return `<div class="kpis">${stat('Total attempts',num(r.total),num(r.disp.open||0)+' still open')+stat('Official results',num(r.disp.official),num(r.mode.replacement||0)+' replacement scores included')+stat('Interrupted runs',num(r.disp.interrupted||0),'Excluded as attempts')+stat('Other superseded runs',num(r.disp.superseded||0),'Superseded by an official result')}</div>${r.disp.other?`<p>${r.disp.other} additional attempts had no official result at capture.</p>`:''}`
}
function reliability(){
 const d=D(),[act,retired]=audits.attempts;
 const list=D().items.filter(e=>e.active).map(e=>({e,r:audits.byBuild[e.i],a:eventStats(e)}));
 audits.list=list;audits.sort='faults';audits.page=1;audits.term='';
 const faults=list.reduce((a,v)=>a+v.a.fail,0);
 $('#auditBody').innerHTML=`<section class="panel pad"><div class="line wrapline"><h2>Active schedule</h2><span class="tag">${date(d.stamp,true)} · ${d.stamp.slice(11,16)} CT</span></div>${auditCounts(act)}
 <p class="hint">${num(faults)} official engine fault losses in ${num(d.official)} games (${(100*faults/d.official).toFixed(3)}%). The ratings keep these official results. Earlier attempts are counted here separately. An interruption alone does not identify whether an engine, the operator, the GUI or the computer caused it.</p>
 <div class="actions"><a href="#games/${S.k}?end=faults" class="btn">View official faults</a><a href="#lab/${S.k}?clean=1" class="btn">Fit without fault pairs</a></div></section>
 <section class="panel sectionGap"><div class="tools wrapline"><div class="searchBox">${ico('Search',17)}<input id="reliabilityQuery" type="search" placeholder="Find a build" aria-label="Find in reliability"></div>${select('auditSort','Reliability order','faults',[['faults','Most official faults'],['rate','Highest fault rate'],['interrupted','Most interruptions'],['superseded','Most superseded runs'],['games','Most games'],['name','Engine name']])}${button('reliabilityCSV',ico('Download',16)+' Export','push')}</div><div id="auditTable"></div></section>
 <div class="split equal"><section class="panel pad copy"><h2>Reading the record</h2><p>A fault includes a timeout, crash, hang, illegal move, startup or readiness timeout, or protocol failure. The official game result determines the loser. The rate divides those losses by official games played.</p><p>Attempts include games still in progress. Interruption and superseded counts show the builds involved and do not assign blame. Each attempt has two participants. “Replaced” counts games that carry a replacement result in the database.</p></section>
 <section class="panel pad"><h2>Retained history</h2>${retired.total?auditCounts(retired):'<p class="hint">No retired entries with separate recorded attempts.</p>'}<p class="hint">${d.missing?num(d.missing)+' earlier results have rating records only. Those games are separate from this attempt audit.':'All results at this clock belong to the current event.'}</p></section></div>
 ${audits.changes.length?`<section class="panel pad sectionGap"><h2>Results that superseded an earlier finish</h2><p class="hint">The earlier termination is recorded below. Its cause is not inferred. Follow a game number to see the official score.</p>
 <div class="scroller shorttable"><table><thead><tr><th>Game</th><th class="left">White</th><th class="left">Black</th><th>Earlier termination</th><th>Final run type</th></tr></thead><tbody>${audits.changes.map(([n,a,b,reason,mode])=>`<tr><td><a href="#game/${S.k}/${n}">#${n}</a></td><td class="left">${engineBtn(engine(a))}</td><td class="left">${engineBtn(engine(b))}</td><td>${h(reasons[D().reasons.indexOf(reason)]||reason)}</td><td>${h(mode)}</td></tr>`).join('')}</tbody></table></div></section>`:''}`;
 reliabilityRows()
}
function selectedAudit(){
 return audits.list.filter(x=>searchText(x.e).includes(audits.term)).sort((x,y)=>({faults:y.a.fail-x.a.fail,rate:(y.a.fail/(y.a.g||1))-(x.a.fail/(x.a.g||1)),interrupted:(y.r.interrupted||0)-(x.r.interrupted||0),superseded:(y.r.superseded||0)-(x.r.superseded||0),games:y.a.g-x.a.g,name:byName(x.e,y.e)})[audits.sort]||byName(x.e,y.e))
}
const attemptsFor=r=>r.official+(r.interrupted||0)+(r.superseded||0)+(r.open||0)+(r.other||0);
function reliabilityRows(){
 const rows=selectedAudit(),i=(audits.page-1)*25;
 $('#auditTable').innerHTML=!rows.length?empty('No matches'):`<div class="scroller"><table class="auditList"><thead><tr><th class="left">Engine</th><th>Attempts</th><th>Games</th><th>Time losses</th><th>Other faults</th><th>Fault rate</th><th>Interrupted</th><th>Superseded</th><th>Replaced</th><th>Open</th></tr></thead><tbody>${rows.slice(i,i+25).map(({e,r,a})=>`<tr><td class="left">${engineBtn(e)}</td><td>${num(attemptsFor(r))}</td><td>${num(r.official)}</td><td>${a.tf}</td><td>${a.fail-a.tf}</td><td>${a.fail?`<a href="#games/${S.k}?engine=${short(e)}&end=faults&out=3">${(100*a.fail/a.g).toFixed(2)}%</a>`:a.g?'0%':'—'}</td><td>${r.interrupted||0}</td><td>${r.superseded||0}</td><td>${r.replaced||0}</td><td>${r.open||0}</td></tr>`).join('')}</tbody></table></div>${pagebar(rows.length,audits.page,25,'auditPage')}`
}
function exportAudit(){csvExport('EARL-attempts-'+S.k,[['Build','Configuration','Attempts','Official games','Official fault losses','Time losses','Interrupted','Superseded','Replacement results','Open','Other','Snapshot'],...selectedAudit().map(({e,r,a})=>[e.n,e.id,attemptsFor(r),r.official,a.fail,a.tf,r.interrupted||0,r.superseded||0,r.replaced||0,r.open||0,r.other||0,D().stamp])])}

function showEdition(){
 const d=D(),older=library.snap,s=[d,...older],k=S.k;
 const leading=`<section class="panel pad"><div class="line wrapline"><h2>Snapshots in this preview</h2><span class="tag">Central time</span></div>
 <div class="scroller"><table><thead><tr><th class="left">Edition</th><th>Active builds</th><th>Active games</th><th>Rating pool</th><th>Retained results</th><th>Data</th></tr></thead>
 <tbody>${s.map((o,i)=>`<tr><td class="left">${forwardDate(o.stamp)} ${i===0?'<span class="tag">Current</span>':''}</td><td>${o.active}</td><td>${num(o.official)}</td><td>${num(o.pool)}</td><td>${num(o.pool-o.official)}</td><td>${i?button('oldCSV',ico('Download',15)+' Ratings','',`data-i="${i-1}"`):`<a href="#downloads/${k}">All files</a>`}</td></tr>`).join('')}</tbody></table></div>
 <p class="hint">Each row is a frozen internal edition. Earlier ratings can be downloaded as CSV. Rating changes compare identical configurations only. A newer executable gets a new record.</p></section>`;
 if(!older.length){$('#auditBody').innerHTML=leading+'<section class="panel pad sectionGap"><h2>First edition</h2><p class="hint">The next captured edition will add a change table here. For earlier estimates, open a build’s rating history to see cumulative refits.</p></section>';return}
 $('#auditBody').innerHTML=leading+`<section class="panel pad sectionGap"><div class="line wrapline"><h2>Since the previous snapshot</h2><div class="actions">${select('snapChoice','Previous edition',library.select,older.map((o,i)=>[i,forwardDate(o.stamp)]))}${k==='blitz'?select('snapScope','Evidence source',library.source,[['pool','Rating Center'],['event','Active only']]):''}</div></div><div id="changesCounts"></div><p class="hint">A rating can move even when the build has played no new game, because its opponents’ estimates change. Ranks are among all active builds with a finite estimate in each edition before applying any display filters.</p></section>
 <section class="panel sectionGap" data-frompool="${library.source}"><div class="tools wrapline"><div class="searchBox">${ico('Search',17)}<input id="changeFind" placeholder="Name or version" aria-label="Find a rating change" type="search" value="${h(library.term)}"></div>${select('snapOrder','Changes to view',library.order,[['games','Most new games'],['swing','Biggest movement'],['new','Added builds'],['rated','First finite rating'],['inactive','No longer active'],['name','Build name']])}${button('deltaCSV',ico('FileDown',15)+' Export changes','push')}</div><div id="changeTable"></div></section>`;
 calcDelta()
}
function priorMap(items,source){
 const m=new Map(),vals=items.filter(e=>e.active).slice().sort((a,b)=>((b[source]||b.pool).elo??-Infinity)-((a[source]||a.pool).elo??-Infinity)||byName(a,b));
 let rank=0,last;
 for(const [i,e]of vals.entries()){
  const q=e[source]||e.pool;if(q.elo!==last)rank=i+1;
  last=q.elo;m.set(e.id,{e,q,rank:last==null?null:rank})
 }
 return m
}
function calcDelta(){
 const old=library.snap[library.select],d=D(),was=priorMap(old.items,library.source),now=priorMap(d.items,library.source);
 const rows=[...new Set([...was.keys(),...now.keys()])].map(id=>{
  const a=was.get(id),b=now.get(id);
  return {id,a,b,e:b?.e||a.e,delta:a?.q.elo!=null&&b?.q.elo!=null?b.q.elo-a.q.elo:null,dg:b?b.q.g-(a?.q.g||0):null,dr:a?.rank&&b?.rank?a.rank-b.rank:null}
 });
 library.rows=rows;library.page=1;
 const delta=d.official-old.official;
 $('#changesCounts').innerHTML=`<div class="kpis">${stat('Net active games',(delta>0?'+':'')+num(delta),clName(S.k))+stat('Builds with more games',num(rows.filter(v=>v.dg>0).length),'Including new builds')+stat('New builds',num(rows.filter(v=>!v.a).length),'Active in this edition')+stat('First finite rating',num(rows.filter(v=>v.a?.q.elo==null&&v.b?.q.elo!=null).length),'Since '+forwardDate(old.stamp))}</div>`;changesTable()
}
function changeSelection(){
 return library.rows.filter(v=>(!library.term||searchText(v.e).includes(library.term))&&(library.order==='new'?!v.a:library.order==='inactive'?!v.b:library.order==='rated'?v.a?.q.elo==null&&v.b?.q.elo!=null:true))
 .sort((a,b)=>(library.order==='games'?(b.dg??-Infinity)-(a.dg??-Infinity):library.order==='swing'?(b.delta==null?-1:Math.abs(b.delta))-(a.delta==null?-1:Math.abs(a.delta)):0)||byName(a.e,b.e))
}
function changesTable(){
 const rows=changeSelection(),start=(library.page-1)*25;
 $('#changeTable').innerHTML=!rows.length?empty('No matching changes','Choose a different view, build or edition.'):`<div class="scroller"><table><thead><tr><th class="left">Build</th><th>Games added</th><th>Earlier Elo</th><th>Current Elo</th><th>Change</th><th>Earlier rank</th><th>Current rank</th><th>Places gained</th></tr></thead>
 <tbody>${rows.slice(start,start+25).map(v=>`<tr><td class="left">${readID(v.id)?engineBtn(readID(v.id)):h(v.e.n)} ${!v.a?'<span class="tag">New</span>':!v.b?'<span class="tag">Inactive</span>':''}</td><td>${v.dg>0?'+':''}${num(v.dg)}</td><td>${E(v.a?.q.elo)}</td><td class="elo">${E(v.b?.q.elo)}</td><td class="${v.delta>.05?'pos':v.delta<-.05?'neg':''}">${v.delta!=null&&Math.abs(v.delta)<.05?'0.0':signed(v.delta)}</td><td>${num(v.a?.rank)}</td><td>${num(v.b?.rank)}</td><td>${v.dr===0?'0':signed(v.dr,0)}</td></tr>`).join('')}</tbody></table></div>${pagebar(rows.length,library.page,25,'changesPage')}`
}
function priorCSV(i){
 const o=library.snap[i];
 csvExport('EARL-'+S.k+'-'+o.stamp.slice(0,16).replace(':','-'),[['Build','Configuration','Family','Active','Pool Elo','95% half width','Games','W','D','L','Active event Elo','Active games','Snapshot'],...o.items.map(e=>[e.n,e.id,e.f,e.active,e.pool.elo,e.pool.err,e.pool.g,e.pool.w,e.pool.d,e.pool.l,e.event.elo,e.event.g,o.stamp])])
}
function deltaCSV(){csvExport('EARL-changes-'+S.k,[['Engine','Configuration','Earlier games','Current games','Earlier Elo','Current Elo','Change','Earlier rank','Current rank','Places gained','Source','Earlier snapshot','Current snapshot'],...changeSelection().map(v=>[v.e.n,v.id,v.a?.q.g,v.b?.q.g,v.a?.q.elo,v.b?.q.elo,v.delta,v.a?.rank,v.b?.rank,v.dr,library.source,library.snap[library.select].stamp,D().stamp])])}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-a]');if(!b)return;
 const {a,i}=b.dataset;
 if(a==='oldCSV')priorCSV(+i);
 if(a==='deltaCSV')deltaCSV();
 if(a==='depthCSV')exportCoverageStats();
 if(a==='reliabilityCSV')exportAudit();
 if(a==='changesPage'){library.page=+i;changesTable();$('#changeFind').scrollIntoView()}
 if(a==='depthPage'){depthStats.page=+i;coverageStatsTable();$('#depthSearch').scrollIntoView()}
 if(a==='auditPage'){audits.page=+i;reliabilityRows();$('#reliabilityQuery').scrollIntoView()}
});
document.addEventListener('change',({target:t})=>{
 switch(t.dataset.s){
  case 'mapChoose':route('insights/'+S.k+'/'+t.value);break;
  case 'snapChoice':library.select=+t.value;calcDelta();break;
  case 'snapScope':library.source=t.value;$('#changeTable').closest('section').dataset.frompool=t.value;calcDelta();break;
  case 'snapOrder':library.order=t.value;library.page=1;changesTable();break;
  case 'depthSort':depthStats.sort=t.value;depthStats.page=1;coverageStatsTable();break;
  case 'auditSort':audits.sort=t.value;audits.page=1;reliabilityRows();break
 }
});
document.addEventListener('input',({target:t})=>{
 if(t.id==='changeFind'){library.term=t.value.trim().toLowerCase();library.page=1;changesTable()}
 if(t.id==='depthSearch'){depthStats.term=t.value.trim().toLowerCase();depthStats.page=1;coverageStatsTable()}
 if(t.id==='reliabilityQuery'){audits.term=t.value.trim().toLowerCase();audits.page=1;reliabilityRows()}
});

;
'use strict';
let mapTab='field',coverage=null,cross=null;
function mapTabs(){
 const mapChoices=[['field','Overview'],['coverage','Matchup map'],['clocks','Across clocks'],['matches','Matched games'],['patterns','Playing patterns'],['nearby','Opponent coverage'],['reliability','Reliability'],['updates','Edition history']];
 return `<div class="wrap mapNav">${pills('mapTab',mapChoices,mapTab)}${select('mapChoose','Explore insights',mapTab,mapChoices,'Layers3')}</div>`
}

function sharedRanks(counts){
 const r=gameCounts.resolve(counts,'best',counts.history?'pool':'event');
 const right=new Map(EDITION.bullet.items.map(e=>[e.id,e]));let all=[];
 for(const e of EDITION.blitz.items){
  const b=right.get(e.id);
  if(!e.active||!b?.active)continue;
  const x=eventStats(e),y=eventStats(b);
  if(x.elo==null||y.elo==null)continue;
  if(!gameCounts.qualifies(e,'blitz',r,true))continue;
  all.push({e,b,x,y})
 }
 for(const k of ['x','y']){
  all.sort((a,b)=>b[k].elo-a[k].elo);
  for(let i=0;i<all.length;){
   let j=i+1;while(j<all.length&&all[j][k].elo===all[i][k].elo)j++;
   for(let q=i;q<j;q++)all[q][k+'r']=(i+1+j)/2;
   i=j
  }
 }
 const m=(all.length+1)/2;let xy=0,xx=0,yy=0;
 for(const x of all){
  x.diff=x.xr-x.yr;xy+=(x.xr-m)*(x.yr-m);xx+=(x.xr-m)**2;yy+=(x.yr-m)**2
 }
 const tau=xy/Math.sqrt(xx*yy);
 return {all,tau}
}
function crossPage(){
 cross={shape:'rank',counts:gameCounts.fromParams(new URLSearchParams(location.hash.split('?')[1]),true),sort:S.k,page:1,focus:'',rows:[]};
 $('#content').innerHTML=titleLine('Same configuration · two time controls','Across clocks','Compare the relative order of identical builds. Each time control keeps its own independent rating pool.')+mapTabs()+`<div class="wrap"><section class="panel pad"><div class="line wrapline"><h2>Matched build rankings</h2>${gameCounts.control('crossSet')}</div><div id="crossSummary"></div></section>
 <div class="gridMap across sectionGap"><section class="panel pad"><div class="line wrapline"><h2>Rank map</h2>${pills('mapShape',[['rank','Ranks'],['diff','Shift']],'rank')}</div><p id="mapNote" class="hint"></p>
 <div id="scatter"></div><div class="legend"><span><i style="--mark:var(--win)"></i>Higher in Bullet</span><span><i style="--mark:var(--draw)"></i>Within five places</span><span><i style="--mark:var(--loss)"></i>Higher in Blitz</span></div></section>
 <section class="panel pad coverSide"><div class="kicker">Selected build</div><div id="crossCard"></div></section></div>
 <section class="panel sectionGap"><div class="head wrapline"><input type="search" id="crossSearch" placeholder="Find an engine" aria-label="Find a matched build"><div class="actions">${select('crossSort','Sort by clock',S.k,[['blitz','Blitz rank'],['bullet','Bullet rank'],['diff','Largest shift'],['gain','Higher in Bullet'],['drop','Higher in Blitz']])}${button('crossCSV',ico('Download',15)+' Export')}</div></div><div id="crossTable"></div></section>
 <p class="hint">Active-event ratings only. Both lists are ranked again on the same set of configurations. Equal unrounded ratings receive their mean rank. The correlation describes the field as a whole. Differences near the top can still be unresolved. Excluding a build here does not refit the Elo scale.</p></div>`;
 refreshCross()
}
function refreshCross(){
 const {all,tau}=sharedRanks(cross.counts);cross.rows=all;
 const small=all.length<2;
 $('#crossSummary').innerHTML='';
 if(small){
  $('#crossCard').innerHTML='';$('#mapNote').textContent='';
  $('#scatter').innerHTML=empty('At least two rated builds needed','Try increasing the maximum or lowering either minimum.');
 }
 if(!all.length){cross.focus='';cross.page=1;crossTable();return}
 const intersection=all.filter(x=>x.xr<=25&&x.yr<=25).length,dev=all.map(a=>Math.abs(a.diff)).sort((a,b)=>a-b),median=(dev[Math.floor((all.length-1)/2)]+dev[Math.floor(all.length/2)])/2;
 $('#crossSummary').innerHTML=`<div class="kpis">${stat('Matched builds',all.length,'Same configuration ID')+stat('Rank correlation',Number.isFinite(tau)?tau.toFixed(3):'—','Spearman’s ρ')+stat('Top 25 in both',intersection+' / '+Math.min(25,all.length),'Same builds in each group')+stat('Median shift',num(median),'Absolute rank positions')}</div>`;
 cross.focus=cross.rows.find(x=>short(x.e)===cross.focus)?cross.focus:short(cross.rows.find(x=>x.e.n==='Stockfish 19')?.e||cross.rows[0].e);
 cross.page=1;drawMap();if(small)mapPoint(cross.focus,true);crossTable()
}
function drawMap(){
 if(cross.rows.length<2)return;
 const rows=cross.rows,n=rows.length,W=780,H=398,L=67,R=31,T=13,B=48,A=W-L-R,Z=H-B-T,rank=cross.shape==='rank';
 const span=rank?n:Math.ceil(Math.max(...rows.map(x=>Math.abs(x.diff)))/10)*10||1;
 const X=x=>L+(x-1)*A/(n-1),Y=y=>T+Z*(rank?(y-1)/(span-1):(span-y)/(2*span));
 const ticks=Array.from({length:6},(_,i)=>Math.round(1+i*(n-1)/5));
 const tY=rank?ticks:[span,span/2,0,-span/2,-span];
 const grid=ticks.map(v=>`<path class="gridline" d="M${X(v)} ${T}v${Z}"/><text x="${X(v)}" y="${H-24}" text-anchor="middle">${v}</text>`).join('')+tY.map(v=>`<path class="gridline" d="M${L} ${Y(v)}h${A}"/><text x="${L-10}" y="${Y(v)+5}" text-anchor="end">${rank?v:signed(v,0)}</text>`).join('');
 const detail=rows.map((p,i)=>{
  const c=Math.abs(p.diff)<=5?'draw':p.diff>0?'win':'loss';
  return `<circle cx="${X(p.xr)}" cy="${Y(rank?p.yr:p.diff)}" r="4.4" fill="var(--${c})" opacity=".79" data-dot="${short(p.e)}"><title>${h(p.e.n)} · Blitz #${p.xr} · Bullet #${p.yr}</title></circle>`
 }).join('');
 $('#mapNote').textContent=rank?'Best ranks start at the upper left. The dashed line marks equal rank. Select a point for details.':'Above the dashed line, a build ranks higher at Bullet. The horizontal scale is its Blitz rank.';
 $('#scatter').innerHTML=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Rank comparison. Choose any build using the table or selector.">${grid}<path class="same" d="M${L} ${Y(rank?1:0)}L${L+A} ${Y(rank?span:0)}"/>${detail}<circle id="mapFocus" r="9" stroke="var(--acc)" stroke-width="3" fill="none" pointer-events="none"/><text x="${L+.5*A}" y="${H-2}" text-anchor="middle">Blitz rank</text><text x="0" y="14" transform="translate(0 ${T+.5*Z}) rotate(-90)" text-anchor="middle">${rank?'Bullet rank':'Positions gained'}</text></svg>`;
 mapPoint(cross.focus,true)
}
function mapPoint(key,rebuild=false){
 const row=cross.rows.find(a=>short(a.e)===key);if(!row)return;
 cross.focus=key;
 const focus=$('#mapFocus'),c=$('[data-dot="'+key+'"]');
 if(c&&focus)for(const k of ['cx','cy'])focus.setAttribute(k,c.getAttribute(k));
 const {x,y,e,b,yr,xr,diff}=row;
 const table=[['blitz',e,x,xr],['bullet',b,y,yr]];
 $('#crossCard').innerHTML=`${select('focusDot','Choose a build',key,cross.rows.slice().sort((p,r)=>byName(p.e,r.e)).map(r=>[short(r.e),r.e.n]))}
 <div class="spotlight">${emblem(e,49)}<h2>${h(e.n)}</h2></div>
 <div class="shiftNote">${diff===0?'Same rank in both fields':`<strong>${Math.abs(diff)}</strong> place${Math.abs(diff)===1?'':'s'} higher in ${diff>0?'Bullet':'Blitz'}`}</div>
 ${table.map(([k,a,value,r])=>`<a class="coverLeg" href="#${linkToEngine(a,k)}?scope=event"><span><b>${clName(k)} · #${r}</b><small>${num(value.g)} games · ${labelScore(score(value))} score</small></span><strong>${E(value.elo)} ${value.err?'±'+E(value.err):''}</strong>${ico('ChevronRight',16)}</a>`).join('')}
 <p class="hint">The ± values refer to Elo. Ranks can move by many places when nearby ratings have overlapping intervals. The opponent mix also differs between clocks.</p>`
}
function crossVisible(){
 const q=$('#crossSearch').value.toLowerCase().trim(),order=cross.sort;
 return cross.rows.filter(p=>!q||searchText(p.e).includes(q)).sort((a,b)=>({blitz:a.xr-b.xr,bullet:a.yr-b.yr,diff:Math.abs(b.diff)-Math.abs(a.diff),gain:b.diff-a.diff,drop:a.diff-b.diff})[order]||byName(a.e,b.e))
}
function crossTable(){
 const rows=crossVisible(),start=(cross.page-1)*20;
 $('#crossTable').innerHTML=rows.length?`<div class="scroller"><table><thead><tr><th class="left">Build</th><th>Blitz rank</th><th>Bullet rank</th><th>Shift to Bullet</th><th>Blitz Elo</th><th>Bullet Elo</th><th>Inspect</th></tr></thead><tbody>${rows.slice(start,start+20).map(o=>`<tr><td class="left">${engineBtn(S.k==='blitz'?o.e:o.b)}</td><td>${o.xr}</td><td>${o.yr}</td><td class="${o.diff>0?'pos':o.diff<0?'neg':''}">${o.diff?signed(o.diff,o.diff%1?1:0):'—'}</td>${[o.x,o.y].map(e=>`<td>${E(e.elo)} ${e.err?'±'+E(e.err):''}</td>`).join('')}<td>${button('crossPoint',ico('Focus',17),'sq',`data-k="${short(o.e)}" aria-label="Locate ${h(o.e.n)} in chart"`)}</td></tr>`).join('')}</tbody></table></div>${pagebar(rows.length,cross.page,20,'crossPage')}`:empty('No matching builds')
}
function crossExport(){
 csvExport('EARL-across-clocks',[['Build','Configuration','Blitz rank','Bullet rank','Shift to Bullet','Blitz Elo','Bullet Elo','Blitz 95% half-width','Bullet 95% half-width','Blitz games','Bullet games','Blitz snapshot','Bullet snapshot'],...crossVisible().map(r=>[r.e.n,r.e.id,r.xr,r.yr,r.diff,r.x.elo,r.y.elo,r.x.err,r.y.err,r.x.g,r.y.g,EDITION.blitz.stamp,EDITION.bullet.stamp])])
}
document.addEventListener('click',ev=>{
 const dot=ev.target.closest('[data-dot]');if(dot){mapPoint(dot.dataset.dot);return}
 const b=ev.target.closest('[data-a]');if(!b)return;
 const {a,k,i}=b.dataset;
 if(a==='mapTab')route('insights/'+S.k+'/'+k);
 if(a==='mapFocus'){mapCell(+i,coverage.b);$('#coverageArt').scrollIntoView({block:'center'})}
 if(a==='coveragePage'){coverage.page=+i;coverageList();$('#coverageSearch').scrollIntoView()}
 if(a==='coverageCSV')mapExport();
 if(a==='mapShape'){cross.shape=k;$$('[data-a=mapShape]').forEach(e=>e.setAttribute('aria-pressed',e.dataset.k===k));drawMap()}
 if(a==='crossPoint'){mapPoint(k);$('#scatter').scrollIntoView({block:'center'})}
 if(a==='crossPage'){cross.page=+i;crossTable();$('#crossSearch').scrollIntoView()}
 if(a==='crossCSV')crossExport()
});
document.addEventListener('input',({target:t})=>{
 if(t.id==='coverageSearch'){coverage.page=1;coverageList()}
 if(t.id==='crossSearch'){cross.page=1;crossTable()}
});
document.addEventListener('change',({target:t})=>{
 const k=t.dataset.s,v=t.value;
 if(k==='mapSize'||k==='mapOrder'){coverage[k==='mapSize'?'count':'order']=v;paintMap()}
 if(k==='mapRow')mapCell(+v,coverage.b);
 if(k==='mapCol')mapCell(coverage.a,+v);
 if(k==='focusDot')mapPoint(v);
 if(k==='crossSort'){cross.sort=v;cross.page=1;crossTable()}
});
function insightView(tab){
 mapTab=['coverage','clocks','matches','patterns','nearby','reliability','updates'].includes(tab)?tab:'field';
 if(['nearby','reliability','updates'].includes(mapTab)){trendsPage(mapTab);return}
 if(mapTab==='matches'){matchStudy();return}
 if(mapTab==='patterns'){patternsPage();return}
 if(mapTab==='field'){insightsPage();return}
 if(mapTab==='coverage')mapPage();else crossPage()
}
function fieldLeaders(k){
 let all=EDITION[k].items.filter(e=>e.active&&eventStats(e).g>=defaultMin(k)&&eventStats(e).elo!=null).sort((a,b)=>eventStats(b).elo-eventStats(a).elo||byName(a,b));
 return [...new Map(all.reverse().map(e=>[fam(e),e])).values()].sort((a,b)=>eventStats(b).elo-eventStats(a).elo||byName(a,b))
}
function mapPage(){
 const d=D();
 $('#content').innerHTML=titleLine('Tournament coverage','Who has played whom?','Every cell represents one matchup. Select a cell to inspect the games and the opening pair.')+mapTabs()+`<div class="wrap" id="coverageRoot">${busy('Mapping pairings')}</div>`;
 const box=$('#coverageRoot');
 getRows().then(games=>{
  if(!box.isConnected)return;
  const field=d.items.filter(e=>e.active);
  const entries=new Int32Array(d.items.length*d.items.length);entries.fill(-1);
  let n=d.items.length;
  games.forEach((g,j)=>{if(g[9]||g[11]&&g[10]>=0)return;entries[g[0]*n+g[1]]=j;entries[g[1]*n+g[0]]=j});
  coverage={games,field,entries,n,rows:[],count:'25',order:'rank',a:0,b:1,limit:10};
  box.innerHTML=`<div class="panel pad coverageHead"><div class="line wrapline"><h2>Matchup map</h2><div class="actions">
  ${select('mapSize','Map field',coverage.count,[['10','Top 10 families'],['25','Top 25 families'],['50','Top 50 families'],['best','All qualifying families'],['all','All active builds']])}
  ${select('mapOrder','Map order',coverage.order,[['rank','Order by Elo'],['name','Order by name'],['first','Order by debut'],['games','Order by games']])}</div></div><div id="covStats"></div></div>
  <div class="gridMap sectionGap"><div class="panel pad"><div class="line"><h3>Results by pair</h3><span class="minor">Row against column</span></div>
  <div id="coverageArt"></div><div class="legend">${['0–2','½–1½','1–1','1½–½','2–0','In progress','Unplayed'].map((t,i)=>`<span><i style="--mark:${cellColor(i)}"></i>${t}</span>`).join('')}</div>
  <p class="hint">Completed pairs use the row engine’s total score. In progress means one result has been recorded. The diagonal contains no games.</p></div>
  <div class="panel pad coverSide"><div class="kicker">Inspect a matchup</div><div id="coverChoices"></div><div id="coverGame"></div></div></div>
  <section class="panel sectionGap"><div class="head wrapline"><h2>Coverage by build</h2><div class="actions"><input type="search" id="coverageSearch" placeholder="Find a build" aria-label="Filter builds in map">${button('coverageCSV',ico('Download',16)+' Export matrix')}</div></div><div id="covTable"></div></section>
  <p class="hint">Family views use the highest-rated active build per family with ${defaultMin(S.k)}+ games and a finite active-event rating. Rankings here exclude retained results. Opponents outside the displayed group do not count as direct meetings within it.</p>`;
  paintMap()
 }).catch(e=>{console.error(e);if(box.isConnected)box.innerHTML=errorBox()})
}
function cellColor(i){return ['#d16b68','#d69a76','#8295af','#52bcaa','#25a678','#ecbe5e','var(--rule)','var(--panel)'][i]}
function matchInfo(a,b){
 const {n,entries,games}=coverage;
 const j=entries[a.i*n+b.i];if(a.i===b.i)return {c:7,j:-1};
 if(j===-1)return {c:6,j};
 const g=games[j];
 if(g[10]<0)return {c:5,j,g};
 const ret=games[g[10]];
 return {c:myScore(g,a.i)+myScore(ret,a.i),g,ret,j}
}
function paintMap(){
 const v=coverage;
 let list=v.count==='all'?v.field.slice():fieldLeaders(S.k);
 if(Number.isFinite(+v.count))list=list.slice(0,+v.count);
 list.sort((a,b)=>({name:byName(a,b),first:eventStats(a).first-eventStats(b).first,games:eventStats(b).g-eventStats(a).g,rank:(eventStats(b).elo??-Infinity)-(eventStats(a).elo??-Infinity)})[v.order]||byName(a,b));
 v.rows=list;v.page=1;v.a=0;v.b=1;
 const total=list.length,possible=total*(total-1)/2;
 let done=0,legs=0,found=false;
 const inList=new Set(list.map(e=>e.i)),others=v.field.filter(e=>!inList.has(e.i)&&list.every(x=>matchInfo(e,x).c<5));
 const measure=list.map((e,i)=>{
  let played=0,unfinished=0,points=0;
  list.forEach((b,j)=>{
   const m=matchInfo(e,b);
   if(m.c<5){played++;points+=m.c/2;if(i<j){done++;if(!found){v.a=i;v.b=j;found=true}}}
   if(m.c===5){unfinished++;if(i<j)legs++}
  });
  return {e,i,played,unfinished,points}
 });
 v.measure=measure;
 const action=total<=50?`<div class="actions">${done?`<a class="btn" href="${mapToLab(false)}">Rate within group</a>`:''}${others.length?`<a class="btn primary" href="${mapToLab(true)}">${ico('FlaskConical',16)} Rate on ${num(total*2*others.length)} shared games</a>`:''}</div>`:'';
 $('#covStats').innerHTML=`<div class="kpis">${stat('Complete pairs',num(done)+' / '+num(possible),pct(done,possible)+' covered')+stat('One leg',num(legs),'Waiting for a return')+stat('Unplayed',num(possible-done-legs),'No completed games')+stat('Common opponents',num(others.length),'Outside these '+total+' builds')}</div>
 <div class="line wrapline"><p class="hint">${!done?'No direct pairs in this group yet. ':''}${others.length?`Each selected build has finished a color pair against the same ${num(others.length)} other builds. `:total===v.field.length?'All active builds are inside this group.':'There is no single outside opponent with finished pairs against every build in the group.'}</p>${action}</div>`;
 $('#coverageSearch').value='';
 const options=list.map((e,i)=>[i,(i+1)+'. '+e.n]);
 $('#coverChoices').innerHTML=`<label>Row engine</label>${select('mapRow','Row engine',v.a,options)}<label>Column engine</label>${select('mapCol','Column engine',v.b,options)}`;
 const box=$('#coverageArt');
 const labels=total<=10,grid=total<=50;
 const pad=labels?172:grid?42:0,head=labels?37:grid?34:0,w=labels?550:704;
 const c=w/total;
 let art='';
 if(grid){
  for(let i=0;i<total;i++){
   const name=list[i].f.length>19?list[i].f.slice(0,17)+'…':list[i].f;
   if(total<=25||i%5===0||i===total-1)art+=`<text x="${pad+c*(i+.5)}" y="${head-9}" text-anchor="middle">${i+1}</text><text y="${head+c*(i+.5)+5}" x="${pad-10}" text-anchor="end">${labels?h(name):i+1}</text>`;
   for(let j=0;j<total;j++){
    const r=matchInfo(list[i],list[j]),code=r.c,space=total<=10?4:1.4;
    art+=`<rect x="${pad+j*c+space/2}" y="${head+i*c+space/2}" width="${c-space}" height="${c-space}" fill="${cellColor(code)}" rx="${labels?6:1}"/>`;
    if(labels&&code!==7)art+=`<text x="${pad+(j+.5)*c}" y="${head+(i+.5)*c+6}" text-anchor="middle" class="mScore ${code<6?'used':''}">${['0','½','1','1½','2','…','·'][code]}</text>`
   }
  }
 }else{
  const canvas=document.createElement('canvas');canvas.width=canvas.height=total;const ctx=canvas.getContext('2d'),style=getComputedStyle(document.documentElement);
  const fills=Array.from({length:8},(_,i)=>i<6?cellColor(i):style.getPropertyValue(i===6?'--rule':'--panel').trim());
  for(let i=0;i<total;i++)for(let j=0;j<total;j++){ctx.fillStyle=fills[matchInfo(list[i],list[j]).c];ctx.fillRect(j,i,1,1)}
  art=`<image x="0" y="0" width="${w}" height="${w}" href="${canvas.toDataURL()}" style="image-rendering:pixelated"/>`
 }
 box.innerHTML=`<svg viewBox="0 0 ${pad+w} ${head+w}" role="img" aria-label="Pair scores for ${total} engines. Use the row and column controls to inspect any pair.">${art}<path id="crossHair"/><rect id="focusCell" rx="3" fill="none" stroke="var(--acc)" stroke-width="2.5"/><rect x="${pad}" y="${head}" width="${w}" height="${w}" fill="transparent" id="mapTouch"/></svg>`;
 v.geom={pad,head,c};
 $('#mapTouch').onclick=e=>{const r=e.target.getBoundingClientRect(),i=Math.floor(total*(e.clientY-r.top)/r.height),j=Math.floor(total*(e.clientX-r.left)/r.width);if(i<total&&j<total)mapCell(i,j)};
 mapCell(v.a,v.b);coverageList()
}
function mapToLab(shared){
 let list=coverage.rows;return `#lab/${S.k}?base=event&rule=keep&ref=${short(list[0])}&field=${list.map(short).join(',')}${shared?'&against=shared':''}`
}
function mapCell(i,j){
 const v=coverage,n=v.rows.length;if(i===j)j=(i+1)%n;
 v.a=i;v.b=j;
 const a=v.rows[i],b=v.rows[j],{pad,head,c}=v.geom;
 const x=pad+(j+.5)*c,y=head+(i+.5)*c;
 $('[data-s=mapRow]').value=i;$('[data-s=mapCol]').value=j;
 const cell=$('#focusCell'),side=Math.max(c-1,12);
 for(const [k,t]of Object.entries({x:x-side/2,y:y-side/2,width:side,height:side}))cell.setAttribute(k,t);
 $('#crossHair').setAttribute('d',`M${pad},${y}H${pad+c*n}M${x},${head}V${head+c*n}`);
 const m=matchInfo(a,b);
 const matches=[m.g,m.ret].filter(Boolean);
 $('#coverGame').innerHTML=`<div class="coverScore"><div>${engineBtn(a)}<b>${m.c<5?m.c/2:m.g?myScore(m.g,a.i)/2:'—'}</b></div><div>${engineBtn(b)}<b>${m.c<5?2-m.c/2:m.g?myScore(m.g,b.i)/2:'—'}</b></div></div>
 <p class="hint">${!matches.length?'No completed game for these builds in this snapshot.':m.ret?'Both colors complete.':'One leg complete. The Elo fit waits for the return.'}</p>
 ${matches.map(g=>`<a class="coverLeg" href="#${gameLink(g)}"><span>${h(engine(g[0]).f)} – ${h(engine(g[1]).f)}<small>Game ${g[5]} · ${reasons[g[3]]}</small></span><b>${resultOf(g)}</b>${ico('Play',16)}</a>`).join('')}
 <div class="actions">${m.ret?`<a class="btn primary" href="#${gameLink(m.g)}?pair=1">${ico('Repeat2',16)} Watch pair</a>`:''}<a class="btn" href="#compare/${S.k}/${short(a)},${short(b)}?scope=event">Compare</a></div>`
}
function coverageList(){
 const v=coverage,term=$('#coverageSearch').value.trim().toLowerCase(),data=v.measure.filter(x=>searchText(x.e).includes(term)),start=(v.page-1)*15;
 $('#covTable').innerHTML=!data.length?empty('No builds found'):`<div class="scroller"><table><thead><tr><th>#</th><th class="left">Engine</th><th>Active Elo</th><th>Finished pairs</th><th>One leg</th><th>Unplayed</th><th>Pair points</th><th>Score</th><th>Inspect</th></tr></thead><tbody>${data.slice(start,start+15).map(({i,e,played,unfinished,points})=>`<tr><td>${i+1}</td><td class="left">${engineBtn(e)}</td><td class="elo">${E(eventStats(e).elo)}</td><td>${played}</td><td>${unfinished}</td><td>${v.rows.length-1-played-unfinished}</td><td>${played?points.toFixed(1)+' / '+played*2:'—'}</td><td>${pct(points,played*2)}</td><td>${button('mapFocus',ico('Focus',17),'sq',`data-i="${i}" aria-label="Show row ${i+1}"`)}</td></tr>`).join('')}</tbody></table></div>${pagebar(data.length,v.page,15,'coveragePage')}`
}
function mapExport(){
 const list=coverage.rows;
 csvExport('EARL-'+S.k+'-pair-scores',[['Points per completed pair',...list.map(e=>e.n)],...list.map(e=>[e.n,...list.map(v=>{const w=matchInfo(e,v);return w.c<5?w.c/2:w.c===5?'Pending':''})])])
}

;
'use strict';
let rankSet=[];
function stabilityView(){
 const k=S.k,d=D(),v=SENSITIVITY[k];
 rankSet=v.rows.map(([j,rank,lo,hi,pair,cluster,top])=>({e:engine(j),rank,lo,hi,pair,cluster,top}));
 const n=v.rows.length,first=rankSet.slice(0,10),total=first.filter(r=>r.hi<=10).length;
 const topLimit=Math.max(12,5*Math.ceil(Math.max(...first.map(r=>r.hi))/5));
 const table=first.map(r=>`<div class="rangeLine">${engineBtn(r.e,'',28)}<span class="rangeBar"><i style="left:${100*(r.lo-1)/(topLimit-1)}%;width:${100*(r.hi-r.lo)/(topLimit-1)}%"></i><b style="left:${100*(r.rank-1)/(topLimit-1)}%"></b></span><span>${r.lo}–${r.hi}</span></div>`).join('');
 $('#content').innerHTML=titleLine('Uncertainty · Active event','How stable is the ranking?','A narrow Elo gap can put several builds in contention for the same place. This experiment keeps repeated opening positions together.')+evidenceNav('stability')+`<div class="wrap">
 <div class="panel pad"><div class="kpis">${stat('Family leaders',n,defaultMin(k)+'+ active games')+stat('Fitted pairs',num(v.pairs),'Reversed colors')+stat('Opening positions',num(v.positions),'Distinct handoff boards')+stat('Resamples',num(v.repetitions),'One sign per position')}</div></div>
 <div class="split sectionGap"><section class="panel pad rankRanges"><h2>Leading builds</h2><p class="hint">The gold dot marks the original rank. The band spans the middle 95% of simulated ranks for that build. Lower numbers are better.</p>
 <div class="rangeLine labels"><span>Build</span><span><i>1</i><i>${topLimit}</i></span><span>Range</span></div>${table}</section>
 <section class="panel pad copy"><h2>What moved?</h2><p><strong>${h(first[0]?.e.n)}</strong> ranks first on the active-event fit. Its middle 95% range runs from ${first[0]?.lo} to ${first[0]?.hi} in this check.</p><p>${total} of the ten leading family representatives kept their entire displayed range inside the top ten.</p>
 <h2>How to use this</h2><p>Open an engine to inspect opponents and results. A range describes sensitivity to this observed sample. It is not a probability of the engine’s true rank. The current family leaders and field stay fixed, and small samples can be unstable.</p>
 <p>All EARL builds remain provisional. The game minimum is a display filter. Maturity also depends on field coverage, precision, data integrity and evidence from later games.</p>
 <a class="btn" href="#insights/${k}/nearby">Inspect opponent coverage ${ico('ChevronRight',15)}</a></section></div>
 <section class="panel sectionGap"><div class="tools wrapline"><div class="searchBox">${ico('Search',17)}<input id="stabQuery" placeholder="Search family leaders" aria-label="Search rank ranges" type="search"></div>${select('stabSort','Rank ranges ordering','rank',[['rank','Active rank'],['range','Largest range'],['width','Largest change in error width'],['name','Name']])}${button('stabilityCSV',ico('FileDown',16)+' Export','push')}</div><div id="stabTable"></div></section>
 <section class="panel pad sectionGap copy"><h2>How the check works</h2><p>For each complete pair the first build earns a fraction of two points. We subtract its expected fraction from its actual score. Each trial applies a random +1 or −1 weight to the sum of these residuals for each distinct end-of-book position. Both colors and every use of a position receive the same weight.</p>
 <p>Each column labeled ± gives an approximate 95% Elo half-width. The first treats opening pairs as the units, and the second groups pairs that share a board position. The fixed anchor has no fitted error. Both estimates use the full active-event fit. This page excludes retained history. The position groups are calculated before selecting a single build per family.</p>
 <p>We use a one-step multiplier bootstrap with the inverse likelihood curvature at the fitted ratings and a finite-sample correction. Estimates are conditional on the observed field and the chosen family leaders. A fully refitted draw can behave differently. Rare decisive results and dependence among engine families can be understated.</p>
 <p>${v.rounds===1?'The tournament records one round identifier throughout, so a separate round-level estimate is unavailable.':v.rounds===v.positions&&v.combos===v.rounds?'Each round ID corresponds to one distinct starting position here. Grouping by round produces the same clusters.':num(v.rounds)+' distinct round IDs are present. The displayed model groups by position.'} Seed ${v.seed}. The intervals are diagnostic and leave the official estimates unchanged.</p></section></div>`;
 showStability()
}
function chosenStability(){
 const q=$('#stabQuery').value.trim().toLowerCase(),order=$('[data-s=stabSort]').value;
 return rankSet.filter(r=>searchText(r.e).includes(q)).sort((a,b)=>({rank:a.rank-b.rank,name:byName(a.e,b.e),width:Math.abs(b.cluster-b.pair)-Math.abs(a.cluster-a.pair),range:b.hi-b.lo-(a.hi-a.lo)})[order]||a.rank-b.rank)
}
function showStability(){
 const rows=chosenStability();
 $('#stabTable').innerHTML=!rows.length?empty('No matching leaders'):`<div class="scroller shorttable"><table><thead><tr><th>Rank</th><th class="left">Build</th><th>Active Elo</th><th>Pair ±</th><th>Position ±</th><th>Rank range</th><th>Top 10 in trials</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${r.rank}</td><td class="left">${engineBtn(r.e)}</td><td class="elo">${E(eventStats(r.e).elo)}</td><td>${r.e.i===D().anchor?'Fixed':r.pair.toFixed(1)}</td><td>${r.e.i===D().anchor?'Fixed':r.cluster.toFixed(1)}</td><td>${r.lo}–${r.hi}</td><td>${pct(r.top,SENSITIVITY[S.k].repetitions)}</td></tr>`).join('')}</tbody></table></div>`
}
document.addEventListener('input',e=>{if(e.target.id==='stabQuery')showStability()});
document.addEventListener('change',e=>{if(e.target.dataset.s==='stabSort')showStability()});
document.addEventListener('click',e=>{if(e.target.closest('[data-a]')?.dataset.a==='stabilityCSV')csvExport('EARL-'+S.k+'-rank-sensitivity',[['Build','Configuration','Active Elo','Original rank','Rank 2.5%','Rank 97.5%','Paired 95% half-width','Position-clustered 95% half-width','Top 10 trials','Trials','Seed','Snapshot'],...chosenStability().map(r=>[r.e.n,r.e.id,eventStats(r.e).elo,r.rank,r.lo,r.hi,r.pair,r.cluster,r.top,SENSITIVITY[S.k].repetitions,SENSITIVITY[S.k].seed,D().stamp])])});

;
'use strict';
let sourceChoice='pool',modelView=[];
function evidenceNav(tab){
 return `<div class="wrap sectionNav">${pills('evidenceNav',[['method','How we test'],['checks','Rating checks'],['stability','Rank stability'],['validation','Prediction check']],tab)}</div>`
}
function checkCard(){
 const k=S.k,result=MODELS[k+'-pool'],agg=result.summary;
 return `<section class="panel pad sectionGap"><div class="line wrapline"><div><div class="kicker">${ico('ShieldCheck',16)} Independent arithmetic checks</div><h2>Same results, three calculators</h2></div><a class="btn" href="#checks/${k}">View checks ${ico('ChevronRight',15)}</a></div><p class="hint">${num(result.pairs)} fitted opening pairs · ${num(result.entries)} finite ratings. The mean absolute difference from EARL was ${prettyDiff(agg.ordo.mean)} Elo with ORDO and ${prettyDiff(agg.studio.mean)} Elo with Chess Rating Studio Pro.</p></section>`
}
const prettyDiff=x=>x===0?'0':Math.abs(x)<.00001?'&lt;0.00001':x.toFixed(5);
function modelChecks(){
 const k=S.k,tag=k==='blitz'?sourceChoice:'pool',d=MODELS[k+'-'+tag],s=d.summary;
 const calcLine=(key,label)=>`<tr><td class="left">${label}</td><td>${num(d.entries)}</td><td>${num(2*d.pairs)}</td><td>${prettyDiff(s[key].mean)}</td><td>${prettyDiff(s[key].largest)}</td><td>${s[key].top20} of 20</td></tr>`;
 const rank=col=>new Map(d.scores.slice().sort((a,b)=>b[col]-a[col]||a[0].localeCompare(b[0])).map(([id],i)=>[id,i+1]));
 const [a,b,c]=[1,2,3].map(rank);
 const alternative=ALTERNATIVE[k+'-'+tag];modelView=d.scores.map(([id,base,studio,ordo])=>({e:readID(id),base,studio,ordo,bayes:alternative.byId[id],rank:a.get(id),s:b.get(id),o:c.get(id)}));
 $('#content').innerHTML=titleLine('Reproducibility','Rating checks','We recalculated the same results with Chess Rating Studio Pro III and ORDO, using the same identities and rating reference.')+evidenceNav('checks')+`<div class="wrap"><section class="panel pad">
 <div class="line wrapline"><h2>Agreement with EARL</h2>${k==='blitz'?select('modelSet','Rating source',sourceChoice,[['pool','Rating Center'],['event','Active tournament only']]):'<span class="tag">Active event</span>'}</div>
 <p class="hint">One clock at a time. Only reversed-color pairs belonging to the finite fit are used. Both tools returned exactly the expected number of games and scored points for each build.</p>
 <div class="scroller"><table><thead><tr><th class="left">Calculator</th><th>Builds</th><th>Games</th><th>Mean absolute Δ</th><th>Largest absolute Δ</th><th>Top 20 overlap</th></tr></thead><tbody>
 ${calcLine('ordo','ORDO 1.2.6')+calcLine('studio','Chess Rating Studio Pro III 1.27')}</tbody></table></div>
 <p class="hint">Differences are measured in Elo. The extra digits let us inspect the calculators. They do not reflect the precision of a playing-strength estimate. The top 20 is based on all finite builds in the selected pool, with ties broken by configuration ID.</p></section>
 <div class="split equal"><section class="panel pad copy"><h2>What we held constant</h2><p>Berserk 13 is fixed at 3586. Each program received the same score-only PGN using the first 12 characters of each configuration ID with a “B” prefix. Color correction was switched off. The programs use identical counts of wins plus half-points for draws.</p><p>EARL groups the two legs into one score for fitting and uncertainty. The two external programs receive the individual game results. Equal two-game pairs give the same score equation. This comparison checks point estimates only.</p></section>
 <section class="panel pad copy"><h2>Why the figures can differ</h2><p>ORDO used ${d.scale.toFixed(6)} Elo for a 76% score to match the 400-point logistic scale. Studio used its Logistic MLE command-line option and reported ratings to two decimal places. Small output differences can reflect rounding or solver tolerance.</p>
 <p>${s.studio.residual.beyond?`For ${num(s.studio.residual.beyond)} builds the Studio scores differ from the fitted score equation by more than rounding alone could explain. The largest mismatch was ${s.studio.residual.maximum.toFixed(5)} normalized pair points. We have not assigned a cause.`:'The Studio score-equation check found no residual beyond its rounding allowance.'} Agreement on the calculation does not prove predictive accuracy. <a href="#validation/${k}">See the prediction check</a>.</p></section></div>
 <section class="panel pad copy sectionGap"><div class="line wrapline"><h2>How a different model changes the list</h2><a class="btn" href="downloads/EARL-calculators.zip" download>${ico('Download',15)} Inputs, results and settings</a></div>
 <p>Rémi Coulom’s <a href="https://www.remi-coulom.fr/Bayesian-Elo/" target="_blank" rel="noreferrer">BayesElo</a> 0056 accounts for draws separately and uses a prior. We used the same games, a White advantage of zero, a draw parameter of 97.3 and a prior of 2. We shifted its reported ratings to put Berserk 13 at 3586.</p>
 <p>On this field the mean absolute difference from EARL was ${alternative.mean.toFixed(1)} Elo. The largest difference was ${alternative.maximum.toFixed(1)} Elo. These differences measure the effect of changing the model and scale. They do not tell us which forecast is more accurate. The official EARL ratings stay unchanged.</p></section>
 <section class="panel sectionGap"><div class="tools wrapline"><div class="searchBox">${ico('Search',18)}<input type="search" id="checkQuery" placeholder="Find an engine" aria-label="Find a calculator result"></div>${select('modelOrder','Order builds','rank',[['rank','EARL rating'],['studioRank','Rank by Studio'],['ordoRank','Rank by ORDO'],['bayesRank','Rank by BayesElo'],['studio','Biggest Studio differences'],['ordo','Biggest ORDO differences'],['bayes','BayesElo model shift'],['top','Top 20 membership changes']])}${button('modelsCSV',ico('Download',17)+' Export figures','push')}</div><div id="calcResults"></div></section>
 <section class="panel pad technical sectionGap"><details><summary>Verification details</summary><div class="copy"><p>For every included build we sum actual pair scores minus the expected fractions at the reported ratings. Rounding both ratings to a step of h can change a pair expectation by at most h × ln(10) / 1600. The check allows that bound per pair plus a numerical allowance of 0.000001 in total.</p><p>The comparison input is a result ledger formatted as PGN. It may include records without move text. Full scoresheets, when available, are separate. The SHA-256 of the comparison input follows.</p><code class="fingerprint">${d.digest}</code></div></details></section></div>`;
 displayChecks()
}
function checkRows(){
 const sort=$('[data-s=modelOrder]').value,q=$('#checkQuery').value.trim().toLowerCase();
 const list=modelView.filter(x=>searchText(x.e).includes(q));
 if(sort.endsWith('Rank')){const key=sort.slice(0,-4);return list.sort((a,b)=>b[key]-a[key]||a.e.n.localeCompare(b.e.n))}
 if(sort==='top')return list.filter(x=>(x.rank<=20)!==(x.s<=20)||(x.rank<=20)!==(x.o<=20));
 if(sort!=='rank')list.sort((a,b)=>Math.abs(b[sort]-b.base)-Math.abs(a[sort]-a.base));
 return list
}
function displayChecks(){
 const list=checkRows(),sort=$('[data-s=modelOrder]').value,metric=sort.endsWith('Rank')?sort.slice(0,-4):'base';const positions=new Map([...modelView].sort((a,b)=>b[metric]-a[metric]||a.e.n.localeCompare(b.e.n)).map((x,i)=>[x.e.id,i+1]));
 $('#calcResults').innerHTML=list.length?`<div class="scroller shorttable"><table><thead><tr><th>${({studio:'Studio',ordo:'ORDO',bayes:'BayesElo',base:'EARL'})[metric]} rank</th><th class="left">Engine</th><th>EARL</th><th>Studio</th><th>Studio Δ</th><th>ORDO</th><th>ORDO Δ</th><th>BayesElo</th><th>Model shift</th></tr></thead><tbody>
 ${list.map(v=>`<tr><td>${positions.get(v.e.id)}</td><td class="left">${engineBtn(v.e)}</td><td>${v.base.toFixed(2)}</td><td>${v.studio.toFixed(2)}</td><td>${signed(v.studio-v.base,3)}</td><td>${v.ordo.toFixed(2)}</td><td>${signed(v.ordo-v.base,5)}</td><td>${v.bayes}</td><td>${signed(v.bayes-v.base,1)}</td></tr>`).join('')}</tbody></table></div>`:empty('No results in this selection','All tools may agree on the top 20. Remove the filter to inspect the full field.')
}
document.addEventListener('click',ev=>{
 const btn=ev.target.closest('[data-a]');if(!btn)return;
 if(btn.dataset.a==='evidenceNav')route(btn.dataset.k+'/'+S.k);
 if(btn.dataset.a==='modelsCSV')csvExport('EARL-'+S.k+'-calculators',[['Build','Configuration','Baseline','EARL','Studio Pro III 1.27','ORDO 1.2.6','BayesElo 0056 alternative','Rank','Studio rank','ORDO rank','Snapshot'],...checkRows().map(r=>[r.e.n,r.e.id,S.k==='bullet'?'pool':sourceChoice,r.base,r.studio,r.ordo,r.bayes,r.rank,r.s,r.o,D().stamp])])
});
document.addEventListener('input',({target:t})=>{if(t.id==='checkQuery')displayChecks()});
document.addEventListener('change',({target:t})=>{if(t.dataset.s==='modelSet'){sourceChoice=t.value;modelChecks()}else if(t.dataset.s==='modelOrder')displayChecks()});

;
'use strict';
let validateOmit=false;
const forwardDate=t=>new Date(t).toLocaleString('en-US',{timeZone:'America/Chicago',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})+' CT';
function checkSummary(){
 const d=FORWARD,item=d.results?.[S.k],res=item?.raw.overall;
 return `<section class="panel pad sectionGap quality-summary"><div class="line wrapline"><div><div class="kicker">${ico('ClipboardCheck',17)} Prediction check</div><h2>How well do these ratings predict later games?</h2></div><a class="btn" href="#validation/${S.k}">${res?'See results':'See the test plan'} ${ico('ChevronRight',15)}</a></div>
 <p class="hint">${res?num(item.eligible)+' completed pairs checked at '+clName(S.k)+'. The ratings were frozen before these games started.':'A separate forecast was locked before the games. This preview predates the end of the test window.'} All ratings remain provisional.</p></section>`
}
function checkPage(){
 const f=FORWARD,k=S.k,d=f.results?.[k];
 const item=d?.[validateOmit?'clean':'raw'];
 $('#content').innerHTML=titleLine('Validation · Provisional','Prediction check','Freeze the ratings. Wait for new games. Compare the predicted and actual scores from each opening pair.')+evidenceNav('validation')+`<div class="wrap">
 <div class="validationGrid">
 <section class="panel pad"><h2>Test window</h2><div class="traceTime">
 ${[['Forecast locked',forwardDate(f.locked)],['First eligible start',forwardDate(f.start)],['Finish before',forwardDate(f.stop)]].map(([label,v])=>`<div><span>${label}</span><strong>${v}</strong></div>`).join('')}
 </div><p class="hint">Eight hours of scheduled tournament play. Both games must start and finish inside the window. A pair that was already under way at the cutoff is held out of this check.</p></section>
 <section class="panel pad copy"><h2>What counts as a good forecast?</h2><p>The engine with the higher frozen rating is expected to score a fraction of two points. A draw is worth half a point. A score of 75% means an expected 1½ points, with no claim about the chance of winning a single game.</p><p>The baseline always predicts a 1–1 split. Smaller mean squared error is better. Scores use the same pairs for both predictions.</p></section>
 </div>
 ${d?`<div class="line wrapline sectionGap"><div class="kicker">${clName(k)} · Frozen ${forwardDate(d.capture)}</div><label class="check"><input type="checkbox" data-s="omitTest" ${validateOmit?'checked':''}> Omit the ${d.faults} pairs with a fault</label></div>`:''}
 ${!d?`<section class="panel pad sectionGap"><h2>Awaiting the completed window</h2><p class="hint">This edition contains the test plan. The result will be added after both clocks have passed the cutoff and the new games have been verified. No running estimate is used to change the rules.</p></section>`:item?.overall?showValidation(d,item):empty('No eligible pairs for this selection')}
 <section class="panel pad sectionGap copy"><div class="line wrapline"><h2>Scope and limitations</h2>${d?' <a class="btn primary" href="downloads/EARL-forward-check.zip" download>Download the evidence ZIP</a>':''}</div>
 <p>Each clock uses its own Rating Center estimates, including any retained results. Each eligible pair gets one vote. Engine build IDs and clock conditions must match the freeze. Official faults count unless the sensitivity option is selected. This view never edits either list.</p>
 <p>Signed error is the observed score minus the forecast, in percentage points. The approximate 95% interval groups repeated openings by their position at the end of book. It is omitted with fewer than 30 positions or no observed variance. The estimate is conditional on the frozen ratings. Shared engines, related versions, catch-up scheduling and the eight-hour cutoff can affect the result.</p>
 <p>This one block can reveal a large miss. It cannot establish that Elo generalizes to another schedule or that an opening policy is superior. More independent checks are needed before moving beyond provisional ratings.</p>
 <details class="technical"><summary>Forecast record</summary><p>The SHA-256 below covers the preselected protocol, a single zero byte, and the exact frozen baseline file. The local record is dated ${forwardDate(f.locked)}.</p><code class="fingerprint">${h(f.digest)}</code></details></section></div>`;
 if(d&&item?.overall)displayFamilies(item.families)
}
function intervalText(o){return !o?.half?'—':signed(100*(o.residual-o.half))+' to '+signed(100*(o.residual+o.half))}
function showValidation(d,v){
 const a=v.overall,better=a.flat>a.mse;
 return `<section class="panel pad sectionGap"><div class="line wrapline"><h2>Expected points against actual results</h2><span class="tag">${validateOmit?'Sensitivity check':'Official results'}</span></div>
 <div class="kpis">${stat('Eligible pairs',num(a.n),num(2*a.n)+' games')+stat('Forecast MSE',a.mse.toFixed(4),'Rating model')+stat('Even-score MSE',a.flat.toFixed(4),'Always 50%')+stat('Mean absolute error',(100*a.mae).toFixed(1)+' pp','Per opening pair')}</div>
 <p class="hint">${Math.abs(a.mse-a.flat)<.00005?'The two forecasts have similar errors at this precision.':(better?'The Elo forecast':'The even-score forecast')+' had the smaller squared error on these pairs.'} The higher-rated build scored ${pct(a.y,1)} against an expectation of ${pct(a.p,1)}. ${a.half?'The approximate 95% interval for the average signed error is '+intervalText(a)+' percentage points.':''}</p></section>
 <section class="panel pad sectionGap"><h2>By Elo gap</h2><p class="hint">Scores refer to the higher-rated build. Amber dots indicate fewer than 30 pairs.</p>
 <div class="scroller"><table><thead><tr><th>Gap</th><th>Pairs</th><th>Positions</th><th>Predicted</th><th>Observed</th><th>Signed error</th><th>95% error interval</th><th>MSE</th></tr></thead><tbody>
 ${[...v.bands,a].map((m,i)=>`<tr><td>${['0–49','50–99','100–199','200–399','400+','All pairs'][i]}</td>${!m?'<td colspan="7">No pairs</td>':`<td>${m.n<30?'<i class="marker"></i> ':''}${num(m.n)}</td><td>${num(m.clusters)}</td><td>${pct(m.p,1)}</td><td class="elo">${pct(m.y,1)}</td><td>${signed(100*m.residual)} pp</td><td>${intervalText(m)}</td><td>${m.mse.toFixed(4)}</td>`}</tr>`).join('')}
 </tbody></table></div></section>
 <section class="panel pad sectionGap"><h2>Which games counted?</h2><p class="hint">${num(d.candidates)} pair IDs had at least one result inside the window. ${num(d.eligible)} met the evidence rules. ${validateOmit?num(d.faults)+' additional pairs with faults were removed for this view.':''}</p>
 <div class="legend">${Object.entries(d.out).map(([reason,n])=>`<span>${h(reason)} · ${num(n)}</span>`).join('')}</div></section>
 <section class="panel sectionGap"><div class="head wrapline"><h2>By family</h2><input type="search" id="familyCheck" placeholder="Find a family" aria-label="Find forecast family"></div>
 <p class="hint familyNote">Each family’s own score is compared with its expected score. This breakdown uses family labels as they stood at the forecast freeze. Matches within a family are left out. Rows overlap because one pair can contribute to two families.</p><div id="familyCheckList"></div></section>`
}
function displayFamilies(list){
 const key=$('#familyCheck').value.trim().toLowerCase(),rows=list.filter(v=>v.name.toLowerCase().includes(key));
 $('#familyCheckList').innerHTML=rows.length?`<div class="scroller shorttable"><table><thead><tr><th>Family</th><th>Pairs</th><th>Predicted</th><th>Observed</th><th>Signed error</th><th>Mean absolute error</th></tr></thead><tbody>${rows.map(o=>`<tr><td>${h(o.name)}</td><td>${o.n<30?'<i class="marker"></i> ':''}${num(o.n)}</td><td>${pct(o.p,1)}</td><td>${pct(o.y,1)}</td><td>${signed(o.residual*100)} pp</td><td>${(o.mae*100).toFixed(1)} pp</td></tr>`).join('')}</tbody></table></div>`:empty('No matching families')
}
document.addEventListener('change',({target:t})=>{if(t.dataset.s==='omitTest'){validateOmit=t.checked;const y=scrollY;checkPage();scrollTo(0,y)}});
document.addEventListener('input',({target:t})=>{if(t.id==='familyCheck')displayFamilies(FORWARD.results[S.k][validateOmit?'clean':'raw'].families)});

;
'use strict';
function conditionsHTML(){
 const k=S.k,d=D(),v=CONDITIONS[k],h0=v.hash_mb,report=[
 ['Control',where(k)+' · Fischer increment'],
 ['Time tolerance',v.tolerance+' s · '+v.overhead+' additional overhead'],
 ['Concurrency at capture',d.limit+' games'],
 ['Scoring','Official result · automatic draw claims on'],
 ['Adjudication','No evaluation cutoff or move cap'],
 ['Pondering','Off'],
 ['External tablebases','Off'],
 ['Engine opening books','Off'],
 ['Fault retries',v.retry_limit+' automatic retries'],
 ['Startup / ready limits',v.startup_timeout+' s / '+v.readiness_timeout+' s'],
 ['Thread setting',v.known_threads+' report 1 · '+v.missing_threads+' unverified'],
 ['Hash setting',Object.entries(h0).sort((a,b)=>b[0]-a[0]).map(([f,n])=>n+' × '+(+f?f+' MB':'unverified')).join(' · ')],
 ['Device reporting',v.gpu+' GPU configuration'+(v.gpu===1?'':'s')+' with unverified device identity']
 ];
 const lens=Object.entries(v.lengths),max=Math.max(...Object.values(v.lengths));
 return `<section class="panel pad sectionGap"><div class="line wrapline"><h2>Recorded test conditions</h2><span class="tag">Active event · ${clName(k)}</span></div>
 <div class="conditions"><div><dl>${report.map(([field,value])=>`<div><dt>${field}</dt><dd>${h(value)}</dd></div>`).join('')}</dl></div>
 <div class="bookFacts"><h3>Opening book</h3><code>${h(v.book)}</code><p class="hint">${num(v.before)} source positions · ${num(v.repeats)} duplicates removed · ${num(v.unique)} unique positions in the source book. Up to ${v.depth} book plies. ${k==='bullet'?'Bullet started with a schedule of matched GM lines.':'Blitz uses shuffled GM lines.'} The explorer counts the positions played so far.</p>
 <h3>Book length in completed pairs</h3><div class="barBook">${lens.map(([p,c])=>`<div title="${p} book plies · ${num(c)} pairs"><i style="height:${Math.max(1.4,100*c/max)}%"></i><small>${p}</small></div>`).join('')}</div>
 <p class="hint">Average ${v.avg} plies. Each of the ${num(d.complete)} completed opening pairs counts once. A ply is a move by one side.</p>
 <div class="actions"><a class="btn" href="#openings/${k}">Explore openings</a><a class="btn" href="#insights/${k}/matches">Matched games</a></div></div></div></section>`
}

;
'use strict';
function methodBadge(text){return `<span class="tag">${text}</span>`}
function openingsPage(){
 const url=new URLSearchParams(location.hash.split('?')[1]||'');
 S.op={q:(url.get('q')||'').slice(0,150),sort:['name','winner','split','white','draw'].includes(url.get('sort'))?url.get('sort'):'popular',first:url.get('start')||'all',page:Math.max(1,parseInt(url.get('page'))||1)};
 $('#content').innerHTML=titleLine('Paired GM openings','Opening explorer','Browse the positions actually played. Each line ends where the engines take over.')+openingBrowser.nav(S.k,false)+`<div class="wrap" id="openingBody">${busy('Counting games by starting position')}</div>`;
 const dom=$('#openingBody');
 Promise.all([getRows(),getBook()]).then(([games,ops])=>{
  if(!dom.isConnected)return;
  const data=ops.map(([code,name,san,uci,fen],id)=>({code,name,san,uci,fen,id,g:0,w:0,d:0,l:0,paired:0,splits:0,clear:0,drawn:0}));
  for(const [j,g]of games.entries()){
   if(g[9])continue;
   const v=data[g[8]];v.g++;v[['l','d','w'][g[2]]]++;
   if(g[10]>j){v.paired++;let r=games[g[10]][2];if(g[2]!==r)v.clear++;else if(r===1)v.drawn++;else v.splits++}
  }
  S.op.all=data.filter(v=>v.g);if(!S.op.all.some(e=>e.san.split(' ')[0]===S.op.first))S.op.first='all';opControls()
 }).catch(err=>{console.error(err);if(dom.isConnected)dom.innerHTML=errorBox()})
}
function opControls(){
 const a=S.op,d=D(),all=a.all;
 $('#openingBody').innerHTML=`<section class="panel pad"><div class="line wrapline"><h2>Opening pairs</h2>${button('openingExport',ico('Download',16)+' Export lines')}</div>
 <div class="kpis">${stat('Book positions',num(all.length),'Used in active event')+stat('Split wins',num(all.reduce((n,v)=>n+v.splits,0)),'Same color won twice')+stat('Two draws',num(all.reduce((n,v)=>n+v.drawn,0)),'One point per engine')+stat('Pairs with a winner',num(all.reduce((n,v)=>n+v.clear,0)),'One engine scored more')}</div>
 <div class="legend">${d.outcomes.map((n,i)=>`<span><i style="--mark:var(--${['win','draw','loss'][i]})"></i>${['White wins','Draws','Black wins'][i]} · ${num(n)} (${pct(n,d.official)})</span>`).join('')}</div>
 <p class="hint">Pair totals use the ${num(d.complete)} completed return matches. Game totals include ${d.waiting} unmatched games. Results reflect the engines assigned to each line.</p></section>
 <section class="panel sectionGap"><div class="tools wrapline"><div class="searchBox">${ico('Search')}<input id="openSearch" placeholder="Opening, ECO or moves" aria-label="Find opening" type="search" value="${h(a.q)}"></div>
 ${select('opFirst','First move',a.first,[['all','Any first move'],...Array.from(new Set(all.map(v=>v.san.split(' ')[0]))).sort().map(x=>[x,'1. '+x])])}
 ${select('opOrder','Opening sort',a.sort,[['popular','Most played'],['name','Opening name'],['winner','Pairs with a winner'],['split','Split wins'],['white','White score'],['draw','Draw rate']])}<span class="push minor" id="openingTitle"></span></div><div id="openingRows"></div></section>
 <p class="hint">ECO labels use the deepest matching book position from the Lichess opening catalogue. Lines that transpose may have more than one possible name. Only moves before engine play are classified.</p>`;listLines()
}
function openingExport(){csvExport('EARL-'+S.k+'-openings',[['ECO','Opening','Line','Handoff FEN','Games','White wins','Draws','Black wins','Complete pairs','Double draws','Two wins of same color','Outscored opponent'],...S.op.rows.map(o=>[o.code,o.name,o.san,o.fen,o.g,o.w,o.d,o.l,o.paired,o.drawn,o.splits,o.clear])])}
function listLines(){
 const a=S.op,q=a.q.trim().toLowerCase().replace(/\d+\.\s*/g,''),key=a.sort;
 a.rows=a.all.filter(o=>(a.first==='all'||o.san.split(' ')[0]===a.first)&&(!q||(o.code+' '+o.name+' '+o.san).toLowerCase().includes(q)));
 a.rows.sort((x,y)=>({popular:y.g-x.g,name:x.name.localeCompare(y.name),winner:y.clear-x.clear,split:y.splits-x.splits,white:score(y)-score(x),draw:y.d/y.g-x.d/x.g})[key]||y.g-x.g||x.id-y.id);
 a.page=Math.max(1,Math.min(a.page,Math.ceil(a.rows.length/20)));
 const query=new URLSearchParams();if(a.q)query.set('q',a.q);if(a.first!=='all')query.set('start',a.first);if(a.sort!=='popular')query.set('sort',a.sort);if(a.page>1)query.set('page',a.page);
 const dest='#openings/'+S.k+(query.size?'?'+query:'');
 if(dest!==location.hash)history.replaceState(null,'',dest);
 $('#openingTitle').textContent=num(a.rows.length)+' positions';
 $('#openingRows').innerHTML=!a.rows.length?empty('No matching openings','Try an ECO code or a first move.',button('clearline','Reset opening filters')):`<div class="scroller"><table class="openingdata"><thead><tr><th>ECO</th><th class="left">Opening & book moves</th><th>Games</th><th>White score</th><th>W / D / B</th><th>Pairs won</th><th>Split wins</th><th>View</th></tr></thead><tbody>${a.rows.slice((a.page-1)*20,a.page*20).map(o=>`<tr data-a="line" data-i="${o.id}"><td><span class="tag">${o.code}</span></td><td class="left"><button class="opLabel" data-a="line" data-i="${o.id}"><strong>${h(o.name)}</strong><small>${h(o.san)}</small></button></td><td>${num(o.g)}</td><td>${labelScore(score(o))}</td><td>${outcome(o.w,o.d,o.l).replaceAll('wins','White wins').replaceAll('losses','Black wins')}</td><td>${o.clear} / ${o.paired}</td><td>${o.splits}</td><td>${button('line',ico('ChevronRight',16),'sq',`aria-label="Show opening ${o.id+1}" data-i="${o.id}"`)}</td></tr>`).join('')}</tbody></table></div>${pagebar(a.rows.length,a.page,20,'opage')}`
}
function showLine(id){
 const o=S.op.all.find(x=>x.id===id);if(!o)return;
 const positions=decodePositions(o.uci.split(' '));
 openDialog(h(o.code+' · '+o.name),`<div class="board openingBoard">${boardHTML(positions.at(-1))}</div><p class="bookMoves">${h(o.san.split(' ').map((s,i)=>i%2?s:(1+i/2)+'. '+s).join(' '))}</p><p>${positions.at(-1).turn==='w'?'White':'Black'} to move · ${num(o.g)} games</p><p class="hint">White ${num(o.w)} wins · ${num(o.d)} draws · Black ${num(o.l)} wins</p><div class="actions"><a class="btn" href="#tree/${S.k}?line=${encodeURIComponent(o.san.replace(/[+#]/g,'').trim().split(/\s+/).join(','))}&scope=event">Continue in tree</a>${button('copyline','Copy FEN','',`data-i="${o.id}"`)}${button('findline','Browse games','primary',`data-i="${o.id}"`)}</div>`)
}
function insightsPage(){
 const d=D(),players=d.items.filter(e=>e.active),act=e=>eventStats(e),g=players.map(e=>act(e).g).sort((a,b)=>a-b),median=(g[Math.floor((g.length-1)/2)]+g[Math.floor(g.length/2)])/2,errors=players.filter(e=>act(e).fail).sort((a,b)=>act(b).fail-act(a).fail),all=errors.reduce((a,b)=>a+act(b).fail,0);
 const qualified=players.filter(e=>act(e).g>=defaultMin(S.k)&&act(e).elo!=null);
 const fin=d.fit[1].finite;let bins=[];
 for(let j=0;j<12;j++)bins.push(0);
 for(const p of qualified)bins[Math.max(0,Math.min(bins.length-1,Math.floor((act(p).elo-2600)/100)))]++;
 const distribution=bins.map((c,i)=>`<div><span>${i===0?'&lt;2700':i===11?'3700+':2600+i*100+'–'+(2699+i*100)}</span><div><i style="width:${100*c/Math.max(...bins)}%"></i></div><strong>${num(c)}</strong></div>`).join('');
 const ww=d.outcomes;
 $('#content').innerHTML=titleLine('Current tournaments','Field insights','Results, testing coverage and reliability from the active field only.')+mapTabs()+`<div class="wrap">
 <div class="line wrapline" style="margin-bottom:14px"><a class="btn" href="#similarity/${S.k}">${ico('Layers3',17)} Observed Game Similarity</a><span class="hint">Compare the choices two engines made on the same boards.</span></div>
 <div class="kpis panel">${stat('Games played',num(d.official),pct(d.official,d.max)+' of '+num(d.max))+stat('Median games',num(median),'Range '+g[0]+'–'+g.at(-1))+stat('Finite ratings',fin+' / '+d.active,'Active-only fit')+stat('Engine fault losses',num(all),(100*all/d.official).toFixed(3)+'% of games')}</div>
 <div class="split equal"><section class="panel pad"><h2>Rating distribution</h2><p class="hint">Active-event refit · ${qualified.length} builds with ${defaultMin(S.k)}+ current games and finite Elo.</p><div class="distribution">${distribution}</div></section>
 <section class="panel pad"><h2>Game outcomes</h2><p class="hint">Each official game counts once, including forfeits.</p>
 <div class="ringarea"><div class="ring" style="--w:${100*ww[0]/d.official}%;--d:${100*(ww[0]+ww[1])/d.official}%"><div><strong>${pct(ww[0]+ww[1]/2,d.official)}</strong><small>White score</small></div></div>
 <div>${ww.map((n,i)=>`<div class="line"><span class="legend"><span><i style="--mark:var(--${['win','draw','loss'][i]})"></i>${['White wins','Draws','Black wins'][i]}</span></span><b>${num(n)} · ${pct(n,d.official)}</b></div>`).join('')}</div></div>
 <div class="stack">${Object.entries(d.endings).sort((a,b)=>b[1]-a[1]).map(([r,z])=>`<div class="line"><span>${reasons[d.reasons.indexOf(r)]}</span><b>${num(z)}</b></div>`).join('')}</div></section></div>
 ${checkSummary()}
 <section class="panel pad sectionGap" id="matches">${busy('Finding games of interest')}</section>
 <section class="panel sectionGap"><div class="head"><div><h2>Reliability record</h2><a href="#insights/${S.k}/reliability">Audit all attempts</a><p class="hint">${errors.length} builds with official fault losses. All remain in the ratings. Causes have not been assigned beyond the recorded ending.</p></div></div>
 <div class="scroller shorttable"><table><thead><tr><th>Engine</th><th>Games</th><th>Time forfeits</th><th>Crashes</th><th>Other faults</th><th>Fault losses</th><th>Rate</th></tr></thead><tbody>${errors.map(e=>{const a=act(e);return `<tr><td>${engineBtn(e)}</td><td>${num(a.g)}</td><td>${a.tf}</td><td>${a.issues.crash||0}</td><td>${a.fail-a.tf-(a.issues.crash||0)}</td><td>${a.fail}</td><td>${pct(a.fail,a.g)}</td></tr>`}).join('')}</tbody></table></div></section></div>`;
 const dom=$('#matches');getRows().then(rows=>{
  if(!dom.isConnected)return;
  const ranks={};const set=(name,v,g,caption)=>{if(!ranks[name]||ranks[name].v<v||ranks[name].v===v&&ranks[name].g[4]<g[4])ranks[name]={v,g,caption}};
  for(const z of rows){
   if(z[9]||z[3]>=5||z[7]<1)continue;
   const w=act(engine(z[z[2]===2?0:1])),l=act(engine(z[z[2]===2?1:0]));
   if(z[3]===0){
    set('Shortest checkmate',-z[7],z,z[7]+' plies');set('Longest checkmate',z[7],z,z[7]+' plies');
    if(l.g>=defaultMin(S.k)&&w.g>=defaultMin(S.k)&&w.elo!=null&&l.elo!=null)set('Largest upset',l.elo-w.elo,z,E(l.elo-w.elo)+' Elo')
   }else if(z[2]===1)set('Longest draw',z[7],z,z[7]+' plies')
   set('Longest game',z[7],z,z[7]+' plies')
  }
  dom.innerHTML=`<h2>Games worth a look</h2><p class="hint">Lengths include the book. Upsets use today’s active-event estimates for builds with ${defaultMin(S.k)}+ games, excluding forfeits. Ties show the most recent example.</p><div class="cards">${Object.entries(ranks).map(([label,{g,caption}])=>`<a href="#${gameLink(g)}"><span>${label}</span><strong>${caption}</strong><div>${h(engine(g[0]).n)}<br>${h(engine(g[1]).n)}</div><small>${ico('Play',14)} ${resultOf(g)} · Game ${g[5]}</small></a>`).join('')}</div>`
 }).catch(()=>{dom.innerHTML=errorBox()})
}
function methods(){
 const d=D(),fit=d.fit[0];
 $('#content').innerHTML=titleLine('Evidence & uncertainty','Testing method','Each clock has its own opponents, opening pairs and rating calculation.')+evidenceNav('method')+`<div class="wrap"><section class="panel pad">
 <div class="line wrapline"><h2>Where the numbers come from</h2><span class="tag">${date(d.stamp,true)} · ${d.stamp.slice(11,16)} CT</span></div>
 <div class="kpis">${stat('Active event',num(d.official),'Games in current standings')+stat('Retained',num(d.extra+d.missing),'Additional pool results')+stat('Rating Center',num(d.pool),'All official results')+stat('Complete pool pairs',num(d.pairs),num(d.pool-2*d.pairs)+' unmatched legs')}</div>
 <div class="progress"><i style="width:${100*d.official/d.max}%"></i></div><p class="hint">${pct(d.official,d.max)} of ${num(d.max)} scheduled games completed. A dated snapshot of Engine Arena ${d.version}. Figures do not update while this page is open.</p>
 </section><div class="split equal"><section class="panel pad copy"><h2>What is being tested?</h2>
 <p>Mark Young runs the Engine Arena Rating List (EARL) on an AMD Ryzen Threadripper 7970X. ${d.active} builds are entered in each double round robin. This clock uses ${where(S.k)}, with up to ${d.limit} games in parallel.</p>
 <p>The active events target one CPU thread per build and up to 1,024 MB of hash, subject to engine support. The build profile shows available evidence. Missing thread controls and unverified hardware are identified separately. Pondering, engine books and external tablebases are off. Built-in engine knowledge is allowed.</p>
 <h2>Opening pairs</h2><p>The GM book draws on openings played by strong human players on both sides. There is no engine evaluation threshold. Each pairing plays the same starting line with colors reversed. This controls color allocation without assuming that any position is perfectly equal.</p>
 <p>For these events, play continues to the recorded chess result or a fault. Official time forfeits, crashes, hangs and illegal moves count. Failed attempts replaced by an official attempt do not count twice.</p>
 <h2>Admission & retention</h2><p>The same rules apply regardless of how an engine was built. Different versions and settings keep their own identities. A replaced build does not hand its points to its successor.</p><p>${d.missing?`${num(d.extra)} games with retired entries remain in the pool and have moves. ${num(d.missing)} further results from earlier events have only a rating ledger here. Those games can affect pool ratings but have no replay. Some retained configurations used more than one thread. Choose “Active tournament only” for a separate calculation without retained games.`:'This clock has no additional retained game history in the current snapshot.'}</p></section>
 <section class="panel pad copy"><h2>How to read the list</h2><p>Rankings use an opponent-adjusted logistic Elo fit. Both scales fix Berserk 13 at 3586. The anchor sets the starting point of each scale. Compare gaps within each clock. Different time controls, machines and opponent groups can change them.</p>
 <p>Only complete, compatible color-reversed pairs enter this paired estimate. W / D / L and game counts include individual results even when the other leg has yet to finish. ${num(fit.used)} pairs contributed to the finite pool fit. Some one-sided records give no finite estimate. Unranked builds keep their results.</p>
 <h2>Which build is shown?</h2><p>Family leaders selects the highest eligible rating for each grouped engine name. Latest tested selects the eligible configuration with the most recent first recorded result. It may differ from the latest release. All builds shows each configuration separately. Family labels are for navigation, never for pooling scores. The separately authored Astra 6 benchmark has its own family, distinct from Semih Oezalp’s Astra releases.</p>
 <p>Default thresholds are 300 active games for Blitz and 50 for Bullet. These are display filters. They do not certify a rating. Ratings are ordered before rounding. Search and saved-only views retain their underlying ranks.</p>
 <h2>Uncertainty</h2><p>Intervals are approximate 95% sandwich estimates using opening pairs as samples. Compare uses the covariance of the two estimates. The fixed reference has no estimated error. A shared opening, related builds and catch-up scheduling can all affect uncertainty.</p><p>You can <a href="#lab/${S.k}">recalculate the ratings with a different field</a> and inspect the result. The broad round robins are still running. Targeted matches and separate predictive checks remain ahead. The complete edition is provisional.</p>
 <p>History charts reconstruct cumulative fits from today’s records using rating ledger dates. ${Object.keys(d.ledgerDates||{}).length?num(Object.keys(d.ledgerDates).length)+' games have a different official finish time after replacement. Archive and PGN dates use actual finishes. The evidence ZIP preserves both timestamps.':''} They can differ from what was displayed in prior weeks. Technical speeds use reported nodes divided by measured time in the active event. Different engines count nodes differently.</p></section></div>
 ${checkCard()}${checkSummary()}${conditionsHTML()}<section class="panel pad sectionGap"><div class="line wrapline"><div><h2>Check the evidence</h2><p class="hint">${num(d.official+d.extra)} scoresheets with ${num(d.plies)} half-moves passed legal replay and final-position checks.</p></div><a class="btn primary" href="#downloads/${S.k}">${ico('Download',17)} Downloads</a></div></section></div>`
}
function downloadPage(){
 const d=D(),k=S.k;
 $('#content').innerHTML=titleLine('Data library','Downloads','Games through '+asOfText(d.stamp)+'. Choose a clock to switch editions.')+`<div class="wrap">
 <div class="panel pad downloadIntro"><div class="line wrapline"><div><h2>Looking for an engine?</h2><p class="hint">The directory links to checked publisher pages. Download ratings, games and verification files from <a href="https://github.com/saintlouischess-eng/EARL/releases/tag/earl-2027-01-01-0220-ct" target="_blank" rel="noopener noreferrer">this edition on GitHub Releases</a>. You can also use the individual links below.</p></div><a class="btn primary" href="#directory/${k}">${ico('PackageOpen',17)} Engine downloads</a></div></div>
 <div class="downloadcards">
 ${[['csv','FileSpreadsheet','Ratings spreadsheet','Build, family, rating, uncertainty, games, results, configuration and active-event performance.'],['json','FileJson','Ratings & history','Rating Center estimates, current-event fits, dated trends and evidence fields for every available configuration.']].map(([ext,icon,name,body])=>`<section class="panel pad"><div class="kicker">${ico(icon,24)} ${ext}</div><h2>${name}</h2><p class="copy">${body}</p><a class="btn" href="downloads/EARL-${k}.${ext}" download>${ico('Download',16)} ${clName(k)} · ${num(d.items.length)} entries</a></section>`).join('')}
 ${d.files.map((f,i)=>`<section class="panel pad"><div class="kicker">${ico('FileArchive',24)} PGN.GZ</div><h2>${i?'Retained games':'Active tournament'}</h2><p class="copy">${num(f.games)} games · ${(f.size/1e6).toFixed(1)} MB. Standard game scores with build IDs, results, ECO and opening pair references.</p><div class="actions"><a class="btn primary" href="downloads/${f.file}" download>${ico('Download',16)} ${clName(k)} PGN</a>${button('checksum',ico('Copy',15)+' SHA-256','',`data-i="${i}" data-k="${k}"`)}</div></section>`).join('')}</div>
 <section class="panel pad sectionGap evidenceLink"><div class="line wrapline"><div><div class="kicker">${ico('ClipboardCheck',16)} Verify this edition</div><h2>Reproduce the ratings</h2></div><div class="actions"><a href="#lab/${S.k}" class="btn">Rating lab</a><a class="btn primary" href="downloads/EARL-${k}-evidence.zip" download>${ico('Download',16)} ${clName(k)} evidence ZIP</a></div></div>
 <p class="copy">All ${num(d.pool)} official results, including ${num(d.pool-2*d.pairs)} unmatched games. The ZIP contains the result ledger, opening moves, build identities, instructions and a standalone Node.js calculator. It reconstructs the list without reading the published ratings. The lab also runs the calculation in your browser.</p></section>
 ${tagDownloads()}<section class="panel pad copy sectionGap"><div class="line wrapline"><h2>Plain-text ratings</h2>${button('textList',ico('FileText',16)+' Save TXT')}</div><p>All active configurations at this clock, one line per build. Includes rating uncertainty, the official W / D / L record, opponent count and fitted samples.</p></section>
 <section class="panel pad copy sectionGap"><h2>Need a smaller selection?</h2><p>Filter the <a href="#games/${k}">game archive</a> by engine, opponent, opening or ending to save a custom PGN. Open a game for the tagged score with available clock times, search statistics and evaluations. The <a href="#rankings/${k}">rankings</a> and <a href="#openings/${k}">opening explorer</a> also export the filtered table.</p>
 <p><a href="downloads/EARL-calculators.zip" download>Rating calculator inputs</a> · Identical score records, settings and results for each model.</p>${FORWARD.results?'<p><a href="downloads/EARL-forward-check.zip" download>Forward test evidence</a> · Predictions, baseline ratings, full method and results for both clocks.</p>':''}<p>Unzip PGN.GZ files before importing into a chess GUI that needs plain PGN. ${d.missing?num(d.missing)+' rating-only results from earlier events have no moves and are excluded from the PGNs.':''}</p><p><a href="downloads/checksums.txt" download>Download file checksums</a></p></section>
 </div>`
}
function credits(){
 openDialog('About EARL',`<div class="copy"><p>Engine Arena Rating List · Provisional edition</p><p>Design, testing and direction by Mark Young. Development with OpenAI Codex. The gold knight masthead is an original AI illustration.</p>
 <section id="earlMoveCredits"><h3>Move similarity credits and history</h3><p><strong>Bruce Moreland</strong> — Documented an early chess program similarity experiment in 1999.</p><p><strong>Don Dailey</strong> — Released a move comparison tool in 2010 and developed SIM03, which measured how often engines chose the same move on shared test positions.</p><p><strong>Ferdinand Mosca</strong> — Developed MEA, the analysis tool Ed Schröder used as the foundation for SIMEX.</p><p><strong>Ed Schröder</strong> — Developed SIMEX as a successor to SIM03 and let testers supply their own positions in EPD files.</p><p><strong>Jean-Paul Vael (Ipmanchess)</strong> — Suggested duplicate review, shared lines and engine similarity for Studio. His testing and feedback helped shape Game Lab and the EARL explorer.</p><p><a href="https://chessprogramming.org/Engine_Similarity" target="_blank" rel="noopener noreferrer">History</a> · <a href="https://talkchess.com/viewtopic.php?t=37308" target="_blank" rel="noopener noreferrer">Dailey’s announcement</a> · <a href="https://rebel13.nl/misc/simex.html" target="_blank" rel="noopener noreferrer">SIMEX notes and credits</a></p></section><p>Chess pieces and app mark from Engine Arena, <a href="assets/engine-arena-GPL.txt">GPL-3.0</a>. Icons by <a href="assets/lucide-LICENSE.txt">Lucide</a>. Typography by <a href="assets/intertight-OFL.txt">Inter Tight</a>, <a href="assets/spacegrotesk-OFL.txt">Space Grotesk</a> and <a href="assets/ibmplexmono-OFL.txt">IBM Plex Mono</a>.</p>
 <p>Opening classifications use <a href="https://github.com/lichess-org/chess-openings/tree/48a8c0e733facfdc9a3723fe882e51ec28014074" target="_blank" rel="noopener">Lichess chess openings</a> (CC0). Small colored symbols identify families visually and are not official engine logos.</p>
 <p>Project and release references use saved installation records and public publisher pages. The <a href="https://computer-chess-index.github.io/cci/" target="_blank" rel="noreferrer">Computer Chess Index</a> and <a href="https://oge.nnadi.org/1/" target="_blank" rel="noreferrer">Chess Engine Catalog</a> helped identify repositories. They supply no EARL rating results.</p>
 <p>EARL uses published snapshots. The site has no access to the running tournaments. <a href="https://www.cloudflare.com/web-analytics/" target="_blank" rel="noopener noreferrer">Cloudflare Web Analytics</a> measures visits, page views and page performance without analytics cookies. Reports are private.</p></div>`)
}

;
'use strict';
/*
  EARL rating experiment, implemented from the paired likelihood and its
  sandwich variance. This function has no external dependencies and runs
  in one disposable worker. It receives no engine executables or paths.
  packed triples = White ID of game A, Black ID of game A, White's pair
  score in half-points after playing both colors (0, 1, 2, 3 or 4).
*/
function fitPairs(input) {
 const {field,ref,triples}=input,n=field.length,idx=new Map(field.map((a,i)=>[a,i]));
 const odds=x=>x>=0?1/(1+Math.exp(-x)):Math.exp(x)/(1+Math.exp(x));
 const forward=field.map(()=>[]),reverse=field.map(()=>[]),summary=field.map(()=>[0,0,0,0,0]);
 function edge(i,j){forward[i].push(j);reverse[j].push(i)}
 for(let k=0;k<triples.length;k+=3){
  const i=idx.get(triples[k]),j=idx.get(triples[k+1]),v=triples[k+2];
  if(i===undefined||j===undefined||i===j||v>4)throw Error('Invalid pair');
  if(v)edge(i,j);if(v<4)edge(j,i);summary[i][v]++;summary[j][4-v]++
 }
 const reach=(start,arcs)=>{const seen=new Set([start]);for(const i of seen)for(const j of arcs[i])seen.add(j);return seen};
 const center=idx.get(ref);
 if(center==null)throw Error('Choose a reference inside the field.');
 const out=reach(center,forward),into=reach(center,reverse);
 const members=field.filter((_,i)=>i!==center&&out.has(i)&&into.has(i));
 const dim=members.length,order=new Map(members.map((v,i)=>[v,i]));
 order.set(ref,dim);
 const pos=new Int32Array(triples.length/3),opp=new Int32Array(pos.length),response=new Float64Array(pos.length);
 let samples=0;
 for(let k=0;k<triples.length;k+=3){
  const a=order.get(triples[k]),b=order.get(triples[k+1]);
  if(a==null||b==null)continue;
  pos[samples]=a;opp[samples]=b;response[samples]=triples[k+2]/4;samples++
 }
 if(!dim||!samples)return {ok:false,reason:'No two-way path of scores connects this reference to the other builds. Add more opponents or choose a different reference.'};
 const vec=()=>new Float64Array(dim+1),arr=()=>new Float64Array(dim*dim),th=vec(),diag=vec(),grad=vec(),weight=new Float64Array(samples);
 function system(){
  diag.fill(0);grad.fill(0);
  for(let k=0;k<samples;k++){
   const a=pos[k],b=opp[k],p=odds(th[a]-th[b]),d=response[k]-p,w=p*(1-p);
   grad[a]+=d;grad[b]-=d;diag[a]+=w;diag[b]+=w;weight[k]=w
  }
  grad[dim]=0;diag[dim]=1
 }
 function inner(a,b){let v=0;for(let i=0;i<dim;i++)v+=a[i]*b[i];return v}
 // Solve only in the identified subspace. Zero curvature never receives an artificial prior.
 function direction(){
  const x=vec(),r=grad.slice(),w=vec(),p=vec();
  for(let j=0;j<dim;j++)p[j]=r[j]/diag[j];
  let d=inner(p,r);
  for(let step=0;step<dim*2+12;step++){
   w.fill(0);
   for(let k=0;k<samples;k++){
    const i=pos[k],j=opp[k],v=weight[k]*(p[i]-p[j]);w[i]+=v;w[j]-=v
   }
   const denom=inner(p,w);if(!(denom>0))return x;
   const alpha=d/denom;let next=0;
   for(let j=0;j<dim;j++){x[j]+=alpha*p[j];r[j]-=alpha*w[j];next+=r[j]*r[j]/diag[j]}
   if(next<1e-22)return x;
   for(let j=0;j<dim;j++)p[j]=r[j]/diag[j]+p[j]*next/d;
   d=next
  }
  throw Error('The fitted system is ill-conditioned. Try a larger field.')
 }
 function likelihoodChange(delta,step){
  let change=0;
  const loss=x=>Math.max(x,0)+Math.log1p(Math.exp(-Math.abs(x)));
  for(let k=0;k<samples;k++){
   const i=pos[k],j=opp[k],x=th[i]-th[j],d=(delta[i]-delta[j])*step;
   change+=response[k]*d-loss(x+d)+loss(x)
  }
  return change
 }
 let loops=0;
 for(;loops<45;loops++){
  system();if(Math.sqrt(inner(grad,grad))<1e-8)break;
  const step=direction();let size=1,largest=0;
  for(let i=0;i<dim;i++)largest=Math.max(largest,Math.abs(step[i]));
  if(largest<1e-9)break;
  while(size>1e-7&&likelihoodChange(step,size)<-1e-8)size*=.5;
  if(size<=1e-7)throw Error('Refit could not converge on a stable step.');
  for(let i=0;i<dim;i++)th[i]+=size*step[i]
 }
 if(loops>=45||!th.every(Number.isFinite))throw Error('No converged result. Add more opponents to the field.');
 const z=1.959963984540054,unit=400/Math.LN10,half=vec();
 if(samples>dim){
  // Cholesky factorization in place, with the reference dimension removed.
  const L=arr(),inv=arr();
  for(let i=0;i<dim;i++)L[i*dim+i]=diag[i];
  for(let k=0;k<samples;k++){const i=pos[k],j=opp[k];if(i<dim&&j<dim)L[Math.max(i,j)*dim+Math.min(i,j)]-=weight[k]}
  for(let i=0;i<dim;i++){
   const row=i*dim;
   for(let j=0;j<=i;j++){
    const base=j*dim;let v=L[row+j];
    for(let k=0;k<j;k++)v-=L[row+k]*L[base+k];
    if(j===i&&!(v>0))throw Error('The interval could not be identified.');
    L[row+j]=i===j?Math.sqrt(v):v/L[base+j]
   }
  }
  // Invert L by solving row by row. H inverse = inverse(L)' inverse(L).
  for(let i=0;i<dim;i++){
   const row=i*dim;inv[row+i]=1;const diagInv=1/L[row+i];
   for(let k=0;k<i;k++){
    const c=L[row+k],offset=k*dim;
    for(let j=0;j<=k;j++)inv[row+j]-=c*inv[offset+j]
   }
   for(let j=0;j<=i;j++)inv[row+j]*=diagInv
  }
  const H=arr();
  for(let i=0;i<dim;i++){
   const row=i*dim;
   for(let j=0;j<=i;j++){
    const v=inv[row+j],a=j*dim;
    for(let m=0;m<=j;m++)H[a+m]+=v*inv[row+m]
   }
  }
  for(let i=0;i<dim;i++)for(let j=0;j<i;j++)H[j*dim+i]=H[i*dim+j];
  const residual2=new Float64Array(samples);
  for(let k=0;k<samples;k++)residual2[k]=(response[k]-odds(th[pos[k]]-th[opp[k]]))**2;
  const row=vec();
  for(let j=0;j<dim;j++){
   row.set(H.subarray(j*dim,(j+1)*dim));let v=0;
   for(let k=0;k<samples;k++){const diff=row[pos[k]]-row[opp[k]];v+=residual2[k]*diff*diff}
   if(v>1e-20)half[j]=unit*z*Math.sqrt(v*samples/(samples-dim))
  }
 }
 return {ok:true,iterations:loops,samples,connected:dim+1,rows:field.map((id,i)=>{
  const j=order.get(id);
  return {id,value:j===undefined?null:th[j]*unit,err:j===undefined||!half[j]?null:half[j],counts:summary[i]}
 })}
}
function labWorkerSource(){
 return "'use strict';\n"+fitPairs.toString()+"\nself.onmessage=e=>{try{self.postMessage(fitPairs(e.data))}catch(err){self.postMessage({ok:false,reason:err.message})}}"
}

;
'use strict';
// Match the exact builds that completed BOTH halves of a reversed-color pair
// against every selected player. No intra-group games from either side.
function balancedField(games){
 const {field,clean}=lab,byOpponent=new Map();
 let dropped=0;
 for(let j=0;j<games.length;j++){
  const g=games[j],r=g[10];
  if(g[9]||r<=j||field.has(g[0])===field.has(g[1]))continue;
  const back=games[r];
  if(clean&&(g[3]>=5||back[3]>=5)){dropped++;continue}
  const first=field.has(g[0]),a=first?g[0]:g[1],b=first?g[1]:g[0],v=first?2+g[2]-back[2]:2+back[2]-g[2];
  if(!byOpponent.has(b))byOpponent.set(b,new Map());
  const map=byOpponent.get(b);
  // If a future schedule adds a rematch, never overweight that opponent.
  map.set(a,map.has(a)?null:{a,b,v,g0:g[11]?back[5]:g[5],g1:g[11]?g[5]:back[5]})
 }
 let kept=[];
 for(const [i,m]of byOpponent)if(m.size===field.size&&[...m.values()].every(Boolean))kept.push({i,m});
 const triples=[];
 for(const {m}of kept)for(const {a,b,v} of m.values())triples.push(a,b,v);
 const ids=[...field,...kept.map(o=>o.i)];
 return {input:{field:ids,ref:lab.ref,triples:Uint16Array.from(triples)},meta:{count:triples.length/3,kept,dropped,missing:0,omitted:0}}
}
function rawStanding(){
 const {meta,rows}=lab.report,shared=meta.kept.length;
 const totals=rows.map(r=>({r,points:r.counts.reduce((s,n,x)=>s+n*x/2,0)})).sort((a,b)=>b.points-a.points);
 const cap=2*shared,n=rows.length;
 const best=totals[0].points,lowest=totals.at(-1).points;
 return `<section class="panel pad sectionGap"><div class="line wrapline"><div><div class="kicker">Same opponents · both colors</div><h2>Matched scores</h2></div>${button('labBoardCSV',ico('FileDown',16)+' Game IDs & scores')}</div>
 <p class="hint">${n} builds each played ${num(cap)} games against the same ${num(shared)} opposing configurations. No games within either group enter this fit. Opening lines can differ between matches. Each selected build has one completed pair per opponent.</p>
 <div class="scroller"><table class="matchedTable"><thead><tr><th class="left">Build</th><th>Points</th><th>Score</th><th>Behind first</th><th>2–0</th><th>1½–½</th><th>1–1</th><th>½–1½</th><th>0–2</th></tr></thead><tbody>${totals.map(({r,points})=>`<tr><td class="left">${engineBtn(r.e)}</td><td class="elo">${points.toFixed(1)} / ${cap}</td><td>${pct(points,cap)}</td><td>${points<best?(best-points).toFixed(1):'—'}</td>${r.counts.slice().reverse().map(v=>`<td>${v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
 <p class="hint">The last five columns count opening pairs by their two-game score. The points range is ${(best-lowest).toFixed(1)}. Elo only uses the connected part of this field. All matched scores count above.</p></section>`
}
function matchedCSV(){
 const lines=[['Selected build','Selected ID','Opponent','Opponent ID','Points per pair','Game 1','Game 2','Time control','Snapshot']];
 for(const {i,m}of lab.report.meta.kept)for(const {a,v,g0,g1}of m.values())lines.push([engine(a).n,short(engine(a)),engine(i).n,short(engine(i)),v/2,g0,g1,tc(S.k),D().stamp]);
 csvExport('EARL-shared-pairs-'+S.k,lines)
}
function labAdvice(message,ticket,games){
 const n=lab.field.size,full=lab.all.length===n;
 let action=button('labPick','Edit field'),detail='';
 if(lab.balanced){
  action=button('labDirect','Use games within this field','primary')+action;
  detail='Every player must have completed a return game against each shared opponent. A smaller selection can give you more shared opponents.'
 }else if(!full&&n>1&&games){
  const {meta}=balancedField(games);
  if(meta.count){
   action=button('labMatch','Use '+num(meta.count*2)+' matched games','primary')+action;
   detail=`These ${n} builds did finish reversed-color pairs against ${num(meta.kept.length)} common opponents. You can compare their results on that shared field. This switches to active games only.`
  }
 }
 if(ticket.isConnected)$('#labResult').innerHTML=`<div class="panel sectionGap pad noField"><div class="kicker">Insufficient evidence for this field</div><h2>${h(message)}</h2><p class="hint">${h(detail)}</p><div class="actions">${action}</div></div>`
}
function setMatched(enabled){
 if(enabled&&labIDs().some(e=>!e.active)){labControls();return toast('Common-field refits require active builds.')}lab.balanced=enabled;if(enabled)lab.band=0;
 if(enabled&&lab.source==='pool'){
  lab.source='event';lab.all=D().items.filter(e=>e.active);lab.field=new Set(labIDs().map(e=>e.i));
  if(lab.field.size<2){lab.field=new Set(lab.all.map(e=>e.i));lab.preset='all';lab.balanced=false;toast('Select at least two active builds.')}
 }
 labControls();runLab()
}
document.addEventListener('click',e=>{
 const a=e.target.closest('[data-a]')?.dataset.a;
 if(a==='labMatch')setMatched(true);
 if(a==='labDirect')setMatched(false);
 if(a==='labBoardCSV')matchedCSV()
});
document.addEventListener('change',({target:t})=>{
 if(t.dataset.s==='labBalance')setMatched(t.checked)
});

;
'use strict';
let lab=null,labWorker=null;
const labSorts=[['rank','Lab ranking'],['swing','Biggest changes'],['gain','Largest gains'],['decline','Largest drops'],['pairs','Most pairs'],['name','Engine name']];
const labData=e=>lab.source==='pool'?e.pool:eventStats(e);
function endLab(){if(labWorker){labWorker.terminate();labWorker=null}}
function labPage(params){
 const includesHistory=S.k==='blitz'&&params.get('base')==='pool'&&params.get('against')!=='shared',all=D().items.filter(x=>x.active||x.withdrawn||includesHistory);
 let chosenIDs=new Set((params.get('field')||'').split(',')),isRemove=params.get('rule')==='omit';
 const field=new Set(all.filter(e=>!params.has('field')||chosenIDs.has(short(e))!==isRemove).map(e=>e.i));
 const ref=readID(params.get('ref'))?.i??D().anchor;
 lab={k:S.k,band:['200','400'].includes(params.get('band'))&&params.get('against')!=='shared'?+params.get('band'):0,balanced:params.get('against')==='shared',source:includesHistory?'pool':'event',all,field,ref,clean:params.get('clean')==='1',sort:'rank',q:'',page:1,report:null,preset:params.has('field')?'custom':'all'};
 $('#content').innerHTML=titleLine('Build your own field','Rating lab','Pick the opponents and a reference. Recalculate the list from their completed opening pairs. The full tournament fit includes games played by withdrawn builds.')+`<div class="wrap"><section class="panel pad labControls"><div id="labSettings"></div></section><div id="labResult" aria-live="polite"></div></div>`;
 const known=new Set(all.map(short));const missing=params.has('field')&&[...chosenIDs].some(id=>!known.has(id));
 const invalidRef=params.has('ref')&&(!readID(params.get('ref'))||!field.has(ref));
 labControls();
 if(missing||field.size<2||invalidRef){$('#labResult').innerHTML='<div class="panel sectionGap">'+empty('Check the selected builds','At least one requested build or reference is unavailable in this field. Select the builds explicitly before recalculating.',button('labPick','Edit field'))+'</div>';return}
 runLab()
}
function labIDs(){return lab.all.filter(e=>lab.field.has(e.i))}
function labControls(){
 let field=labIDs();
 if(!lab.field.has(lab.ref))lab.ref=[D().anchor,defaultEngines()[0]?.i,...field.slice().sort((a,b)=>labData(b).g-labData(a).g).map(e=>e.i)].find(i=>lab.field.has(i));
 const view=field.slice().sort(byName),n=field.length;
 $('#labSettings').innerHTML=`<div class="line wrapline"><h2>Experiment settings</h2><span class="tag">Private calculations · ${clName(S.k)}</span></div>
 <div class="labSettings">
 <div><span>Game source</span>${S.k==='blitz'?select('labBase','Included games',lab.source,[['event','Active tournament'],['pool','Rating Center · with history']]):'<strong class="mutefield">Active tournament</strong>'}</div>
 <div><span>Field</span>${select('labSet','Field preset',lab.preset,[['all','Full field'],['first','Family leaders'],['top10','Top 10 families'],['top25','Top 25 families'],['top50','Top 50 families'],['compare','From Compare'],['saved','Saved engines'],['custom','Custom selection']])}</div>
 <div><span>Included builds</span>${button('labPick',ico('SlidersHorizontal',16)+n+' of '+lab.all.length+' selected')}</div>
 <div><span>Reference for gaps</span>${select('labRef','Reference for gaps',lab.ref,view.map(e=>[e.i,e.n]))}</div>
 </div><div class="line wrapline"><div class="labOptions">${lab.balanced?'':select('labBand','Maximum gap in the original fit',lab.band,[[0,'All rating gaps'],[200,'Within 200 Elo'],[400,'Within 400 Elo']])}<label class="check"><input type="checkbox" data-s="labBalance" ${lab.balanced?'checked':''} ${(n===lab.all.length||field.some(e=>!e.active))&&!lab.balanced?'disabled':''}> Compare only against common opponents in the active event${field.some(e=>!e.active)?' (active builds required)':''}</label><label class="check"><input type="checkbox" data-s="labClean" ${lab.clean?'checked':''}> Omit both games if either leg ended in an engine fault</label></div>
 <div class="actions">${button('labReset','Reset','ghost')}${button('labRun',ico('RefreshCw',16)+' Recalculate','primary','id="labRun" '+(n<2?'disabled':''))}</div></div>
 <div id="labWarning" class="hint" ${n>=2?'hidden':''}>Select at least two builds with games against one another.</div>`
}
function labPreset(choice){
 if(choice==='custom'){labPicker();return}
 let rows=lab.all;
 if(choice==='compare'||choice==='saved'){
  const set=choice==='compare'?new Set(S.picks.length?S.picks:S.lastCompared||[]):S.stars;
  const unavailable=[...set].filter(id=>!lab.all.some(x=>x.id===id));
  if(unavailable.length){
   labControls();const note=$('#labWarning');note.hidden=false;
   const allPresent=[...set].every(id=>readID(id));
   note.textContent='The field is unchanged. '+unavailable.length+' selected build'+(unavailable.length===1?' is':'s are')+' unavailable here. ';
   if(allPresent&&S.k==='blitz'&&lab.source==='event'){
    const link=document.createElement('a');link.href='#lab/blitz?base=pool&rule=keep&field='+[...set].map(id=>id.slice(0,12)).join(',')+(lab.clean?'&clean=1':'')+(lab.band?'&band='+lab.band:'');link.textContent='Use all selected builds with Rating Center';note.append(link)
   }else note.append('Choose the clock that contains these configurations.');
   return
  }
  rows=rows.filter(x=>set.has(x.id));
  if(rows.length<2){toast('Choose two or more builds in '+(choice==='compare'?'Compare':'Saved')+' first.');labControls();return}
 }else if(choice!=='all'){
  const used=new Set();
  rows=rows.filter(e=>e.active&&eventStats(e).g>=defaultMin(S.k)&&labData(e).elo!=null).sort((a,b)=>labData(b).elo-labData(a).elo).filter(e=>{
   let key=fam(e);if(used.has(key))return false;used.add(key);return true
  });
  if(choice.startsWith('top'))rows=rows.slice(0,+choice.slice(3))
 }
 if(choice==='all')lab.balanced=false;lab.preset=choice;lab.field=new Set(rows.map(e=>e.i));
 lab.ref=lab.field.has(D().anchor)?D().anchor:rows[0]?.i;
 labControls();labDirty()
}
function labDirty(){
 endLab();lab.report=null;
 $('#labResult').innerHTML=`<section class="panel sectionGap pad labEmpty"><div class="line wrapline"><div><h2>${lab.field.size} builds selected</h2><p class="hint">Recalculate to see the effect of the new settings. Each opening pair stays together.</p></div>${button('labRun','Run experiment','primary',lab.field.size<2?'disabled':'')}</div></section>`
}
function labPicker(){
 const draft=new Set(lab.field),all=lab.all.slice().sort(byName);
 openDialog('Choose the field',`<input id="fieldQuery" type="search" aria-label="Filter the field" placeholder="Engine, version or configuration" autofocus autocomplete="off">
 <div class="line wrapline chooseActions"><div><span class="tag" id="selectedCount"></span></div><div class="actions"><button id="addFound">Select matches</button><button id="hideFound">Exclude matches</button></div></div>
 <div id="draftRows"></div><div class="line wrapline"><button id="noneDraft">Clear all</button><div class="actions">${button('dismiss','Cancel')}<button class="btn primary" id="saveDraft">Use this field</button></div></div>`,'selection');
 const q=$('#fieldQuery'),box=$('#draftRows');
 let rows;
 const update=()=>{$('#selectedCount').textContent=draft.size+' selected';$('#saveDraft').disabled=draft.size<2};
 function fill(){
  const terms=q.value.toLowerCase().trim().split(/\s+/);
  rows=all.filter(e=>terms.every(p=>searchTerm(e,p))).sort((a,b)=>Number(b.n.toLowerCase()===terms.join(' '))-Number(a.n.toLowerCase()===terms.join(' ')));
  box.innerHTML=rows.map(e=>`<label><input type="checkbox" data-build="${e.i}" ${draft.has(e.i)?'checked':''}>${emblem(e,28)}<span>${h(e.n)}<small>${num(labData(e).g)} games · ${e.active?'Active':'Retained'}</small></span><strong>${E(labData(e).elo)}</strong></label>`).join('')||empty('No matches');
  update()
 }
 box.onchange=({target:t})=>{if(!t.dataset.build)return;t.checked?draft.add(+t.dataset.build):draft.delete(+t.dataset.build);update()};
 q.oninput=fill;$('#addFound').onclick=()=>{rows.forEach(e=>draft.add(e.i));fill()};
 $('#hideFound').onclick=()=>{rows.forEach(e=>draft.delete(e.i));fill()};
 $('#noneDraft').onclick=()=>{draft.clear();fill()};
 $('#saveDraft').onclick=()=>{lab.field=draft;lab.preset='custom';closeDialog();labControls();labDirty()};
 fill();q.focus()
}
function labLink(){
 let params=new URLSearchParams({base:lab.source});if(engine(lab.ref))params.set('ref',short(engine(lab.ref)));
 if(lab.band)params.set('band',lab.band);if(lab.clean)params.set('clean','1');if(lab.balanced)params.set('against','shared');
 if(lab.field.size!==lab.all.length){
  const remove=lab.field.size>lab.all.length/2;
  params.set('rule',remove?'omit':'keep');
  params.set('field',lab.all.filter(e=>lab.field.has(e.i)!==remove).map(short).join(','))
 }
 return '#lab/'+S.k+'?'+params
}
function labInput(games){
 const triples=[],{field,ref,clean,source}=lab;let omitted=0,missing=0,outside=0;
 for(let i=0;i<games.length;i++){
  const g=games[i],j=g[10];
  if(g[9]&&source!=='pool'||!field.has(g[0])||!field.has(g[1]))continue;
  if(j<0){missing++;continue}
  if(j<i)continue;
  const other=games[j];if(lab.band){let x=labData(engine(g[0])).elo,y=labData(engine(g[1])).elo;if(x==null||y==null||Math.abs(x-y)>lab.band){outside++;continue}}
  if(clean&&(g[3]>=5||other[3]>=5)){omitted++;continue}
  triples.push(g[0],g[1],2+g[2]-other[2])
 }
 return {input:{field:[...field],ref,triples:Uint16Array.from(triples)},meta:{omitted,missing,outside,count:triples.length/3}}
}
async function runLab(){
 if(lab.field.size<2)return;
 endLab();lab.report=null;lab.q='';lab.page=1;lab.sort='rank';
 const result=$('#labResult');result.innerHTML=`<div id="fitting">${busy('Refitting completed pairs and calculating uncertainty')}</div>`;
 const ticket=$('#fitting');
 history.replaceState(null,'',labLink());
 const failed=(msg)=>{if(ticket.isConnected)result.innerHTML=`<section class="panel sectionGap">${empty('Fit unavailable',h(msg),button('labPick','Edit field'))}</section>`};
 try{
  const games=await getRows();if(!ticket.isConnected)return;
  const {input,meta}=lab.balanced?balancedField(games):labInput(games);
  if(meta.count<1){labAdvice(lab.balanced?'No opponents have completed pairs against every selected build yet.':'No games between the selected builds have formed a complete pair.',ticket,games);return}
  const url=URL.createObjectURL(new Blob([labWorkerSource()],{type:'application/javascript'}));
  let worker;try{worker=new Worker(url)}finally{URL.revokeObjectURL(url)}
  labWorker=worker;
  worker.onmessage=({data})=>{
   worker.terminate();if(!ticket.isConnected)return;labWorker=null;
   if(!data.ok)return labAdvice(data.reason,ticket,games);
   displayLab(data,meta)
  };
  worker.onerror=()=>{worker.terminate();failed('This browser could not start the local calculator.')};
  worker.postMessage(input,[input.triples.buffer])
 }catch(err){console.error(err);failed('The local game ledger could not be read.')}
}
function displayLab(data,meta){
 const ref=engine(lab.ref),refE=labData(ref).elo,shift=lab.ref===D().anchor?3586:0;
 const rows=data.rows.filter(r=>lab.field.has(r.id)).map(r=>{
  const e=engine(r.id),old=labData(e).elo,base=refE==null||old==null?null:old-refE;
  const count=r.counts.reduce((a,b)=>a+b,0);
  return {...r,e,base,change:base==null||r.value==null?null:r.value-base,pairs:count,display:r.value==null?null:r.value+shift}
 }).sort((a,b)=>(b.value??-Infinity)-(a.value??-Infinity)||byName(a.e,b.e));
 let rank=0;
 for(let i=0;i<rows.length;i++){
  if(!i||rows[i].value!==rows[i-1].value)rank=i+1;
  rows[i].rank=rows[i].value==null?null:rank
 }
 const control=lab.field.size===lab.all.length&&!lab.clean&&!lab.balanced&&!lab.band,vals=rows.filter(r=>r.change!=null).map(r=>Math.abs(r.change)),mx=vals.length?Math.max(...vals):null;
 lab.report={rows,data,meta,ref,shift};
 const check=control&&mx!==null&&mx<.0001&&data.connected===D().fit[lab.source==='pool'?0:1].finite;
 $('#labResult').innerHTML=`<section class="panel sectionGap"><div class="head wrapline"><div><div class="kicker">${check?ico('CircleCheck',15)+' Full field reproduced':lab.balanced?'Common opponents · active event':'Experimental refit'}</div>
 <h2>${h(ref.n)} at ${shift}</h2></div><div class="actions">${button('share',ico('Link2',15)+' Copy link')}${button('labCSV',ico('FileDown',15)+' Export result')}</div></div>
 <div class="labInfo"><div class="kpis">${stat('Builds in fit',data.connected+' / '+data.rows.length,lab.balanced?num(rows.length)+' selected · '+num(meta.kept.length)+' opponents':'Two-way scoring paths')+stat('Complete pairs',num(meta.count),lab.balanced?num(meta.count*2)+' matched games':num(meta.missing)+' unmatched legs held out')+stat('Fitted pairs',num(data.samples),lab.balanced?'Finite estimates only':num(meta.omitted)+' fault pairs omitted')+stat(control?'Largest gap difference':'Largest gap change',mx==null?'—':mx<.01?'&lt;0.01 Elo':mx.toFixed(1)+' Elo','vs. '+(lab.source==='pool'?'Rating Center':'active field'))}</div>
 <p class="hint">${lab.band?num(meta.outside)+' pairs were outside ±'+lab.band+' Elo or lacked a finite starting estimate. ':''}${check?'The local fit reproduces the full field’s gaps to within 0.0001 Elo. ':''}Gaps use the same reference before and after. The 95% interval applies to the new gap. The lab includes small samples. A change in Elo can reflect the opponent mix and sampling noise. ${data.rows.length-data.connected?num(data.rows.length-data.connected)+' builds lack a finite path to the reference. ':''}This experiment leaves EARL’s lists unchanged.</p></div>
 <div class="tools wrapline"><div class="searchBox">${ico('Search')}<input id="labSearch" type="search" placeholder="Search the result" aria-label="Search the result"></div>${select('labSort','Result order',lab.sort,labSorts)}<span class="push minor" id="labCount"></span></div>
 <div id="labTable"></div></section>${lab.balanced?rawStanding():''}
 <details class="panel pad technical sectionGap"><summary>How to interpret the experiment</summary><div class="copy"><p>The default uses completed pairs within the selected field. The common-opponents option restricts the evidence to one pair per selected build against each shared opponent, with the other active games held out. The optional rating bands use the starting fit to select opponents before recalculation. A pair contributes 0, ¼, ½, ¾ or 1 of its two possible points. Each build needs a path of nonzero scores to the reference in both directions. A perfectly one-sided record can leave a build unranked.</p><p>The solver fits the logistic Elo model and estimates uncertainty from the variability of whole pairs. Pair counts include complete pairs against unranked builds. Only pairs with finite ratings for both sides enter the numerical fit. An interval may be unavailable for a tiny or perfectly uniform sample.</p><p>Family presets take the highest-rated active build per family above ${defaultMin(S.k)} games in the active tournament, using the chosen source. All versions remain distinct in the custom picker. Removing pairs with faults is for sensitivity analysis. Official results include those games.</p><p>Comparing a hand-picked field can change both the estimates and their precision. These results are descriptive. The panel does not test the statistical significance of a change between two overlapping fits.</p></div></details>`;
 labTable()
}
function labTable(){
 const {rows,shift,ref}=lab.report;
 const q=lab.q.trim().toLowerCase(),shown=rows.filter(x=>searchText(x.e).includes(q));
 if(lab.sort!=='rank')shown.sort((a,b)=>{
  if(lab.sort==='name')return byName(a.e,b.e);
  if(lab.sort==='pairs')return b.pairs-a.pairs;
  if(a.change==null||b.change==null)return Number(a.change==null)-Number(b.change==null);
  return lab.sort==='swing'?Math.abs(b.change)-Math.abs(a.change):lab.sort==='gain'?b.change-a.change:a.change-b.change
 });
 let pg=lab.page=Math.min(lab.page,Math.max(1,Math.ceil(shown.length/25)));
 $('#labCount').textContent=shown.length+' builds';
 $('#labTable').innerHTML=shown.length?`<div class="scroller"><table class="labtable"><thead><tr><th>Rank</th><th class="left">Build</th><th>${shift?'Refit Elo':'Score'}</th><th>Before gap</th><th>New gap</th><th>95% gap interval</th><th>Change</th><th>Pairs</th><th>Field</th></tr></thead>
 <tbody>${shown.slice((pg-1)*25,pg*25).map(r=>`<tr class="${r.id===ref.i?'chosen':''}"><td>${rankTag(r.rank)}</td><td class="left">${engineBtn(r.e)}</td><td class="elo">${shift?E(r.display):pct(r.counts.reduce((n,x,i)=>n+i*x,0),4*r.pairs)}</td><td>${signed(r.base)}</td><td>${signed(r.value)}</td><td>${r.err?signed(r.value-r.err)+' to '+signed(r.value+r.err):r.id===ref.i?'Reference':'—'}</td><td class="${r.change>.05?'pos':r.change<-.05?'neg':''}">${r.change==null?'—':Math.abs(r.change)<.05?'0.0':signed(r.change)}</td><td title="Pairs scoring 0, ½, 1, 1½ or 2 points: ${r.counts.join(' / ')}">${num(r.pairs)}</td><td>${r.id===ref.i?'<span class="tag">Fixed</span>':button('labOmit','Exclude','ghost',`data-i="${r.id}" ${rows.length===2?'disabled':''} aria-label="Exclude ${h(r.e.n)}"`)}</td></tr>`).join('')}</tbody></table></div>${pagebar(shown.length,pg,25,'labPage')}`:empty('No matching builds')
}
function exportLab(){
 const {rows,ref,shift}=lab.report;
 csvExport('EARL-lab-'+S.k,[['Rank','Build','Configuration','Time control','Base','Against','Max Elo gap','Fault pairs removed','Reference','Reference Elo','Refit Elo','Before gap','Refit gap','95% half-width','Change','Pairs','0 pts','0.5 pts','1 pt','1.5 pts','2 pts','Snapshot'],...rows.map(r=>[r.rank,r.e.n,r.e.id,tc(S.k),lab.source,lab.balanced?'Shared opponents':'Within field',lab.band||'all',lab.clean,ref.n,shift,r.display,r.base,r.value,r.err,r.change,r.pairs,...r.counts,D().stamp])])
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-a^="lab"]');if(!b||S.view!=='lab')return;
 const {a,i}=b.dataset;
 if(a==='labPick')labPicker();
 if(a==='labRun')runLab();
 if(a==='labReset')route('lab/'+S.k);
 if(a==='labCSV')exportLab();
 if(a==='labPage'){lab.page=+i;labTable();$('#labSearch').scrollIntoView()}
 if(a==='labOmit'&&+i!==lab.ref){lab.field.delete(+i);lab.preset='custom';labControls();runLab();$('.labControls').scrollIntoView()}
});
document.addEventListener('input',({target:t})=>{if(t.id==='labSearch'){lab.q=t.value;lab.page=1;labTable()}});
document.addEventListener('change',({target:t})=>{
 const key=t.dataset.s;if(!key?.startsWith('lab'))return;
 if(key==='labBase'){
  if(!lab.field.size||!engine(lab.ref)){t.value=lab.source;return toast('Select available builds and a reference before changing the data source.')}
  if(t.value==='event'&&((!engine(lab.ref).active&&!engine(lab.ref).withdrawn)||lab.field.size!==lab.all.length&&labIDs().some(e=>!e.active&&!e.withdrawn))){t.value=lab.source;return toast('Remove retained entries before choosing the active field.')}const args=new URLSearchParams(labLink().split('?')[1]||'');args.set('base',t.value);if(lab.field.size!==lab.all.length){args.set('rule','keep');args.set('field',labIDs().map(short).join(','))}else{args.delete('field');args.delete('rule')}route('lab/'+S.k+'?'+args)}
 if(key==='labSet')labPreset(t.value);
 if(key==='labBand'){lab.band=+t.value;labDirty()}
 if(key==='labClean'){lab.clean=t.checked;labDirty()}
 if(key==='labRef'){lab.ref=+t.value;labDirty()}
 if(key==='labSort'){lab.sort=t.value;lab.page=1;labTable()}
});

;
'use strict';
'use strict';
// Dated EARL record book. Data is fetched only when this tab is opened.
const recordBook=(()=>{
 const groups={'Classics':'Trophy','Giant killers':'Target','Turnarounds':'ChartSpline','Tactics':'Swords','Pawns':'ChessKnight','Rare mates':'Star','Mating patterns':'LayoutGrid','Endgames':'Timer','Tablebases':'Database','Curiosities':'Dices','Engine room':'Cpu','Pairs':'Repeat2','Openings':'BookOpen','Streaks':'TrendingUp','Hall of shame':'ShieldAlert'};
 const picks=['caprun','ep','upset','queens','quick','mate1','bestunder','barrage','sac','mirror','long','counter','promb','royalfork','double','mate0','rescue','splitblack','tbthrow'];
 let b=null,loop=null,searchTimer=null;
 const nick=k=>k==='blitz'?'Blitz':'Bullet',W=(k,i)=>EDITION[k].items[i],ename=(k,i)=>W(k,i).n;
 const metaFor=a=>b.books.find(o=>o.info.k===a.k);
 const lineFor=a=>metaFor(a).lines?.[a.r[1]];
 const lineName=a=>lineFor(a).slice(0,2).join(' · ');
 const sideName=(a,s)=>ename(a.k,a.r[5+s]);
 const main=a=>a.r[3]>=0?sideName(a,a.r[3]):sideName(a,0)+' vs '+sideName(a,1);
 const shortName=a=>a.r[3]>=0?main(a):W(a.k,a.r[5]).f+' vs '+W(a.k,a.r[6]).f;
 const res=a=>['0–1','½–½','1–0'][a.r[7]];
 const desc=a=>sideName(a,0)+'  '+res(a)+'  '+sideName(a,1);
 const key=a=>a.k+'-'+a.r[1],sort=(a,c)=>c.r[0]-a.r[0]||a.r[4]-c.r[4]||a.r[1]-c.r[1];
 const clockDate=a=>date(a.r[4],true);
 function value(r,v){
  v=Math.abs(v);
  if(r.unit==='event')return '1 game';
  if(r.unit==='%')return v.toFixed(1)+'%';
  if(r.unit==='cp')return (v/100).toFixed(2)+' pawns';
  if(r.unit==='ms')return (v/1000).toFixed(2)+' s';
  if(r.unit==='ply')return 'Ply '+v;
  if(r.unit==='depth')return 'Depth '+v;
  if(r.unit==='plies')return num(v)+' plies';
  return num(Math.round(v))+' '+r.unit
 }
 const measure=(r,item)=>r.unit==='event'?num(r.count)+(r.count===1?' game':' games'):value(r,item.r[0]);
 const day=Math.floor(Date.now()/86400000);
 function stop(){clearInterval(loop);loop=null}
 function leave(){stop();clearTimeout(searchTimer);b=null}
 function tabUrl(code='',a=null){
  let s='#records/'+b.scope+(code?'/'+code:'');
  const q=new URLSearchParams();
  if(a){q.set('clock',a.k);q.set('id',a.r[1])}
  if(b.search)q.set('find',b.search);
  return s+(q.size?'?'+q:'')
 }
 const wrap=(k,r)=>({k,r});
 function combine(code){
  let info=b.books[0].records[code],list=[],history=[],count=0,seen=new Set(),ties=0;
  const sample=!!b.search;
  for(const book of b.books){
   const k=book.info.k,R=book.records[code];
   if(sample){
    for(const i of b.matches[k]){
     const e=b.personal?.[k]?.[code]?.[i];
     if(e&&!seen.has(k+'-'+e[1])){seen.add(k+'-'+e[1]);list.push(wrap(k,e))}
    }
   }else{
    count+=R.count;
    list.push(...R.top.map(row=>wrap(k,row)));
    history.push(...R.history.map(row=>wrap(k,row)))
   }
  }
  list.sort(sort);
  if(sample)count=list.length;
  const first=list[0],last=[];
  for(const a of history.sort((x,y)=>x.r[4]-y.r[4]||sort(x,y))){
   if(!last.length||a.r[0]>last.at(-1).r[0])last.push(a)
  }
  if(first&&!sample)for(const book of b.books){
   const r=book.records[code];if(r.top[0]?.[0]===first.r[0])ties+=r.ties
  }
  const changed=b.books.map(o=>o.records[code].cause).filter(Boolean);
  const newBest=first&&b.books.find(o=>o.info.k===first.k)?.info.previous;
  return {...info,code,first,top:list.slice(0,10),count,ties,history:last.reverse(),changed,fresh:!sample&&(changed.length>0||!!newBest&&first.r[4]*1000>Date.parse(newBest))}
 }
 function collect(){
  b.matches={};const search=b.search.toLowerCase();
  for(const k of b.keys)b.matches[k]=EDITION[k].items.filter(e=>searchText(e).includes(search)).map(e=>e.i);
  b.rows=Object.keys(b.books[0].records).map(combine)
 }
 function priority(r){const i=picks.indexOf(r.code);return i<0?500:i}
 const trophy=r=>ico(groups[r.group]||'Trophy',18);
 
 function listing(){
  let rows=b.rows.filter(r=>b.search?!!r.first:true);
  const q=b.filter.toLowerCase();
  if(q)rows=rows.filter(r=>(r.title+' '+r.note+' '+r.group+' '+r.code+' '+({'upset':'biggest upset win','ep':'e.p. en passant','caprun':'consecutive captures most captures in a row','long':'longest game','quick':'fastest checkmate','rescue':'greatest comeback'}[r.code]||'')).toLowerCase().includes(q));
  if(b.group!=='All')rows=rows.filter(r=>r.group===b.group);
  if(b.mode==='new')rows=rows.filter(r=>r.fresh);
  if(b.mode==='rare')rows=rows.filter(r=>r.unit==='event'&&r.first);
  if(b.mode==='open')rows=rows.filter(r=>!r.first);
  if(b.mode==='fame')rows=rows.filter(r=>['wins','unbeaten','upset','sweepgap','rescue','hold','escape','sac','bestunder','slayer','topple','tbconvert','black','sf'].includes(r.code));
  if(b.mode==='shame')rows=rows.filter(r=>['squeeze','tbthrow','losses','flagmat','flag','fault'].includes(r.code));
  rows.sort((r,t)=>b.mode==='rare'?r.count-t.count:b.mode==='new'?t.first.r[4]-r.first.r[4]:b.order==='name'?r.title.localeCompare(t.title):b.order==='recent'?(t.first?.r[4]||0)-(r.first?.r[4]||0):priority(r)-priority(t));
  b.filtered=rows;
  $('#rbTotal').textContent=rows.length+' of '+b.rows.length;
  $('#rbGrid').innerHTML=rows.map(r=>{let a=r.first;
   return `<button class="rbCard ${b.current?.code===r.code?'chosen':''}" data-rb="card" data-key="${r.code}" ${a?'':'disabled'}><span class="rbMeta">${trophy(r)} ${h(r.group)} ${r.fresh?'<i>NEW</i>':''}${a?ico('Play',16):''}</span>
   <strong>${h(r.title)}</strong><span class="rbNumber">${a?h(measure(r,a)):'Still waiting'}</span><span class="rbExplain">${h(r.note)}</span>
   <span class="rbFoot">${a?`<span title="${h(r.group==='Openings'?lineName(a):main(a))}">${h(r.group==='Openings'?lineName(a):main(a))}</span><small>${nick(a.k)} · ${r.kind}${r.ties>1&&r.unit!=='event'?' · '+num(r.ties)+' tied':''}</small>`:`<span>No occurrence yet</span>`}</span></button>`
  }).join('')||empty('No matching records','Try a different category or build.');
 }
 function controls(){
  $('#rbModes').innerHTML=[['all','All records'],['new','New records'],['fame','Hall of Fame'],['shame','Hall of Shame'],['rare','Rare events'],['open','Still waiting']].filter(a=>!b.search||!['open','new','rare'].includes(a[0])).map(([id,name])=>`<button data-rb="mode" data-key="${id}" aria-pressed="${b.mode===id}">${name}</button>`).join('');
  $('#rbCaption').textContent=b.search?'Personal bests • one result per matching build per record. Shared games count once.':b.mode==='new'?'New or revised marks since the previous snapshot of each clock. See Edition history for rating changes.':b.mode==='rare'?'Rarest first • each matching game counts once per category.':b.mode==='open'?'No qualifying game in this snapshot. Who will be first?':'Select a record to watch the moment and explore the leaderboard.';
 }
 function leader(){
  const r=b.current;
  const past=b.past&&r.history.length>1, entries=past?r.history:r.top;
  $('#rbSide').innerHTML=`<div class="rbTabs"><button data-rb="top" aria-pressed="${!past}">${b.search?'Personal bests':r.unit==='event'?'First sightings':'Top 10'}</button>${r.history.length>1?`<button data-rb="history" aria-pressed="${past}">History · ${r.history.length}</button>`:''}<button data-rb="csv" title="Export this list" aria-label="Export this list">${ico('Download',16)}</button></div><div class="rbStandings">${entries.map((a,i)=>{
   const label=past?clockDate(a):r.unit==='event'?('#'+a.r[1]):value(r,a.r[0]);
   const held=past?Math.floor(((i?entries[i-1].r[4]*1000:Math.max(...b.books.map(o=>Date.parse(o.info.stamp))))-a.r[4]*1000)/86400000):0;
   return `<button data-rb="pick" data-key="${i}" aria-current="${key(a)===key(b.item)}" title="${h(desc(a))}"><span>${i+1}</span><div><b>${h(r.group==='Openings'?lineName(a):shortName(a))}</b><small>${nick(a.k)} · ${past?(value(r,a.r[0])+' · '+(held?held+'d':'<1d')):clockDate(a)}</small></div><em>${h(label)}</em></button>`
  }).join('')}</div>`;
 }
 function fullLink(a,r,ply,auto=false){
  const q=new URLSearchParams({record:r.code,focus:a.r[2],ply,pair:r.pair?'1':'0',from:b.scope});
  if(auto)q.set('auto','1');
  return '#game/'+a.k+'/'+a.r[1]+'?'+q
 }
 function player(a,s){
  const e=W(a.k,a.r[5+s]),elo=e.pool.elo;
  return `<div class="rbPlayer"><i class="pieceDot ${s?'black':''}"></i><span title="${h(e.n)}">${h(e.n)}</span><b>${E(elo)}</b></div>`
 }
 function draw(){
  const z=b.frame,p=b.ply,idx=p-z.book-1;
  $('#rbBoard').innerHTML=boardHTML(z.positions[p],b.flip);
  $('#rbTop').innerHTML=player(b.item,b.flip?0:1);$('#rbBottom').innerHTML=player(b.item,b.flip?1:0);
  $('#rbMove').textContent=p?Math.ceil(p/2)+(p%2?'. ':'… ')+z.list[p-1]:'Start';
  $('#rbSeek').value=p;
  $('#rbReadout').textContent=p+' / '+z.list.length;
  $('#rbStep').innerHTML=ico(loop?'Pause':'Play',17);
  $('#rbStep').setAttribute('aria-label',loop?'Pause':'Play');
  $('#rbTelemetry').innerHTML=[['Eval',idx>=0?evalStr(z.raw[2][idx]):'—'],['Depth',idx>=0?z.raw[3][idx]??'—':'—'],['Clock',idx>=0?clockStr(z.raw[6][idx]):'—'],['NPS',idx>=0&&z.raw[4][idx]>0&&z.raw[5][idx]>0?speed(z.raw[4][idx]*1000/z.raw[5][idx]):'—']].map(([l,v])=>`<div><small>${l}</small><strong>${v}</strong></div>`).join('');
  $('#rbOpen').href=fullLink(b.item,b.current,b.current.pair?Math.max(0,Math.min(p,b.item.r[2]-10)):p,b.current.pair);
 }
 function play(to){
  stop();b.until=to;
  if(b.ply>=to)b.ply=0;
  loop=setInterval(()=>{b.ply++;if(b.ply>=b.until)stop();draw()},b.speed);
  draw()
 }
 function startPly(m,r){return Math.max(0,m-(r.code==='caprun'||r.code==='counter'?Math.abs(b.item.r[0]):r.code==='barrage'?Math.abs(b.item.r[0])*2-1:10))}
 function step(p){stop();b.ply=Math.min(Math.max(0,p),b.frame.list.length);draw()}
 function pill(op,text,extra=''){return `<button class="btn" data-rb="${op}" ${extra}>${text}</button>`}
 function labelFor(r,a){
  if(r.unit==='event')return h(r.title);
  return h(value(r,a.r[0]))
 }
 function jumps(z,r,a){
  const steps=[];
  for(let j=1;j<z.positions.length;j++){
   const prev=z.positions[j-1],pos=z.positions[j],[f,t]=pos.move;
   if(r.code==='ep'&&prev.state[f].toLowerCase()==='p'&&f%8!==t%8&&prev.state[t]===' ')steps.push(j);
   if(['under','promotions','promb','promr','promn','bestunder'].includes(r.code)&&/=/.test(z.list[j-1])&&j>z.book)steps.push(j);
  }
  return steps.map(p=>pill('jump',h(Math.ceil(p/2)+(p%2?'. ':'… ')+z.list[p-1]),'data-key="'+p+'"')).join('')
 }
 async function feature(r,a,autoplay=false,day=false){
  if(!a)return;
  stop();const state=b,token=++b.token;
  if(b.current!==r)b.past=false;
  b.frame=null;b.current=r;b.item=a;
  const k=a.k,[val,id,m,side,stamp,w,bl,result,len,otherId,reason]=a.r;
  const freq=b.books.reduce((n,x)=>n+x.info.games,0);
  const openingLine=r.group==='Openings'?lineFor(a):null;
  const err=r.unit==='Elo'?metaFor(a).errors[id]:null;
  const detail=openingLine?num(openingLine[2])+' complete pairs · '+num(openingLine[4])+' draws · '+num(openingLine[5])+' sweeps. Minimum 50 pairs per line. Replay shows the latest qualifying pair. Opponent strength can affect these results.':r.kind==='Reported'?'Playing engines’ own reports. Scores can be wrong or use different scales.':r.kind==='Pattern'?'Verified mate. Pattern tags can overlap.':r.group==='Giant killers'||r.code==='sweepgap'?('Minimum '+(k==='blitz'?300:100)+' games each, 50 opponents and 50 fitted pairs. Individual 95% limits ±75 or tighter (fixed reference excepted). The gap must clear its own 95% interval.')+' Uses this edition’s ratings.':r.kind==='Tablebase'?'Syzygy · five pieces or fewer.':'';
  const rare=r.unit==='event'&&!b.search;
  $('#rbFeature').innerHTML=`<div class="rbScene" id="rbStage">${busy('Setting up the position')}</div>
   <div class="rbStory"><div class="rbOver">${ico(day?'CalendarDays':groups[r.group],17)} ${day?'Record of the day':h(r.group)} <span>${nick(k)} · ${tc(k)}</span></div>
   <h2>${h(r.title)}</h2>
   <div class="rbValue">${measure(r,a)}${r.unit==='plies'&&Math.abs(val)>=50?`<small>${num(Math.abs(val)/2)} moves</small>`:''}</div>
   <p>${h(r.note)}</p><div class="rbInfo">${h(detail)} ${rare?num(r.count*1e6/freq)+' per million eligible games.':r.ties>1&&val===r.first.r[0]?num(r.ties)+' tied at this mark.':''}</div>
   <div class="rbAt">${clockDate(a)} · ${r.pair?'Pair ending with game':'Game'} #${id} · ${r.pair?'Two boards':res(a)+' · '+h(reasons[reason])}</div>
   ${r.unit==='Elo'?'<div class="rbEvidence">'+[w,bl].map((i,j)=>{const v=W(k,i).pool;return (j?'Black':'White')+' · '+E(v.elo)+(v.err?' ±'+E(v.err):' fixed')+' · '+num(v.g)+' games · '+v.opp+' rivals'}).join('<br>')+'<br>Gap · '+num(Math.round(Math.abs(W(k,w).pool.elo-W(k,bl).pool.elo)))+' ±'+num(Math.round(err))+' Elo (95%)</div>':''}<div id="rbExtras"></div><div id="rbActions"></div></div><aside id="rbSide"></aside>`;
  leader();
  if(!day)history.replaceState(null,'',tabUrl(r.code,a));
  for(const node of $$('#rbGrid .rbCard'))node.classList.toggle('chosen',node.dataset.key===r.code);
  const holder=$('#rbStage');
  try{
   const [gs,ops]=await Promise.all([getRows(k),getBook(k)]);
   const j=gs.findIndex(x=>x[5]===id&&x[9]!==2);
   if(j<0||gs[j][0]!==w||gs[j][1]!==bl||gs[j][7]!==len||gs[j][2]!==result||m>len)throw Error('Record and game disagree');
   const z=makeGame(gs,j,await frames(j,k),ops,k);
   if(b!==state||token!==b.token||!holder.isConnected)return;
   if(r.pair&&z.otherGame!==otherId)throw Error('Pair mismatch');
   b.frame=z;b.flip=false;b.ply=m;
   holder.innerHTML=`<div id="rbTop"></div><div id="rbBoard" class="board" aria-label="Interactive chessboard"></div><div id="rbBottom"></div>
    <div class="rbPlay"><button data-rb="prev" aria-label="Previous ply">${ico('ChevronLeft',17)}</button><button id="rbStep" data-rb="play"></button><button data-rb="next" aria-label="Next ply">${ico('ChevronRight',17)}</button><span id="rbMove"></span><span id="rbReadout"></span><button data-rb="flip" aria-label="Flip board">${ico('FlipVertical2',16)}</button></div><input id="rbSeek" aria-label="Game position" type="range" min="0" max="${len}">`;
   const evBtns=jumps(z,r,a);
   const pm=r.pair?gs[gs[j][10]]:null;
   $('#rbExtras').innerHTML=`<div class="rbMoveInfo">${h(z.op[0])} · ${h(z.op[1])}${pm?`<br>Other leg #${pm[5]} · ${resultOf(pm)} · ${pm[7]} plies`:''}</div>
    <div id="rbTelemetry" title="Evaluation from White’s perspective. Depth, clock after the move and derived NPS for the mover."></div>${evBtns?'<div class="rbJumps">'+evBtns+'</div>':''}`;
   $('#rbActions').innerHTML=`<div class="rbPrimary">${pill('watch',ico('Play',16)+(m<len&&['end7','end5','end3','tbconvert','tbhold','dtz','tbthrow','pawnend','rookend','queenend'].includes(r.code)?'Play from entry':'Watch moment'))}
    <a id="rbOpen" class="btn" href="${fullLink(a,r,m)}">${ico(r.pair?'Columns3':'ExternalLink',15)} ${r.pair?'Replay both':'Full replay'}</a>
    <select id="rbTempo" aria-label="Record playback speed">${opts(b.speed,[[850,'1×'],[425,'2×'],[212,'4×'],[106,'8×']])}</select></div>
    <div class="rbTools">${pill('mark','Jump to mark')}${pill('ten','10 moves before')}${pill('all','Play all')}${pill('pgn','PGN')}${pill('share',ico('Link2',15)+' Share')}</div>`;
   draw();
   if(autoplay)watch();
  }catch(err){if(holder.isConnected){console.error(err);holder.innerHTML=errorBox()}}
 }
 function watch(){
  const m=b.item.r[2];
  const entry=['end7','end5','end3','tbconvert','tbhold','dtz','tbthrow','pawnend','rookend','queenend'].includes(b.current.code);
  b.ply=entry?m:startPly(m,b.current);
  play(entry?b.frame.list.length:m)
 }
 function focus(r,a){$('#rbFeature').scrollIntoView({block:'start'});feature(r,a,true)}
 function editionHistory(){
  const changes=[];
  for(const bk of b.books)for(const [code,r]of Object.entries(bk.records)){
   for(const row of r.changes||[])changes.push({...row,k:bk.info.k,r,code})
  }
  const lines=changes.sort((a,c)=>Date.parse(c.now)-Date.parse(a.now)).map(x=>{
   const result=e=>e?h(e.white)+' vs '+h(e.black)+' · '+(x.r.unit==='event'?'#'+e.id:value(x.r,e.value)):'No qualifier';
   const link=x.old?'<a href="snapshot-'+x.ticket+'.html#records/'+x.k+'/'+x.code+'">View previous edition</a>':'';
   return '<section class="panel pad sectionGap"><div class="kicker">'+nick(x.k)+' · '+h(asOfText(x.now))+'</div><h3>'+h(x.r.title)+' · '+h(x.reason)+'</h3><p>Before · '+result(x.old)+'</p><p>After · '+result(x.new)+'</p>'+link+'</section>'
  });
  openDialog('Edition history','<div class="copy"><p>Ratings are refitted with each edition. A game can become eligible or lose its record without being played again. Changes are tracked separately for each clock. The History list beside a board follows games in finish order using this edition’s ratings.</p>'+(lines.join('')||'<p>This is the first published Record Book. Changes from this baseline will appear here on the next refresh.</p>')+'</div>')
 }
 function about(){
  openDialog('How the Record Book works',`<div class="copy"><p>Each clock has its own records. Both clocks compares their best marks without combining Elo pools. These are EARL records for this snapshot, not world records.</p>
   ${b.books.map(({info:i})=>`<h3>${nick(i.k)} · ${tc(i.k)}</h3><p>${num(i.games)} normal finishes and ${num(i.faults)} technical finishes with moves. ${num(i.missing)} results lack moves and are excluded. ${num(i.pairs)} complete, non-fault pairs. ${num(i.mates)} checkmates. ${i.previous?'New marks since '+asOfText(i.previous)+'.':''}</p>`).join('')}
   <h3>What counts</h3><p>Retained score sheets are included. Technical endings appear separately and break streaks. Two plies equal one full move. Lengths include book moves unless stated. Tactical runs, material and engine actions start after book except for en passant and consecutive captures. Material uses pawn 1, knight and bishop 3, rook 5 and queen 9.</p>
   <p>Move records use the score sheet. Pattern matches use explicit rules on verified mates, and can overlap. Syzygy checks the first five-piece position following a capture without castling rights, or the alternatives to a played underpromotion with five pieces or fewer. Cursed wins and blessed losses count as draws under the fifty-move rule.</p>
   <h3>Reported and statistical marks</h3><p>Evaluations are from the playing engines, shown from White’s perspective in pawns. Comebacks require two consecutive reports agreeing by at least 100 cp. Mate scores and readings beyond ±15 pawns are excluded. These scores cannot prove a theoretical win. Node counts, depth and NPS are self-reported or derived from reported nodes and elapsed time. Clock readings are after moves.</p>
   <p>Upsets use current, provisional pool Elo, recalculated with each edition. Both players need 300 Blitz or 100 Bullet games, 50 opponents and 50 fitted pairs at that clock. Each 95% half-width must be at most 75 Elo (fixed reference excepted), and the paired gap interval must exclude zero. This screens noisy ratings, not all sources of uncertainty. Opening records compare exact book lines with at least 50 complete pairs, excluding faults. Their replay is an example and does not explain the whole result. Streaks use finish order and one best run per build.</p>
   <h3>Exploring</h3><p>Highest or lowest marks come first. Ties go to the earliest finish. History tracks strict changes to the record in this edition’s game order. Pair dates use the later finish. For rare events the first ten occurrences are shown. Event frequencies are per million eligible games. Build search shows personal bests, including shared records. Use Full replay for graphs, moves, clocks and annotated PGN.</p></div>`)
 }
 async function findPerson(){
  const state=b,search=$('#rbPerson').value.trim().toLowerCase();b.search=search;
  if(search&&!b.personal){
   $('#rbCaption').textContent='Loading personal records…';
   try{
    const data=await Promise.all(b.keys.map(k=>getData(k+'-personal')));
    if(b!==state||search!==b.search)return;
    b.personal=Object.fromEntries(b.keys.map((k,i)=>[k,data[i]]));
   }catch(e){if(b===state)$('#rbCaption').textContent='Could not load personal records. Try again.';return}
  }
  if(!b||state!==b)return;
  if(b.search&&['open','new','rare'].includes(b.mode))b.mode='all';
  collect();controls();listing();
  const old=b.current,r=b.filtered.find(r=>r.code===old?.code&&r.first)||b.filtered.find(r=>r.first);
  if(r)feature(r,r.first);
  else{stop();b.token++;b.current=null;b.frame=null;$('#rbFeature').innerHTML=empty('No matching highlights','Change the build or clear filters.');history.replaceState(null,'',tabUrl())}
 }
 async function page(parts,query){
  const scope=['blitz','bullet','both'].includes(parts[1])?parts[1]:'both',keys=scope==='both'?['blitz','bullet']:[scope];
  const state=b={scope,keys,token:0,mode:'all',group:'All',order:'featured',filter:'',speed:425,search:(query.get('find')||'').slice(0,90)};
  $('#content').innerHTML=`<div class="wrap rb" id="recordBook">${busy('Reading the Record Book')}</div>`;
  const el=$('#recordBook');
  try{
   const books=await Promise.all(keys.map(k=>getData(k+'-book')));
   if(!el.isConnected||b!==state)return;
   if(books.some(x=>x.info.stamp!==EDITION[x.info.k].stamp))throw Error('Record Book edition mismatch');
   b.books=books;
   if(b.search){
    const more=await Promise.all(keys.map(k=>getData(k+'-personal')));
    if(!el.isConnected||b!==state)return;
    b.personal=Object.fromEntries(keys.map((k,i)=>[k,more[i]]))
   }
   collect();
   const choices=b.rows.filter(r=>r.first),daily=picks.map(c=>choices.find(r=>r.code===c)).filter(Boolean);
   let r=choices.find(r=>r.code===parts[2]),dailyPick=!r;
   if(!r)r=daily[day%daily.length]||choices[0];
   const total=books.reduce((n,x)=>n+x.info.games+x.info.faults,0);
   el.innerHTML=`<div class="rbHead"><div><div class="kicker">${num(total)} replayable games · ${b.rows.length} categories</div><h1>Record Book</h1></div>
    <div class="rbSwitch">${['blitz','bullet','both'].map(v=>`<a href="#records/${v}${r&&!dailyPick?'/'+r.code:''}" ${v===scope?'aria-current="page"':''}>${v==='both'?'Both clocks':nick(v)}</a>`).join('')}</div>
    <div class="rbButtons">${pill('editions',ico('History',16)+' Edition history')+pill('about',ico('Info',17)+' Rules')}${pill('dice',ico('Dices',18)+' Surprise me')}</div></div>
    <section id="rbFeature" class="panel"></section>
    <div class="rbExplore"><h2>Explore records</h2><span id="rbTotal" class="tag"></span><div id="rbModes"></div></div>
    <div class="rbFilters"><div class="searchBox">${ico('Search',16)}<input type="search" id="rbQuery" placeholder="Find a record" aria-label="Find a record"></div><div class="searchBox">${ico('ChessKnight',16)}<input type="search" id="rbPerson" value="${h(b.search)}" placeholder="Engine or family" aria-label="Engine or family" maxlength="90"></div>
    ${select('rbGroup','Record category','All',[['All','All categories'],...Object.keys(groups).map(k=>[k,k])])}${select('rbOrder','Record order','featured',[['featured','Featured first'],['name','A to Z'],['recent','Latest first']])}${pill('clear','Reset')}</div>
    <p id="rbCaption" class="hint"></p><div id="rbGrid"></div>`;
   controls();listing();
   if(!r){$('#rbFeature').innerHTML=empty('No matching records');return}
   const target=[...r.top,...r.history].find(x=>x.k===query.get('clock')&&x.r[1]===Number(query.get('id')));
   await feature(r,target||r.first,false,dailyPick);
  }catch(e){if(el.isConnected){el.innerHTML=errorBox();console.error(e)}}
 }
 document.addEventListener('click',ev=>{
  const node=ev.target.closest('[data-rb]');if(!node||!b)return;
  const {rb:op,key:id}=node.dataset,r=b.current,a=b.item;
  if(op==='card'){const sel=b.filtered.find(o=>o.code===id);return focus(sel,sel.first)}
  if(op==='mode'){b.mode=id;b.group='All';$('[data-s=rbGroup]').value='All';controls();listing();return}
  if(op==='about')return about();
  if(op==='editions')return editionHistory();
  if(op==='clear'){route('records/'+b.scope);return}
  if(op==='dice'){
   const pool=b.filtered.filter(x=>x.first&&x!==r);
   if(!pool.length)return toast('Choose a broader filter first.');
   const t=pool[Math.floor(Math.random()*pool.length)];return focus(t,t.top[Math.floor(Math.random()*t.top.length)])
  }
  if(!r)return;
  const items=b.past?r.history:r.top;
  if(op==='pick'){const el=$('.rbStandings'),offset=el.scrollTop;feature(r,items[+id],true);$('.rbStandings').scrollTop=offset;if(innerWidth<=1000)$('#rbStage').scrollIntoView({block:'center'});return}
  if(op==='history'||op==='top'){b.past=op==='history';leader();return}
  if(op==='csv')return csvExport('EARL-'+r.code+'-'+b.scope,[['Record','Clock','Game','White','Black','Result','Value','Unit','Ply','Finished UTC','Link'],...items.map(i=>[r.title,nick(i.k),i.r[1],sideName(i,0),sideName(i,1),res(i),Math.abs(i.r[0]),r.unit,i.r[2],new Date(i.r[4]*1000).toISOString(),(window.EARL_DATED_PAGE||location.href.split('#')[0])+tabUrl(r.code,i)])]);
  if(!b.frame)return;
  if(op==='play')loop?step(b.ply):play(b.frame.list.length);
  if(op==='watch')watch();
  if(op==='next')step(b.ply+1);
  if(op==='prev')step(b.ply-1);
  if(op==='jump')step(+id);
  if(op==='mark')step(a.r[2]);
  if(op==='ten'){step(a.r[2]-20);play(a.r[2])}
  if(op==='all'){b.ply=0;play(b.frame.list.length)}
  if(op==='flip'){b.flip=!b.flip;draw()}
  if(op==='share')copy((window.EARL_DATED_PAGE||location.href.split('#')[0])+tabUrl(r.code,a),'Record link copied');
  if(op==='pgn'){let z=b.frame;saveFile('EARL-'+a.k+'-'+z.g[5]+'-tagged.pgn',pgn(z.g,z.op,z.raw[0],z.raw,z.k),'application/x-chess-pgn')}
 });
 document.addEventListener('change',({target:t})=>{
  if(!b)return;
  if(t.id==='rbTempo'){b.speed=+t.value;if(loop)play(b.until)}
  if(t.dataset.s==='rbGroup'){b.group=t.value;listing()}
  if(t.dataset.s==='rbOrder'){b.order=t.value;listing()}
 });
 document.addEventListener('input',({target:t})=>{
  if(!b)return;
  if(t.id==='rbSeek')step(+t.value);
  if(t.id==='rbQuery'){b.filter=t.value;listing()}
  if(t.id==='rbPerson'){clearTimeout(searchTimer);searchTimer=setTimeout(findPerson,160)}
 });
 async function attach(){
  const q=new URLSearchParams(location.hash.split('?')[1]),code=q.get('record');
  if(!code||!gameFrames.length)return;
  const z=gameFrames[0],at=$('#replay .breadcrumb');if(!at)return;
  const data=await getData(z.k+'-book').catch(()=>null);
  if(!data||!at.isConnected||!Object.hasOwn(data.records,code))return;
  const r=data.records[code],from=q.get('from')==='both'?'both':z.k;
  const mark=Math.min(z.list.length,Math.max(0,Number(q.get('focus'))||0));
  at.href='#records/'+from+'/'+encodeURIComponent(code)+'?clock='+z.k+'&id='+z.g[5];
  at.innerHTML=ico('ChevronLeft',15)+' Record Book';
  $('#replay .playerTools').insertAdjacentHTML('beforebegin',`<div class="rbFocus"><strong>${h(r.title)}</strong> <span>${h(r.note)}</span>${button('ply','Record moment · '+mark,'','data-i="'+mark+'"')}</div>`);
  if(q.get('auto')==='1'&&gameSlide<gameMax()&&!gameTick)stepPlay()
 }
 return {page,leave,attach}
})();

;
// EARL's on-demand adapter. The full replay, telemetry and game exports continue
// to use the existing archive. Each index is tied to exactly one clock and edition.
const openingBrowser=(()=>{
 const bundle={"module":"repertoire.a1829473e14561c1.js","data":{"bullet":{"path":"tree-bullet-cbb80ffed864fc47.earl","sig":"sha256-y7gP/thk/EdzcINGvH3corrobrenebHO+m3VRrYKEz8=","stats":{"current":74842,"white":28103,"withBook":74842,"draw":25511,"black":21228},"edition":"211f780b3184823e","bytes":3656023},"blitz":{"path":"tree-blitz-acc35c5ecd64baf3.earl","sig":"sha256-rMNcXs1kuvNSIeeUU8BgjOMlB8F7ds+vp8f2C5dhErw=","stats":{"current":195941,"black":55933,"withBook":210305,"white":76937,"retained":14364,"draw":77435,"missing":2124},"edition":"211f780b3184823e","bytes":8084429}}};
 const images={};
 for(const color of ['w','b'])for(const p of 'KQRBNP')images[color+p]='assets/pieces/'+color+p+'.svg';
 const paths=new Map();
 async function database(k){
  if(paths.has(k))return paths.get(k);
  const job=(async()=>{
   const d=bundle.data[k];
   if(!d||config.dated!=='snapshot-'+d.edition+'.html')throw Error('Wrong tree edition');
   const [games,ops,raw]=await Promise.all([getRows(k),getBook(k),archiveRead(d.path,d.sig,r=>r.arrayBuffer())]);
   const hd=new DataView(raw),n=hd.getUint32(0,true);
   const meta=JSON.parse(new TextDecoder().decode(new Uint8Array(raw,4,n)));
   if(meta.version!==1||meta.count!==games.length||meta.k!==k||meta.edition!==d.edition)throw Error('Wrong move index');
   const count=games.length,sizes=new Uint8Array(raw,n+4,count);
   const start=4+n+count,book=ops.map(v=>v[3]?v[3].split(' ').length:0);
   const rows=new Array(count),offsets=new Uint32Array(count);
   const totals=[0,0,0];let at=start;
   for(let i=0;i<count;i++){
    const g=games[i],sz=sizes[i];
    if(g[9]===2){if(sz)throw Error('No score');continue}
    if(sz!==Math.min(meta.limit,g[7])||!sz||book[g[8]]==null)throw Error('Opening index out of step');
    offsets[i]=at;at+=2*sz;totals[g[2]]++;
    rows[i]=[g[0],g[1],g[2],book[g[8]],g[8],0,0,g[5],0,g[7],g[9]];
   }
   if(at!==raw.byteLength||totals.join()!==[d.stats.black,d.stats.draw,d.stats.white].join())throw Error('Unverified game counts');
   return {count,limit:meta.limit,rows,players:EDITION[k].items.map(e=>e.n),files:[],clocks:[],roots:[''],labels:ops.map(x=>x[0]+' · '+x[1]),retained:!!d.stats.retained,
    move:(i,j)=>j<sizes[i]?meta.words[hd.getUint16(offsets[i]+j*2,true)]:null,
    foot:num(d.stats.current)+' tournament games'+(d.stats.retained?' + '+num(d.stats.retained)+' retained games':'')+
      (d.stats.missing?' · '+num(d.stats.missing)+' rating-only results have no scoresheet and stay outside this tree.':' with moves.')+
      ' The first '+(meta.limit/2)+' moves per side are indexed by exact move order. Transpositions stay separate. Open a game to see the full score. Book moves come from the assigned line. An opening name describes the recorded line, which may extend past the displayed move. Small samples and paired games can give misleading scores. Board rules by chess.js 1.4.0.'};
  })();
  paths.set(k,job);
  try{return await job}catch(e){paths.delete(k);throw e}
 }
 function state(p,k,db){
   const id=name=>{
    const ref=p.get(name);if(!ref)return -1;
    const v=readID(ref,k);
    if(!v)throw Error('This engine is not listed at this clock.');
    return v.i
   };
   const a=id('engine'),b=id('other'),raw=p.get('line')||'';
   if(b>=0&&(a<0||a===b))throw Error('Choose two distinct builds.');
   const path=raw?raw.split(','):[];
   if(path.length>db.limit||path.some(x=>!/^[a-zA-Z1-8=\-]{2,12}$/.test(x)))throw Error('Invalid opening path.');
   return {a,b,mode:p.get('mode')==='versus'?'versus':'compare',
    color:a<0?-1:p.get('color')==='w'?0:p.get('color')==='b'?1:-1,
    kind:['book','played','own','unknown'].includes(p.get('kind'))?p.get('kind'):'all',
    sort:['score','delta'].includes(p.get('sort'))?p.get('sort'):'volume',
    scope:k==='blitz'&&p.get('scope')==='event'?'event':'pool',flip:p.get('flip')==='1',path}
 }
 function setUrl(s,k,dom){
  if(!dom.isConnected||S.view!=='tree'||S.k!==k)return;
  const q=new URLSearchParams();
  if(s.a>=0)q.set('engine',short(engine(s.a)));
  if(s.b>=0)q.set('other',short(engine(s.b)));
  if(s.mode==='versus')q.set('mode',s.mode);
  if(s.color>=0)q.set('color',s.color?'b':'w');
  if(s.kind!=='all')q.set('kind',s.kind);
  if(s.sort!=='volume')q.set('sort',s.sort);
  if(s.scope==='event')q.set('scope',s.scope);
  if(s.flip)q.set('flip','1');
  if(s.path.length)q.set('line',s.path.join(','));
  const uri='#tree/'+k+(q.size?'?'+q:'');
  if(location.hash!==uri)history.replaceState(null,'',uri)
 }
 function clock(k){
  const q=new URLSearchParams(location.hash.split('?')[1]||'');
  for(const key of ['engine','other'])if(q.has(key)&&!readID(q.get(key),k))return toast('This build is not available at that clock. Clear it before switching.');
  route('tree/'+k+(q.size?'?'+q:''))
 }
 function theme(){
   const host=$('#earlTree');if(host)host.toggleAttribute('light',S.theme==='light')
 }
 function nav(k,tree){
  return '<div class="wrap" style="display:flex;flex-wrap:wrap;gap:9px;align-items:center;margin-bottom:16px"><a class="btn '+(tree?'primary':'')+'" href="#tree/'+k+'">'+ico('ChessKnight',17)+' Interactive tree</a><a class="btn '+(!tree?'primary':'')+'" href="#openings/'+k+'">'+ico('BookOpen',17)+' Book positions</a><span class="hint" style="margin:0">'+(tree?'Follow a move or jump to where the engines take over.':'Use the tree to explore engine choices after the book.')+'</span></div>'
 }
 async function page(p){
  const k=S.k;
  $('#content').innerHTML='<div class="wrap" style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;padding-top:18px;margin-bottom:14px"><h1 style="font:700 clamp(1.45rem,2.2vw,2.1rem)/1.1 var(--display);margin:0 auto 0 0;letter-spacing:-.035em">Opening tree</h1><a class="btn" href="#openings/'+k+'">'+ico('BookOpen',16)+' Book positions</a>'+clockTabs()+'</div>'+
   '<div class="wrap" style="padding-bottom:32px"><div id="earlTree" style="--text:var(--fg);--mint:var(--pos);--stick:calc(var(--header) + 12px)">'+busy('Reading '+clName(k)+' moves · '+(bundle.data[k].bytes/1000000).toFixed(1)+' MB')+'</div></div>';
  const dom=$('#earlTree');theme();
  try{
   const [widget,db]=await Promise.all([import(new URL(bundle.module,document.baseURI)),database(k)]);
   if(!dom.isConnected)return;
   const init=state(p,k,db);
   widget.default.mount(dom,db,init,{images,link:(i,j)=>'#game/'+k+'/'+db.rows[i][7]+'?ply='+j,change:s=>setUrl(s,k,dom),share:()=>window.EARL_DATED_PAGE+location.hash})
  }catch(e){
   if(!dom.isConnected)return;
   console.error(e);
   const msg='Check the clock, engine and line, or retry the verified download.';
   const err='<div class="panel pad"><h2>Opening tree unavailable</h2><p>'+msg+'</p><div class="actions"><button class="btn primary" id="treeRetry">Retry</button><a class="btn" href="#openings/'+k+'">Book positions</a><a class="btn" href="#games/'+k+'">Game archive</a></div></div>';
   dom.replaceWith(Object.assign(document.createElement('div'),{innerHTML:err}));
   $('#treeRetry').onclick=()=>route('tree/'+k,true)
  }
 }
 return {page,nav,clock,theme}
})();
// EARL move similarity · verified positions from the published clocks only.
const moveBrowser=(()=>{
 const bundle={"module":"similarity.ea5c579777346b32.js","data":{"bullet":{"edition":"211f780b3184823e","gameNumbers":true,"rawSha":"0fd7f069002bcdc6c3eea530f77104fd8d5cccfb42016172b8f9c9948af4972d","count":74842,"stats":{"tested":74842,"invalid":0,"unknown":0,"assumed":0,"fallback":-1,"forced":120211,"book":1054830,"decisions":9630548,"overlaps":164084,"choices":711343,"collapsed":233941,"small":28999,"repeatGames":0},"chain":[{"path":"choices-bullet-6d1917cc68ab72cc.earl","bytes":5093780,"sig":"sha256-bRkXzGircszoLfiA5QC7LDm1z3OQe4DIIsCSNRz+5Fs="},{"path":"choices-bullet-add-f45455a91deaac2e.earl","sig":"sha256-9FRVqR3qrC4CVBY/SP2o2ZefQp4ThCZemh79tGbuQVw=","bytes":1418112},{"path":"choices-bullet-add-7bc36f96fc4350e4.earl","sig":"sha256-e8NvlvxDUOSjK7eR98acirY6lVA03SjgY0GDwvO38QI=","bytes":1661391}]},"blitz":{"edition":"211f780b3184823e","gameNumbers":true,"rawSha":"7b877f3396bde72ed9885adad64b551cff52569da1fe810e172dc73e9f4a156c","count":212429,"stats":{"tested":210305,"invalid":0,"unknown":0,"assumed":0,"fallback":-1,"forced":346172,"book":2962724,"decisions":28781348,"overlaps":546288,"choices":2831221,"collapsed":633345,"small":127224,"repeatGames":0},"chain":[{"path":"choices-blitz-b4fac099c6fc8121.earl","bytes":18785215,"sig":"sha256-tPrAmcb8gSHZWJsN69ZKaAGAHzXfgXN/BsLcpNlW/SE="},{"path":"choices-blitz-add-6f2000b824bc56ec.earl","sig":"sha256-byAAuCS8Vuyj2yO3R7IkGjEGMP4vB8ZBKBTWDQNVGTE=","bytes":715599},{"path":"choices-blitz-add-02899ee4eae695ea.earl","sig":"sha256-Aome5OrmleptztlrCAadTiGPMdJmO7nqwwFmU22yKuU=","bytes":987766}]}},"exits":{"blitz":{"edition":"211f780b3184823e","count":212429,"path":"book-exits-blitz-5b101c03dcf81e91.earl","sig":"sha256-WxAcA9z4HpER+CfkB1mgliyPF72V5mZZXXiJY5r8OFs=","rawSha":"ff10584af6cc320a594e144398a4092907a7eeb7075855d8aafec7d2b25c11a0","bytes":532935,"gameNumbers":true,"stats":{"overlaps":5815,"choices":210178,"eligible":210178,"skipped":127,"tested":210305}},"bullet":{"edition":"211f780b3184823e","count":74842,"path":"book-exits-bullet-fa52b2e51e108580.earl","sig":"sha256-+lKy5R4QhYDLO40oq0FoHlhwQ0JySQobAWng09YVU9Y=","rawSha":"a36106772f6231d9a1422c95d9e2616759f8ca1a471b8fe8ee7b98d509fe2f1b","bytes":290598,"gameNumbers":true,"stats":{"overlaps":4669,"choices":70384,"eligible":74842,"skipped":0,"tested":74842}}}};
 const images={};
 for(const side of ['w','b'])for(const p of 'KQRBNP')images[side+p]='assets/pieces/'+side+p+'.svg';
 let cache;
 const controls=(k)=>`<div class="line wrapline" style="margin-bottom:14px"><div class="actions"><a class="btn" href="#tree/${k}">${ico('ChessKnight',16)} Opening tree</a><a class="btn" href="#insights/${k}/patterns">Playing patterns</a></div><span class="hint">Game evidence · no engine execution</span></div>`;
 function init(p,k){
  const opt={};
  for(const [param,key] of [['engine','a'],['other','b']]){
   if(!p.has(param))continue;
   const e=readID(p.get(param),k);
   if(!e)throw Error('This build is absent at the selected clock.');
   opt[key]=e.i
  }
  if(opt.b!=null&&(opt.a==null||opt.b===opt.a))throw Error('Select two distinct engines.');
  for(const [name,allowed] of Object.entries({sample:['all','first','deep','late','opening','middle','ending'],phase:['large','small','all'],filter:['all','rare','match','different'],sort:['size','low','rate'],kind:['all','same','other']}))
   if(allowed.includes(p.get(name)))opt[name]=p.get(name);
  if(k==='blitz'&&p.get('scope')==='event')opt.scope='event';
  if(p.get('flip')==='1')opt.flip=true;
  if(p.has('min')&&[1,5,10,20,30,50,100,250,500,1000].includes(+p.get('min')))opt.min=+p.get('min');
  if(['w','b'].includes(p.get('side')))opt.side=p.get('side')==='w'?0:1;
  if(/^[0-9]{1,9}$/.test(p.get('position')||''))opt.offset=Math.max(0,+p.get('position')-1);
  return opt
 }
 function link(k,state,dom){
  if(!dom.isConnected||S.view!=='similarity'||S.k!==k)return;
  const args=new URLSearchParams({engine:short(EDITION[k].items[state.a]),other:short(EDITION[k].items[state.b])});
  for(const [name,defaultChoice] of Object.entries({sample:'all',phase:'large',filter:'all',kind:'all',sort:'size',scope:'pool'})){
   if(state[name]!==defaultChoice)args.set(name,state[name])
  }
  if(state.min!==1)args.set('min',state.min);
  if(state.side!==-1)args.set('side',state.side?'b':'w');
  if(state.flip)args.set('flip','1');
  if(state.offset)args.set('position',state.offset+1);
  const hash='#similarity/'+k+'?'+args;
  if(location.hash!==hash)history.replaceState(null,'',hash);
 }
 function clock(k){
  const args=new URLSearchParams(location.hash.split('?')[1]||'');
  args.delete('position');
  if(['engine','other'].some(key=>args.has(key)&&!readID(args.get(key),k)))return toast('One build is unavailable at this clock. Choose another pair first.');
  route('similarity/'+k+(args.size?'?'+args:''))
 }
 function theme(){const dom=$('#earlChoices');if(dom)dom.toggleAttribute('light',S.theme==='light')}
 // A refresh can add an integrity-checked patch instead of duplicating the
 // full position index. Source numbers remain stable across table reordering.
 async function loadChoices(d){
  const parts=d.chain||[d];
  const buffers=await Promise.all(parts.map(x=>archiveRead(x.path,x.sig,r=>r.arrayBuffer())));
  let result=buffers[0];
  for(const patch of buffers.slice(1)){
   const input=new DataView(patch);
   if(input.getUint32(0,true)!==0x31444353)throw Error('Invalid patch');
   const size=input.getUint32(4,true);
   if(size>536870912)throw Error('Unexpected index size');
   const next=new Uint8Array(size);
   let off=8,dst=0;
   while(off<patch.byteLength){
    const n=input.getInt32(off,true);off+=4;
    if(n<0){next.set(new Uint8Array(patch,off,-n),dst);off-=n;dst-=n}
    else{const at=input.getUint32(off,true);off+=4;next.set(new Uint8Array(result,at,n),dst);dst+=n}
   }
   if(dst!==size)throw Error('Truncated patch');
   result=next.buffer;
  }
  const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',result));
  if(Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('')!==d.rawSha)throw Error('Wrong decision index');
  return result
 }
 function remap(raw,rows){
   const v=new DataView(raw),numbers=new Map();
   for(let i=0;i<rows.length;i++)if(rows[i])numbers.set(rows[i][7],i);
   let offset=8;
   while(offset<raw.byteLength){
    const count=v.getUint32(offset+36,true);offset+=40;
    for(let j=0;j<count;j++,offset+=8){
     const id=numbers.get(v.getUint32(offset,true));
     if(id==null)throw Error('Unknown game in comparison');
     v.setUint32(offset,id,true)
    }
   }
 }
 async function data(k){
  if(cache?.k===k)return cache.promise;
  const promise=(async()=>{
   const d=bundle.data[k];
   if(!d||config.dated!=='snapshot-'+d.edition+'.html')throw Error('Incorrect edition');
   const exits=bundle.exits[k];
   if(exits.edition!==d.edition||exits.count!==d.count)throw Error('Incorrect exit index');
   const [games,ops,raw,module,first]=await Promise.all([getRows(k),getBook(k),loadChoices(d), import(new URL(bundle.module,document.baseURI)),loadChoices(exits)]);
   if(games.length!==d.count)throw Error('Incorrect game count');
   const builds=EDITION[k].items,book=ops.map(v=>v[3]?v[3].split(' ').length:0);
   let missing=0;
   const rows=games.map(g=>{
    if(g[9]===2){missing++;return null}
    if(book[g[8]]==null)throw Error('Missing book evidence');
    return [g[0],g[1],g[2],book[g[8]],g[8],0,0,g[5],0,g[7],g[9]]
   });
   if(rows.length-missing!==d.stats.tested)throw Error('Scoresheet count mismatch');
   const db={rows,files:[],players:builds.map(p=>p.n),families:builds.map(p=>p.f),clocks:[tc(k)],retained:k==='blitz'&&games.some(g=>g[9]===1),study:d.stats,
     caption:clName(k)+' · '+tc(k)+' · '+num(d.stats.tested)+' scoresheets'+(missing?' · '+num(missing)+' results without moves omitted':'')};
   if(d.gameNumbers)remap(raw,rows);
   const lines=new Map();
   db.openings=ops.map(o=>{if(!lines.has(o[3]))lines.set(o[3],lines.size);return lines.get(o[3])});
   db.lineText=ops.map(o=>o[3]);db.eco=ops.map(o=>o[0]);
   db.eventCount=games.filter(r=>r[9]===0).length;
   db.evidence=module.default.index(raw,db);
   remap(first,rows);
   db.first=module.default.index(first,{...db,study:exits.stats,exitOnly:true});
   return {widget:module.default,db}
  })();
  cache={k,promise};
  try{return await promise}catch(err){if(cache?.promise===promise)cache=null;throw err}
 }
 async function page(p){
  const k=S.k;
  $('#content').innerHTML=titleLine('Tournament games','Observed Game Similarity','How often did two engines play the same move on a board they both reached?')+
   '<div class="wrap" style="padding-bottom:32px">'+controls(k)+'<div id="earlChoices" style="--text:var(--fg);--mint:var(--pos)">'+busy('Reading '+clName(k)+' decisions · '+((bundle.data[k].chain||[bundle.data[k]]).reduce((n,d)=>n+d.bytes,bundle.exits[k].bytes)/1e6).toFixed(1)+' MB')+'</div></div>';
  const dom=$('#earlChoices');theme();
  try{
   const options=init(p,k),{widget,db}=await data(k);
   if(!dom.isConnected)return;
   dom.replaceChildren();
   widget.mount(dom,db,options,{images,html:text=>saveFile('EARL-'+k+'-move-similarity.html',text,'text/html;charset=utf-8'),edition:'EARL · '+clName(k)+' · '+bundle.data[k].edition,fens:(text,count)=>{saveFile('EARL-'+k+'-positions.fen',text);toast('Saved '+num(Math.min(10000,count))+' of '+num(count)+' positions for a controlled test.')},change:s=>link(k,s,dom),copy:s=>copy(s),share:()=>window.EARL_DATED_PAGE+location.hash,
    link:(i,j)=>'#game/'+k+'/'+db.rows[i][7]+'?ply='+j,save:text=>saveFile('EARL-'+k+'-move-comparison.csv',text,'text/csv;charset=utf-8')});
  }catch(err){
   if(!dom.isConnected)return;
   const box=document.createElement('div');box.className='panel pad';
   box.innerHTML='<h2>Move comparison unavailable</h2><p>Check the two builds and clock or reload the verified data. Your games and rating lists remain available.</p><div class="actions"><button class="btn primary" id="choiceRetry">Reset and retry</button><a class="btn" href="#games/'+k+'">Game archive</a></div>';
   dom.replaceWith(box);$('#choiceRetry').onclick=()=>route('similarity/'+k,true)
  }
 }
 return {page,clock,theme}
})();
// End EARL move similarity
const navItems=[['rankings','Trophy','Rankings'],['compare','Swords','Compare'],['games','ChessKnight','Games'],['directory','BookOpenCheck','Engines'],['openings','BookOpen','Openings'],['similarity','Layers3','Similarity'],['insights','ChartNoAxesCombined','Insights'],['records','Library','Record Book'],['lab','FlaskConical','Rating lab'],['method','Info','Method']];
function pageTop(){
 const active=S.view==='tree'?'openings':S.view==='validation'||S.view==='checks'||S.view==='stability'?'method':S.view==='engine'||S.view==='dual'?'rankings':S.view==='game'?'games':S.view;
 $('#tabs').innerHTML=navItems.map(([id,icon,title])=>`<a href="#${id==='compare'?compareLink():id==='records'?'records/both':id==='openings'?'tree/'+S.k:id+'/'+S.k}" ${id===active?'aria-current="page"':''}>${ico(icon,17)}<span>${title}</span></a>`).join('');
 $('#tabs').insertAdjacentHTML('beforeend',button('sections', ['rankings','compare','games'].includes(active)?'More '+ico('ChevronDown',14):h(navItems.find(x=>x[0]===active)?.[2]||'More')+' '+ico('ChevronDown',14),'mobileMenu','aria-label="All site sections"'+(!['rankings','compare','games'].includes(active)?' aria-current="page"':'')));
 $('#utilities').innerHTML=button('theme',ico(S.theme==='light'?'Moon':'Sun',20),'ghost sq','aria-label="Choose color theme" title="Color theme"')+`<a class="btn primary" href="#downloads/${S.k}" aria-label="Downloads">${ico('Download',17)} <span>Downloads</span></a>`;
 document.documentElement.dataset.theme=S.theme;document.body.classList.toggle('compact',S.compact);document.body.classList.toggle('percent',S.percent)
}
function themePanel(){
 openDialog('Appearance',`<p class="hint">Your theme and saved engines stay in this browser.</p><div class="themes">${Object.entries(themes).map(([k,v],i)=>`<button data-a="setTheme" data-k="${k}" aria-pressed="${S.theme===k}"><span style="background:${['#12161c','#0c1b31','#2b1e17','#f0f2f6'][i]};color:${['#f8c363','#7abbff','#d99c77','#8e5d13'][i]}">${ico('ChessKnight',33)}<i></i></span>${v} ${S.theme===k?ico('Check',15):''}</button>`).join('')}</div>`)
}
function renderPage(){
 recordBook.leave();endTick();endLab();gameFrames=[];closeDialog();clearTimeout(toastID);$('#toast').classList.remove('visible');
 const [address,query='']=location.hash.slice(1).split('?'),parts=address.split('/'),view=parts[0]||'rankings',params=new URLSearchParams(query);
 if(parts[1]==='bullet'||parts[1]==='blitz')S.k=parts[1];
 if((view==='compare'||view==='engine'||view==='rankings')&&params.has('scope'))S.scope=params.get('scope')==='event'?'event':'pool';
 let layout=storage.get('layout','auto');
 if(view!=='compare'&&S.sampleSelection){S.picks=[];S.sampleSelection=false}
 if(view!=='compare')S.picks=S.picks.filter(id=>{const q=readID(id);return q&&(pool()!=='event'||q.active)});
 if(view==='rankings')restoreRankOptions(params);
 S.view=view==='rankings'&&!params.has('rankview')&&((layout==='auto'&&isSuperwide())||layout==='dual')?'dual':view;
 document.body.classList.remove('dualMode');
 if(view==='compare'){
  if([10,50,100,200,400,1000,5000].includes(+params.get('games')))S.matchGames=+params.get('games');
  if(parts[2])S.sampleSelection=false;
  if(parts[2]&&parts[2]!=='none'&&(parts[2].split(',').some(id=>!readID(id))||parts[2].split(',').length>4)){
   S.picks=[];pageTop();drawTray();$('#content').innerHTML='<div class="wrap">'+empty('Comparison unavailable','At least one selected build is missing at this clock, or the selection exceeds four builds.',button('clearcompare','Choose builds','primary'))+'</div>';return
  }
  if(parts[2])S.picks=[...new Set(parts[2].split(',').map(x=>readID(x)?.id).filter(Boolean))].slice(0,4);
  if(!chosen().length&&parts[2]!=='none'){S.picks=defaultEngines().filter(Boolean).map(e=>e.id);S.sampleSelection=true}
  if(parts[2]==='none')S.picks=[]
 }
 pageTop();drawTray();
 const label={records:'Record Book',rankings:'Rankings',lab:'Rating lab',engine:readID(parts[2])?.n||'Engine',compare:'Compare',games:'Game archive',game:'Game replay',similarity:'Observed Game Similarity',tree:'Opening tree',openings:'Openings',insights:'Insights',stability:'Rank stability',checks:'Rating checks',directory:'Engine directory',validation:'Prediction check',method:'Testing method',downloads:'Downloads'};
 $('#footStamp').textContent='Provisional · '+asOfText(D().stamp)+' · '+utcStamp(D().stamp);
 document.title=(label[view]||'Engine rankings')+' · EARL';
 switch(S.view){
  case 'dual':showDual(false,params);break;
  case 'engine':profile(readID(parts[2]),['overview','family','opponents','records'].includes(parts[3])?parts[3]:'overview');break;
  case 'compare':compareView();break;
  case 'games':gamesView(params);break;
  case 'game':replay(Number(parts[2]),params.get('pair')==='1',Math.max(0,parseInt(params.get('ply'))||0),params.get('clocks')==='1');break;
  case 'similarity':moveBrowser.page(params);break;
  case 'tree':openingBrowser.page(params);break;
  case 'openings':openingsPage();break;
  case 'directory':directoryPage(params);break;
  case 'records':recordBook.page(parts,params);break;
  case 'insights':insightView(parts[2]);break;
  case 'lab':labPage(params);break;
  case 'method':methods();break;
  case 'validation':checkPage();break;
  case 'checks':if(params.has('scope'))sourceChoice=params.get('scope')==='event'?'event':'pool';modelChecks();break;
  case 'stability':stabilityView();break;
  case 'downloads':downloadPage();break;
  default: S.view='rankings';rankingPage();
 }
 window.scrollTo(0,0);
 $('#tabs').scrollLeft=0;
}
async function switchClock(k){
 if(k===S.k)return;
 const current=S.view;if(current==='tree')return openingBrowser.clock(k);if(current==='similarity')return moveBrowser.clock(k);let routeTo=current+'/'+k;
 if(current==='lab'&&lab){
  const p=new URLSearchParams(),ref=engine(lab.ref);
  if(!ref||!nameForClock(ref,k)?.active)return toast('This reference is unavailable at that clock. Choose another build first.');
  p.set('ref',short(ref));if(lab.clean)p.set('clean','1');if(lab.band)p.set('band',lab.band);
  if(lab.balanced)p.set('against','shared');
  if(lab.field.size!==lab.all.length){
   const also=labIDs().map(e=>nameForClock(e,k)).filter(x=>x&&x.active);
   if(also.length!==lab.field.size)return toast('This selection contains builds unavailable at that clock. Pick a matched field first.');
   p.set('rule','keep');p.set('field',also.map(short).join(','))
  }
  routeTo+='?'+p
 }
 if(current==='insights'&&mapTab!=='field')routeTo+='/'+mapTab;
 if(current==='insights'&&mapTab==='clocks')routeTo+='?'+gameCounts.params(new URLSearchParams(),'crossSet');
 if(current==='directory'&&directory.filter==='past')return toast('Retained entries on this list are available only for Blitz.');
 if(current==='directory'||current==='openings'||current==='insights'&&mapTab==='matches'){const query=location.hash.split('?')[1];if(query)routeTo+='?'+query}
 if(current==='engine'){
  if(!engine(S.engine))return route('rankings/'+k);
  const opp=nameForClock(engine(S.engine),k);
  if(!opp)return toast('This exact configuration is only in '+clName(S.k)+'.');
  routeTo+='/'+short(opp)+'/'+S.tab+'?scope='+S.scope
 }
 if(current==='compare'){
  const keep=chosen().filter(e=>nameForClock(e,k));if(keep.length!==chosen().length)return toast('Remove the configurations unavailable at this clock to switch the comparison.');
  routeTo+='/'+(keep.map(short).join(',')||'none')+'?scope='+S.scope+'&games='+S.matchGames
 }
 if(current==='games'&&S.ga){
  if([S.ga.a,S.ga.b].some(player=>player&&!nameForClock(player,k)))return toast('A selected build is unavailable at that clock. Remove it first.');
  let p=new URLSearchParams(location.hash.split('?')[1]||'');p.delete('engine');p.delete('opp');p.delete('op');p.delete('page');p.delete('scope');
  if(S.ga.opening>=0){
   const current=S.ga,uci=gallery?.openings?.[current.opening]?.[3];if(!uci)return toast('This opening is not available.');
   try{
    const other=await getBook(k);if(current!==S.ga||S.view!=='games')return;
    const match=other.findIndex(v=>v[3]===uci);if(match<0)return toast('This book line has no recorded games at that clock.');p.set('op',match)
   }catch{return toast('This clock’s openings could not be loaded.')}
  }
  if(S.ga.a&&nameForClock(S.ga.a,k))p.set('engine',short(S.ga.a));
  if(S.ga.b&&nameForClock(S.ga.b,k))p.set('opp',short(S.ga.b));
  routeTo+=(p.size?'?'+p:'')
 }
 S.page=1;route(routeTo)
}
function updatePick(btn){
 const e=engine(btn.dataset.i),purpose=btn.dataset.s;
 closeDialog();
 if(purpose.startsWith('game')){let pos=purpose.slice(-1);S.ga[pos]=e;S.ga.page=1;gameControls();return}
 let list=chosen();if(purpose==='add')list.push(e);else list[Number(purpose)]=e;
 gotoCompare(list)
}
function tableStep(key,p){if(key==='page'){S.page=p;jumpRank();return}
 if(key==='gpage'){S.ga.page=p;listGames();$('#gameCount').scrollIntoView()}
 if(key==='opage'){S.op.page=p;listLines();$('#openingTitle').scrollIntoView()}
 if(key==='oppage'){oppPage=p;showOpp();$('#opSearch').scrollIntoView()}
 if(key==='sharedpage'){sharedPage=p;sharedTable();$('#sharedSearch').scrollIntoView()}}
function handle(node){
 const {a,k}=node.dataset,i=Number(node.dataset.i),e=engine(i);
 switch(a){
 case 'home':route('rankings/'+S.k);break;
 case 'retry':renderPage();break;
 case 'archive':route('games/'+S.k);break;
 case 'dismiss':closeDialog();break;
 case 'theme':themePanel();break;
 case 'setTheme':S.theme=k;storage.set('theme',k);pageTop();openingBrowser.theme();moveBrowser.theme();closeDialog();break;
 case 'credits':credits();break;
 case 'sections':openDialog('Explore EARL','<div class="quickNav">'+Array.from($('#tabs').querySelectorAll('a')).map(t=>t.outerHTML).join('')+'<a href="#insights/'+S.k+'/coverage">'+ico('Table2',17)+' Matchup map</a><a href="#insights/'+S.k+'/clocks">'+ico('ChartScatter',17)+' Across clocks</a><a href="#insights/'+S.k+'/matches">'+ico('Columns3',17)+' Matched games</a><a href="#downloads/'+S.k+'">'+ico('Download',17)+' Downloads</a></div>');break;
 case 'dual':both=null;storage.set('layout','dual');route('dual/'+S.k);break;
 case 'heroGo':if(i===0){const base=pool();resetRanking(true);S.scope=base;pageTop();rankingPage();$('.ranking').scrollIntoView({block:'start'})}
 else if(i===1)route('games/'+S.k+'?scope='+pool());
 else if(S.k==='blitz'&&pool()==='pool')route('method/'+S.k);
 else route('insights/'+S.k+(i===2?'/coverage':''));break;
 case 'clock':switchClock(k);break;
 case 'mode':S.mode=k;S.page=1;S.sort='elo';S.dir=-1;rankingPage();break;
 case 'filters':filters();break;
 case 'scopeToggle':S.scope=S.scope==='pool'?'event':'pool';S.roster='active';if(S.scope==='event'){S.picks=S.picks.filter(x=>readID(x)?.active);if(!bench()?.active)S.anchor=''}S.page=1;pageTop();rankingPage();break;
 case 'reset':S.percent=false;storage.set('percent',false);S.compact=false;S.cols=new Set(['ci','trend','g','score','wdl','draw','speed']);storage.set('cols',[...S.cols]);storage.set('compact',false);pageTop();resetRanking();break;
 case 'showall':resetRanking(true);break;
 case 'matches':S.mode='all';S.onlyStar=false;S.kind='all';S.counts={};S.page=1;rankingPage();break;
 case 'sort':{const pos=$('.rankscroller')?.scrollLeft||0;S.dir=k===S.sort?-S.dir:k==='name'||k==='ci'?1:-1;S.sort=k;S.page=1;drawRanks();if($('.rankscroller'))$('.rankscroller').scrollLeft=pos;const head=$('[data-a=sort][data-k="'+k+'"]');head?.focus({preventScroll:true});break}
 case 'export':exportRanks();break;
 case 'page':case 'gpage':case 'opage':case 'oppage':case 'sharedpage':tableStep(a,i);break;
 case 'engine':{const which=node.closest('[data-clockset]')?.dataset.clockset||S.k;
 let source=S.scope;
 if(['insights','stability','openings','game'].includes(S.view))source=node.closest('[data-frompool]')?.dataset.frompool||'event';
 if(S.view==='games')source=S.ga.scope;if(S.view==='lab')source=lab.source;if(S.view==='checks')source=which==='bullet'?'event':sourceChoice;
 route(linkToEngine(EDITION[which].items[i],which)+'?scope='+source)}break;
 case 'star':{const on=S.stars.has(e.id);if(on)S.stars.delete(e.id);else S.stars.add(e.id);storage.set('stars',[...S.stars]);if(S.view==='rankings'&&S.onlyStar)drawRanks();else node.outerHTML=star(e);toast(on?'Removed from saved engines':'Engine saved on this device');break}
 case 'favorites':S.onlyStar=!S.onlyStar;S.page=1;if(S.onlyStar){S.mode='all';S.search='';S.kind='all';S.roster='all'}else{S.mode='best';S.roster='active'}rankingPage();break;
 case 'pick':addToCompare(e);pageTop();break;
 case 'clearpicks':S.lastCompared=[];S.picks=[];syncPicks();pageTop();break;
 case 'compare':gotoCompare(chosen());break;
 case 'comparedefault':gotoCompare(defaultEngines());break;
 case 'prof':route(linkToEngine(engine(S.engine))+'/'+k+'?scope='+S.scope);break;
 case 'duel':gotoCompare(e?[engine(S.engine),e]:[engine(S.engine)]);break;
 case 'addcomp':selectEngine('add',chosen().map(e=>e.i));break;
 case 'swapcomp':selectEngine(String(i),chosen().map(e=>e.i));break;
 case 'removecomp':{const rest=chosen().filter(x=>x.i!==i);if(rest.length)gotoCompare(rest);else route('compare/'+S.k+'/none');break}
 case 'clearcompare':S.lastCompared=[];route('compare/'+S.k+'/none');break;
 case 'commoncsv':csvExport('EARL-common-'+S.k,[['Opponent',...chosen().map(x=>x.n+' points / 2')],...commonSelection().map(r=>[engine(r.i).n,...r.pts])]);break;
 case 'share':{let href=viewURL();if(href==null)return;if(S.view==='game'){let url=new URLSearchParams({ply:gameSlide,pair:gameFrames.length===2&&!differentClocks()?1:0,clocks:differentClocks()?1:0});href=href.split('?')[0]+'?'+url}
 if(window.EARL_DATED_PAGE)href=window.EARL_DATED_PAGE+new URL(href).hash;copy(href,location.protocol==='file:'?'Local bookmark copied · works on this computer':'Link copied');break}
 case 'toggleGameFilters':{let f=$('.gamefilters');S.ga.expand=f.classList.toggle('opened');node.setAttribute('aria-expanded',String(S.ga.expand));break}
 case 'chooseGame':selectEngine('game'+k,[S.ga[k==='a'?'b':'a']?.i]);break;
 case 'clearGame':S.ga[k]=null;S.ga.page=1;if(k==='a'){S.ga.out='0';S.ga.color='any'}gameControls();break;
 case 'gclear':gamesView(new URLSearchParams());history.replaceState(null,'','#games/'+S.k);break;
 case 'clearOpening':S.ga.opening=-1;S.ga.eco='';S.ga.page=1;gameControls();break;
 case 'picked':updatePick(node);break;
 case 'gpgn':saveFiltered();break;
 case 'game':route('game/'+S.k+'/'+i);break;
 case 'ply':redrawPos(i);break;
 case 'start':redrawPos(0);break;
 case 'end':redrawPos(gameMax());break;
 case 'back':redrawPos(gameSlide-1);break;
 case 'next':redrawPos(gameSlide+1);break;
 case 'play':stepPlay();break;
 case 'book':redrawPos(gameFrames[0].book);break;
 case 'pair':route(gameLink(gameFrames[0].g)+'?pair='+(gameFrames.length===1?'1':'0')+'&ply='+gameSlide);break;
 case 'flip':gameFlip=!gameFlip;renderBoards();break;
 case 'fen':{let x=gameFrames[i];copy(fenFor(x.positions[Math.min(gameSlide,x.list.length)]));break}
 case 'pgn':case 'annotated':{const x=gameFrames[i];saveFile('EARL-'+x.k+'-'+x.g[5]+(a==='pgn'?'':'-tagged')+'.pgn',pgn(x.g,x.op,x.raw[0],a==='annotated'?x.raw:null,x.k),'application/x-chess-pgn');break}
 case 'line':showLine(i);break;
 case 'copyline':copy(S.op.all.find(o=>o.id===i).fen);break;
 case 'findline':route('games/'+S.k+'?op='+i);break;
 case 'clearline':S.op.q='';S.op.sort='popular';S.op.first='all';S.op.page=1;opControls();break;
 case 'openingExport':openingExport();break;
 case 'checksum':copy(EDITION[k].files[i].sha256);break;
 case 'insightgo':route('game/'+S.k+'/'+i);break
 }
}
document.addEventListener('click',event=>{
 let t=event.target;
 if(dualClick(event))return;
 const file=t.closest('a[download]');
 if(file&&location.protocol==='file:'&&/\.(?:json|csv|txt)$/i.test(file.pathname)){
  event.preventDefault();const name=file.pathname.split('/').pop();
  getData('small').then(data=>{const blob=Uint8Array.from(atob(data[name]),s=>s.charCodeAt(0));saveFile(name,blob,'application/octet-stream')}).catch(()=>toast('Open the downloads folder to find this file.'));return
 }
 if(t.closest('a')){if(t.closest('dialog'))closeDialog();if(t.closest('a').hash==='#content'){event.preventDefault();$('#content').focus()}return}
 const b=t.closest('[data-a]');if(b){handle(b);return}
 const row=t.closest('[data-open]');if(row)route(linkToEngine(engine(row.dataset.open))+'?scope='+pool());
 const chart=t.closest('.evalChart');if(chart){const x=gameFrames[+chart.closest('[data-gameindex]').dataset.gameindex],r=chart.getBoundingClientRect();redrawPos(Math.round((event.clientX-r.x)*x.list.length/r.width))}
});
document.addEventListener('input',({target:t})=>{
 if(t.id==='rankingSearch'){S.search=t.value;S.page=1;drawRanks()}
 if(t.id==='opSearch'){oppPage=1;showOpp()}
 if(t.id==='sharedSearch'){sharedPage=1;sharedTable()}
 if(t.id==='gameSearch'){S.ga.term=t.value;S.ga.page=1;filterGames()}
 if(t.id==='openSearch'){S.op.q=t.value;S.op.page=1;listLines()}
 if(t.id==='plyrange')redrawPos(+t.value)
});
document.addEventListener('change',({target:t})=>{
 const s=t.dataset.s,v=t.value;
 if(t.dataset.col){const name=t.dataset.col;t.checked?S.cols.add(name):S.cols.delete(name);storage.set('cols',[...S.cols]);if(!t.checked&&S.sort===name){S.sort='elo';S.dir=-1}drawRanks();return}
 if(!s)return;
 if(s==='percent'){S.percent=t.checked;storage.set('percent',S.percent);document.body.classList.toggle('percent',S.percent);drawRanks()}
 if(s==='pagesize'){S.size=+v;storage.set('size',S.size);S.page=1;jumpRank()}
 if(['roster','kind','evidence','anchor','compact'].includes(s)){
   if(s==='compact'){S.compact=t.checked;storage.set('compact',S.compact);document.body.classList.toggle('compact',S.compact);document.body.classList.toggle('percent',S.percent)}
   else if(s==='evidence'){S.scope=v;S.roster='active';if(estimate(bench())==null)S.anchor='';if(v==='event'&&S.picks.some(id=>!readID(id)?.active)){S.picks=S.picks.filter(id=>readID(id)?.active);toast('Removed retained configurations from the active-only comparison.')}pageTop()}
   else if(s==='anchor'){S.anchor=v;S.cols.add('diff');storage.set('cols',[...S.cols])}
   else S[s]=v;
   S.page=1;rankingPage();if(s==='evidence'||s==='anchor')filters()
 }
 if(s==='matchSize'){S.matchGames=+v;history.replaceState(null,'','#'+compareLink());pageTop();predictor()}
 if(s==='compScope'){
  if(v==='event'&&chosen().some(e=>!e.active)){t.value='pool';toast('This comparison includes retained builds. Remove them before switching to active only.');return}
  S.scope=v;const q=chosen();if(q.length)gotoCompare(q);else route('compare/'+S.k+'/none?scope='+v)
 }
 const keys={gresult:'out',gcolor:'color',gender:'end',gorder:'order',gscope:'scope',gtype:'pairType'};
 if(keys[s]){S.ga[keys[s]]=v;S.ga.page=1;if(s==='gscope')gameControls();else filterGames()}
 if(s==='speed'){gameSpeed=+v;if(gameTick){endTick();stepPlay()}}
 if(s==='opOrder'||s==='opFirst'){S.op[s==='opOrder'?'sort':'first']=v;S.op.page=1;listLines()}
});
document.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey||$('#dialog').open||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;
 if(e.key==='/'&&$('#rankingSearch')){e.preventDefault();$('#rankingSearch').focus()}
 if(S.view==='game'&&gameFrames.length){
  if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();redrawPos(({ArrowLeft:gameSlide-1,ArrowRight:gameSlide+1,Home:0,End:gameMax()})[e.key])}
  if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();stepPlay()}
 }
});
$('#dialog').addEventListener('click',e=>{if(e.target===$('#dialog')){let b=e.target.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)closeDialog()}});
window.addEventListener('hashchange',renderPage);
renderPage();

 fixLinks()
})().catch(err=>{
 console.error(err);
 document.getElementById('content').innerHTML='<section class="wrap panel pad"><h2>Edition unavailable</h2><p>This edition could not be verified. Reload the site or try the previous edition.</p></section>'
})
