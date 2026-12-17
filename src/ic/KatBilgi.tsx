import { useEffect,useRef } from 'react';
import { oyun,useArayuz } from '../durum';
import { ad,ilk,son,katAdi,katNo,dk,dkHol,bolgeBul,type Plan } from './yerlesim';
import { konum,useIc } from './gecis';

function KatHarita({p}:{p:Plan}){
  const ref=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const g=ref.current!.getContext('2d')!;
    const w=1420,h=616;
    const oran=Math.min((w-56)/(p.sag-p.sol),p.bolgeler?19:14.1);
    const x=(v:number)=>w/2+oran*(v-(p.sag+p.sol)/2),z=(v:number)=>h*.43+oran*v;
    g.fillStyle='#172932';g.fillRect(0,0,w,h);
    g.font='700 21px "Inter",sans-serif';
    g.textAlign='center';g.textBaseline='middle';
    const kutu=(a:number,b:number,v:number,d:number,c:string)=>{
      g.fillStyle=c;g.fillRect(x(a),z(v),(b-a)*oran,(d-v)*oran);
    };
    for(const o of p.bolgeler??[]){
      const ici=o===bolgeBul(p,konum.x,konum.z);
      kutu(o.x0,o.x1,o.z0,o.z1,'#172932');
      kutu(o.x0+.07,o.x1-.07,o.z0+.07,o.z1-.07,ici?'#80e6c0':o.etiket===''||o.etiket==='Asansör'?'#f2e6cc':'#a9bac1');
    }
    // Duvarlar ve mobilya: yürünemeyen her yer planda koyu görünür.
    if(p.bolgeler)for(const [a,b,c,d] of p.engeller)kutu(a,b,c,d,Math.min(b-a,d-c)<.3?'#25414e':'#7d929b');
    if(!p.bolgeler)kutu(p.sol,p.sag,-1.67,1.67,'#f2e6cc');
    if(!p.bolgeler&&!p.odalar.some(o=>o.x0<=0&&o.x1>=0&&o.yon>0)){
      kutu(-2.11,5.12,1.6,p.zemin?14:5.88,'#f2e6cc');
      g.fillStyle='#143344';g.fillText(p.zemin?'Giriş':'Hol',x(1.5),z(3.72));
    }
    if(ilk(p.b)<son(p.b)){
      kutu(-2,2,-8.8,-1.6,'#edb959'); 
      if(p.b===dk){
        if(!p.bolgeler)kutu(dkHol.bati,dkHol.dogu,dkHol.son,-1.6,'#f2e6cc');
        for(const v of dkHol.kapilar){
          kutu(dkHol.dogu,dkHol.dogu+2.35,v-1.12,v+1.12,'#8df0cf');
          g.fillStyle='#172932';g.fillText('↕',x(dkHol.dogu+1.17),z(v));
        }
      }else{
        kutu(2.26,4.83,-3.89,-1.66,'#8df0cf');
        g.fillStyle='#172932';g.fillText('↕',x(3.55),z(-2.8));
      }
      for(let i=-5.75;i<-2;i+=.43)kutu(-2,2,i,i+.08,'#956528');
      g.fillStyle='#172932';g.fillText('⇣   ⇡',x(0),z(-7.4));
    }
    for(const o of p.odalar){
      const a=o.yon*1.67,b=a+o.yon*o.derinlik;
      const ici=konum.x>o.x0&&konum.x<o.x1&&konum.z*o.yon>1.66;
      kutu(o.x0+.1,o.x1-.1,a+.12*o.yon,b,ici?'#80e6c0':'#a9bac1');
      kutu(o.kapi-.7,o.kapi+.7,a-o.yon*.22,a+o.yon*.49,'#f2e6cc');
      g.fillStyle='#183440';
      const satir=o.isim.split(' ');
      satir.forEach((v,i)=>g.fillText(v,x((o.x0+o.x1)/2),z((a+b)/2)+23*(i-(satir.length-1)*.5),(o.x1-o.x0)*oran-8));
    }
    if(p.b===dk){
      if(p.zemin){
        kutu(-9.77,-9.12,-7.43,-5.93,'#f2e6cc');
        kutu(2.5,5.12,1.39,1.7,'#172932');
      }
      if(p.k===-1)kutu(5.28,21.94,1.48,2.04,'#f2e6cc');
    }
    for(const o of p.bolgeler??[]){
      const satir=(o.etiket??o.isim).split(' '),u=x((o.x0+o.x1)/2),v=z((o.z0+o.z1)/2);
      g.strokeStyle='#e8f0f2';g.lineWidth=5;g.lineJoin='round';g.fillStyle='#183440';
      satir.forEach((t,i)=>{const h=v+23*(i-(satir.length-1)*.5);g.strokeText(t,u,h);g.fillText(t,u,h)});
    }
    g.save();g.translate(x(konum.x),z(konum.z));g.rotate(Math.PI-oyun.kamera.yaw);
    g.fillStyle='#fe6732';g.strokeStyle='#112735';g.lineWidth=3;g.beginPath();
    g.moveTo(0,-19);g.lineTo(12,13);g.lineTo(0,8);g.lineTo(-12,13);g.closePath();g.fill();g.stroke();g.restore();
    g.fillStyle='#e5eff2';g.font='600 24px "Inter",sans-serif';
    g.fillText(ilk(p.b)<son(p.b)?'TURUNCU  Konumun      •      SARI  Merdiven      •      YEŞİL  Asansör':'TURUNCU  Konumun',w/2,h-28);
  },[p]);
  return <div className="kat-harita">
    <h2>{ad(p.b)}　/　{katNo(p.k)}　{katAdi(p.b,p.k)}</h2>
    <canvas width={1420} height={616} ref={ref} aria-label="Bulunduğun katın planı"/>
    <div>{Array.from({length:son(p.b)-ilk(p.b)+1},(_,i)=>i+ilk(p.b)).map(k=><span key={k} className={k===p.k?'kat-aktif':''}>{katNo(k)} {p.b===dk?katAdi(p.b,k):''}</span>)}</div>
    <p>M　Planı kapat　　 ⌫　Binadan çık</p>
  </div>
}
export function KatBilgi(){
  const {plan:p,ipucu,oda}=useIc(),harita=useArayuz(s=>s.buyukHarita),yardim=useArayuz(s=>s.yardim);
  if(harita)return p?<KatHarita p={p}/>:null;
  if(yardim)return null;
  return <>
    {p&&<div className="kat-bilgi">
      <strong>{katNo(p.k)}</strong><div><b>{ad(p.b)}　·　{oda||katAdi(p.b,p.k)}</b>
      <small>M　Kat planı　　 ⌫　Binadan çık</small></div>
    </div>}
    {ipucu&&<div className="kat-ipucu">{ipucu}</div>}
  </>;
}
