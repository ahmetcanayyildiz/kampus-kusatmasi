import { dkKat, bekleme } from './dkKat';
import { kutuphaneKur } from './kutuphane';
import { KAT } from '../veri';
import { dk,dkHol,ilk,son,katAdi,katNo,girisKat, yanGiris, type Plan } from './yerlesim';
import { Yapi } from './malzeme';
import { bitki, dose, isik, pencere } from './doseme';

const duvar='#faf8f2',metal='#939fa1',zemin='#dedbd3',t=2.95;
export const esik=-1.9;
export const ara=esik-4;
export const arka=ara-2.87;

// Her iki kat da ortak sahanlığı aynı noktada çizer. Doğu kolu çıkar, batı kolu iner.
function merdiven(y:Yapi,p:Plan){
  const yukari=p.k<son(p.b),asagi=p.k>ilk(p.b);
  const a=asagi?-KAT:0,b=yukari?KAT+t:t;
  for(const x of [-2.025,2.025])y.kutu(x,(a+b)/2,(arka+esik)/2,.12,b-a,esik-arka,duvar);
  y.kutu(0,(a+b)/2,arka,4.16,b-a,.16,duvar);
  y.yatay(0,b,(arka+esik)/2,4.1,esik-arka,zemin,'karo',2);
  y.yatay(0,a,(arka+esik)/2,4.1,esik-arka,zemin,'tas',2);
  for(const f of [-1,0]){
    if(f===-1?!asagi:!yukari)continue;
    const h=f*KAT;
    y.kutu(0,h+KAT/2-.1,(arka+ara)/2,4,.2,ara-arka,'#e4dbc8','tas');
    y.kutu(0,h+KAT/2+1.49,arka+.1,2.85,.82,.044,'#c59654','ahsap');
    for(const u of [-1.1,1.1]){
      y.kutu(u,h+4.41,ara-1.66,.59,.06,.6,'#babfc0');
      y.yatay(u,h+4.37,ara-1.66,.55,.55,'#fffef7');
      for(let i=-2;i<3;i++)y.kutu(u+i*.1,h+4.36,ara-1.66,.015,.02,.54,metal);
    }
    y.levha(0,h+KAT/2+2.26,arka+.13,1.24,.29,0,'←  '+katNo(p.k+f+1)+'    /    '+katNo(p.k+f)+'  →');
    for(const s of [-1,1]){
      for(let j=0;j<10;j++){
        const v=h+(s===1?j+1:20-j)*KAT/20;
        const z=esik-.2-.4*j;
        y.kutu(s*1.04,v-.143,z,1.84,.232,.402,'#413f40','tas');
        y.kutu(s*1.04,v-.025,z,1.86,.05,.418,'#eee4d1','tas');
        y.kutu(s*1.04,v+.002,z+s*.155,1.81,.006,.025,'#6b6058');
      }
      y.plak(s*1.04,esik,h+(s>0?0:KAT),h+KAT/2);
      y.kupeste(s*.12,h+(s===1?0:KAT),h+KAT/2,esik,ara);
      for(const [z,v] of [[ara,h+KAT/2],[esik,h+(s===1?0:KAT)]])
        y.kutu(s*.11,v+.48,z,.19,.99,.21,'#e0d5c4','tas');
    }
    // Yalnızca komşu katın boşluğunu kapat. Mevcut geçitte baş mesafesi 2,4 m.
    const komsu=f<0?-KAT:KAT;
    y.kutu(0,komsu+t/2,esik+.13,4.07,t,.16,'#dfe6e6','karo');
    for(const u of [-1,0,1])y.kutu(u*1.86,komsu+1.22,esik+.021,.054,2.45,.08,metal);
    y.kutu(0,komsu+2.45,esik+.02,3.95,.051,.08,metal);
    y.kutu(0,h+KAT-.17,esik+.06,3.97,.34,.14,'#ada699');
  }
  if(!p.zemin){
    y.yatay(0,0,-1.775,4.32,.25,'#dbd4c8','tas',2.4);
    for(const m of [-1,1])y.kutu(m*2.055,1.47,-1.76,.22,2.94,.36,duvar);
  }
  y.kutu(0,t+.14,esik,4,.28,.29,duvar);
  if(!asagi||!yukari){
    const x=!asagi?-1.05:1.05;
    y.kutu(x,.53,esik,1.92,1.06,.12,'#eadcc7','tas',0,true);
    y.kutu(x,1.08,esik,1.95,.063,.16,metal);
  }
  if(!p.zemin){
    y.kutu(0,.535,-1.76,.29,1.07,.29,'#e3dbd1','tas');
    y.kutu(0,2.69,-1.67,4.23,.54,.22,duvar);
    y.duvar(0,-1.93,.24,.34);
  }
  if(p.b===dk){
    y.kutu(2.145,1.5,-1.51,.48,3,.38,duvar);
    y.dikey(2.145,1.66,-1.31,.36,.26,0,'kagit');
    y.kutu(2.145,1.12,-1.26,.132,.148,.118,'#bf2826');
    y.kutu(2.145,1.12,-1.196,.074,.06,.01,'#f4ddd9');
    if(p.zemin){
      y.yatay(1.445,2.907,1.5,7.06,6.47,'#e0dfdb');
      y.kutu(1.45,2.813,4.72,7.07,.258,.19,'#f0efed');
      for(const u of [-.75,2.87])isik(y,u,3.04,false,2.90);
      
      
      for(let j=0;j<4;j++)y.yatay(1.5,.021,.5+1.55*j,6,2.8,'#fffde9','aydinlik',0,.5);
    }
    return;
  }
  if(yukari)y.levha(1.02,2.68,-1.38,1.55,.29,0,'↑   '+katNo(p.k+1)+'   ÜST KAT');
  if(asagi)y.levha(-1.02,2.68,-1.38,1.55,.29,0,'↓   '+katNo(p.k-1)+'   ALT KAT');
}
function dkAsansorleri(y:Yapi,p:Plan){
  const {bati:a,dogu:b,son,kapilar}=dkHol;
  const m=(a+b)/2,aci=-Math.PI/2,bas=p.zemin?-1.4:-1.65;
  const uzun=bas-son,orta=(bas+son)/2;
  y.yatay(m,.012,orta,b-a,uzun,'#777477','tas',2.4);
  y.yatay(m,t-.015,orta,b-a,uzun,duvar);
  for(let i=0;i<4;i++)for(const s of [-1,1])
    y.yatay(m+s*.79,.017,bas-(i+.5)*uzun/4,1.48,uzun/4-.23,'#e2e1dc','tas',2.4);
  for(const z of [-2.75,-5.45,-8.12])isik(y,m,z,false);
  if(p.zemin){
    for(const [u,v] of [[bas,-5.93],[-7.43,son]])y.kutu(a+.055,t/2,(u+v)/2,.11,t,u-v,'#e6ddd6','tugla',0,true);
    for(const z of [-5.93,-7.43])y.kutu(a+.07,1.29,z,.136,2.58,.058,'#552c32');
    y.kutu(a+.082,2.4,-6.68,.08,.32,1.49,'#a69c9a');
    y.kutu(a+.082,2.76,-6.68,.08,.38,1.49,duvar);
    y.kutu(a+.705,1.11,-7.413,1.33,2.22,.062,'#cf8a4d','ahsap',0,true);
    y.kutu(a+1.23,1.03,-7.35,.146,.044,.085,metal);
    y.levha(a+.121,1.58,-5.664,.422,.136,Math.PI/2,'D-109');
    y.dikey(a+.122,1.314,-5.664,.317,.38,Math.PI/2,'kagit');
  }else y.kutu(a+.055,t/2,orta,.11,t,uzun,'#fff3ed','tugla',0,true);
  for(const s of [-1,1])y.kutu(m+s*1.41,2.79,orta,.19,.08,uzun,'#a6adae','delik');
  y.kutu(b-.375,.437,-7.66,.403,.874,.393,'#c2c3c5','duz',0,true);
  y.oval(b-.375,1.078,-7.66,.345,.404,.345,'#78a8cf',.172);
  y.kutu(m,t/2,son,b-a,t,.14,duvar,'duz',0,true);
  y.kutu(m+.47,1.1,son+.09,1.04,2.2,.09,'#784335');
  y.kutu(m+.47,1.07,son+.15,.94,2.14,.06,'#cc915f','ahsap');
  y.kutu(m+.12,1.01,son+.21,.14,.04,.07,metal);
  y.kutu(b+.11,t/2,orta,.22,t,uzun,duvar,'duz',0,true);
  y.kutu((b-2.1)/2,t/2,bas, -2.1-b,t,.14,duvar,'duz',0,true);
  y.kutu((b-2.1)/2,1.48,bas+.09,1.44,.87,.05,'#cba66c');
  if(p.zemin)y.kutu(3.53,t/2,-1.52,2.96,t,.22,duvar,'duz',0,true);
  else y.kutu(3.53,t/2,-1.54,2.96,t,.09,duvar);
  y.levha(a-.43,1.55,bas+.11,.82,.27,0,katNo(p.k)+'. KAT  ↑','#18634e');
  bekleme(y,a+.48,-3.95,6,'#297b72',true);
  y.kutu(b-.13,2.65,-4.5,.28,.6,5.18,'#ffffff','mermer');
  for(const z of [-6.72,-4.5,-2.28])
    y.kutu(b-.13,1.175,z,.28,2.35,z===-4.5?1.26:.74,'#ffffff','mermer');
  for(const z of kapilar){
    const s=z<-4.5?-1:1;
    y.kutu(b-.043,1.18,z,.1,2.36,1.32,'#eae7de','celik');
    for(const u of [-1,1])y.kutu(b-.115,1.08,z+u*.265,.052,2.16,.518,'#fffdf5','celik');
    y.kutu(b-.149,1.08,z,.017,2.16,.011,'#403630');
    y.kutu(b-.135,2.25,z,.06,.137,.36,'#252325');
    y.levha(b-.17,2.25,z,.31,.11,aci,katNo(p.k),'#191818','#ff6544');
    y.kutu(b-.145,1.04,z+s*.59,.06,.235,.096,'#554d46');
    for(const v of [.99,1.09])y.kutu(b-.18,v,z+s*.59,.018,.056,.055,'#e7dfcb');
    y.dikey(b-.28,1.39,z+s*.88,.29,.4,aci,'kagit');
  }
  for(const s of [-1,1]){
    y.dikey(b-.28,1.34+s*.09,-4.5+s*.206,.39,.56,aci,'kagit');
    y.levha(b-.29,1.55+s*.09,-4.5+s*.206,.397,.14,aci,s<0?'KARİYER':'KÜTÜPHANE',s<0?'#682a81':'#263d80');
  }
}

