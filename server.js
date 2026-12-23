const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto'),{Server}=require('socket.io');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
const page=read('mysterious.html').replace('</body>','<script src="/socket.io/socket.io.js"></script><script src="/net.js"></script></body>'),net=read('net.js');
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];
 if(u==='/'){r.writeHead(200,{'content-type':'text/html; charset=utf-8'});return r.end(page)}
 if(u==='/net.js'){r.writeHead(200,{'content-type':'text/javascript; charset=utf-8'});return r.end(net)}
 r.writeHead(404);r.end()});
const io=new Server(srv,{maxHttpBufferSize:2000}),rooms=new Map();
function assignRoles(n){const m=n<=6?1:n<=11?2:3,a=[...Array(m).fill('mafia'),'doctor','detective'];while(a.length<n)a.push('civilian');for(let i=n-1;i>0;i--){const j=crypto.randomInt(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
const clean=s=>String(s||'').replace(/[<>]/g,'').trim().slice(0,16)||'لاعب';
function send(code){const R=rooms.get(code);if(R)io.to(code).emit('room',{code,host:R.host,started:R.started,players:[...R.p].map(([id,p])=>({id,name:p.name,ready:p.ready,color:p.color}))})}
io.on('connection',s=>{let code=null,lastChat=0;
 const me=()=>rooms.get(code)?.p.get(s.id);
 function join(c,name){const R=rooms.get(c);if(!R)return s.emit('err','الأوضة مش موجودة');if(R.started)return s.emit('err','اللعبة بدأت');if(R.p.size>=15)return s.emit('err','الأوضة مليانة');
  leave();code=c;const used=new Set([...R.p.values()].map(p=>p.color));let color=0;while(used.has(color))color++;
  R.p.set(s.id,{name:clean(name),ready:false,color,x:0,z:9,t:Date.now()});s.join(c);send(c)}
 function leave(){const R=rooms.get(code);if(!R)return;R.p.delete(s.id);s.leave(code);io.to(code).emit('gone',s.id);if(!R.p.size)rooms.delete(code);else{if(R.host===s.id)R.host=R.p.keys().next().value;send(code)}code=null}
 s.on('create',name=>{if(rooms.size>=50)return s.emit('err','السيرفر مليان');let c;do c=String(crypto.randomInt(1000,10000));while(rooms.has(c));rooms.set(c,{host:s.id,started:false,p:new Map()});join(c,name)});
 s.on('join',d=>join(String(d?.code||''),d?.name));
 s.on('ready',()=>{const p=me();if(p&&!rooms.get(code).started){p.ready=!p.ready;send(code)}});
 s.on('start',()=>{const R=rooms.get(code);if(!R||R.host!==s.id||R.started)return;const list=[...R.p];
  if(list.length<5)return s.emit('err','لازم 5 لاعيبة على الأقل');if(list.some(([,p])=>!p.ready))return s.emit('err','لسه في حد مش جاهز');
  R.started=true;const roles=assignRoles(list.length),mafia=list.filter((_,i)=>roles[i]==='mafia').map(([,p])=>p.name);
  list.forEach(([id,p],i)=>{p.role=roles[i];io.to(id).emit('role',{role:roles[i],team:roles[i]==='mafia'?mafia:[]})});send(code)});
 s.on('move',d=>{const p=me();if(!p||!d)return;const x=+d.x,z=+d.z,a=+d.a;if(![x,z,a].every(Number.isFinite)||Math.abs(x)>59||Math.abs(z)>45)return;
  const now=Date.now(),max=Math.min((now-p.t)/1000,1)*14+1.5;if(Math.hypot(x-p.x,z-p.z)>max)return s.emit('fix',{x:p.x,z:p.z});
  p.x=x;p.z=z;p.t=now;s.volatile.to(code).emit('pos',{id:s.id,x,z,a})});
 s.on('disconnect',leave)});
srv.listen(process.env.PORT||3000,()=>console.log('MYSTERIOUS ready'));
