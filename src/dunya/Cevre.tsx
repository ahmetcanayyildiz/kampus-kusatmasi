// Dış mekân ayrıntıları, yüzey yüksekliği ve yönü haritadaki yollardan gelir.
import { useMemo } from 'react';
import * as THREE from 'three';
import { binadanUzak, nizamiyeNokta, nizamiyeYon, yollar, type Nokta } from '../veri';
import { fakulteDuvari, KALDIR, meydanlar, seritY, yuk } from '../arazi';
import { useArayuz } from '../durum';
import { carpisma } from '../oyun/carpisma';
import { Yapici } from './geometri';

const tas = new THREE.Color('#d6cfc0'), beyaz = new THREE.Color('#f8f5e9'), gri = new THREE.Color('#adb7bc');
const celik = new THREE.Color('#616c74'), siyah = new THREE.Color('#30373c'), kirmizi = new THREE.Color('#ec552c');
const ust = [0, 1, 0];
type Uc = [number, number, number];
const ekle = (p: Uc, h: number): Uc => [p[0], p[1] + h, p[2]];

// Eğik hatlarda köşeleri ortak olan dikdörtgen kesitli kiriş.
function kiris(g: Yapici, a: Uc, b: Uc, r: number, renk: THREE.Color) {
  const dx = b[0]-a[0], dz = b[2]-a[2], uzunluk = Math.hypot(dx, dz);
  if (uzunluk < 0.001) return;
  const nx = dz / uzunluk, nz = -dx / uzunluk;
  const kose = (p: Uc, s: number, h: number) => [p[0] + s*nx*r, p[1] + h*r, p[2] + s*nz*r];
  for (const s of [-1, 1]) {
    g.dortgen(kose(a,s,1),kose(b,s,1),kose(b,s,-1),kose(a,s,-1),[nx*s,0,nz*s],0,0,1,1,renk);
    g.dortgen(kose(a,1,s),kose(b,1,s),kose(b,-1,s),kose(a,-1,s),[0,s,0],0,0,1,1,renk);
  }
}

function kaldirimDubasi(g: Yapici, x: number, z: number, h = yuk(x,z)) {
  g.kutu(x,z,0.105,0.105,h-0.12,h+0.055,0,siyah);
  g.kutu(x,z,0.052,0.052,h+0.055,h+0.72,0,kirmizi);
  for (const y of [0.44,0.56]) g.kutu(x,z,0.054,0.054,h+y,h+y+0.063,0,beyaz);
}

// Küre biçiminde budanmış şimşirler ve duvarın üstünden sarkan sarmaşık.
function cali(g: Yapici, x: number, z: number, y: number, r: number, h: number, renk: string, n = 10) {
  const k = new THREE.Color(renk);
  const nokta = (i: number,j: number) => {
    const a = i * Math.PI * 2 / n, b = (j / 6 - 0.5) * Math.PI;
    const w = r * Math.cos(b) * (1 + 0.055*Math.sin(13*i+7*j+x));
    return [x+Math.cos(a)*w,y+Math.sin(b)*h,z+Math.sin(a)*w];
  };
  for (let i=0;i<n;i++) for (let j=0;j<6;j++) {
    const a = (i+0.5)*Math.PI*2/n, b = ((j+0.5)/6-0.5)*Math.PI;
    const normal = [Math.cos(a)*Math.cos(b),Math.sin(b),Math.sin(a)*Math.cos(b)];
    const t = k.clone().multiplyScalar(0.6+j*0.12+0.13*Math.sin(5*i+8*j+x));
    g.dortgen(nokta(i,j),nokta(i+1,j),nokta(i+1,j+1),nokta(i,j+1),normal,0,0,1,1,t);
  }
}

