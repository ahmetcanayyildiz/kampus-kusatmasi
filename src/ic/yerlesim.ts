import { KAT, katiBinalar, type Bina } from '../veri';
import { yuk } from '../arazi';
import { carpisma } from '../oyun/carpisma';

export const dk = katiBinalar.find(b=>b.g.ic==='dk')!;
export const X=48.55, Z=6, G=dk.zemin-KAT;
export const dkHol={bati:-9.4,dogu:-5.6,kapilar:[-5.78,-3.22],son:-9.45};
export const ad = (b:Bina)=>b.etiket || b.ad || (b.tur==='kafe'?'Kafe':'Ek bina')+' '+String(b.id).slice(-3);
export const ilk = (b:Bina)=>b===dk ? -1 : -(b.g.bodrum ?? Math.max(0, Math.floor((b.zemin-b.taban)/KAT)));
export const son = (b:Bina)=>b===dk ? 5 : b.kat-1;
export const girisKat = (b:Bina)=> b===dk ? 2 : b.g.giris?.alt ? ilk(b) : 0;
export const katAdi = (b:Bina,k:number)=> b===dk ?
 ['Sanat galerisi','Galeri balkonu','Derslikler · Konferans','Sergi · Atölyeler','Derslikler · Ofisler','Kütüphane · Süreli yayınlar','Kütüphane · Danışma ve koleksiyon'][k+1] :
 k===0?'Zemin kat':k<0?'Alt kat':k+'. kat';
export const katNo = (k:number)=>k<0?'−'+(-k):String(k);
export type Kapi={b:Bina,x:number,z:number,nx:number,nz:number,y:number};
export const kapilar:Kapi[]=[];

// Pencere akslarını cepheyle eşleştir. Eğimli arazide yaklaşma yolu açık kalan aksı seç.
export function kapilariBul(){
  kapilar.length=0;
  for(const b of katiBinalar){
    const p=b.poly,g=b.g.giris,aks=b.g.aks??3.6;
    const s=Math.sign(p.reduce((v,[x,z],i)=>v+x*p[(i+1)%p.length][1]-z*p[(i+1)%p.length][0],0));
    let en=Infinity,kapi:Kapi|undefined;
    for(let i=0;i<p.length;i++){
      const [x0,z0]=p[i],[x1,z1]=p[(i+1)%p.length],L=Math.hypot(x1-x0,z1-z0);
      if(L<1.8)continue;
      const nx=s*(z1-z0)/L,nz=-s*(x1-x0)/L;
      let n=Math.round(L/aks),w=L/n;
      if(!n||w/aks<.86||w/aks>1.2){n=Math.max(1,Math.floor(L/aks));w=Math.min(aks,L)}
      const m=(L-w*n)/2;
      for(let j=0;j<n;j++){
        const h=(m+(j+.5)*w)/L,x=x0+(x1-x0)*h,z=z0+(z1-z0)*h;
        const y=yuk(x+nx*1.3,z+nz*1.3),tip=g?.kenar===i;
        const hedef=g?.alt?b.taban:b.zemin;
        const engel=[1.2,2.4,3.8].reduce((v,u)=>{
          const a=x+nx*u,c=z+nz*u;
          return v+(carpisma.icindeMi(a,c,true)||carpisma.coz(a,c,.53,{x:0,z:0})?80/u:0)+Math.abs(y-yuk(a,c))*2;
        },0);
        const aksNo=tip?Math.max(0,Math.min(n-1,Math.floor((g.konum*L-m)/w))):-1;
        const puan=(j===aksNo?-65:0)+engel+Math.abs(y-hedef)*2+Math.abs(h-(tip?g.konum:.5))*4-Math.min(30,L)*.04-(tip?50:0);
        if(puan<en){en=puan;kapi={b,x,z,nx,nz,y}}
      }
    }
    if(kapi)kapilar.push(kapi);
  }
}

