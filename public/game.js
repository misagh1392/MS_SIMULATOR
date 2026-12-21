const $=id=>document.getElementById(id),view=new URLSearchParams(location.search).get('view');
const esc=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
let G,hold=null,sig='',token=localStorage.getItem('ms'),quality=localStorage.getItem('q')||'2',msg='';
async function api(url,body,head){const r=await fetch(url,{method:body?'POST':'GET',headers:{'Content-Type':'application/json',...head},body:body&&JSON.stringify(body)}),d=await r.json();if(!r.ok)throw Error(d.error);return d}
async function auth(register){try{token=(await api('/api/auth',{email:$('em').value,password:$('pw').value,register})).token;localStorage.setItem('ms',token);start()}catch(e){alert(e.message)}}
async function send(a={}){try{G=view?await api('/api/admin/users/'+view,null,{'x-admin':sessionStorage.getItem('adm')}):await api('/api/game',a,{authorization:token});update();return true}catch(e){msg=e.message;if(/وارد|مسدود/.test(msg)){localStorage.removeItem('ms');alert(msg);location.reload()}update();setTimeout(()=>msg='',3000)}}
const R=new THREE.WebGLRenderer({antialias:true}),scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(70,1,.1,100);
scene.background=new THREE.Color('#9fd3e8');scene.add(new THREE.HemisphereLight('#fff','#667',.8));
const sun=new THREE.DirectionalLight('#fff',.6);sun.position.set(6,12,8);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-20,right:20,top:20,bottom:-20});scene.add(sun);
cam.position.set(0,1.7,5);cam.rotation.order='YXZ';
function gfx(q){quality=q;localStorage.setItem('q',q);R.setPixelRatio(Math.min(devicePixelRatio,+q));R.shadowMap.enabled=q>1;R.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();scene.traverse(o=>o.material&&[].concat(o.material).forEach(m=>m.needsUpdate=true))}
onresize=()=>gfx(quality);
const room=new THREE.Group(),people=new THREE.Group();scene.add(room,people);let truck,W=12;
const BOX=new THREE.BoxGeometry(1,1,1),CYL=new THREE.CylinderGeometry(.5,.5,1,16),mats={},texs={};
const mat=c=>mats[c]||(mats[c]=new THREE.MeshStandardMaterial({color:c}));
function add(g,c,sx,sy,sz,x,y,z,data,geo=BOX){const m=new THREE.Mesh(geo,typeof c=='string'?mat(c):c);m.scale.set(sx,sy,sz);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;m.userData=data||{};g.add(m);return m}
const prod=id=>G.products.find(p=>p.id==id)||{name:'حذف‌شده',color:'#888',shape:'box'};
const pm=p=>!p.img?p.color:texs[p.id]||(texs[p.id]=new THREE.MeshStandardMaterial({map:new THREE.TextureLoader().load(p.img)}));
function build(){const s=G.state;room.clear();W=9+s.level*3;
 add(room,s.floor,W,.1,16,0,-.05,0);add(room,s.wall,.2,3,16,-W/2,1.5,0);add(room,s.wall,.2,3,16,W/2,1.5,0);add(room,s.wall,W,3,.2,0,1.5,-8);
 add(room,'#6b4b32',1.6,.8,.8,W/2-1.2,.4,6,{pc:1});add(room,'#101820',.9,.6,.08,W/2-1.2,1.15,6,{pc:1});add(room,'#59d0ff',.8,.5,.02,W/2-1.2,1.15,5.95,{pc:1});
 add(room,'#f5c542',W-1,.02,.15,0,.02,-5);
 s.shelves.forEach((x,i)=>{const cx=-W/2+1.8+(i%3)*((W-3.6)/2),cz=1.5-Math.floor(i/3)*1.6,d={shelf:i};
  for(const y of[.3,.95,1.6])add(room,'#c9d1d6',2,.08,.6,cx,y,cz,d);add(room,'#4c5a66',2,1.8,.05,cx,.9,cz-.32,d);
  if(x){const p=prod(x.pid);for(let n=0;n<x.qty;n++){const thin=p.shape=='bottle';add(room,pm(p),thin?.14:.2,thin?.42:p.shape=='can'?.22:.3,.18,cx-.85+(n%10)*.19,.34+Math.floor(n/10)*.65+(thin?.21:p.shape=='can'?.11:.15),cz,d,p.shape=='box'?BOX:CYL)}}});
 s.boxes.forEach((b,i)=>{if(b.id===hold)return;const x=-W/2+1+(i%8),y=.3+Math.floor(i/8)*.6;add(room,'#b98a56',.6,.55,.6,x,y,-6.8,{box:b.id});add(room,pm(prod(b.pid)),.3,.3,.02,x,y,-6.48,{box:b.id})});
 for(let i=0;i<Math.floor(s.dirt/15);i++)add(room,'#5a4a32',.7,.02,.5,Math.sin(i*7)*W/3,.02,2.8+Math.cos(i*5),{dirt:1});
 if(s.cashier){add(room,'#2a9d8f',.5,1.4,.3,-W/2+1,.7,5);add(room,'#f1c7a3',.35,.35,.35,-W/2+1,1.6,5)}
 if(s.cleaner){add(room,'#7b5ea7',.5,1.4,.3,W/2-1,.7,-3);add(room,'#f1c7a3',.35,.35,.35,W/2-1,1.6,-3)}
 truck=new THREE.Group();add(truck,'#e63946',1.6,1.4,1.4,-1.9,1,0);add(truck,'#f1faee',2.6,1.8,1.6,.3,1.2,0);for(const x of[-2,0,1.2])add(truck,'#111',.6,.6,1.8,x,.3,0);truck.position.set(30,0,-10.5);room.add(truck);
 const n=Math.min(6,s.shelves.filter(x=>x).length*2);people.clear();for(let i=0;i<n;i++){const g=new THREE.Group();add(g,['#3a86ff','#ff6b6b','#2d6a4f'][i%3],.4,1.2,.3,0,.6,0);add(g,'#f1c7a3',.3,.3,.3,0,1.4,0);g.userData=i;people.add(g)}}