function refuj(g: Yapici) {
  const yesil = new THREE.Color('#7e9d3c');
  const nokta = (u: number, v: number, h: number): Uc => {
    const [x,z]=nizamiyeNokta(u,v);
    return [x,yuk(x,z)+h,z];
  };
  // Gidiş ve geliş şeritleri arasındaki yuvarlak burunlu yeşil ada.
  const kenar: Nokta[] = [];
  for (let i=0;i<=12;i++) {
    const a = Math.PI*i/12;
    kenar.push([-18.9-Math.sin(a)*1.25,Math.cos(a)*1.25]);
  }
  for (let i=1;i<=18;i++) kenar.push([-18.9+i,-1.25]);
  for (let i=0;i<=12;i++) {
    const a = Math.PI*i/12;
    kenar.push([-0.5+Math.sin(a)*0.8,-Math.cos(a)*1.25]);
  }
  for (let i=1;i<=18;i++) kenar.push([-0.5-i,1.25]);
  for (let i=0;i<kenar.length;i++) {
    const [u,v]=kenar[i], [s,t]=kenar[(i+1)%kenar.length];
    const a=nokta(u,v,0.16), b=nokta(s,t,0.16);
    kiris(g,a,b,0.074,tas);
    kiris(g,ekle(a,-0.14),ekle(b,-0.14),0.073,gri);
    g.dortgen(a,b,nokta(s,0,0.195),nokta(u,0,0.195),ust,0,0,1,1,yesil);
  }
  for (const [u,v,r] of [[-18.2,0,0.46],[-14,0,0.63],[-11,0,0.81],[-8,0,0.71],[-5.5,0,0.72],[-3,0.32,0.6],[-2.25,-0.43,0.54],[-1.22,0.1,0.66]]) {
    const [x,h,z]=nokta(u,v,0.15);
    g.kutu(x,z,0.075,0.075,h,h+0.45,0,celik);
    cali(g,x,z,h+r+0.1,r,r*0.94,r>0.7?'#638623':'#97ad38',14);
    carpisma.ekleDaire(x,z,r*0.76);
  }
  for (const v of [-0.58,0.58]) {
    const [x,h,z]=nokta(-19.5,v,0.18);
    kaldirimDubasi(g,x,z,h);
  }
  for (let i=0;i<19;i++) {
    const [x,h,z]=nokta(-13+i*0.69,-0.96,0.22);
    cali(g,x,z,h,0.23,0.16,i%3?'#889846':'#c66f49',6);
  }
  // Çitin arkasındaki sık çalı şeridi.
  for (let i=0;i<15;i++) {
    const [x,h,z]=nokta(-27+i*1.55,9.25,0.53);
    cali(g,x,z,h,1.11,0.89,i%2?'#426937':'#557736',8);
  }
}