export type Tur='ders'|'ofis'|'yurt'|'salon'|'lab'|'kafe'|'spor'|'sergi'|'atolye'|'market'|'depo'|'dinlenme'|'galeri';
export type Oda={x0:number,x1:number,kapi:number,yon:number,derinlik:number,tur:Tur,isim:string};
export type Engel=[number,number,number,number];
// Açık planlı katın bölgesi. Aynı gruptaki bölgeler birbirine açıktır ve ışığı paylaşır.
export type Bolge={x0:number,x1:number,z0:number,z1:number,isim:string,grup:number,etiket?:string};
export interface Plan{b:Bina;k:number;sol:number;sag:number;odalar:Oda[];engeller:Engel[];zemin:boolean;bolgeler?:Bolge[]}
export const bolgeBul=(p:Plan,x:number,z:number)=>p.bolgeler?.find(b=>x>=b.x0&&x<=b.x1&&z>=b.z0&&z<=b.z1);
export const yanGiris=(p:Plan)=>p.odalar.some(r=>r.x0<1&&r.x1>1&&r.yon>0);
export const siniflar:Oda[]=[];
function ekle(x0:number,x1:number,kapi:number,yon:number,tur:Tur,isim:string){
  siniflar.push({x0:x0-X,x1:x1-X,kapi:kapi-X,yon,derinlik:yon<0?11.6:13.8,tur,isim});
}
ekle(19.3,24.25,21.75,-1,'ders','D-101');
ekle(24.25,29.2,26.7,-1,'ders','D-103');
ekle(29.2,34.15,31.52,-1,'ders','D-107');
ekle(34.15,X+dkHol.bati,36.55,-1,'ders','D-109');
ekle(53.7,86.7,70.3,-1,'salon','Konferans salonu');
ekle(86.7,94,90.4,-1,'ders','D-111');
ekle(94,100.6,97.6,-1,'ders','D-113');
ekle(100.6,106.4,103.6,-1,'ofis','Ofis');
ekle(22.6,27.8,24.4,1,'ofis','Ofis Z-02');
ekle(27.8,34.95,31.2,1,'ofis','Ofis Z-04');
ekle(35,45.7,44.6,1,'ders','D-105');
ekle(71.65,78.8,75.2,1,'ofis','Ofis Z-06');
ekle(78.8,86,82.4,1,'ofis','Ofis Z-08');
ekle(86,93.2,89.6,1,'ofis','Ofis');
ekle(93.2,102.1,96.8,1,'ofis','Ofis');

// Kütüphane 4. ve 5. katta. Bölümler ve aralarındaki yönler, kütüphanenin 360° gezinti fotoğraflarından çıkarıldı.
export const KUT={bati:-29.25,dogu:41.5,kuzey:-13.25,guney:1.65,salonSon:8,grup:25,sunumSon:13};
function kutuphaneBolgeleri(k:number):Bolge[]{
  const {bati,dogu,kuzey:n,guney:s,salonSon,grup,sunumSon}=KUT,h=dkHol;
  const b=(x0:number,x1:number,z0:number,z1:number,grup:number,isim:string,etiket?:string)=>({x0,x1,z0,z1,grup,isim,etiket});
  const ortak=[
    b(bati,h.bati,n,salonSon,1,'Çalışma salonu '+(k===5?1:2)),
    b(h.bati,h.dogu,n,s,2,'Asansör holü','Asansör'),
    b(h.dogu,2.3,n,h.son,2,'Kuzey geçidi',''),
    b(h.dogu,2.3,-1.65,s,2,'Merdiven holü',''),
  ];
  if(k===5)return [...ortak,
    b(2.3,11,n,s,3,'Danışma'),b(11,20.2,n,s,3,'Genel bölüm'),b(20.2,36.8,n,s,3,'Koleksiyon'),
    b(36.8,dogu,n,s,4,'Kütüphane ofisi','Ofis'),b(h.bati,5.1,s,salonSon,5,'Akıl oyunları salonu'),
  ];
  const w=(dogu-grup)/3;
  return [...ortak,
    b(2.3,11.4,n,s,3,'Süreli yayınlar'),b(11.4,grup,n,s,3,'Ciltli yayınlar'),
    b(h.bati,-3.4,s,salonSon,4,'Multimedya odası'),b(-3.4,5.1,s,sunumSon,5,'Sunum odası'),
    b(grup,dogu,-7,-4.6,6,'Grup çalışma odaları',''),
    ...[0,1,2,3,4,5].map(i=>b(grup+i%3*w,grup+(i%3+1)*w,i<3?n:-4.6,i<3?-7:s,6,'Grup çalışma odası '+(i+1),'Grup '+(i+1))),
  ];
}

