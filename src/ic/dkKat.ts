import { Yapi } from './malzeme';
import { isik } from './doseme';
import type { Plan } from './yerlesim';

const metal='#8b9293', kirikBeyaz='#e2e1da', bordo='#542f30';
const pi=Math.PI;

export function bekleme(y:Yapi,x:number,z:number,n:number,renk:string,yan=false){
  const w=n*.565;
  y.duvar(x,z,yan?.61:w,yan?w:.61);
  y.golge(x,z,yan?1.4:w+.6,yan?w+.6:1.4,.029);
  y.kutu(x,.36,z,yan?.065:w,.06,yan?w:.065,'#47484a');
  for(let i=0;i<n;i++){
    const u=(i-(n-1)/2)*.565,a=x+(yan?0:u),b=z+(yan?u:0);
    y.oval(a,.46,b,.51,.105,.51,renk,.127);
    for(let j=0;j<9;j++){
      const d=.217+j*.007,l=.495-.029*Math.max(j-6,0)**2;
      y.oval(a-(yan?d:0),.555+.048*j,b+(yan?0:d),yan?.086:l,.049,yan?l:.086,renk,.042);
    }
    if(i%3!==1){
      y.kutu(a,.205,b,.052,.41,.052,metal);
      y.kutu(a,.041,b,yan?.55:.06,.052,yan?.06:.55,metal);
    }
  }
}

function karo(y:Yapi,a:number,b:number,d:number){
  const n=Math.round((b-a)/2.33),w=(b-a)/n;
  y.yatay((a+b)/2,.014,0,b-a,d*2,'#646365','tas',2.08);
  for(let j=0;j<n;j++){
    const x=a+w*(j+.5);
    for(const s of [-1,1])y.yatay(x,.016,s*(d-.18)/2,w-.29,d-.41,'#d6d4ce','tas',1.36);
    y.yatay(x,.021,0,w*1.65,2.22,'#e7eeff','aydinlik',0,.36);
  }
}

function camKapi(y:Yapi,x:number,d:number){
  const c='#81888a';
  y.kutu(x,2.64,0,.17,.62,d*2,kirikBeyaz);
  y.kutu(x,2.31,0,.12,.078,d*2,c);
  for(const s of [-1,1]){
    const m=(d+.78)/2*s;
    y.duvar(x,m,.13,d-.78);
    y.kutu(x,1.15,m,.03,2.3,d-.78,'#b6c8cb','cam');
    for(const h of [.06,.51,.77])y.kutu(x,h,m,.082,.068,d-.78,c);
    for(const z of [.78,d-.04])y.kutu(x,1.17,s*z,.081,2.34,.063,c);
    y.kutu(x+.39,1.14,.8*s,.78,2.28,.026,'#bdcfd3','cam');
    for(const h of [.07,.55,2.24])y.kutu(x+.39,h,.8*s,.78,.065,.055,c);
    y.kutu(x+.76,1.14,.8*s,.055,2.28,.052,c);
    y.kutu(x+.66,1,.735*s,.027,.31,.044,'#545859');
    y.duvar(x+.4,.8*s,.78,.055);
  }
}

function pervaz(y:Yapi,x:number,z:number,s:number,w:number,isim:string){
  const a=s>0?pi:0;
  y.kutu(x,2.395,z,w+.1,.36,.08,'#b8b3b1');
  for(const v of [-1,1])y.kutu(x+v*w/2,1.29,z,.065,2.58,.092,bordo);
  for(const h of [2.17,2.58])y.kutu(x,h,z,w+.07,.062,.11,bordo);
  y.levha(x+w/2+.27,1.61,z-s*.07,.418,.124,a,isim,'#27544c');
  y.dikey(x+w/2+.27,1.387,z-s*.07,.314,.31,a,'kagit');
}