function aydinlatma(g: Yapici, cam: Yapici, isik: Yapici) {
  const direkler: Nokta[] = [];
  function direk(x: number, z: number, aci: number, cift = false) {
    const h=yuk(x,z), tepe=h+(cift?7.15:5.85);
    direkler.push([x,z]);
    carpisma.ekleDaire(x,z,0.15);
    g.kutu(x,z,0.23,0.23,h-0.48,h+0.14,aci,tas);
    g.kutu(x,z,0.12,0.12,h+0.14,h+0.75,aci,celik);
    g.kutu(x,z,0.071,0.071,h+0.74,tepe,aci,gri);
    const dogru = (d: number, y: number): Uc => [x+d*Math.sin(aci),tepe+y,z+d*Math.cos(aci)];
    for (const s of cift?[-1,1]:[1]) {
      const w = s*(cift?1.97:1.56);
      kiris(g,dogru(0,-0.08),dogru(w*0.72,0.59),0.052,gri);
      kiris(g,dogru(w*0.72,0.59),dogru(w,0.59),0.05,gri);
      const [a,b,c]=dogru(w,0.59);
      g.kutu(a,c,0.185,0.46,b-0.1,b+0.055,aci,celik);
      cam.kutu(a,c,0.157,0.375,b-0.148,b-0.099,aci,beyaz);
      const alt = (u:number,v:number) => [a+u*Math.cos(aci)+v*Math.sin(aci),b-0.148,c-u*Math.sin(aci)+v*Math.cos(aci)];
      cam.dortgen(alt(-0.157,-0.375),alt(-0.157,0.375),alt(0.157,0.375),alt(0.157,-0.375),[0,-1,0],0,0,1,1,beyaz);
      // Işık lekesi yolun eğimini izler. Yeni ışık veya gölge haritası açılmaz.
      const [ox,,oz]=dogru(w*1.55,0);
      const iz = (i: number, j: number) => {
        const px=ox+i*0.95,pz=oz+j*0.95;
        return [px,yuk(px,pz)+0.038,pz];
      };
      for (let i=-4;i<4;i++) for (let j=-4;j<4;j++) {
        const p=iz(i,j), q=iz(i+1,j), r=iz(i+1,j+1), t=iz(i,j+1);
        if (Math.max(p[1],q[1],r[1],t[1])-Math.min(p[1],q[1],r[1],t[1])<0.34)
          isik.dortgen(p,q,r,t,ust,0.5+i/8,0.5+j/8,0.5+(i+1)/8,0.5+(j+1)/8,beyaz);
      }
    }
  }
  direk(...nizamiyeNokta(-16.32,0),nizamiyeYon+Math.PI/2,true);
  for (const no of [1,4,10,13,14,37,62,94,107]) {
    const {pts,gen}=yollar[no];
    let kalan=10;
    for (let i=1;i<pts.length;i++) {
      const [ax,az]=pts[i-1], [bx,bz]=pts[i], dx=bx-ax, dz=bz-az, u=Math.hypot(dx,dz);
      kalan-=u;
      if(kalan>0||u<0.01) continue;
      const yan=no===62||no===14||no===107?1:-1;
      const nx=-yan*dz/u,nz=yan*dx/u;
      const x=bx+nx*(gen/2+0.46),z=bz+nz*(gen/2+0.46);
      if ((no===107 && x < -143) || (x < -82 && x > -127 && z > 33 && z < 85) ||
          Math.abs(yuk(x,z)-yuk(bx,bz))>0.65 || !binadanUzak(x,z,1.6) ||
          !Number.isNaN(seritY(x,z,no,0.13)) || direkler.some(([a,b])=>Math.hypot(x-a,z-b)<15)) continue;
      direk(x,z,Math.atan2(-nx,-nz));
      kalan=26;
    }
  }
}

// Yol boyunca belirli aralıkla yürür, köşelerde aralık sıfırlanmaz.
function boyunca(no: number, aralik: number, ekle: (x:number,z:number,dx:number,dz:number)=>void) {
  const {pts}=yollar[no];
  let s=aralik*0.45;
  for (let i=1;i<pts.length;i++) {
    const [ax,az]=pts[i-1], [bx,bz]=pts[i], dx=bx-ax, dz=bz-az, u=Math.hypot(dx,dz);
    if(u<0.001) continue;
    for (;s<u;s+=aralik) ekle(ax+dx*s/u,az+dz*s/u,dx/u,dz/u);
    s-=u;
  }
}