function update(){if(!G)return;const s=G.state,key=JSON.stringify([s.shelves,s.boxes,s.level,s.wall,s.floor,s.cashier,s.cleaner,s.dirt/15|0,hold,G.products.length]);if(key!==sig){sig=key;build()}
 const b=s.boxes.find(b=>b.id===hold);if(!b)hold=null;
 $('hud').innerHTML=`💰 ${s.money.toFixed(0)} | فروش: ${s.sold}${G.owner?' | 👑 سازنده':''}${s.orders.length?' | 🚚 در راه':''}${b?' | 📦 '+esc(prod(b.pid).name)+' ×'+b.qty:''}${view?' | بازدید مدیر: '+esc(G.email):''}<br>${esc(msg)}`}
function computer(){const s=G.state;$('pc').hidden=false;$('pc').innerHTML=`<button onclick="$('pc').hidden=true">بستن</button><h3>کامپیوتر فروشگاه</h3>`+
 G.products.map(p=>`<div>${esc(p.name)} (خرید ${p.cost}، بازار ${p.market})<br>قیمت فروش <input type="number" value="${s.price[p.id]||p.market}" style="width:80px" onchange="send({type:'price',pid:${p.id},value:this.value})"><button onclick="send({type:'order',pid:${p.id},qty:10}).then(o=>o&&computer())">سفارش ۱۰ تا</button></div>`).join('')+
 `<hr><button onclick="send({type:'staff',who:'cashier'}).then(computer)">${s.cashier?'اخراج':'استخدام'} صندوقدار</button><button onclick="send({type:'staff',who:'cleaner'}).then(computer)">${s.cleaner?'اخراج':'استخدام'} نظافتچی</button><button onclick="send({type:'expand'}).then(computer)">بزرگ کردن مغازه (${s.level*1500})</button><br>
 دیوار <input type="color" value="${s.wall}" onchange="send({type:'design',wall:this.value})"> کف <input type="color" value="${s.floor}" onchange="send({type:'design',floor:this.value})"><br>گرافیک <select onchange="gfx(this.value)">${[['1','کم'],['1.5','متوسط'],['2','بالا']].map(([v,n])=>`<option value="${v}" ${v==quality?'selected':''}>${n}</option>`)}</select><button onclick="localStorage.removeItem('ms');location.reload()">خروج</button>`}
function tap(e){if(view)return;const ray=new THREE.Raycaster();ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},cam);const hit=ray.intersectObjects(room.children)[0];if(!hit||hit.distance>5)return;const d=hit.object.userData;
 if(d.pc)computer();else if(d.box){hold=d.box;update()}else if(d.dirt)send({type:'clean'});else if('shelf'in d){if(hold)send({type:'stock',shelf:d.shelf,box:hold});else if(G.state.shelves[d.shelf]&&confirm('محصول این قفسه به انبار برگردد؟'))send({type:'clear',shelf:d.shelf})}}
const keys={};let drag;const code={KeyW:'w',KeyA:'a',KeyS:'s',KeyD:'d'};
onkeydown=e=>keys[code[e.code]]=1;onkeyup=e=>keys[code[e.code]]=0;
document.querySelectorAll('#pad button').forEach(b=>{b.onpointerdown=()=>keys[b.dataset.k]=1;b.onpointerup=b.onpointerleave=b.onpointercancel=()=>keys[b.dataset.k]=0});
R.domElement.onpointerdown=e=>drag={x:e.clientX,y:e.clientY,m:0,id:e.pointerId};
onpointermove=e=>{if(!drag||e.pointerId!==drag.id)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;cam.rotation.y-=dx*.005;cam.rotation.x=Math.max(-1.2,Math.min(1.2,cam.rotation.x-dy*.005));drag.m+=Math.abs(dx)+Math.abs(dy);drag.x=e.clientX;drag.y=e.clientY};
onpointerup=e=>{if(drag&&e.pointerId===drag.id){if(drag.m<8)tap(e);drag=null}};
let prev=0;function loop(t){requestAnimationFrame(loop);const dt=Math.min((t-prev)/1000,.05);prev=t;
 const f=(keys.w|0)-(keys.s|0),r=(keys.d|0)-(keys.a|0),y=cam.rotation.y,p=cam.position;p.x+=(-Math.sin(y)*f+Math.cos(y)*r)*4*dt;p.z+=(-Math.cos(y)*f-Math.sin(y)*r)*4*dt;p.x=Math.max(-W/2+.5,Math.min(W/2-.5,p.x));p.z=Math.max(-6,Math.min(7.5,p.z));
 if(truck&&G){const to=G.state.orders.length?0:30;truck.position.x+=(to-truck.position.x)*dt}
 people.children.forEach(g=>{const i=g.userData,a=t/4000+i*2;g.position.set(Math.sin(a)*(W/2-1.5),0,3+Math.sin(i)+Math.cos(a*2)*.5)});R.render(scene,cam)}
async function start(){if(!await send())return alert(msg);$('login').hidden=true;$('hud').hidden=false;$('pad').hidden=!!view;document.body.append(R.domElement);gfx(quality);requestAnimationFrame(loop);setInterval(send,3000)}
if(view||token)start();
