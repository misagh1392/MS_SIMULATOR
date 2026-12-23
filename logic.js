const crypto=require('crypto');
const fail=(m,s=400)=>{throw Object.assign(new Error(m),{status:s})};
const int=(v,a,b)=>{v=Math.floor(+v);if(!(v>=a&&v<=b))fail('عدد نامعتبر');return v};
const spot=i=>[[-3.5,0,3.5][i%3],1-Math.floor(i/3)*2];
const fresh=()=>({money:1000,orders:[],truck:[],boxes:[],shelves:Array(9).fill(null),pos:[0,1,2].map(spot),price:{},level:1,cashier:false,cleaner:false,dirt:0,acc:0,sold:0,cart:null,open:true,wall:'#dfe8e4',floor:'#8d99a6',last:Date.now()});
function tick(s,P){
 if(!s.pos){s.pos=Array.from({length:Math.max(3,Math.ceil(s.shelves.length/3))},(_,i)=>spot(i));while(s.shelves.length<s.pos.length*3)s.shelves.push(null);s.truck=[];s.cart=null;s.open=true}
 const now=Date.now(),dt=Math.min(now-s.last,30000)/1000;s.last=now;
 s.truck.push(...s.orders.filter(o=>o.at<=now));s.orders=s.orders.filter(o=>o.at>now);
 s.dirt=s.cleaner?0:Math.min(100,s.dirt+dt*.2);
 const wage=(s.cashier*.2+s.cleaner*.1)*dt;if(s.money<wage)s.cashier=s.cleaner=false;else s.money-=wage;
 if(s.cart&&s.cashier){s.money+=total(s.cart);s.sold+=s.cart.items.length;s.cart=null}
 if(s.open&&!s.cart)s.acc=Math.min(3,s.acc+dt*(s.cashier?.5:.2)*(1-s.dirt/150));
 while(s.open&&!s.cart&&s.acc>=1){s.acc--;const items=[],want=1+(Math.random()*4|0);
  for(let n=0;n<want;n++){const full=s.shelves.filter(x=>x&&x.qty>0);if(!full.length)break;const x=full[Math.random()*full.length|0],p=P.find(p=>p.id==x.pid);if(!p)continue;const price=s.price[p.id]||p.market;if(Math.random()<2-price/p.market){x.qty--;items.push({pid:p.id,price})}}
  if(items.length){if(s.cashier){s.money+=total({items});s.sold+=items.length}else s.cart={items,scanned:0,pay:Math.random()<.5?'card':'cash'}}}
 s.shelves=s.shelves.map(x=>x&&x.qty>0?x:null);s.money=Math.round(s.money*100)/100}
const total=c=>c.items.reduce((a,i)=>a+i.price,0);
const pay=(s,c)=>{if(s.money<c)fail('پول کافی نیست');s.money-=c};
function act(s,a,P){const p=P.find(p=>p.id==a.pid),slot=()=>int(a.slot,0,s.shelves.length-1);switch(a.type){
 case'order':{if(!p)fail('محصول نیست');const n=int(a.qty,1,30);if(s.orders.length+s.truck.length>=8)fail('اول کامیون را خالی کنید');pay(s,p.cost*n);s.orders.push({id:crypto.randomUUID(),pid:p.id,qty:n,at:Date.now()+10000});break}
 case'unload':{const i=s.truck.findIndex(b=>b.id===a.box);if(i<0)fail('جعبه نیست');if(s.boxes.length>=24)fail('انبار پر است');s.boxes.push(...s.truck.splice(i,1));break}
 case'stock':{const i=slot(),b=s.boxes.find(b=>b.id===a.box);if(!b)fail('جعبه نیست');const x=s.shelves[i];if(x&&x.pid!=b.pid)fail('این طبقه محصول دیگری دارد');const n=Math.min(b.qty,10-(x?x.qty:0));if(!n)fail('طبقه پر است');s.shelves[i]={pid:b.pid,qty:(x?x.qty:0)+n};b.qty-=n;s.boxes=s.boxes.filter(b=>b.qty>0);break}
 case'clear':{const i=slot(),x=s.shelves[i];if(x){s.boxes.push({id:crypto.randomUUID(),pid:x.pid,qty:x.qty});s.shelves[i]=null}break}
 case'buyShelf':if(s.pos.length>=3+s.level*3)fail('اول مغازه را بزرگ کنید');pay(s,300);s.pos.push(spot(s.pos.length));s.shelves.push(null,null,null);break;
 case'move':{const i=int(a.shelf,0,s.pos.length-1),w=(9+s.level*3)/2-1.2,c=v=>Math.round(v*2)/2;s.pos[i]=[Math.max(-w,Math.min(w,c(+a.x||0))),Math.max(-6,Math.min(3,c(+a.z||0)))];break}
 case'scan':if(s.cart&&s.cart.scanned<s.cart.items.length)s.cart.scanned++;break;
 case'pay':{const c=s.cart;if(!c||c.scanned<c.items.length)fail('همه کالاها را اسکن کنید');if(a.method!==c.pay)fail('مشتری روش دیگری دارد');s.money+=total(c);s.sold+=c.items.length;s.cart=null;break}
 case'price':if(!p)fail('محصول نیست');s.price[p.id]=int(a.value,1,100000);break;
 case'staff':if(!['cashier','cleaner'].includes(a.who))fail('نامعتبر');s[a.who]=!s[a.who];break;
 case'open':s.open=!s.open;break;
 case'clean':s.dirt=0;break;
 case'expand':if(s.level>=4)fail('حداکثر اندازه');pay(s,s.level*1500);s.level++;break;
 case'design':for(const k of['wall','floor'])if(/^#[0-9a-f]{6}$/i.test(a[k]))s[k]=a[k];break}}
module.exports={fail,int,fresh,tick,act};