function fakulte(g: Yapici) {
  for (const no of [14,62,174]) boyunca(no,2.36,(x,z,dx,dz)=>{
    if (x>107 || x<24 || Math.abs(x-69)<2 || Math.abs(x-85)<2) return;
    const px=x-2.69*dz,pz=z+2.69*dx;
    if (Number.isNaN(seritY(px,pz,no,0.03))) kaldirimDubasi(g,px,pz);
  });
  // Küçük ağaçların taş çerçeveli toprak yuvaları ve kolonların önündeki kutular.
  for (const [x,z] of [[38,29.6],[43,30.5],[96,31.3],[100,31.3]]) {
    const h=yuk(x,z);
    g.kutu(x,z,0.56,0.56,h-0.25,h+0.066,0,tas);
    g.kutu(x,z,0.48,0.48,h+0.066,h+0.076,0,new THREE.Color('#624a35'));
    g.kutu(x,z,0.064,0.064,h+0.07,h+2.75,0,new THREE.Color('#675448'));
    cali(g,x,z,h+2.92,0.87,1.08,'#749547',12);
    cali(g,x+0.51,z+0.15,h+2.72,0.61,0.62,'#83a144');
    cali(g,x-0.46,z-0.24,h+2.62,0.68,0.69,'#678837');
    carpisma.ekleDaire(x,z,0.13);
  }
  for (const x of [66.94, 73.72, 90.34]) {
    const z = 29.12, y = yuk(x,z);
    g.kutu(x,z,0.27,0.24,y-0.09,y+0.84,0,new THREE.Color('#285847'));
    g.kutu(x,z,0.28,0.25,y+0.84,y+0.98,0,siyah);
    g.kutu(x,z,0.314,0.285,y+0.98,y+1.05,0,celik);
    carpisma.ekleDaire(x,z,0.26);
  }
  // Yüksek sahanlığın yola bakan yüzü, teras bitkileri ve metal korkuluk.
  const hat = yollar[86].pts;
  for (let i=1;i<hat.length;i++) {
    const [x,z,h]=hat[i-1], [u,v,k]=hat[i];
    const a: Uc=[x,h+0.085,z+1.21], b: Uc=[u,k+0.085,v+1.21];
    g.dortgen(a,b,ekle(b,-3.4),ekle(a,-3.4),[0,0,1],0,0,1,1,tas);
    kiris(g,a,b,0.093,tas);
    for (let j=0;j<4;j++) {
      const t=(j+0.5)/4, px=x+(u-x)*t,pz=z+(v-z)*t+1.64;
      if(px>76.1) continue;
      cali(g,px,pz,yuk(px,pz)+0.38,0.62,0.62+0.18*Math.cos(px),'#627c35',7);
    }
    if (i===1) continue;
    kiris(g,ekle(a,0.94),ekle(b,0.94),0.047,gri);
    kiris(g,ekle(a,0.48),ekle(b,0.48),0.027,celik);
    for (const [x,y,z] of [a,b]) g.kutu(x,z,0.039,0.039,y,y+0.94,0,celik);
    carpisma.ekleParca(a[0],a[2],b[0],b[2],a[1]+0.96);
  }
  for (const [x,z,,tepe] of fakulteDuvari) {
    if(x<4 || Math.sin(x*0.56)+Math.sin(1.5*x)<-0.48) continue;
    cali(g,x,z-0.23,tepe+0.09,0.77,0.39,'#477035',6);
    const r=0.48+0.37*Math.sin(x*4.08);
    cali(g,x,z+0.055,tepe-r*0.64,0.33,r,'#567b36',6);
    cali(g,x+0.39,z+0.06,tepe-r*0.48,0.28,r*0.71,'#637e3a',6);
  }
  const sari=new THREE.Color('#ecb62e');
  for (let i=0;i<14;i++) {
    const x=51, z=56.36+(i-6.5)*0.39, h=yuk(x,z);
    g.kutu(x,z,0.185,0.194,h-0.04,h+0.069,-0.04,i%2?siyah:sari);
    g.kutu(x,z,0.269,0.194,h-0.045,h+0.038,-0.04,i%2?siyah:sari);
  }
  for(const z of [53.54,59.18]) kaldirimDubasi(g,51,z);
  // Korkuluklar basamakların değil, rampanın doğrultusunu ve kotunu izler.
  for(const {tur,gen,pts} of yollar) {
    if(tur!=='merdiven') continue;
    for (const yan of [-1,1]) {
      let once: Uc | undefined;
      for(let i=0;i<pts.length;i++) {
        const a=pts[Math.max(0,i-1)], b=pts[Math.min(pts.length-1,i+1)];
        const dx=b[0]-a[0], dz=b[1]-a[1], w=yan*(gen*0.5+0.1)/(Math.hypot(dx,dz)||1);
        const [x,z,y]=pts[i];
        const p: Uc = [x-dz*w,y+KALDIR.merdiven,z+dx*w];
        g.kutu(p[0],p[2],0.036,0.036,y-0.16,y+1.08,0,celik);
        if(once) {
          kiris(g,ekle(once,1.07),ekle(p,1.07),0.044,gri);
          kiris(g,ekle(once,0.75),ekle(p,0.75),0.019,celik);
        }
        once=p;
      }
    }
  }
  // Alt yaya yolunda beyaz çapraz korkuluk. Geçişler açık kalır.
  let once: Uc | undefined;
  boyunca(122,1.88,(x,z,dx,dz)=>{
    if(x<40 || x>62) return;
    const px=x+dz,pz=z-dx;
    const p: Uc=[px,yuk(x,z),pz];
    g.kutu(px,pz,0.062,0.062,p[1]-0.55,p[1]+1.04,0,beyaz);
    if(once) {
      kiris(g,ekle(once,1),ekle(p,1),0.05,beyaz);
      kiris(g,ekle(once,0.2),ekle(p,0.2),0.04,beyaz);
      for(const s of [0.22,0.98]) kiris(g,ekle(once,s),ekle(p,1.2-s),0.032,beyaz);
      carpisma.ekleParca(once[0],once[2],px,pz,p[1]+1);
    }
    once=p;
  });
}