const adlar:Record<Tur,string>={ders:'Derslik',ofis:'Ofis',yurt:'Oda',salon:'Konferans',lab:'Bilgisayar',kafe:'Kafe',spor:'Spor salonu',sergi:'Sergi',atolye:'Atölye',market:'Market',depo:'Arşiv',dinlenme:'Dinlenme',galeri:'Galeri'};
export function katPlani(b:Bina,k:number):Plan{
  const odalar:Oda[]=[],zemin=b===dk&&k===1;
  const ek=(x0:number,x1:number,yon:number,tur:Tur,derinlik:number,isim?:string)=>{
    const i=odalar.length+1;
    odalar.push({x0,x1,kapi:(x0+x1)/2,yon,tur,derinlik,isim:isim??(adlar[tur]+' '+(k<0?'B'+(-k):k)+String(i).padStart(2,'0'))});
  };
  if(b===dk&&k>=4)return {b,k,sol:KUT.bati,sag:KUT.dogu,odalar,engeller:[],zemin,bolgeler:kutuphaneBolgeleri(k)};
  let sol=-29.25,sag=57.85;
  if(zemin)odalar.push(...siniflar);
  else if(b===dk){
    const alt=k<=0;
    for(const yon of [-1,1]){
      for(const [a,c,n] of [[sol,yon<0?dkHol.bati:-2.15,4],[22.1,sag,5]]){
        for(let j=0;j<n;j++){
          const w=(c-a)/n,i=odalar.length;
          const tur:Tur=alt?(j%3===0?'atolye':k===0?'ofis':'sergi'):
            k===2&&j%3===0?'atolye':yon===1&&j%2?'ofis':'ders';
          ek(a+j*w,a+(j+1)*w,yon,tur,yon===1?13.6:11.6,tur==='ders'?'D-'+(k*100+i+1):undefined);
        }
      }
    }
    if(k===2||k===3)ek(5.1,9.2,1,k===2?'atolye':'ders',9.6,k===2?'Atölye':'D-301B');
    if(k===-1)ek(5.1,22.1,1,'galeri',18.9,'Sanat galerisi');
    if(k!==2)ek(5.1,22.1,-1,alt?'sergi':'lab',11.6,alt?'Sergi salonu':'Bilgisayar');
  }else{
    const t=b.g.gorunum??b.tur;
    const yurt=['mavi','turuncu','bordo','yurt','lojman'].includes(t);
    const uzun=Math.max(...b.poly.flatMap(([x,z])=>b.poly.map(([a,c])=>Math.hypot(a-x,c-z))));
    const alan=Math.abs(b.poly.reduce((v,[x,z],i)=>v+x*b.poly[(i+1)%b.poly.length][1]-z*b.poly[(i+1)%b.poly.length][0],0))/2;
    const n=Math.max(1,Math.min(6,Math.round((uzun*.85-7)/(yurt?11:16))));
    const w=yurt?5.6:7.2;
    sol=-2.15-n*w;sag=5.1+n*w;
    const d=Math.min(11,Math.max(yurt?5.7:6.4,alan/(2*(sag-sol))-1.6));
    const social=b.ad==='Sosyal Merkez'||t==='kafe';
    if(t==='spor'&&k===0){sol=-14.5;sag=17.5;ek(sol,sag,1,'spor',17.8,'Spor salonu')}
    else if(t==='kafe'||b.ad==='Market'||social){
      ek(sol,sag,1,b.ad==='Market'?(k===0?'market':'depo'):k===0?'kafe':'dinlenme',d+1,b.ad||'Kafe');
    }
    for(const yon of [-1,1]){
      if(yon===1&&odalar.some(o=>o.yon===1))continue;
      for(const a of [sol,5.1])for(let j=0;j<n;j++){
        const i=odalar.length;
        const tur:Tur=yurt?(i===0&&k===0?'dinlenme':'yurt'):t==='akademik'?
          (b.etiket==='LMF'&&i%3!==2?'lab':i%5===2?'ofis':i%4===1?(b.etiket==='AMF'?'atolye':'lab'):'ders'):
          t==='spor'?(i%2?'atolye':'dinlenme'):social?(i%2?'dinlenme':'kafe'):b.ad==='Market'?'depo':(i+k)%2?'ofis':'atolye';
        const gen=(a===sol?-2.15-sol:sag-5.1)/n;
        ek(a+j*gen,a+(j+1)*gen,yon,tur,d);
      }
    }
  }
  return {b,k,sol,sag,odalar,engeller:[],zemin};
}
