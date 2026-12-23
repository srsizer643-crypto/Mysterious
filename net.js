(()=>{const so=io(),COL=[0x17171b,0xb8413c,0x2f66c4,0x2e8b62,0xf5f2ea,0x8e3b8e,0xd97b32,0x3f9fc4,0x7a5230,0xd9688a,0x5d6270,0xc9a227],hex=n=>'#'+n.toString(16).padStart(6,'0');
const css=document.createElement('style');css.textContent='.p2{position:fixed;background:#12131fee;border:1px solid #e0b83a88;border-radius:16px;padding:10px;color:#fff6d8;font-family:Changa,sans-serif;text-align:center;overflow:auto;z-index:6}.p2 button{margin:3px;font:700 15px Changa;padding:6px 12px}.p2 input{font:16px Changa;padding:6px;margin:3px;border-radius:9px;width:130px;user-select:text}';document.head.appendChild(css);
const el=(tag,par,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;par.appendChild(e);return e},btn=(par,text,f)=>{const b=el('button',par,text,'b');b.onclick=f;return b};
const panel=style=>{const d=el('div',document.body,null,'p2');d.style.cssText=style+';display:none';return d};
const side=panel('top:8px;bottom:8px;right:8px;width:min(46vw,310px)'),acts=panel('bottom:8px;left:50%;transform:translateX(-50%);white-space:nowrap;z-index:4'),mis=panel('top:110px;left:12px;bottom:150px;width:230px'),modal=panel('inset:6% 12%');
const show=(e,v)=>e.style.display=v?'block':'none';
const M={noroom:['الأوضة مش موجودة','Room not found'],started:['اللعبة بدأت','Game already started'],full:['الأوضة مليانة','Room is full'],five:['لازم 5 لاعيبة','Need 5 players'],notready:['لسه في حد مش جاهز','Someone is not ready'],wait:['استنى شوية','Wait a bit'],saved:['الدكتور أنقذه','The doctor saved them'],dead:['اتقتلت! بقيت متفرج','You were killed'],protected:['حميته','Protected'],ismafia:['ده مافيا!','This is Mafia!'],notmafia:['مش مافيا','Not Mafia'],mafia:['المافيا','Mafia'],doctor:['الدكتور','Doctor'],detective:['المحقق','Detective'],civilian:['مواطن','Civilian']};
const tr=k=>T(M[k][0],M[k][1]),ICON={mafia:'M3 21l12-12 3 3L6 24zM15 3l6 6-3 3-6-6z',doctor:'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',detective:'M10 3a7 7 0 1 0 4 12l6 6 2-2-6-6A7 7 0 0 0 10 3zm0 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8z',civilian:'M12 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM4 21c0-5 4-8 8-8s8 3 8 8z'};
let look={name:'',c:0,h:11,code:'',size:10};try{Object.assign(look,JSON.parse(localStorage.getItem('mystp')||'{}'))}catch(e){}
const keep=()=>{try{localStorage.setItem('mystp',JSON.stringify(look))}catch(e){}};
let room=null,role=null,log=[],note='',inGame=false;const others=new Map(),seats=[],Z=200;let table=null,sig='';
const toast=t=>{note=t;draw();setTimeout(()=>{if(note===t){note='';draw()}},3500)};
function buildTable(n){if(table){S.remove(table);}table=new THREE.Group();table.position.z=Z;S.add(table);seats.length=0;
 const add=(geo,c,x,y,z,ry=0)=>{const m=new THREE.Mesh(geo,mat(c));m.position.set(x,y,z);m.rotation.y=ry;table.add(m);return m},r=n<=5?3:n<=10?4.5:6;
 add(new THREE.CylinderGeometry(r+5,r+5,.2,48),0x3a2430,0,-.1,0);add(new THREE.CylinderGeometry(r-1,r-1,.25,48),0x6b4226,0,1,0);add(new THREE.CylinderGeometry(r-1.5,r-1.5,.04,48),0x1f5c46,0,1.15,0);add(new THREE.CylinderGeometry(.5,.9,1,20),0x3b2416,0,.5,0);
 for(let i=0;i<n;i++){const a=i/n*6.283,x=Math.sin(a)*r,z=Math.cos(a)*r;add(new THREE.BoxGeometry(1.1,.18,1),0xc9a227,x,.6,z,a);add(new THREE.BoxGeometry(1.1,1.5,.16),0x7a2e38,x*(1+.55/r),1.35,z*(1+.55/r),a);seats.push({x,z,a,g:null})}}
function seatPlayers(){const next=room.size+JSON.stringify(room.players.map(p=>[p.c,p.h]));if(next===sig)return;sig=next;buildTable(room.size);
 room.players.forEach((p,i)=>{const q=seats[i];if(!q)return;const g=makeChar(COL[p.c],COL[p.h]);g.position.set(q.x,.1,q.z);g.rotation.y=q.a+Math.PI;g.legs.forEach(l=>l.rotation.x=-1.4);table.add(g)})}
const lobbyCam=c=>{const r=room?room.size/3+6:9;c.position.set(0,r+2,Z+r+4);c.lookAt(room?2.5:0,.5,Z)};
const hud=v=>{for(const id of['t','w','j','z','pg','gear'])document.getElementById(id).style.display=v?'':'none'};
function lookUI(){const row=(label,key)=>{const d=el('div',side,label+' ');COL.forEach((c,i)=>{const b=el('button',d,'');b.style.cssText='width:20px;height:20px;border-radius:50%;background:'+hex(c)+';border:2px solid '+(look[key]===i?'#fff':'#0000')+';padding:0;margin:2px';b.onclick=()=>{look[key]=i;keep();if(room)so.emit('look',look);draw()}})};
 const n=el('input',side);n.placeholder=T('اسمك','Your name');n.value=look.name;n.maxLength=16;n.oninput=()=>{look.name=n.value;keep()};n.onchange=()=>room&&so.emit('look',look);row(T('البالطو','Coat'),'c');row(T('البرنيطة','Hat'),'h')}
function chatUI(par){const box=el('div',par);for(const m of log.slice(-4))el('div',box,m.name+': '+m.text);const i=el('input',par);i.placeholder=T('اكتب رسالة','Message');i.maxLength=120;i.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter'&&i.value){so.emit('chat',i.value);i.value=''}};btn(par,T('ابعت','Send'),()=>{if(i.value){so.emit('chat',i.value);i.value=''}})}
function draw(){if(inGame){show(side,false);return drawGame()}if(!side.open){show(side,false);return}show(side,true);side.textContent='';if(note)el('div',side,note).style.color='#f2c230';lookUI();
 if(!room){const d=el('div',side,T('عدد الكراسي ','Seats '));for(const n of[5,10,15])btn(d,n,()=>{look.size=n;draw()}).style.outline=look.size===n?'2px solid #fff':'';btn(side,T('أوضة جديدة','New room'),()=>so.emit('create',look));
  const c=el('input',side);c.placeholder=T('كود الأوضة','Room code');c.inputMode='numeric';c.value=look.code;c.oninput=()=>look.code=c.value.trim();btn(side,T('ادخل','Join'),()=>so.emit('join',look));btn(side,T('رجوع','Back'),()=>{side.open=false;globalThis.camHook=null;show(side,false);hud(true);menu(true)});return}
 el('h2',side,T('الكود: ','Code: ')+room.code);el('div',side,room.players.length+' / '+room.size);for(const p of room.players)el('span',side,p.name+(p.ready?' ✓':' …')+'  ');
 el('br',side);btn(side,T('جاهز','Ready'),()=>so.emit('ready'));if(room.host===so.id)btn(side,T('ابدأ','Start'),()=>so.emit('start'));btn(side,T('خروج','Leave'),()=>location.reload());chatUI(side)}
const near=()=>{let best=null,d=3.5;for(const[id,o]of others){const k=Math.hypot(o.g.position.x-P.position.x,o.g.position.z-P.position.z);if(k<d){d=k;best=id}}return best};
function drawGame(){const me=room.players.find(p=>p.id===so.id),alive=me&&me.alive;show(acts,true);acts.textContent='';const s=el('span',acts);s.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="#f2c230"><path d="'+ICON[role]+'"/></svg>';el('span',acts,' '+tr(role)+' · '+room.done+'/'+room.goal+' ');
 if(note)el('div',acts,note).style.color='#f2c230';
 if(alive&&role!=='civilian')btn(acts,role==='mafia'?T('اقتل','Kill'):role==='doctor'?T('احمي','Protect'):T('حقق','Investigate'),()=>{const id=near();id?so.emit('act',id):toast(T('قرّب من لاعب','Get closer'))});
 if(alive)btn(acts,T('اجتماع','Meeting'),()=>Math.hypot(P.position.x,P.position.z)<14?so.emit('meet'):toast(T('روح الميدان','Go to the plaza')));
 btn(acts,T('المهام','Missions'),()=>{show(mis,mis.style.display==='none');missions()});if(role==='mafia'||!alive)btn(acts,T('شات','Chat'),()=>{show(modal,true);modal.textContent='';chatUI(modal);btn(modal,T('إغلاق','Close'),()=>show(modal,false))})}
function missions(){mis.textContent='';el('b',mis,role==='mafia'?T('مهام للتمويه','Fake missions'):T('مهامك','Your missions'));for(const t of tasks){const d=el('div',mis,(t.done?'✓ ':'• ')+t.n+' — '+(places.find(q=>Math.abs(t.x-q.x)<q.w/2&&Math.abs(t.z-q.z)<q.d/2)||{name:''}).name);d.style.cssText='text-align:start;font-size:13px;color:'+(t.done?'#4cc274':'#fff6d8')}}
let meetOn=false,voted=false;
function meeting(by){if(by!=null){modal.by=by;voted=false}meetOn=true;show(modal,true);modal.textContent='';el('h3',modal,T('اجتماع طارئ — ','Emergency meeting — ')+modal.by);const me=room.players.find(p=>p.id===so.id);
 if(me&&me.alive&&!voted){for(const p of room.players.filter(p=>p.alive))btn(modal,p.name,()=>{voted=true;so.emit('vote',p.id);meeting()});btn(modal,T('تخطي','Skip'),()=>{voted=true;so.emit('vote','skip');meeting()})}else el('div',modal,T('مستني التصويت','Waiting for votes'));chatUI(modal)}
const drop=id=>{const o=others.get(id);if(o){S.remove(o.g);others.delete(id)}};
const reset=()=>{for(const t of tasks){t.done=false;t.icon.material=todo;t.beam.visible=true;t.m.material.color.set(0xffd23f)}};
globalThis.openLobby=()=>{side.open=true;paused=true;hud(false);globalThis.camHook=lobbyCam;if(!table)buildTable(look.size);draw()};
globalThis.onLang=()=>draw();globalThis.onTask=i=>so.emit('task',i);
so.on('err',k=>toast(tr(k)));so.on('note',k=>toast(tr(k)));
so.on('room',r=>{room=r;if(!inGame){seatPlayers();draw()}else{for(const id of others.keys())if(!r.players.some(p=>p.id===id&&p.alive))drop(id);drawGame();if(meetOn)meeting()}});
so.on('role',d=>{role=d.role;inGame=true;log=[];reset();side.open=false;show(side,false);show(modal,false);globalThis.camHook=null;paused=false;hud(true);document.getElementById('gear').style.display='none';P.position.set(d.x,0,d.z);toast(T('دورك: ','Your role: ')+tr(d.role)+(d.team.length?' ('+d.team.join('، ')+')':''))});
so.on('pos',d=>{let o=others.get(d.id);if(!o){const p=room.players.find(p=>p.id===d.id);if(!p)return;const g=makeChar(COL[p.c],COL[p.h]);g.position.set(d.x,0,d.z);S.add(g);others.set(d.id,o={g})}o.d=d});
so.on('gone',drop);so.on('fix',d=>P.position.set(d.x,0,d.z));
so.on('meet',d=>{paused=true;close();show(mis,false);log=[];meeting(d.by)});
so.on('result',d=>{meetOn=false;paused=false;show(modal,false);toast(d.name?T('خرج: ','Out: ')+d.name:T('محدش خرج','No one was out'))});
so.on('end',d=>{inGame=false;meetOn=false;paused=true;close();show(acts,false);show(mis,false);for(const id of[...others.keys()])drop(id);hud(false);show(modal,true);modal.textContent='';el('h2',modal,d.w==='mafia'?T('المافيا كسبت','Mafia wins'):T('المواطنين كسبوا','Civilians win'));for(const[n,r]of d.roles)el('div',modal,n+' — '+tr(r));
 btn(modal,T('رجوع للوبي','Back to lobby'),()=>{show(modal,false);sig='';openLobby();seatPlayers()})});
so.on('chat',m=>{log.push(m);if(meetOn)meeting();else if(!inGame){if(document.activeElement.tagName!=='INPUT')draw()}else toast(m.name+': '+m.text)});
so.on('disconnect',()=>toast(T('الاتصال فصل، حدّث الصفحة','Disconnected, refresh')));
let n=0;setInterval(()=>{if(inGame)so.emit('move',{x:P.position.x,z:P.position.z,a:P.rotation.y})},100);
(function f(){requestAnimationFrame(f);n+=.2;for(const{g,d}of others.values()){const dx=d.x-g.position.x,dz=d.z-g.position.z,w=Math.hypot(dx,dz)>.08?Math.sin(n)*.6:0;g.position.x+=dx*.25;g.position.z+=dz*.25;g.rotation.y=d.a;g.legs.forEach((l,i)=>l.rotation.x=i?-w:w)}})()})();
