const express=require('express'),{Pool}=require('pg'),bcrypt=require('bcryptjs'),crypto=require('crypto');
const {DATABASE_URL,ADMIN_PASSWORD,PORT=3000}=process.env, OWNER='misaghseifoddin92@gmail.com';
const db=new Pool({connectionString:DATABASE_URL,ssl:/localhost|127\.0/.test(DATABASE_URL)?false:{rejectUnauthorized:false}});
const app=express();app.use(express.json({limit:'300kb'}),express.static('public'));
const h=f=>(q,r)=>f(q,r).catch(e=>r.status(e.status||500).json({error:e.status?e.message:'خطای سرور'}));
const {fail,int,fresh,tick,act}=require('./logic');
const products=async(c=db)=>(await c.query('select * from products order by id')).rows;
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
