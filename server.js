const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto'),{Server}=require('socket.io');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
const page=read('mysterious.html').replace('</body>','<script src="/socket.io/socket.io.js"></script><script src="/net.js"></script></body>'),net=read('net.js');
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0],f=u==='/'?[page,'text/html']:u==='/net.js'?[net,'text/javascript']:null;if(!f){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':f[1]+'; charset=utf-8','cache-control':'no-cache'});r.end(f[0])});
const io=new Server(srv,{maxHttpBufferSize:2000}),rooms=new Map();
const clean=(s,n=16)=>String(s||'').replace(/[<>]/g,'').trim().slice(0,n),idx=v=>Math.max(0,Math.min(11,v|0));
function roles(n){const a=[...Array(n<=6?1:n<=11?2:3).fill('mafia'),'doctor','detective'];while(a.length<n)a.push('civilian');for(let i=n-1;i>0;i--){const j=crypto.randomInt(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
const list=R=>[...R.p].map(([id,p])=>({id,name:p.name,ready:p.ready,c:p.c,h:p.h,alive:p.alive}));
const send=R=>io.to(R.code).emit('room',{code:R.code,host:R.host,size:R.size,phase:R.phase,players:list(R),done:R.done,goal:R.goal});
function end(R,w){clearTimeout(R.timer);R.phase='lobby';io.to(R.code).emit('end',{w,roles:[...R.p.values()].map(p=>[p.name,p.role])});for(const p of R.p.values()){p.ready=false;p.alive=true}send(R)}
function check(R){if(R.phase==='lobby')return false;const a=[...R.p.values()].filter(p=>p.alive),m=a.filter(p=>p.role==='mafia').length;if(!m){end(R,'civ');return true}if(m*2>=a.length){end(R,'mafia');return true}if(R.done>=R.goal){end(R,'civ');return true}return false}
function tally(R){if(R.phase!=='meet')return;clearTimeout(R.timer);const c={};for(const v of R.votes.values())c[v]=(c[v]||0)+1;const top=Object.entries(c).sort((a,b)=>b[1]-a[1]);let out=null;if(top[0]&&top[0][0]!=='skip'&&(!top[1]||top[1][1]<top[0][1]))out=R.p.get(top[0][0]);if(out)out.alive=false;R.phase='play';for(const p of R.p.values())p.safe=false;io.to(R.code).emit('result',{name:out?out.name:null});send(R);check(R)}
io.on('connection',s=>{let R=null,last=0;const me=()=>R?.p.get(s.id);
 function join(room,d){if(!room)return s.emit('err','noroom');if(room.phase!=='lobby')return s.emit('err','started');if(room.p.size>=room.size)return s.emit('err','full');leave();R=room;
  R.p.set(s.id,{name:clean(d.name)||'Player',c:idx(d.c),h:idx(d.h),ready:false,alive:true,x:0,z:9,t:Date.now()});s.join(R.code);send(R)}
 function leave(){if(!R)return;const old=R;old.p.delete(s.id);s.leave(old.code);io.to(old.code).emit('gone',s.id);R=null;if(!old.p.size){clearTimeout(old.timer);return rooms.delete(old.code)}if(old.host===s.id)old.host=old.p.keys().next().value;send(old);check(old)}
 s.on('create',d=>{if(!d||rooms.size>=50)return;let code;do code=String(crypto.randomInt(1000,10000));while(rooms.has(code));const room={code,host:s.id,size:[5,10,15].includes(d.size)?d.size:10,phase:'lobby',p:new Map(),done:0,goal:1};rooms.set(code,room);join(room,d)});
 s.on('join',d=>d&&join(rooms.get(String(d.code)),d));
 s.on('look',d=>{const p=me();if(p&&d&&R.phase==='lobby'){p.name=clean(d.name)||p.name;p.c=idx(d.c);p.h=idx(d.h);send(R)}});
 s.on('ready',()=>{const p=me();if(p&&R.phase==='lobby'){p.ready=!p.ready;send(R)}});
 s.on('start',()=>{if(!R||R.host!==s.id||R.phase!=='lobby')return;const all=[...R.p];if(all.length<5)return s.emit('err','five');if(all.some(([,p])=>!p.ready))return s.emit('err','notready');
  const r=roles(all.length),team=all.filter((_,i)=>r[i]==='mafia').map(([,p])=>p.name);R.phase='play';R.done=0;R.goal=r.filter(x=>x!=='mafia').length*3;
  all.forEach(([id,p],i)=>{const a=i/all.length*6.283;Object.assign(p,{role:r[i],alive:true,x:Math.cos(a)*7,z:9+Math.sin(a)*1.6,t:Date.now(),uses:2,cool:0,safe:false,met:false,did:new Set()});io.to(id).emit('role',{role:r[i],team:r[i]==='mafia'?team:[],x:p.x,z:p.z})});send(R)});
 s.on('move',d=>{const p=me();if(!p||!d||R.phase!=='play')return;const{x,z,a}=d;if(![x,z,a].every(Number.isFinite)||Math.abs(x)>59||Math.abs(z)>45)return;const now=Date.now();if(Math.hypot(x-p.x,z-p.z)>Math.min((now-p.t)/1000,1)*14+1.5)return s.emit('fix',{x:p.x,z:p.z});p.x=x;p.z=z;p.t=now;if(p.alive)s.volatile.to(R.code).emit('pos',{id:s.id,x,z,a})});
 s.on('act',id=>{const p=me(),q=R?.p.get(id);if(!p||!q||!p.alive||!q.alive||R.phase!=='play'||Math.hypot(p.x-q.x,p.z-q.z)>3.5)return;
  if(p.role==='mafia'){if(q.role==='mafia'||Date.now()<p.cool)return s.emit('note','wait');p.cool=Date.now()+30000;if(q.safe)return s.emit('note','saved');q.alive=false;io.to(R.code).emit('gone',id);io.to(id).emit('note','dead');send(R);check(R)}
  else if(p.uses>0&&p.role==='doctor'){p.uses--;q.safe=true;s.emit('note','protected')}else if(p.uses>0&&p.role==='detective'){p.uses--;s.emit('note',q.role==='mafia'?'ismafia':'notmafia')}});
 s.on('task',i=>{const p=me();if(p&&R.phase==='play'&&p.role!=='mafia'&&Number.isInteger(i)&&i>=0&&i<20&&!p.did.has(i)){p.did.add(i);R.done++;send(R);check(R)}});
 s.on('meet',()=>{const p=me();if(!p||!p.alive||p.met||R.phase!=='play'||Math.hypot(p.x,p.z)>14)return;p.met=true;R.phase='meet';R.votes=new Map();R.timer=setTimeout(tally,60000,R);io.to(R.code).emit('meet',{by:p.name,sec:60});send(R)});
 s.on('vote',v=>{const p=me();if(!p||!p.alive||R.phase!=='meet'||R.votes.has(s.id)||(v!=='skip'&&!R.p.get(v)?.alive))return;R.votes.set(s.id,v);if(R.votes.size>=[...R.p.values()].filter(q=>q.alive).length)tally(R)});
 s.on('chat',t=>{const p=me(),text=clean(t,120);if(!p||!text||Date.now()-last<800)return;last=Date.now();const m={name:p.name,text};
  if(R.phase==='lobby'||(R.phase==='meet'&&p.alive))return io.to(R.code).emit('chat',m);
  for(const[id,q]of R.p)if(!p.alive?!q.alive:p.role==='mafia'&&q.role==='mafia')io.to(id).emit('chat',m)});
 s.on('disconnect',leave)});
srv.listen(process.env.PORT||3000,()=>console.log('MYSTERIOUS ready'));
