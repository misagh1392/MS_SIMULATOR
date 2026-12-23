const $=id=>document.getElementById(id),view=new URLSearchParams(location.search).get('view');
const esc=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
let G,hold=null,app=null,moving=null,man,sig='',token=localStorage.getItem('ms'),quality=localStorage.getItem('q')||'2',msg='';
async function api(url,body,head){const r=await fetch(url,{method:body?'POST':'GET',headers:{'Content-Type':'application/json',...head},body:body&&JSON.stringify(body)}),d=await r.json();if(!r.ok)throw Error(d.error);return d}
async function auth(register){try{token=(await api('/api/auth',{email:$('em').value,password:$('pw').value,register})).token;localStorage.setItem('ms',token);start()}catch(e){alert(e.message)}}
async function send(a={}){try{G=view?await api('/api/admin/users/'+view,null,{'x-admin':sessionStorage.getItem('adm')}):await api('/api/game',a,{authorization:token});update();return true}catch(e){msg=e.message;if(/وارد|مسدود/.test(msg)){localStorage.removeItem('ms');alert(msg);location.reload()}update();setTimeout(()=>msg='',3000)}}
const R=new THREE.WebGLRenderer({antialias:true}),scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(70,1,.1,100);
R.outputEncoding=THREE.sRGBEncoding;R.shadowMap.type=THREE.PCFSoftShadowMap;scene.background=new THREE.Color('#9fd3e8').convertSRGBToLinear();scene.add(new THREE.HemisphereLight('#fff','#667',.7));
const sun=new THREE.DirectionalLight('#fff4dd',.7);sun.position.set(6,12,8);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.001;Object.assign(sun.shadow.camera,{left:-20,right:20,top:20,bottom:-20});scene.add(sun);
cam.position.set(0,1.7,6);cam.rotation.order='YXZ';
function gfx(q){quality=q;localStorage.setItem('q',q);R.setPixelRatio(Math.min(devicePixelRatio,+q));R.shadowMap.enabled=q>1;R.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();scene.traverse(o=>o.material&&[].concat(o.material).forEach(m=>m.needsUpdate=true))}
onresize=()=>gfx(quality);
const room=new THREE.Group(),people=new THREE.Group();scene.add(room,people);let truck,W=12;
const BOX=new THREE.BoxGeometry(1,1,1),CYL=new THREE.CylinderGeometry(.5,.5,1,16),mats={},texs={};
const mat=c=>mats[c]||(mats[c]=new THREE.MeshStandardMaterial({color:new THREE.Color(c).convertSRGBToLinear(),roughness:.65}));
function add(g,c,sx,sy,sz,x,y,z,data,geo=BOX){const m=new THREE.Mesh(geo,typeof c=='string'?mat(c):c);m.scale.set(sx,sy,sz);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;m.userData=data||{};g.add(m);return m}
const prod=id=>G.products.find(p=>p.id==id)||{name:'حذف‌شده',color:'#888888',shape:'box'};
const pm=p=>{if(!p.img)return p.color;if(!texs[p.id]){const t=new THREE.TextureLoader().load(p.img);t.encoding=THREE.sRGBEncoding;texs[p.id]=new THREE.MeshStandardMaterial({map:t})}return texs[p.id]};
function item(g,p,x,y,z,d){const h=p.shape=='bottle'?.36:p.shape=='can'?.2:.28;add(g,pm(p),p.shape=='bottle'?.13:.17,h,.17,x,y+h/2,z,d,p.shape=='box'?BOX:CYL)}
function text(lines,w,h,bg,fg){const c=document.createElement('canvas');c.width=512;c.height=512*h/w;const x=c.getContext('2d');x.fillStyle=bg;x.fillRect(0,0,c.width,c.height);x.fillStyle=fg;x.textAlign='center';const s=Math.min(60,c.height/(lines.length+1));x.font='bold '+s+'px Tahoma';lines.forEach((l,i)=>x.fillText(l,256,s*(i+1.2)));const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t}));return m}
// آدمک: دست‌ها از حالت T پایین آورده می‌شوند
new THREE.GLTFLoader().load('man.glb',g=>{const o=g.scene;o.updateMatrixWorld(true);
 o.traverse(b=>{if(/(Left|Right)Arm$/.test(b.name)&&b.children[0]){const a=b.getWorldPosition(new THREE.Vector3()),dir=b.children[0].getWorldPosition(new THREE.Vector3()).sub(a).normalize(),q=new THREE.Quaternion().setFromUnitVectors(dir,new THREE.Vector3(Math.sign(dir.x)*.15,-1,0).normalize()),pq=b.parent.getWorldQuaternion(new THREE.Quaternion());b.quaternion.premultiply(pq.clone().invert().multiply(q).multiply(pq));o.updateMatrixWorld(true)}if(b.isMesh){b.castShadow=true;b.frustumCulled=false}});
 let head;o.traverse(b=>{if(/Head$/.test(b.name))head=b});o.scale.multiplyScalar(1.6/head.getWorldPosition(new THREE.Vector3()).y);man=o;sig='';update()});
