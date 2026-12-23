const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto'),{Server}=require('socket.io');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
const page=read('mysterious.html').replace('</body>','<script src="/socket.io/socket.io.js"></script></body>');
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0],f=u==='/'?[page,'text/html']:null;const au=/^\/(n\d+\.mp3)$/.exec(u),af=au&&path.join(__dirname,au[1]);if(af&&fs.existsSync(af)){r.writeHead(200,{'content-type':'audio/mpeg'});return fs.createReadStream(af).pipe(r)}if(!f){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':f[1]+'; charset=utf-8','cache-control':'no-cache'});r.end(f[0])});
const io=new Server(srv,{maxHttpBufferSize:2000}),rooms=new Map();
const clean=(s,n=16)=>String(s||'').replace(/[<>]/g,'').trim().slice(0,n),idx=v=>Math.max(0,Math.min(11,v|0));
function roles(n){const a=[...Array(n<=6?1:n<=11?2:3).fill('mafia'),'doctor','detective'];while(a.length<n)a.push('civilian');for(let i=n-1;i>0;i--){const j=crypto.randomInt(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
const list=R=>[...R.p].map(([id,p])=>({id,name:p.name,ready:p.ready,c:p.c,h:p.h,alive:p.alive}));
const send=R=>io.to(R.code).emit('room',{code:R.code,host:R.host,size:R.size,phase:R.phase,players:list(R),done:R.done,goal:R.goal});
const SPEED=+process.env.SPEED||1,house=i=>({x:[-38,-28,0,28,38][i%5],z:58+Math.floor(i/5)*12});
function place(R,id){const p=R.p.get(id),h=house(p.home);Object.assign(p,{x:h.x,z:h.z,t:Date.now()});io.to(id).emit('fix',h)}
function later(R,sec,f){clearTimeout(R.timer);R.timer=setTimeout(f,sec*1000/SPEED)}
function night(R){R.phase='night';R.round=(R.round||0)+1;R.kill=null;R.safe=null;for(const[id,p]of R.p){p.acted=false;place(R,id)}send(R);step(R,0)}
const STEPS=[null,'mafia','doctor','detective'];
function step(R,i){if(!rooms.has(R.code)||R.phase!=='night')return;if(i>3)return morning(R);R.step=i;const role=STEPS[i];let alive=false;
 for(const[id,p]of R.p){const mine=p.alive&&p.role===role;alive||=mine;io.to(id).emit('night',{step:role||'sleep',mine,sec:i?30:5})}
 later(R,i?(alive?30:8+crypto.randomInt(8)):5,()=>next(R));if(i)botNight(R,i,role)}
function next(R){for(const[id,p]of R.p)if(p.role===STEPS[R.step])place(R,id);step(R,R.step+1)}
function morning(R){let dead=null;const v=R.p.get(R.kill);if(v&&R.kill!==R.safe){v.alive=false;dead=v.name;io.to(R.kill).emit('note','dead')}
 R.phase='play';for(const p of R.p.values())p.t=Date.now();io.to(R.code).emit('morning',{name:dead});send(R);if(!check(R))later(R,human(R,()=>true)?180:15,()=>meet(R,''))}
function meet(R,by){if(R.phase!=='play')return;R.phase='meet';R.votes=new Map();later(R,60,()=>tally(R));io.to(R.code).emit('meet',{by,sec:60});send(R);botVote(R)}
/* test bots: server-side players so one person can try the game */
const bots=R=>[...R.p].filter(([,p])=>p.bot),any=a=>a[crypto.randomInt(a.length)],human=(R,f)=>[...R.p.values()].some(p=>!p.bot&&p.alive&&f(p));
function botNight(R,i,role){const mine=bots(R).filter(([,p])=>p.alive&&p.role===role);if(!mine.length||human(R,p=>p.role===role))return;const round=R.round;
 setTimeout(()=>{if(R.phase!=='night'||R.step!==i||R.round!==round)return;const alive=[...R.p].filter(([,p])=>p.alive);
  if(role==='mafia')R.kill=any(alive.filter(([,p])=>p.role!=='mafia'))?.[0];else if(role==='doctor')R.safe=any(alive)[0];next(R)},6000/SPEED)}
function botVote(R){const round=R.round;setTimeout(()=>{if(R.phase!=='meet'||R.round!==round)return;const alive=[...R.p].filter(([,p])=>p.alive);
  for(const[id,p]of alive)if(p.bot)R.votes.set(id,crypto.randomInt(4)?any(alive.filter(([x])=>x!==id))[0]:'skip');if(R.votes.size>=alive.length)tally(R)},8000/SPEED)}
function end(R,w){clearTimeout(R.timer);R.phase='lobby';io.to(R.code).emit('end',{w,roles:[...R.p.values()].map(p=>[p.name,p.role])});for(const p of R.p.values()){p.ready=!!p.bot;p.alive=true}send(R)}
function check(R){if(R.phase==='lobby')return false;const a=[...R.p.values()].filter(p=>p.alive),m=a.filter(p=>p.role==='mafia').length;if(!m){end(R,'civ');return true}if(m*2>=a.length){end(R,'mafia');return true}if(R.done>=R.goal){end(R,'civ');return true}return false}
function tally(R){if(R.phase!=='meet')return;clearTimeout(R.timer);R.phase='wait';const c={};for(const v of R.votes.values())c[v]=(c[v]||0)+1;const top=Object.entries(c).sort((a,b)=>b[1]-a[1]);let out=null;if(top[0]&&top[0][0]!=='skip'&&(!top[1]||top[1][1]<top[0][1]))out=R.p.get(top[0][0]);if(out)out.alive=false;io.to(R.code).emit('result',{name:out?out.name:null,role:out?out.role:null});send(R);if(!check(R))later(R,7,()=>night(R))}
io.on('connection',s=>{let R=null,last=0;const me=()=>R?.p.get(s.id);
 function join(room,d){if(!room)return s.emit('err','noroom');if(room.phase!=='lobby')return s.emit('err','started');if(room.p.size>=room.size)return s.emit('err','full');leave();R=room;
  R.p.set(s.id,{name:clean(d.name)||'Player',c:idx(d.c),h:idx(d.h),ready:false,alive:true,x:0,z:9,t:Date.now()});s.join(R.code);send(R)}
 function leave(){if(!R)return;const old=R;old.p.delete(s.id);s.leave(old.code);io.to(old.code).emit('gone',s.id);R=null;if(![...old.p.values()].some(p=>!p.bot)){clearTimeout(old.timer);return rooms.delete(old.code)}if(old.host===s.id)old.host=[...old.p].find(([,p])=>!p.bot)[0];send(old);check(old)}
 s.on('create',d=>{if(!d||rooms.size>=50)return;let code;do code=String(crypto.randomInt(1000,10000));while(rooms.has(code));const room={code,host:s.id,size:[5,10,15].includes(d.size)?d.size:10,phase:'lobby',p:new Map(),done:0,goal:1};rooms.set(code,room);join(room,d)});
 s.on('join',d=>d&&join(rooms.get(String(d.code)),d));
 s.on('look',d=>{const p=me();if(p&&d&&R.phase==='lobby'){p.name=clean(d.name)||p.name;p.c=idx(d.c);p.h=idx(d.h);send(R)}});
 s.on('ready',()=>{const p=me();if(p&&R.phase==='lobby'){p.ready=!p.ready;send(R)}});
 s.on('bots',()=>{if(!R||R.host!==s.id||R.phase!=='lobby')return;for(let i=1;R.p.size<R.size;i++)if(!R.p.has(R.code+'bot'+i))R.p.set(R.code+'bot'+i,{bot:true,name:'بوت '+i,c:i%12,h:(i+5)%12,ready:true,alive:true,x:0,z:9,t:Date.now()});send(R)});
 s.on('start',()=>{if(!R||R.host!==s.id||R.phase!=='lobby')return;const all=[...R.p];if(all.length<5)return s.emit('err','five');if(all.some(([,p])=>!p.ready))return s.emit('err','notready');
  const r=roles(all.length),team=all.filter((_,i)=>r[i]==='mafia').map(([,p])=>p.name);R.done=0;R.goal=Math.max(3,r.filter((x,i)=>x!=='mafia'&&!all[i][1].bot).length*3);
  all.forEach(([id,p],i)=>{Object.assign(p,{role:r[i],alive:true,home:i,...house(i),t:Date.now(),met:false,did:new Set()})});
  all.forEach(([id,p])=>io.to(id).emit('role',{role:p.role,team:p.role==='mafia'?team:[],x:p.x,z:p.z,me:p.home,homes:all.map(([hid,q])=>({id:hid,name:q.name,c:q.c,h:q.h,i:q.home}))}));night(R)});
 const turn=p=>p&&p.alive&&R.phase==='night'&&p.role===STEPS[R.step];
 s.on('move',d=>{const p=me();if(!p||!d||!(R.phase==='play'||turn(p)))return;const{x,z,a}=d;if(![x,z,a].every(Number.isFinite)||Math.abs(x)>59||z<-45||z>92)return;const now=Date.now();if(Math.hypot(x-p.x,z-p.z)>Math.min((now-p.t)/1000,1)*14+1.5)return s.emit('fix',{x:p.x,z:p.z});p.x=x;p.z=z;p.t=now;
  if(!p.alive)return;const m={id:s.id,x,z,a};if(R.phase==='play')return s.volatile.to(R.code).emit('pos',m);if(p.role==='mafia')for(const[id,q]of R.p)if(id!==s.id&&q.role==='mafia')io.to(id).emit('pos',m)});
 s.on('act',id=>{const p=me(),q=R?.p.get(id);if(!turn(p)||p.acted||!q||!q.alive)return;const h=house(q.home);if(Math.hypot(p.x-h.x,p.z-h.z)>4)return s.emit('note','closer');
  if(p.role==='mafia'){if(q.role==='mafia')return;R.kill=id;for(const o of R.p.values())if(o.role==='mafia')o.acted=true;s.emit('note','marked')}
  else{p.acted=true;if(p.role==='doctor'){R.safe=id;s.emit('note','protected')}else s.emit('note',q.role==='mafia'?'ismafia':'notmafia')}});
 s.on('sleep',()=>{const p=me();if(!turn(p))return;const h=house(p.home);if(Math.hypot(p.x-h.x,p.z-h.z)>4)return s.emit('note','gohome');p.acted=true;const awake=[...R.p.values()].some(q=>q.alive&&q.role===p.role&&!q.acted);if(!awake){clearTimeout(R.timer);next(R)}else place(R,s.id)});
 s.on('task',i=>{const p=me();if(p&&R.phase==='play'&&p.role!=='mafia'&&Number.isInteger(i)&&i>=0&&i<20&&!p.did.has(i)){p.did.add(i);R.done++;send(R);check(R)}});
 s.on('meet',()=>{const p=me();if(!p||!p.alive||p.met||R.phase!=='play'||Math.hypot(p.x,p.z)>14)return;p.met=true;meet(R,p.name)});
 s.on('vote',v=>{const p=me();if(!p||!p.alive||R.phase!=='meet'||R.votes.has(s.id)||(v!=='skip'&&!R.p.get(v)?.alive))return;R.votes.set(s.id,v);if(R.votes.size>=[...R.p.values()].filter(q=>q.alive).length)tally(R)});
 s.on('chat',t=>{const p=me(),text=clean(t,120);if(!p||!text||Date.now()-last<800)return;last=Date.now();const m={name:p.name,text};
  if(R.phase==='lobby'||(R.phase==='meet'&&p.alive))return io.to(R.code).emit('chat',m);
  for(const[id,q]of R.p)if(!p.alive?!q.alive:p.role==='mafia'&&q.role==='mafia')io.to(id).emit('chat',m)});
 s.on('disconnect',leave)});
setInterval(()=>{for(const R of rooms.values())if(R.phase==='play')bots(R).forEach(([id,p],i)=>{if(!p.alive)return;const t=Date.now()/1000+i*2;io.to(R.code).emit('pos',{id,x:-10+(i%8)*2.8+Math.sin(t/2),z:i<8?9:12,a:Math.cos(t/2)>0?1.57:-1.57})})},500).unref();
srv.listen(process.env.PORT||3000,()=>console.log('MYSTERIOUS ready'));
