import { create } from 'zustand';
import { dk, dkHol, kapilar, katPlani, yanGiris, bolgeBul, X, Z, G, ilk, son, girisKat, ad, type Plan, type Kapi } from './yerlesim';
import { ara, arka, esik } from './kat';
import { oyun,useArayuz } from '../durum';
import { yuk } from '../arazi';
import { KAT } from '../veri';
import { adimSesi } from '../oyun/ses';
import { basildi, katTusu, girdiTemizle, tus } from '../oyun/girdi';
import { catismaBag } from '../catisma/baglanti';

export const lobi=katPlani(dk,1);
export const konum={x:0,z:0,h:0,merdiven:false,mesafe:0};
type Durum={plan:Plan|null,ipucu:string,oda:string};
export const useIc=create<Durum>(()=>({plan:null,ipucu:'',oda:''}));
let donus:{x:number,z:number,yaw:number}|null=null;
let yakin:Kapi|undefined;
export function sifirla(){
  donus=null;yakin=undefined;
  Object.assign(konum,{merdiven:false,h:0,mesafe:0});
  useIc.setState({plan:null,ipucu:'',oda:''});
}
export function katY(p:Plan){return G+(p.k-1)*KAT}
function disKonum(x:number,z:number){
  const zy=yuk(x,z);
  Object.assign(oyun.oyuncu,{x,z,zy,y:0,vy:0,hiz:0,yerde:true,yon:oyun.kamera.yaw});
  oyun.kamera.zemin=zy;
}
function degistir(p:Plan,x:number,z:number,merdiven=false){
  Object.assign(konum,{x,z,merdiven,h:0});
  if(p.zemin)disKonum(X+x,Z+z);
  if(!merdiven){oyun.kamera.pitch=0;girdiTemizle()}
  useIc.setState({plan:p,ipucu:'',oda:''});
}
export function binadanCik(){
  if(donus){
    oyun.kamera.yaw=donus.yaw;
    disKonum(donus.x,donus.z);
  }else{
    oyun.kamera.yaw=0;
    disKonum(50,20.55);
  }
  oyun.kamera.pitch=0;girdiTemizle();sifirla();
}
function gec(p:Plan,k:number,merdiven=false){
  const q=p.b===dk&&k===1?lobi:katPlani(p.b,k);
  if(merdiven)degistir(q,konum.x,konum.z,true);
  else if(p.b===dk){
    oyun.kamera.yaw=Math.PI/2;
    degistir(q,dkHol.dogu-1.65,dkHol.kapilar.find(z=>Math.abs(konum.z-z)<1.12)!);
  }
  else{oyun.kamera.yaw=Math.PI;degistir(q,3.5,.28)}
}
function ipucu(v:string,oda=''){
  const s=useIc.getState();
  if(v!==s.ipucu||s.oda!==oda)useIc.setState({ipucu:v,oda});
}
export function engelli(p:Plan,x:number,z:number,r=.29){
  if(x<p.sol+r||x>p.sag-r)return true;
  for(const [a,b,c,d] of p.engeller){
    if(x>a-r&&x<b+r&&z>c-r&&z<d+r)return true;
  }
  return false;
}
function yuru(p:Plan,dt:number){
  const k=oyun.kamera, o=konum;
  const ileri=+tus('KeyW','ArrowUp')-+tus('KeyS','ArrowDown'), yan=+tus('KeyD')-+tus('KeyA');
  const hiz=(tus('ShiftLeft','ShiftRight')?6.4:3.55)*dt/Math.max(1,Math.hypot(ileri,yan));
  const dx=(Math.sin(k.yaw)*ileri-Math.cos(k.yaw)*yan)*hiz,dz=(Math.cos(k.yaw)*ileri+Math.sin(k.yaw)*yan)*hiz;
  const n=Math.ceil(Math.hypot(dx,dz)/.085);
  for(let i=0;i<n;i++){
    const {x,z}=o;
    if(o.merdiven){
      // Sahanlığa ulaşmadan iki kol arasında geçiş yok.
      const nx=x+dx/n,nz=z+dz/n;
      if(Math.abs(nx)<1.67&&(z<ara-.34||Math.abs(nx)>.42))o.x=nx;
      if(nz>arka+.4&&(nz<ara-.34||Math.abs(o.x)>.42))o.z=nz;
      if(z<ara-.34&&((o.x<0)!==(x<0))){
        const hedef=p.k+(o.x<0?1:-1);
        if(hedef>=ilk(p.b)&&hedef<=son(p.b)){
          gec(p,hedef,true);o.h=o.x<0?-KAT/2:KAT/2;return;
        }
        o.x=x;
      }
      o.h=Math.sign(o.x||x)*Math.max(0,Math.min(1,(esik-o.z)/4))*KAT/2;
      if(o.z>esik+.14){
        o.merdiven=false;o.h=0;
        if(p.zemin){disKonum(o.x+X,Z+o.z);return}
      }
    }else{
      if(!engelli(p,x+dx/n,z))o.x=x+dx/n;
      if(!engelli(p,o.x,z+dz/n))o.z=z+dz/n;
      if(o.z<esik&&Math.abs(o.x)<2&&z>=esik){
        if(!merdiveneGir(p))o.z=esik+.01;
      }
    }
    o.mesafe+=Math.hypot(o.x-x,o.z-z);
    if(o.mesafe>1.08){adimSesi(hiz>5*dt);o.mesafe-=1.08}
  }
}
function merdiveneGir(p:Plan){
  const {x}=konum;
  if(Math.abs(x)<.42||Math.abs(x)>1.69||x>0&&p.k===son(p.b)||x<0&&p.k===ilk(p.b))return false;
  konum.merdiven=true;return true;
}
function dkIcinde(x:number,z:number){
  return (x>-29.55&&x<58&&z>-13.7&&z<1.49)||
    (x>-26.1&&x<5.04&&z>=1.49&&z<(x<-2.15?16.35:11.5))||(x>22.5&&x<54&&z>=1.49&&z<16.35);
}
export function mekanAdimi(dt:number){
  const A=useArayuz.getState(),o=oyun.oyuncu;
  const t=basildi('KeyT'),geri=basildi('Backspace'),ust=basildi('ArrowUp'),alt=basildi('ArrowDown');
  let p=useIc.getState().plan;
  if(A.hayattaKal||catismaBag.kilit)return false;
  if(!p||p.zemin&&!konum.merdiven){
    konum.x=o.x-X;konum.z=o.z-Z;
    if(dkIcinde(konum.x,konum.z)){
      if(!p){p=lobi;useIc.setState({plan:p})}
      if(konum.z<=esik&&konum.z>esik-.8&&Math.abs(konum.x)<1.75){
        konum.x=Math.max(-1.66,Math.min(1.66,konum.x));
        merdiveneGir(p);
      }
    }else{
      if(p){sifirla();p=null}
      yakin=kapilar.find(q=>{
        const x=o.x-q.x,z=o.z-q.z;
        return x*q.nx+z*q.nz>0&&Math.hypot(x,z)<3.7&&Math.abs(o.zy-q.y)<2;
      });
      ipucu(o.x>44&&o.x<54.5&&o.z>24.57&&o.z<27.43?'DK  ·  Merdiveni çık ve sola dön':yakin?'T  ·  '+ad(yakin.b)+' binasına gir':'');
      if(t&&yakin&&!A.foto&&o.yerde){
        const {b,nx,nz}=yakin;
        donus={x:o.x,z:o.z,yaw:Math.atan2(nx,nz)};
        oyun.kamera.yaw=Math.PI;
        const q=katPlani(b,girisKat(b));
        if(yanGiris(q)){oyun.kamera.yaw=Math.PI/2;degistir(q,q.sol+1.84,0)}
        else degistir(q,1.46,4.28);
        return true;
      }
      return false;
    }
  }
  if(!p)return false;
  const {x,z}=konum;
  const asansor=!konum.merdiven&&ilk(p.b)<son(p.b)&&(p.b===dk
    ? x<dkHol.dogu&&x>dkHol.dogu-2.36&&dkHol.kapilar.some(v=>Math.abs(z-v)<1.12)
    : Math.hypot(x-3.5,z+1.6)<2.37&&Math.abs(x-3.5)<1.1);
  const dis=p.k===girisKat(p.b)&&(yanGiris(p)?x<p.sol+2.64&&Math.abs(z)<1.58:Math.abs(x-1.475)<3.35&&z>1.75);
  const oda=p.odalar.find(r=>x>r.x0&&x<r.x1&&z*r.yon>1.65);
  const basamak=Math.abs(x)<2&&z<-.38&&ilk(p.b)<son(p.b);
  ipucu(asansor?'↑  Üst kat     ↓  Alt kat':dis?'T  ·  Kampüse çık':basamak?'Merdiven  ·  Sahanlıkta dön':'',konum.merdiven?'Merdiven':(oda??bolgeBul(p,x,z))?.isim??'');
  if(!A.foto){
    if(t&&dis&&p.b===dk&&!donus){
      const q=kapilar.find(d=>d.b===dk);
      if(q)donus={x:q.x+2.4*q.nx,z:q.z+2.4*q.nz,yaw:Math.atan2(q.nx,q.nz)};
    }
    if(geri||t&&dis){binadanCik();return true}
    if(asansor&&(ust||alt)){
      if(ust)katTusu('ArrowUp');
      if(alt)katTusu('ArrowDown');
      if(ust===alt)return true;
      const k=p.k+(ust?1:-1);
      if(k<=son(p.b)&&k>=ilk(p.b))gec(p,k);
      return true;
    }
  }
  if(!p.zemin||konum.merdiven){yuru(p,dt);return true}
  return false;
}