function human(x,z,shirt){const g=new THREE.Group();g.position.set(x,0,z);if(!man)return g;const o=THREE.SkeletonUtils.clone(man);
 o.traverse(m=>{if(m.isMesh&&/Outfit_Top/.test(m.material.name)&&shirt){m.material=m.material.clone();m.material.color.set(shirt)}if(/(Left|Right)UpLeg$/.test(m.name))(g.userData.legs||(g.userData.legs=[])).push([m,m.rotation.x])});g.add(o);return g}
function build(){const s=G.state;room.traverse(o=>{if(o.material&&o.material.isMeshBasicMaterial){o.material.map.dispose();o.material.dispose();o.geometry.dispose()}});people.traverse(o=>o.isSkinnedMesh&&o.skeleton.dispose());room.clear();people.clear();W=9+s.level*3;
 add(room,'#5b6168',60,.1,60,0,-.12,0);add(room,s.floor,W,.1,16,0,-.05,0);for(const k of[-1,1]){add(room,s.wall,.2,3.2,16,k*W/2,1.6,0);add(room,s.wall,W/2-1.5,3.2,.2,k*(W/4+.75),1.6,-8);add(room,'#1d6f6a',.25,.3,16,k*W/2,3.2,0);for(let z=-5;z<8;z+=4)add(room,'#fffbe6',.05,.15,1.6,k*(W/2-.13),2.8,z)}
 const sign=text(['MS SIMULATOR',s.open?'باز است':'بسته است'],3,.9,s.open?'#137a4b':'#9b2226','#fff');sign.position.set(0,3,-7.85);room.add(sign);
 const px=W/2-1.2;add(room,'#6b4b32',1.4,.8,.8,px,.4,-2,{pc:1});add(room,'#101820',.9,.6,.08,px,1.15,-2,{pc:1});add(room,'#59d0ff',.8,.5,.02,px,1.15,-1.95,{pc:1});
 s.pos.forEach(([x,z],i)=>{const d={shelf:i};add(room,moving===i?'#ffd25a':'#4c5a66',2,1.9,.05,x,.95,z-.32,d);for(const k of[-1,1])add(room,'#4c5a66',.06,1.9,.65,x+k,.95,z,d);
  for(let l=0;l<3;l++){const y=.2+l*.6,c=s.shelves[i*3+l],ds={shelf:i,slot:i*3+l};add(room,'#c9d1d6',2,.06,.65,x,y,z,ds);if(c)for(let n=0;n<c.qty;n++)item(room,prod(c.pid),x-.85+n*.19,y+.03,z+.1,ds)}});
 s.boxes.forEach((b,i)=>{if(b.id===hold)return;const x=-W/2+.8+(i%6)*.7,y=.3+Math.floor(i/6)*.56;add(room,'#b98a56',.6,.55,.6,x,y,-7.4,{box:b.id});add(room,pm(prod(b.pid)),.3,.3,.02,x,y,-7.08,{box:b.id})});
 truck=new THREE.Group();add(truck,'#333a40',2.4,.15,3,0,.7,0);for(const k of[-1,1]){add(truck,'#f1faee',.08,1.7,3,k*1.2,1.6,0);for(const z of[-2.5,.8])add(truck,'#111111',.3,.7,.7,k*1.2,.35,z)}add(truck,'#f1faee',2.48,.08,3,0,2.45,0);add(truck,'#e63946',2.4,1.8,1.3,0,1.4,-2.3);
 s.truck.forEach((b,i)=>{const x=-.75+(i%3)*.75,z=1-Math.floor(i/3)*.8;add(truck,'#b98a56',.65,.6,.65,x,1.08,z,{truck:b.id});add(truck,pm(prod(b.pid)),.3,.3,.02,x,1.08,z+.34,{truck:b.id})});
 truck.position.set(s.truck.length?0:30,0,-9.8);room.add(truck);
 const cx=-W/2+1.8;add(room,'#1d6f6a',1.2,.9,2.4,cx,.45,4,{till:1});add(room,'#222222',1.1,.04,1.6,cx,.92,3.7,{till:1});add(room,'#dd2222',.25,.06,.25,cx,.96,4.6,{scan:1});
 const c=s.cart,sum=c?c.items.slice(0,c.scanned).reduce((a,i)=>a+i.price,0):0,last=c&&c.scanned?c.items[c.scanned-1]:null;
 const scr=text(c?[last?prod(last.pid).name+' : '+last.price:'کالا را اسکن کنید','جمع: '+sum]:['صندوق آماده است'],.9,.6,'#04210f','#4f8');scr.position.set(cx,1.5,4.9);scr.rotation.y=Math.PI*.75;room.add(scr);
 if(c){c.items.slice(c.scanned).forEach((it,i)=>item(room,prod(it.pid),cx,.94,3.1+i*.3,{scan:1}));people.add(human(cx+1.2,3.8,'#e76f51')).children.at(-1).rotation.y=-Math.PI/2}
 if(s.cashier){const h=human(cx-1,4,'#2a9d8f');h.rotation.y=Math.PI/2;people.add(h)}
 if(s.cleaner){const h=human(W/2-1,3,'#7b5ea7');h.rotation.y=-Math.PI/2;people.add(h)}
 if(s.open&&s.shelves.some(x=>x))for(let i=0;i<3;i++){const h=human(0,6,['#3a86ff','#ffbe0b','#8338ec'][i]);h.userData.walk=i;people.add(h)}
 for(let i=0;i<Math.floor(s.dirt/15);i++)add(room,'#5a4a32',.7,.02,.5,Math.sin(i*7)*W/3,.02,4+Math.cos(i*5),{dirt:1})}
