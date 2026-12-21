const express=require('express'),{Pool}=require('pg'),bcrypt=require('bcryptjs'),crypto=require('crypto');
const {DATABASE_URL,ADMIN_PASSWORD,PORT=3000}=process.env, OWNER='misaghseifoddin92@gmail.com';
const db=new Pool({connectionString:DATABASE_URL,ssl:/localhost|127\.0/.test(DATABASE_URL)?false:{rejectUnauthorized:false}});
const app=express();app.use(express.json({limit:'300kb'}),express.static('public'));
const h=f=>(q,r)=>f(q,r).catch(e=>r.status(e.status||500).json({error:e.status?e.message:'خطای سرور'}));
const fail=(m,s=400)=>{throw Object.assign(new Error(m),{status:s})};
const int=(v,a,b)=>{v=Math.floor(+v);if(!(v>=a&&v<=b))fail('عدد نامعتبر');return v};
const fresh=()=>({money:1000,orders:[],boxes:[],shelves:Array(6).fill(null),price:{},level:1,cashier:false,cleaner:false,dirt:0,acc:0,sold:0,wall:'#dfe8e4',floor:'#8d99a6',last:Date.now()});
const products=async(c=db)=>(await c.query('select * from products order by id')).rows;
function tick(s,P){const now=Date.now(),dt=Math.min(now-s.last,30000)/1000;s.last=now;
 s.boxes.push(...s.orders.filter(o=>o.at<=now));s.orders=s.orders.filter(o=>o.at>now);
 s.dirt=s.cleaner?0:Math.min(100,s.dirt+dt*.2);
 const wage=(s.cashier*.2+s.cleaner*.1)*dt;if(s.money<wage)s.cashier=s.cleaner=false;else s.money-=wage;
 s.acc+=dt*(s.cashier?.6:.25)*(1-s.dirt/150);
 for(;s.acc>=1;s.acc--){const full=s.shelves.filter(x=>x&&x.qty>0);if(!full.length)continue;
  const x=full[Math.random()*full.length|0],p=P.find(p=>p.id==x.pid);if(!p)continue;const price=s.price[p.id]||p.market;
  if(Math.random()<2-price/p.market){x.qty--;s.money+=price;s.sold++}}
 s.shelves=s.shelves.map(x=>x&&x.qty>0?x:null);s.money=Math.round(s.money*100)/100}