function dersKanadi(y:Yapi,p:Plan){
  const giris=p.zemin,d=giris?1.4:1.65;
  karo(y,p.sol,9.2,d);
  camKapi(y,9.2,d);
  if(giris){
    // Merdivenin karşısındaki bekleme sırası ve açık lobi geçişi.
    y.kutu(3.79,1.46,1.49,2.62,2.92,.15,kirikBeyaz,'tugla',0,true);
    y.kutu(2.5,1.46,1.49,.2,2.92,.29,kirikBeyaz);
    bekleme(y,3.81,1.035,4,'#277568');
    y.kutu(1.46,2.65,1.49,7.19,.47,.22,kirikBeyaz);
    y.levha(1.45,2.58,1.365,.78,.22,pi,'ÇIKIŞ  ↓');
    for(const o of p.odalar){
      if(o.x0>9.2)continue;
      const z=o.yon>0?1.31:-1.267;
      pervaz(y,o.kapi,z,o.yon,1.46,o.isim);
    }
    for(const x of [-14.1,-9.65])bekleme(y,x,.94,4,'#257468');
    y.yatay((p.sol+9.2)/2,2.91,0,9.2-p.sol,2.78,'#dbdbd8');
    for(const s of [-1,1]){
      y.kutu((p.sol+9.2)/2,2.79,s*1.15,9.2-p.sol,.082,.21,'#aaaeb0','delik');
      for(let x=p.sol+.47;x<9;x+=2.53)y.kutu(x,2.85,s*1.15,.035,.17,.26,metal);
    }
    for(let x=p.sol+1.2;x<9;x+=3.07)isik(y,x,0,false,2.87);
  }else{
    y.yatay((p.sol+9.2)/2,2.935,0,9.2-p.sol,3.28,'#deddd9');
    const uc=p.k===3;
    if(uc)bekleme(y,8.56,1.17,2,'#293f91');
    for(const o of p.odalar)if(o.x0<9.2&&o.yon>0)pervaz(y,o.kapi,1.52,1,1.71,o.isim);
    for(const x of [9.95,18.7]){
      y.kutu(x,.47,-1.423,1.24,.63,.18,'#adadab','duz',0,true);
      for(let j=0;j<17;j++)y.kutu(x-.56+j*.07,.47,-1.31,.057,.59,.07,'#e9e9e6');
    }
    y.kutu(3.58,1.46,1.71,3.04,2.92,.14,kirikBeyaz,'duz',0,true);
    y.kutu(3.58,.062,1.628,3.04,.124,.035,metal);
    if(!uc){
      for(let i=0;i<75;i++){
        const a=i*.237,r=.032+i*.004;
        y.kutu(3.97+r*Math.cos(a),1.45+r*Math.sin(a),1.53,.043,.075,.24,i%4?'#aa211f':'#3c3030','duz',a);
      }
      for(let j=0;j<9;j++){
        y.kutu(4.77+j*.022,1.54+.24*Math.sin(j),1.57,.016,1.79+.32*Math.sin(j*1.3),.036,j%2?'#ae2e2e':'#3b3030');
      }
      for(let j=0;j<6;j++)for(let i=0;i<54;i++){
        const f=i/53;
        y.kutu(7.49+f*1.46+.026*j,2.49*Math.sin(f*2.63),-1.29+.057*j-.27*f,.027,.125,.022,'#2b2b2c');
      }
      y.duvar(7.61,-1.27,.39,.56);
    }
  }
}

function galeri(y:Yapi,p:Plan){
  const a=p.zemin?9.2:p.sol,b=p.sag,w=b-a,m=(a+b)/2,d=p.zemin?1.4:1.65;
  y.yatay(m,.013,0,w,d*2,'#cbcaca','cizgi',2.35);
  y.yatay(m,2.872,0,w,d*2,'#dededb','kafes',1.83);
  for(const v of [-.79,.79]){
    y.kutu(m,2.86,v,w,.025,.083,'#f8f7ed');
    for(let x=a;x<b;x+=.115)y.kutu(x,2.838,v,.012,.021,.099,'#adada7');
  }
  camKapi(y,32.8,d);
  if(p.k<=0){
    for(const x of [25.12,31.92]){
      y.kutu(x,1.46,1.42,1.28,2.92,.585,'#e5e3de','duz',0,true);
      y.kutu(x,.05,1.42,1.31,.1,.61,metal);
    }
  }
  for(let x=a+1.3;x<b;x+=3.4){
    y.yatay(x,.018,0,4.35,2.74,'#e1eeff','aydinlik',0,.39);
    if(p.k!==-1||p.odalar.some(o=>o.yon<0&&Math.abs(o.kapi-x)<1.98)||x<5)continue;
    y.kutu(x,1.51,-1.48,1.59,1.045,.097,'#3a3836');
    y.dikey(x,1.51,-1.424,1.49,.95,0,'tablo');
  }
  if(p.zemin){
    for(const x of [24.55,29.26]){
      y.kutu(x,1.46,1.23,1.34,2.92,.66,'#dededb','duz',0,true);
      y.kutu(x,.049,1.23,1.4,.098,.69,metal);
    }
    for(const x of [15.58,19.44]){
      y.kutu(x,1.41,1.025,1.93,1.34,.082,'#b08c62','duz',0,true);
      for(const s of [-1,1]){
        y.kutu(x+s*.952,1.068,1.025,.05,2.136,.08,metal);
        y.kutu(x+s*.952,.09,1.025,.063,.06,.51,metal);
        y.dikey(x+s*.458,1.49,.977,.67,.86,pi,'kagit');
      }
    }
  }
  if(p.k===-1){
    for(const x of [9.15,17.94]){
      y.kutu(x,1.45,1.77,1.56,2.9,.57,'#eae9e4','duz',0,true);
      y.kutu(x,1.53,1.45,1.05,.74,.092,'#343439');
      y.dikey(x,1.53,1.398,.97,.65,pi,'deniz');
    }
  }
}

export function dkKat(y:Yapi,p:Plan){
  if(p.k>=1&&p.k<=3)dersKanadi(y,p);
  if(p.k<=1)galeri(y,p);
}