function update(){if(!G)return;const s=G.state,c=s.cart,key=JSON.stringify([s.shelves,s.pos,s.boxes,s.truck,s.level,s.wall,s.floor,s.cashier,s.cleaner,s.open,c,s.dirt/15|0,hold,moving,G.products.length]);if(key!==sig){sig=key;build()}
 const b=s.boxes.find(b=>b.id===hold);if(!b)hold=null;
 $('hud').innerHTML=[`💰 ${s.money.toFixed(0)}`,`🛍 ${s.sold}`,G.owner&&'👑 سازنده',s.orders.length&&'🚚 در راه',s.truck.length&&'📦 کامیون پشت مغازه است',b&&'✋ '+esc(prod(b.pid).name)+' ×'+b.qty,moving!==null&&'روی کف بزنید تا قفسه جابه‌جا شود',view&&'مدیر: '+esc(G.email),esc(msg)].filter(Boolean).map(t=>`<span>${t}</span>`).join('');
 $('pos').hidden=!c||!!view;if(c){const d=c.items.slice(0,c.scanned);$('pos').innerHTML='🧾 صندوق'+d.map(i=>`<div>${esc(prod(i.pid).name)} — ${i.price}</div>`).join('')+`<hr><b>جمع: ${d.reduce((a,i)=>a+i.price,0)}</b><br>`+(c.scanned<c.items.length?'<button onclick="scan()">اسکن کالا</button>':`مشتری: ${c.pay=='card'?'💳 کارت':'💵 نقد'}<br><button onclick="send({type:'pay',method:'card'})">کارتخوان</button><button onclick="send({type:'pay',method:'cash'})">نقد</button>`)}}
let audio;function scan(){audio=audio||new AudioContext();const o=audio.createOscillator();o.frequency.value=1400;o.connect(audio.destination);o.start();o.stop(audio.currentTime+.08);send({type:'scan'})}
const APPS={shop:['🛒','فروشگاه'],staff:['👥','کارمندان'],store:['🏬','تنظیمات مغازه'],door:['🚪','باز و بسته کردن'],game:['⚙️','تنظیمات بازی']};
function computer(a=app){app=a;const s=G.state,btn=(t,o)=>`<button onclick='run(${JSON.stringify(o)})'>${t}</button>`;$('pc').hidden=false;
 const body={shop:()=>G.products.map(p=>`<div><b>${esc(p.name)}</b> — خرید ${p.cost} | بازار ${p.market}<br>قیمت فروش <input type="number" value="${s.price[p.id]||p.market}" style="width:80px" onchange="run({type:'price',pid:${p.id},value:this.value})">${btn('سفارش ۱۰ تا',{type:'order',pid:p.id,qty:10})}</div>`).join(''),
 staff:()=>[['cashier','صندوقدار','۰٫۲'],['cleaner','نظافتچی','۰٫۱']].map(([k,n,w])=>`<div>${n} (حقوق ${w} در ثانیه) ${btn(s[k]?'اخراج':'استخدام',{type:'staff',who:k})}</div>`).join(''),
 store:()=>`<div>${btn('خرید قفسه (۳۰۰)',{type:'buyShelf'})}${btn('بزرگ کردن ('+s.level*1500+')',{type:'expand'})}</div><div>برای جابه‌جایی: ${s.pos.map((_,i)=>`<button onclick="moving=${i};$('pc').hidden=true;update()">قفسه ${i+1}</button>`).join('')}</div><div>دیوار <input type="color" value="${s.wall}" onchange="run({type:'design',wall:this.value})"> کف <input type="color" value="${s.floor}" onchange="run({type:'design',floor:this.value})"></div>`,
 door:()=>`<div>مغازه ${s.open?'باز':'بسته'} است ${btn(s.open?'بستن مغازه':'باز کردن مغازه',{type:'open'})}</div>`,
 game:()=>`<div>گرافیک ${[['1','کم'],['1.5','متوسط'],['2','بالا']].map(([v,n])=>`<button onclick="gfx('${v}');computer()">${quality==v?'✔ ':''}${n}</button>`).join('')}</div><div><button onclick="localStorage.removeItem('ms');location.reload()">خروج از حساب</button></div>`};
 $('desk').innerHTML=a?`<div class="win"><header>${APPS[a].join(' ')}<button onclick="computer(null)">✕</button></header>${body[a]()}</div>`:Object.entries(APPS).map(([k,[i,n]])=>`<span class="icon" onclick="computer('${k}')"><b>${i}</b>${n}</span>`).join('');
 $('task').innerHTML=`<button onclick="computer(null)">⊞ شروع</button><span>${esc(msg)} 💰${s.money.toFixed(0)}</span><button onclick="$('pc').hidden=true">خاموش</button>`}