function act(s,a,P){const p=P.find(p=>p.id==a.pid);switch(a.type){
 case'order':{if(!p)fail('محصول نیست');const n=int(a.qty,1,50);if(s.money<p.cost*n)fail('پول کافی نیست');if(s.orders.length+s.boxes.length>=20)fail('انبار پر است');s.money-=p.cost*n;s.orders.push({id:crypto.randomUUID(),pid:p.id,qty:n,at:Date.now()+12000});break}
 case'stock':{const i=int(a.shelf,0,s.shelves.length-1),b=s.boxes.find(b=>b.id===a.box);if(!b)fail('جعبه نیست');const x=s.shelves[i];if(x&&x.pid!=b.pid)fail('این قفسه محصول دیگری دارد');const n=Math.min(b.qty,30-(x?x.qty:0));if(!n)fail('قفسه پر است');s.shelves[i]={pid:b.pid,qty:(x?x.qty:0)+n};b.qty-=n;s.boxes=s.boxes.filter(b=>b.qty>0);break}
 case'clear':{const i=int(a.shelf,0,s.shelves.length-1),x=s.shelves[i];if(x){s.boxes.push({id:crypto.randomUUID(),pid:x.pid,qty:x.qty});s.shelves[i]=null}break}
 case'price':if(!p)fail('محصول نیست');s.price[p.id]=int(a.value,1,100000);break;
 case'staff':if(!['cashier','cleaner'].includes(a.who))fail('نامعتبر');s[a.who]=!s[a.who];break;
 case'clean':s.dirt=0;break;
 case'expand':{const c=s.level*1500;if(s.level>=4)fail('حداکثر اندازه');if(s.money<c)fail('هزینه: '+c);s.money-=c;s.level++;s.shelves.push(null,null,null);break}
 case'design':for(const k of['wall','floor'])if(/^#[0-9a-f]{6}$/i.test(a[k]))s[k]=a[k];break}}
// تراکنش با قفل ردیف تا درخواست‌های همزمان پول را خراب نکنند
async function withUser(where,val,fn){const c=await db.connect();try{await c.query('begin');
 const u=(await c.query(`select * from users where ${where}=$1 for update`,[val])).rows[0];if(!u)fail('دوباره وارد شوید',401);
 const P=await products(c);tick(u.state,P);await fn(u,P);
 await c.query('update users set state=$1,banned=$2 where id=$3',[u.state,u.banned,u.id]);await c.query('commit');
 return{state:u.state,products:P,email:u.email,owner:u.email===OWNER,banned:u.banned}}catch(e){await c.query('rollback');throw e}finally{c.release()}}
app.post('/api/auth',h(async(q,r)=>{const email=String(q.body.email||'').trim().toLowerCase(),pass=String(q.body.password||'');
 if(!/^[^\s@<>"']+@[^\s@<>"']+\.[a-z]{2,}$/.test(email)||pass.length<6)fail('ایمیل معتبر و رمز حداقل ۶ حرف');
 const token=crypto.randomBytes(24).toString('hex');let u=(await db.query('select * from users where email=$1',[email])).rows[0];
 if(q.body.register){if(u)fail('این ایمیل ثبت شده');await db.query('insert into users(email,pass,token,state) values($1,$2,$3,$4)',[email,await bcrypt.hash(pass,10),token,fresh()])}
 else{if(!u||!await bcrypt.compare(pass,u.pass))fail('ایمیل یا رمز اشتباه');if(u.banned)fail('حساب شما مسدود است',403);await db.query('update users set token=$1 where id=$2',[token,u.id])}
 r.json({token})}));
app.post('/api/game',h(async(q,r)=>r.json(await withUser('token',String(q.headers.authorization),async(u,P)=>{if(u.banned)fail('حساب شما مسدود است',403);if(q.body.type)act(u.state,q.body,P)}))));
const admin=(q,r,n)=>{const a=Buffer.from(String(q.headers['x-admin']||'')),b=Buffer.from(ADMIN_PASSWORD||'');b.length&&a.length===b.length&&crypto.timingSafeEqual(a,b)?n():setTimeout(()=>r.status(401).json({error:'رمز اشتباه'}),1000)};
app.get('/api/admin/users',admin,h(async(q,r)=>r.json((await db.query("select id,email,banned,state->>'money' money,state->>'level' level,state->>'sold' sold from users order by id")).rows)));
app.get('/api/admin/users/:id',admin,h(async(q,r)=>r.json(await withUser('id',int(q.params.id,1,2e9),async()=>{}))));
app.post('/api/admin/users/:id',admin,h(async(q,r)=>r.json(await withUser('id',int(q.params.id,1,2e9),async u=>{if('ban'in q.body){u.banned=!!q.body.ban}if(q.body.money)u.state.money=Math.max(0,u.state.money+int(q.body.money,-1e9,1e9))}))));
app.get('/api/admin/products',admin,h(async(q,r)=>r.json(await products())));
app.post('/api/admin/products',admin,h(async(q,r)=>{const b=q.body,name=String(b.name||'').trim().slice(0,30),img=String(b.img||'');
 if(!name)fail('نام لازم است');if(img&&!/^data:image\/(png|jpeg);base64,[\w+/=]+$/.test(img))fail('عکس نامعتبر');
 await db.query('insert into products(name,cost,market,shape,color,img) values($1,$2,$3,$4,$5,$6)',[name,int(b.cost,1,1e5),int(b.market,1,1e5),['box','can','bottle'].includes(b.shape)?b.shape:'box',/^#[0-9a-f]{6}$/i.test(b.color)?b.color:'#e4572e',img]);r.json({ok:1})}));
app.delete('/api/admin/products/:id',admin,h(async(q,r)=>{await db.query('delete from products where id=$1',[int(q.params.id,1,2e9)]);r.json({ok:1})}));
(async()=>{await db.query(`create table if not exists users(id serial primary key,email text unique,pass text,token text,banned boolean default false,state jsonb);
create table if not exists products(id serial primary key,name text,cost int,market int,shape text,color text,img text)`);
if(!(await products()).length)await db.query("insert into products(name,cost,market,shape,color,img) values('شیر',20,30,'bottle','#eef4ff',''),('کنسرو',35,55,'can','#d9483b',''),('بیسکویت',15,25,'box','#e8a33d','')");
app.listen(PORT,()=>console.log('MS SIMULATOR on '+PORT))})();
