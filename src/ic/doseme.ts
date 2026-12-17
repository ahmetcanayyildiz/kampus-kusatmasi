import { Yapi } from './malzeme';
import type { Oda } from './yerlesim';

const metal='#485057',mese='#dab184',koyu='#745039',beyaz='#f7f4ed';
export function pencere(y:Yapi,x:number,z:number,s:number,w:number,h=2.05,alt=.69){
  y.dikey(x,alt+h/2,z,w,h,s===1?Math.PI:0,y.gece?'gece':'manzara');
  y.kutu(x,alt-.055,z-s*.09,w+.08,.11,.28,'#e8dbca');
  for(const a of [0,.69,1])y.kutu(x,alt+h*a,z-s*.044,w,.055,.08,beyaz);
  const n=Math.ceil(w/1.38);
  for(let i=0;i<=n;i++)y.kutu(x+w*(i/n-.5),alt+h/2,z-s*.045,.064,h,.09,beyaz);
  if(!y.gece)y.yatay(x,.018,z-s*1.3,w+1,4.6,'#e6f5ff','aydinlik');
}
export function bitki(y:Yapi,x:number,z:number){
  y.golge(x,z,1.15,1.15);
  y.kutu(x,.23,z,.44,.46,.44,'#ae6d51','duz',0,true);
  y.kutu(x,.43,z,.48,.09,.48,'#ca8961');
  for(let i=0;i<11;i++){
    const a=i*2.4,d=.14+.13*Math.sin(i*13);
    const h=.36+.48*Math.abs(Math.cos(i*.8));
    y.kutu(x+d*Math.cos(a),.45+h/2,z+d*Math.sin(a),.16,h,.095,['#608549','#45623c','#8ea563'][i%3],'duz',a);
  }
}
export function isik(y:Yapi,x:number,z:number,asili=false,t=2.95){
  if(asili){
    y.kutu(x,t-.26,z,.021,.52,.021,metal);
    y.sarkit(x,z,t-.634);
  }else{
    y.kutu(x,t-.037,z,.62,.07,.62,'#c7c9c9');
    y.yatay(x,t-.074,z,.55,.55,'#fffff4');
    for(let i=-2;i<=2;i++)y.kutu(x+i*.09,t-.08,z,.008,.01,.55,'#d4d6dc');
  }
  y.yatay(x,.009,z,3.7,3.2,'#fff6d5','aydinlik',0,.65);
}
function sandalye(y:Yapi,x:number,z:number,s:number,c:string){
  y.kutu(x,.455,z,.46,.075,.45,c);
  y.kutu(x,.715,z+.195*s,.455,.42,.07,c);
  for(const a of [-.19,.19]){
    y.kutu(x+a,.24,z,.03,.46,.035,metal);
    y.kutu(x+a,.033,z,.035,.04,.41,metal);
  }
}
function masa(y:Yapi,x:number,z:number,s:number,w:number,pc=false,iki=false){
  y.golge(x,z,w*1.68,2.7);
  y.kutu(x,.743,z,w,.065,.74,mese,'ahsap');
  y.duvar(x,z+s*(iki?0:.21),w,iki?1.7:1.22);
  for(const a of [-1,1]){
    y.kutu(x+a*(w/2-.09),.37,z,.05,.72,.59,metal);
    if(a===1||iki)sandalye(y,x,z+a*s*.62,a*s,iki?'#426673':'#335270');
  }
  if(pc){
    y.kutu(x,.93,z-s*.15,.05,.35,.06,metal);
    y.kutu(x,1.12,z-s*.15,.66,.39,.047,'#2e3842');
    y.kutu(x,1.12,z-s*.121,.61,.345,.01,'#517997');
    y.kutu(x,.8,z+s*.14,.45,.028,.15,'#354046');
    y.kutu(x+.31,.798,z+s*.16,.07,.033,.11,metal);
  }else{
    y.yatay(x+.16,.78,z,.23,.3,beyaz,'kagit');
    y.kutu(x-.18,.795,z+.035,.22,.035,.29,'#9b543c');
  }
}
export function kitaplik(y:Yapi,x:number,z:number,w:number,s:number,market=false){
  y.golge(x,z,w*1.5,1.4);
  y.kutu(x,1,z+s*.16,w,2,.06,koyu,'ahsap');
  for(const a of [-1,1])y.kutu(x+a*w/2,1,z,.06,2,.4,koyu,'ahsap');
  y.duvar(x,z,w+.06,.42);
  for(let j=0;j<=5;j++){
    y.kutu(x,.09+j*.375,z,w,.047,.41,mese,'ahsap');
    if(j===5)continue;
    for(let i=0;i<Math.floor(w/.095)-1;i++){
      const h=market?.21:.21+.11*Math.abs(Math.sin(i+j*14));
      const c=['#655853','#c28345','#3e6870','#9d4840','#bbb498','#65734c','#dbb68c'];
      y.kutu(x-w/2+.09+.095*i,.12+h/2+j*.375,z-.035*s,market?.077:.09,h,.25,c[(i*3+j+Math.floor(i/4))%c.length]);
    }
  }
}
function tablo(y:Yapi,x:number,z:number,s:number,w:number){
  y.kutu(x,1.52,z,w+.1,1.11,.072,metal);
  y.dikey(x,1.52,z-s*.042,w,1.02,s===1?Math.PI:0,'tablo');
}
export function dose(y:Yapi,o:Oda,zemin:boolean){
  const {x0:a,x1:b,derinlik:d,yon:s,tur:t}=o;
  const x=(a+b)/2,w=b-a, z=(v:number)=>s*((zemin?(s===1?1.45:1.4):1.65)+v);
  const son=z(d),orta=z(d/2),salon=t==='salon',gal=t==='galeri',spor=t==='spor';
  const ahsap=spor||t==='yurt'||t==='dinlenme';
  
  const ust=spor?7.8:gal?6.23:2.95;
  y.yatay(x,zemin ? .005 : 0,orta,w,d,salon?'#683734':ahsap?'#e1b982':gal?'#f4f3f0':'#ede7de',salon?'hali':ahsap?'ahsap':gal?'cizgi':'karo',2.4);
  if(ust>3)y.kutu(x,(ust+2.95)/2,z(0),w,ust-2.95,.14,beyaz);
  if(!zemin)y.yatay(x,ust,orta,w,d,gal?'#fafafa':salon?'#d5d4d3':'#dfded9',gal?'kafes':'karo',gal?1.6:3.2);
  for(const u of [a+.07,b-.07]){
    if(zemin&&o.isim==='D-109'&&u>x){
      // Yan kapı, asansörlerin karşısına açılır.
      for(const [k,l] of [[-1.4,-5.93],[-7.43,son]])y.kutu(u,ust/2,(k+l)/2,.14,ust,k-l,beyaz,'duz',0,true);
      y.kutu(u,2.6,-6.68,.14,.7,1.5,beyaz);
      continue;
    }
    y.kutu(u,ust/2,orta,.14,ust,d,salon?'#794e37':'#eeeae2',salon?'ahsap':'duz');
    y.kutu(u,.061,orta,.17,.12,d,'#797675');
    y.duvar(u,orta,.14,d);
  }
  y.kutu(x,ust/2,son,w,ust,.14,salon?'#5e4540':'#fffaf1',salon?'ahsap':'duz',0,true);
  if(!salon&&t!=='depo'){
    const h=gal?5.6:spor?3.8:1.92;
    for(let i=0,n=Math.ceil(w/6);i<n;i++)pencere(y,a+(i+.5)*w/n,son-s*.08,s,w/n-.53,h,gal?.15:spor?3.3:.68);
  }
  for(let u=a+1.65;u<b-.7;u+=3.55)for(let v=1.9;v<d;v+=3.35)isik(y,u,z(v),false,ust);
  if(t==='ders'||t==='lab'||t==='atolye'){
    const l=t==='lab';
    y.kutu(x,1.43,son-s*.2,Math.min(w-1,4.6),1.55,.22,'#636668');
    y.kutu(x,1.43,son-s*.33,Math.min(w-1.15,4.45),1.45,.05,'#f9ffff');
    y.kutu(x,1.36,son-s*.37,.024,1.31,.022,'#c1c6c4');
    y.kutu(x,2.71,z(d*.66),.38,.24,.36,'#ababab'); y.kutu(x,2.6,z(d*.66+.16),.11,.11,.09,'#8cc5e0');
    const ax=w>5.9?w*.245:1.25;
    for(let v=1.48;v<d-2.4;v+=t==='atolye'?2.45:1.74)for(const u of [x-ax,x+ax]){
      if(zemin&&o.isim==='D-109'&&u>x&&Math.abs(z(v)+6.68)<1.48)continue;
      masa(y,u,z(v),-s,Math.min(1.62,w*.28),l,t==='atolye');
    }
    masa(y,x+ax,z(d-1.41),s,1.52,true);
  }else if(salon){
    y.kutu(x,.18,z(d-1.35),14,.36,2.6,'#865d47','ahsap',0,true);
    y.kutu(x,1.69,son-s*.12,7,2.38,.1,'#241f28');
    y.kutu(x,1.69,son-s*.19,6.85,2.28,.045,'#f5f4ef');
    for(let j=0;j<24;j++)for(const m of [-1,1])y.kutu(x+m*(3.7+j*.45),1.5,son-s*.2,.45,3,.28+.1*(j%2),j%2?'#87323a':'#9b3a42');
    y.kutu(x+4.5,.9,z(d-2),.68,1.16,.55,koyu,'ahsap');
    y.kutu(x+4.5,1.5,z(d-2),.86,.1,.66,mese,'ahsap');
    for(let v=1.65;v<d-3.25;v+=1.25)for(const m of [-1,1])for(let j=0;j<16;j++){
      const u=x+m*(1.4+j*.82+(j>7?1:0));
      y.golge(u,z(v),1.4,1.48);
      sandalye(y,u,z(v),-s,'#b43740');y.duvar(u,z(v),.54,.56);
      y.kutu(u+.3,.54,z(v),.075,.18,.42,koyu);
    }
  }else if(t==='ofis'||t==='dinlenme'||t==='kafe'){
    for(let u=a+1.55;u<b-1;u+=3.24)for(let v=2.36;v<d-1;v+=3.08)masa(y,u,z(v),s,1.35,t==='ofis',t!=='ofis');
    if(t==='kafe'){
      y.kutu(x, .53,z(d-.6),w-1.3,1.06,.93,koyu,'ahsap',0,true);
      y.kutu(x,1.09,z(d-.6),w-1.15,.085,1.05,mese,'ahsap');
      for(let i=-1;i<=1;i++){
        y.kutu(x+i*1.15,1.4,z(d-.6),.78,.65,.55,metal);
        y.kutu(x+i*1.15,1.52,z(d-.6)-s*.29,.56,.18,.03,'#adc9cd');
      }
      y.levha(x,2.36,son-s*.17,3,.46,s===1?Math.PI:0,'KAMPÜS  •  KAFE','#243638');
    }else{
      bitki(y,b-.51,z(d-.6));
      if(t==='ofis')kitaplik(y,a+1.48,z(d-.44),2,s);
    }
  }else if(t==='yurt'){
    for(const m of [-1,1]){
      const u=x+m*(w/2-.78);
      y.golge(u,z(2.2),2,3.4);
      y.kutu(u,.24,z(2.2),1.1,.48,2.2,koyu,'ahsap',0,true);
      y.kutu(u,.52,z(2.2),1.13,.18,2.2,'#faf4e9');
      y.kutu(u,.615,z(1.84),1.14,.14,1.52,m===1?'#4e777a':'#546888','hali');
      y.kutu(u,.68,z(2.97),.83,.17,.38,beyaz);
      masa(y,u-m*.28,z(d-.68),-s,1.44);
      y.kutu(u,1.12,z(.46),1.16,2.24,.64,'#c5a27b','ahsap',0,true);
    }
  }else if(t==='spor'){
    for(let i=-1;i<=1;i++)y.yatay(x,.011,orta+7.4*i,29,.08,beyaz);
    for(let i=-1;i<=1;i++)y.yatay(x+i*14.45,.012,orta,.08,14.85,beyaz);
    for(let j=0;j<48;j++){
      const r=j*Math.PI/24;
      y.kutu(x+1.82*Math.sin(r),.013,orta+1.82*Math.cos(r),.245,.009,.07,beyaz,'duz',r);
    }
    for(const m of [-1,1]){
      const u=x+m*14.32;
      y.kutu(u,1.9,orta,.18,3.8,.18,metal,'duz',0,true);
      y.kutu(u-m*.4,3.48,orta,.09,1.23,1.82,beyaz);
      for(let j=0;j<16;j++){const r=j*Math.PI/8;y.kutu(u-m*.72+.24*Math.sin(r),3.05,orta+.24*Math.cos(r),.1,.04,.045,'#ce5226','duz',r)}
    }
  }else if(t==='sergi'||gal){
    for(let i=0;i<4;i++)for(const m of [-1,1]){
      const u=x+m*w*.313,v=z(2.12+i*(d-4)/3);
      y.kutu(u,1.46,v,2.55,2.92,.21,'#fffdf5','duz',0,true);
      for(const a of [-1,1])tablo(y,u,v+a*.15,-a,1.64);
    }
    if(gal)for(let i=0;i<3;i++){
      const u=x-3.8+i*3.8;
      for(let j=0;j<8;j++)y.kutu(u,.4+j*.78,z(8),.93,.775,.93,[['#e4aa2b','#fdce49'],['#285490','#597db4'],['#cf613d','#d9794c']][i][j%2]);
      y.duvar(u,z(8),.94,.94);bitki(y,u+.74,z(8.6));
    }
  }else{
    for(let v=1.9;v<d-.4;v+=1.85)for(let u=a+1.4;u<b-.99;u+=3.78)kitaplik(y,u,z(v),2.03,s,t==='market');
  }
}