async function run(a){await send(a);computer()}
function tap(e){if(view)return;const ray=new THREE.Raycaster();ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},cam);const hit=ray.intersectObjects(room.children,true)[0];if(!hit||hit.distance>6)return;const d=hit.object.userData;
 if(moving!==null){send({type:'move',shelf:moving,x:hit.point.x,z:hit.point.z});moving=null}
 else if(d.pc)computer(null);else if(d.scan){if(G.state.cart)scan()}else if(d.truck){send({type:'unload',box:d.truck}).then(ok=>{if(ok){hold=d.truck;update()}})}else if(d.box){hold=d.box;update()}else if(d.dirt)send({type:'clean'});else if('slot'in d){if(hold)send({type:'stock',slot:d.slot,box:hold});else if(G.state.shelves[d.slot]&&confirm('محصول این طبقه به انبار برگردد؟'))send({type:'clear',slot:d.slot})}}
const keys={};let drag;const code={KeyW:'w',KeyA:'a',KeyS:'s',KeyD:'d'};
onkeydown=e=>keys[code[e.code]]=1;onkeyup=e=>keys[code[e.code]]=0;
document.querySelectorAll('#pad button').forEach(b=>{b.onpointerdown=()=>keys[b.dataset.k]=1;b.onpointerup=b.onpointerleave=b.onpointercancel=()=>keys[b.dataset.k]=0});
R.domElement.onpointerdown=e=>drag={x:e.clientX,y:e.clientY,m:0,id:e.pointerId};
onpointermove=e=>{if(!drag||e.pointerId!==drag.id)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;cam.rotation.y-=dx*.005;cam.rotation.x=Math.max(-1.2,Math.min(1.2,cam.rotation.x-dy*.005));drag.m+=Math.abs(dx)+Math.abs(dy);drag.x=e.clientX;drag.y=e.clientY};
onpointerup=e=>{if(drag&&e.pointerId===drag.id){if(drag.m<8)tap(e);drag=null}};
let prev=0;function loop(t){requestAnimationFrame(loop);const dt=Math.min((t-prev)/1000,.05);prev=t;
 const f=(keys.w|0)-(keys.s|0),r=(keys.d|0)-(keys.a|0),y=cam.rotation.y,p=cam.position;p.x+=(-Math.sin(y)*f+Math.cos(y)*r)*4*dt;p.z+=(-Math.cos(y)*f-Math.sin(y)*r)*4*dt;p.x=Math.max(-W/2+.5,Math.min(W/2-.5,p.x));p.z=Math.max(-8.4,Math.min(7.5,p.z));if(p.z<-7.6&&Math.abs(p.x)>1.2)p.z=-7.6;
 people.children.forEach(g=>{const i=g.userData.walk;if(i===undefined)return;const a=t/5000+i*2.1,x=Math.sin(a)*(W/2-2),z=4.5+Math.cos(a*2);g.rotation.y=Math.atan2(x-g.position.x,z-g.position.z);g.position.set(x,0,z);(g.userData.legs||[]).forEach(([l,r],n)=>l.rotation.x=r+Math.sin(t/150+n*Math.PI)*.45)});R.render(scene,cam)}
async function start(){if(!await send())return alert(msg);$('login').hidden=true;$('hud').hidden=false;$('pad').hidden=!!view;document.body.append(R.domElement);gfx(quality);requestAnimationFrame(loop);setInterval(send,2000)}
if(view||token)start();