function oturma(g: Yapici) {
  const ahsap=new THREE.Color('#995c3d'), acik=new THREE.Color('#bd7845');
  for(const m of meydanlar) {
    const cx=m.poly.reduce((n,p)=>n+p[0],0)/m.poly.length,cz=m.poly.reduce((n,p)=>n+p[1],0)/m.poly.length;
    for(let i=0;i<m.poly.length;i++) {
      const [a,b]=m.poly[i], [c,d]=m.poly[(i+1)%m.poly.length];
      const u=Math.hypot(c-a,d-b);
      if(u<9) continue;
      const dx=(c-a)/u,dz=(d-b)/u,aci=Math.atan2(-dz,dx),yon=Math.sign((cz-b)*dx-(cx-a)*dz);
      for(let j=4;j<u-2;j+=10) {
        const x=a+j*dx-1.35*dz*yon,z=b+j*dz+1.35*dx*yon,h=m.y+0.03;
        if(!binadanUzak(x,z,2)||!Number.isNaN(seritY(x,z,-1,1.35))||Math.abs(yuk(x,z)-h)>0.16) continue;
        for(const s of [-1,1]) {
          const px=x+s*dx*0.69,pz=z+s*dz*0.69;
          g.kutu(px,pz,0.056,0.228,h-0.16,h+0.4,aci,celik);
          g.kutu(px+dz*yon*0.23,pz-dx*yon*0.23,0.045,0.045,h+0.32,h+0.88,aci,celik);
        }
        for(let k=-2;k<=2;k++) g.kutu(x+k*0.11*dz,z-k*0.11*dx,0.97,0.048,h+0.395,h+0.449,aci,k%2?ahsap:acik);
        for(const k of [0.58,0.74]) g.kutu(x+dz*yon*0.184,z-dx*yon*0.184,0.97,0.034,h+k,h+k+0.14,aci,ahsap);
        carpisma.ekleParca(x-0.96*dx,z-0.96*dz,x+0.96*dx,z+0.96*dz,h+0.92);
      }
    }
  }
}

function kur() {
  const govde=new Yapici(), lamba=new Yapici(), isik=new Yapici();
  refuj(govde);
  aydinlatma(govde,lamba,isik);
  fakulte(govde);
  oturma(govde);
  const c=document.createElement('canvas');
  c.width=c.height=128;
  const ctx=c.getContext('2d')!, gr=ctx.createRadialGradient(64,64,0,64,64,64);
  gr.addColorStop(0,'#fff'); gr.addColorStop(0.48,'#888'); gr.addColorStop(1,'#000');
  ctx.fillStyle=gr; ctx.fillRect(0,0,128,128);
  return {govde:govde.bitir(), lamba:lamba.bitir(), isik:isik.bitir(), iz:new THREE.CanvasTexture(c)};
}

export function Cevre() {
  const g=useMemo(kur,[]);
  const gece=useArayuz(s=>s.gece);
  return (
    <>
      <mesh geometry={g.govde} castShadow receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh geometry={g.lamba}>
        <meshBasicMaterial color={gece?'#fff1bd':'#dfe6e9'} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={g.isik} visible={gece}>
        <meshBasicMaterial color="#ffcf86" alphaMap={g.iz} transparent opacity={0.31} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
    </>
  );
}