function asansor(y:Yapi,p:Plan){
  if(p.b===dk)return dkAsansorleri(y,p);
  const x=3.52,z=-1.46;
  y.kutu(x,1.26,z,2.62,2.52,.27,'#6a7175','duz',0,true);
  for(const s of [-1,1])y.kutu(x+s*.454,1.16,z+.146,.89,2.32,.034,'#c2cacd');
  y.levha(x,2.405,z+.143,.6,.19,0,'▲  '+katNo(p.k)+'  ▼','#192729','#7ff6d2');
  y.kutu(x+1.075,1.09,z+.16,.135,.41,.06,'#272f32');
  for(const h of [1.04,1.17])y.kutu(x+1.075,h,z+.2,.067,.067,.02,'#74edcb');
  y.levha(x,2.694,z+.16,1.22,.228,0,'ASANSÖR','#284450');

}

function koridor(y:Yapi,p:Plan){
  const {sol:a,sag:b,k}=p,w=b-a,x=(a+b)/2;
  const okul=p.b===dk,alt=okul&&k<=0;
  const c=okul&&k===3?'#7495c2':alt?'#eeeeed':'#d3c9c3';
  const tavan=alt?'kafes':'karo';
  y.yatay(x,0,0,w,3.3,c,alt?'cizgi':'tas',2.4);
  y.yatay(x,t,0,w,3.3,'#eae8e4',tavan,alt?1.7:3.4);
  for(const s of [-1,1]){
    if(!alt)y.yatay(x,.004,s*1.03,w,.27,'#f7f5ef','tas',2.4);
    y.kutu(s===-1?a:b,t/2,0,.15,t,3.31,duvar,'duz',0,true);
    if(okul)y.kenar(x,s*1.605,w,.44,-s);
    if(alt)continue;
    y.kutu(x,2.82,1.31*s,w,.095,.23,'#b5bbbd','delik');
    for(let u=a+.65;u<b;u+=2.55)y.kutu(u,2.86,1.31*s,.038,.18,.3,metal);
  }
  if(!alt)for(let u=a+1.5;u<b;u+=3.04)isik(y,u,0);
  for(let u=a+1;u<b-1;u+=6.68)for(const m of [-1,1]){
    if((okul&&u>dkHol.bati-.3&&u<22.2)||u>-3&&u<6)continue;
    if(p.odalar.some(o=>o.yon===m&&Math.abs(o.kapi-u)<1.1))continue;
    y.kutu(u,1.46,m*1.5,.36,t,.27,duvar,'duz',0,true);
    y.kutu(u,.062,m*1.5,.37,.124,.28,metal);
  }
  function bol(x0:number,x1:number,s:number){
    if(x1<=x0)return;
    const v=(x0+x1)/2,d=x1-x0,tugla=okul&&(k===2||k===3)&&s>0;
    y.kutu(v,t/2,1.65*s,d,t,.145,duvar,tugla?'tugla':alt?'delik':'duz',0,true);
    y.kutu(v,.065,1.65*s,d,.13,.18,'#817c78');
    if(d>3.6&&d<12&&!alt){
      y.kutu(v,.45,1.48*s,1.53,.52,.18,'#dadbd5','duz',0,true);
      for(let i=0;i<19;i++)y.kutu(v-.72+i*.08,.45,1.37*s,.057,.49,.053,'#fafaf7');
      y.dikey(v,1.59,1.569*s,1.37,.88,s>0?Math.PI:0,'tablo');
    }
  }
  for(const o of p.odalar){
    const {x0,x1,kapi:u,yon:s}=o;
    if(okul&&o.tur==='galeri'){
      dose(y,o,false);
      continue;
    }
    const l=o.tur==='galeri'||o.tur==='spor'?2.5:.86;
    bol(x0,u-l,s);bol(u+l,x1,s);
    y.kutu(u,2.61,s*1.65,l*2,.68,.15,duvar);
    for(const m of [-1,1])y.kutu(u+m*l,1.16,s*1.65,.09,2.32,.21,'#68493d');
    y.kutu(u,2.28,s*1.65,l*2,.096,.22,'#704a3b');
    if(!(okul&&(k===2||k===3)&&s>0&&x0<9.2))y.levha(u,2.54,s*1.555,Math.min(2.35,l*1.85),.29,s>0?Math.PI:0,o.isim,'#195657');
    if(l<1){
      y.kutu(u-l+.06,1.125,s*2.25,.077,2.25,1.13,'#d39c68','ahsap',0,true);
      y.kutu(u-l+.14,1.04,s*2.64,.145,.04,.23,metal);
      y.kutu(u-l+.113,1.62,s*2.56,.032,.56,.16,'#9eb5bf');
    }
    dose(y,o,false);
  }
  const giris=p.k===girisKat(p.b);
  if(!yanGiris(p)){
    y.yatay(1.475,0,3.74,7.25,4.18,zemin,'tas',2.4);
    y.yatay(1.475,t,3.74,7.25,4.18,duvar,tavan,2.4);
    for(const u of [-2.15,5.1])y.kutu(u,t/2,3.74,.14,t,4.18,duvar,'duz',0,true);
    y.kutu(1.475,t/2,5.83,7.25,t,.16,duvar,'duz',0,true);
    pencere(y,1.475,5.74,1,6.85,2.54,.09);
    for(const u of [0,3])isik(y,u,4);
    for(const u of [-1.45,4.4])bitki(y,u,4.7);
    if(giris){
      y.kutu(1.475,1.18,5.54,2.6,2.36,.09,'#9ac6ce','cam');
      for(const u of [.18,1.475,2.77])y.kutu(u,1.18,5.5,.064,2.36,.09,metal);
      y.levha(1.475,2.53,5.44,1.63,.33,Math.PI,'ÇIKIŞ  ↓');
    }else{
      y.kutu(1.475,.33,4.86,3.3,.66,.78,'#9c503a','hali',0,true);
      y.kutu(1.475,.75,5.15,3.3,.6,.2,'#bd654d','hali');
    }
  }
  bol(2.08,5.1,-1);
  y.duvar(-2.075,-1.83,.22,.44);
  y.duvar(2.075,-1.83,.22,.44);
  if(okul&&k===2){
    // Kıvrımlı karton rölyef ile çift camlı geçit.
    bol(5.1,22.1,-1);
    for(let j=0;j<65;j++){
      const u=j*.053,v=1.86+Math.sin(u*2.4)*.38;
      const gen=.37+.28*Math.sin(u*2.7);
      for(let i=-2;i<=2;i++)y.kutu(3.83+u,v+gen*.24*i,-1.384+.055*Math.sin(i*1.5+u),.035,.041,.26,'#94623d','ahsap',Math.sin(u)*.8);
      y.kutu(3.83+u,v,-1.415,.025,gen,.05,'#c59e72');
      if(j%3===0)y.kutu(3.83+u,v+.235,-1.373,.125,.065,.25,'#eccea2','ahsap');
    }
    for(const u of [4.4,5.61,6.74]){
      for(let i=0;i<38;i++){
        const a=i*Math.PI/19,r=.21+.06*Math.cos(a*3);
        y.kutu(u+Math.sin(a)*r,1.34+Math.cos(a)*r,-1.422,.026,.05,.22,'#a47c51','ahsap',a);
      }
    }
    y.levha(19.5,1.58,-1.525,2.84,.47,0,'←  KUZEY  •  ÇIKIŞ');
  }
  if(okul&&k>=0&&k<=3){
    if(k===0){
      y.duvar(13.6,1.64,17,.17);
      y.yatay(13.6,-KAT,6,17,9,zemin,'cizgi',2.4);
      y.yatay(13.6,t,6,17,9,'#eeeeee','kafes',1.7);
      for(const u of [5.1,22.1])y.kutu(u,-.17,6,.12,6.3,9,duvar);
      for(let i=0;i<4;i++){
        const u=7.2+i*4.26;
        pencere(y,u,10.45,1,4.3,6.35,-3.33);
        for(let j=0;j<8;j++)y.kutu(u,-2.97+j*.8,6,.96,.795,.96,[['#e6aa39','#f1ca46'],['#42669c','#5475a7'],['#b9563b','#ca6146'],['#539278','#68a185']][i][j%2],'delik');
        y.kutu(u,t/2,1.68,1.35,t,.92,duvar,'duz',0,true);
      }
      y.kutu(13.6,-1.65,1.61,17,3.3,.08,duvar);
      y.kutu(13.6,.55,1.63,17,1.1,.04,'#bcdfec','cam');
      y.kutu(13.6,1.09,1.63,17,.06,.1,'#825839');
      for(let u=5.25;u<22;u+=1.5)y.kutu(u,.55,1.63,.038,1.1,.046,metal);
    }else{
      for(let i=0;i<3;i++){
        const u=11.35+4.25*i;
        y.kutu(u,1.48,2.32,4.26,2.96,.14,duvar);
        pencere(y,u,2.23,1,3.82,2.19,.68);
        y.kutu(u,.326,1.94,4.25,.66,.68,'#ede3da','duz',0,true);
        y.kutu(u,.681,1.92,4.25,.053,.81,'#d5bfb0');
        y.kutu(u,2.834,1.94,4.26,.233,.74,duvar);
        y.kutu(u-2,1.48,1.94,.41,2.96,.79,duvar,'duz',0,true);
      }
      y.kutu(22,1.475,1.9,.34,2.95,.84,duvar);

    }
  }
  for(const s of [-1,1]){
    const u=s>0?b-1:a+1;
    if(s===-1&&giris&&yanGiris(p)){
      y.kutu(a+.114,1.17,0,.06,2.34,2.13,'#68939d');
      for (const v of [-1,0,1])y.kutu(a+.15,1.17,v,.047,2.36,.064,metal);
      y.levha(a+.19,2.57,0,1.42,.28,Math.PI/2,'ÇIKIŞ  ↓');
      continue;
    }
    bitki(y,u,.91);
    y.levha(s>0?b-.097:a+.097,1.74,0,2.44,.42,-s*Math.PI/2,katAdi(p.b,p.k));
  }
}
export function katKur(p:Plan,gece:boolean){
  const y=new Yapi(gece);
  if(p.bolgeler){
    merdiven(y,p);
    const isikla=kutuphaneKur(y,p);
    p.engeller=y.engel;
    return y.bitir(undefined,isikla);
  }
  if(!p.zemin)koridor(y,p);
  else for(const o of p.odalar)if(o.isim!=='D-105')dose(y,o,true);
  if(son(p.b)>ilk(p.b)){merdiven(y,p);asansor(y,p)}
  else y.kutu(1.475,t/2,-1.65,7.25,t,.15,duvar,'duz',0,true);
  if(p.b===dk)dkKat(y,p);
  p.engeller=y.engel;
  return y.bitir(p.b===dk?p.k:undefined);
}
