// DK kütüphanesi (4. ve 5. kat). Kütüphanenin 360° gezinti fotoğrafları referans alınarak kodla kuruldu; fotoğraf kullanılmadı.
// 5. kat: danışma, film rafları ve koltuklar, kitap koleksiyonu, Çalışma salonu 1. 4. kat: süreli yayınlar, ciltler,
// cam grup odaları, multimedya ve sunum odaları, Çalışma salonu 2. +x doğu, +z güney; duvarlar ve mobilya Yer ile yerel eksende yazılır.
import { Yapi, type Doku, type Nokta } from './malzeme';
import { dkHol, katNo, KUT, type Bolge, type Plan } from './yerlesim';

const PI=Math.PI, KUZEY=0, GUNEY=PI, BATI=PI/2, DOGU=-PI/2; // dayandığı duvar; ön yüzü odaya bakar
const H=2.75, TEKNE=3.2;          // alçak tavan ve oyuk tavan yüksekliği
const metal='#a9adb5', antrasit='#45484f', hali='#c22438', mese='#dcb878', akca='#e6dccb';
const supurgelik='#5d6069', petrol='#14899a', bordo='#93222f', krem='#e9e4d6', gri='#c3c5cc', sari='#ebe3c4', lacivert='#25306e';
type Lamba={x:number,z:number,guc:number,yay:number,ton:Nokta,grup:number};
type Dikdortgen=[number,number,number,number]; // x0, x1, z0, z1
type Uc=[number,number,number];
const rast=(n:number)=>{const v=Math.sin(n*127.1+11.7)*43758.5453;return v-Math.floor(v)};

/** Yerel eksen: u sağa, v öne (a=0 iken +z). */
class Yer{
  private c:number;private s:number;
  constructor(readonly y:Yapi,readonly x:number,readonly z:number,readonly a:number){this.c=Math.cos(a);this.s=Math.sin(a)}
  n(u:number,h:number,v:number):Nokta{return [this.x+u*this.c+v*this.s,h,this.z-u*this.s+v*this.c]}
  yon(u:number,h:number,v:number):Nokta{return [u*this.c+v*this.s,h,-u*this.s+v*this.c]}
  kutu(u:number,h:number,v:number,w:number,boy:number,d:number,c:string,t:Doku='duz'){const p=this.n(u,h,v);this.y.kutu(p[0],h,p[2],w,boy,d,c,t,this.a)}
  engel(u:number,v:number,w:number,d:number){
    const [x,,z]=this.n(u,0,v),yan=Math.abs(this.s)>.5;
    this.y.duvar(x,z,yan?d:w,yan?w:d);
  }
  cubuk(a:Uc,b:Uc,r:number,c:string){this.y.cubuk(this.n(...a),this.n(...b),r,c)}
  yumusak(o:Uc,u:Uc,v:Uc,n:Uc,c:string,arka=true){this.y.yumusak(this.n(...o),this.yon(...u),this.yon(...v),this.yon(...n),c,arka)}
  dikey(u:number,h:number,v:number,w:number,boy:number,t:Doku){const p=this.n(u,h,v);this.y.dikey(p[0],h,p[2],w,boy,this.a,t)}
  levha(u:number,h:number,v:number,w:number,boy:number,yazi:string,fon:string,r='#ffffff'){const p=this.n(u,h,v);this.y.levha(p[0],h,p[2],w,boy,this.a,yazi,fon,r)}
  yuz(t:Doku,c:string,a:Uc,b:Uc,d:Uc,e:Uc,uv:[number,number,number,number]=[0,0,1,1]){this.y.yuzey(t,c,1,this.n(...a),this.n(...b),this.n(...d),this.n(...e),...uv)}
}

/** Kütüphane katını kurar; dönen işlev her köşenin ışığını hesaplar (Yapi.bitir'e verilir). */
export function kutuphaneKur(y:Yapi,p:Plan){
  const ust=p.k===5, bolgeler=p.bolgeler!, lambalar:Lamba[]=[];
  const bolge=(x:number,z:number)=>bolgeler.find(b=>x>=b.x0&&x<=b.x1&&z>=b.z0&&z<=b.z1);
  const bul=(isim:string)=>bolgeler.find(b=>b.isim===isim)!;
  const yer=(x:number,z:number,a:number)=>new Yer(y,x,z,a);
  const lamba=(x:number,z:number,guc:number,yay=2.3,ton:Nokta=[1,.97,.92])=>lambalar.push({x,z,guc,yay,ton,grup:bolge(x,z)?.grup??0});

  // ---- Yapı: duvar, tavan, pencere ----
  /** Eksene paralel duvar. c güneye ya da doğuya, c2 kuzeye ya da batıya bakan yüzün rengi. */
  function duvar(x0:number,z0:number,x1:number,z1:number,c:string,c2=c,h0=0,h1=H){
    const yatay=z0===z1,d=.07;
    if(yatay){y.perde(x0,z0+d,x1,z0+d,h0,h1,c);y.perde(x0,z0-d,x1,z0-d,h0,h1,c2,'duz',.94)}
    else{y.perde(x0+d,z0,x0+d,z1,h0,h1,c,'duz',.95);y.perde(x0-d,z0,x0-d,z1,h0,h1,c2,'duz',.9)}
    const X=(x0+x1)/2,Z=(z0+z1)/2,w=yatay?x1-x0:d*2,b=yatay?d*2:z1-z0;
    for(const [a,e] of [[x0,z0],[x1,z1]]){
      if(yatay)y.perde(a,e-d,a,e+d,h0,h1,c,'duz',.85);else y.perde(a-d,e,a+d,e,h0,h1,c,'duz',.85);
    }
    if(h0>0)y.yatay(X,h0,Z,w,b,c,'duz',0,.6);
    if(h1<H)y.yatay(X,h1,Z,w,b,c);
    if(h0===0){y.kutu(X,.05,Z,w+.03,.1,b+.03,supurgelik);y.duvar(X,Z,w,b)}
  }
  function kolon(x:number,z:number,w:number,d:number,c:string){
    y.kutu(x,H/2,z,w,H,d,c);y.kutu(x,.06,z,w+.03,.12,d+.03,supurgelik);y.duvar(x,z,w,d);
  }
  /** Alçak tavan. Teknelerin yeri boş kalır; tekne() orada iki kademeyle koyu üst tavana çıkar. */
  function tavan(b:Bolge,tekneler:Dikdortgen[],c='#8e8a93'){
    const kes=(a:number,e:number,i:number)=>[...new Set([a,e,...tekneler.flatMap(t=>[t[i],t[i+1]])])].filter(v=>v>=a&&v<=e).sort((m,n)=>m-n);
    const xs=kes(b.x0,b.x1,0),zs=kes(b.z0,b.z1,2);
    for(let i=1;i<xs.length;i++)for(let j=1;j<zs.length;j++){
      const mx=(xs[i]+xs[i-1])/2,mz=(zs[j]+zs[j-1])/2;
      if(!tekneler.some(t=>mx>t[0]&&mx<t[1]&&mz>t[2]&&mz<t[3]))y.alan(xs[i-1],xs[i],zs[j-1],zs[j],H,c,'duz',2.4,.92);
    }
  }
  function tekne([x0,x1,z0,z1]:Dikdortgen,dip='#3f3e47'){
    const kenar=(e:number,h0:number,h1:number,c:string)=>{
      const a=x0+e,b=x1-e,f=z0+e,g=z1-e;
      for(const z of [f,g])y.perde(a,z,b,z,h0,h1,c);
      for(const x of [a,b])y.perde(x,f,x,g,h0,h1,c,'duz',.9);
    };
    const r=.27,h=H+.15,c='#a5a1ac';
    kenar(0,H,h,'#b6b2bc');
    y.alan(x0,x1,z0,z0+r,h,c,'duz');y.alan(x0,x1,z1-r,z1,h,c,'duz');
    y.alan(x0,x0+r,z0+r,z1-r,h,c,'duz');y.alan(x1-r,x1,z0+r,z1-r,h,c,'duz');
    kenar(r,h,TEKNE,'#8f8c98');
    y.alan(x0+r,x1-r,z0+r,z1-r,TEKNE,dip,'duz');
  }
  function karoTavan(b:Bolge,c:string){y.alan(b.x0,b.x1,b.z0,b.z1,H,c,'karo',2.4)}
  function spot(x:number,z:number,guc=.2){
    y.donel(x,z,[[.13,H-.004],[.1,H-.012]],'#dfe0e0','duz',12);
    y.donel(x,z,[[.1,H-.012],[0,H-.012]],'#ffffff','parlak',12);
    lamba(x,z,guc,1.9,[1,.96,.88]);
  }
  function panel(x:number,z:number,w=.6,guc=.22){y.yatay(x,H-.008,z,w,w,'#fdfeff','parlak');lamba(x,z,guc,2.4,[.98,1,1])}
  function menfez(x:number,z:number){
    for(let i=0;i<5;i++)y.yatay(x,H-.006-i*.003,z,.58-i*.11,.58-i*.11,i%2?'#55575b':'#dcdcd8');
  }
  /** Asma lamba: tel, silindir balast, ışıklı cam çan. */
  function can(x:number,z:number,tepe=TEKNE,guc=.3){
    const h=2.08;
    y.donel(x,z,[[.06,tepe],[.05,tepe-.04],[0,tepe-.04]],'#b9bcc2','duz',10);
    y.cubuk([x,tepe,z],[x,h+.38,z],.007,'#70737a');
    y.donel(x,z,[[0,h+.4],[.062,h+.39],[.066,h+.22],[.08,h+.2]],'#a3a8ad','duz',12);
    y.donel(x,z,[[.08,h+.2,.66],[.135,h+.165,.74],[.185,h+.085,.88],[.2,h,1],[.212,h-.008,.8]],'#eaf4ff','parlak',16);
    y.donel(x,z,[[.2,h+.004],[0,h+.02]],'#ffffff','parlak',16);
    lamba(x,z,guc,2.5);
  }
  /** Tellerle asılı çift tüplü uzun armatür. */
  function cizgi(x:number,z:number,boy:number,dogu:boolean,tepe=TEKNE,guc=.3,ton:Nokta=[1,.97,.9]){
    const q=yer(x,z,dogu?0:PI/2),h=2.2,n=Math.max(1,Math.round(boy/1.8));
    q.kutu(0,h,0,boy,.045,.3,'#8d8f96');
    for(const v of [-.075,.075])q.yuz('parlak','#fffdf2',[-boy/2+.16,h-.024,v-.052],[boy/2-.16,h-.024,v-.052],[boy/2-.16,h-.024,v+.052],[-boy/2+.16,h-.024,v+.052]);
    for(const s of [-1,1]){
      q.kutu(s*(boy/2-.08),h-.004,0,.15,.05,.31,'#6d6a68');
      for(const v of [-.075,.075]){const c=q.n(s*(boy/2-.08),0,v);y.donel(c[0],c[2],[[.05,h-.031],[0,h-.031]],'#ffffff','parlak',8)}
      q.cubuk([s*boy*.36,h,0],[s*boy*.36,tepe,0],.004,'#8b8e95');
    }
    for(let i=0;i<n;i++){const c=q.n(boy*((i+.5)/n-.5),0,0);lamba(c[0],c[2],guc,2.2,ton)}
  }
  /** Yuvarlak pencere: derin petrol mavisi kovan ve buzlu cam. */
  function yuvarlak(x:number,z:number,a:number,r=.82,h=1.55){
    const q=yer(x,z,a),n=40;
    const k=(i:number,e:number,v:number):Uc=>[e*Math.cos(i*2*PI/n),h+e*Math.sin(i*2*PI/n),v];
    for(let i=0;i<n;i++){
      q.yuz('parlak',y.gece?'#25364c':'#eaf3f2',k(i,r,.02),k(i+1,r,.02),[0,h,.02],[0,h,.02]);
      q.yuz('duz',petrol,k(i,r,.02),k(i+1,r,.02),k(i+1,r,.24),k(i,r,.24));
      q.yuz('duz','#2aa0ae',k(i,r,.24),k(i+1,r,.24),k(i+1,r+.1,.24),k(i,r+.1,.24));
      q.yuz('duz','#0f7384',k(i,r+.1,.24),k(i+1,r+.1,.24),k(i+1,r+.1,0),k(i,r+.1,0));
    }
    q.kutu(0,h,.05,.05,r*2,.05,'#f6f6f2');
    q.kutu(0,h+.3,.05,r*1.86,.05,.05,'#f6f6f2');
    if(!y.gece){const c=q.n(0,0,1.2);lamba(c[0],c[2],.26,2,[.95,1,1.04])}
  }
  type Cephe={stor?:number,kapak?:boolean,sove?:string,resim?:boolean,w?:number,nis?:number};
  /** Pencereli dış duvar: dolu ayaklar, derin denizlik, storlar; altta delikli radyatör kapağı ya da koyu petek. */
  function cephe(sabit:number,s0:number,s1:number,n:number,a:number,c:string,o:Cephe={}){
    const yatay=a===KUZEY||a===GUNEY,L=s1-s0,m=(s0+s1)/2,D=o.nis??.36,w=o.w??1.9,alt=.86,h=1.62;
    const q=yatay?yer(m,sabit,a):yer(sabit,m,a),bol=L/n,ara=bol-w,sove=o.sove??c;
    q.engel(0,D/2,L,D);
    for(let i=0;i<n;i++){
      const u=(i+.5)*bol-L/2;
      q.dikey(u,alt+h/2,.03,w,h,y.gece?'gece':'manzara');
      for(const e of [-w/2+.03,0,w/2-.03])q.kutu(u+e,alt+h/2,.055,.06,h,.05,'#f4f3ee');
      for(const e of [.03,h-.03])q.kutu(u,alt+e,.055,w,.06,.05,'#f4f3ee');
      for(const s of [-1,1]){
        const g=h*Math.min(1,(o.stor??.55)+.16*(rast(i*3+s+sabit)-.5)),A=u+(s-1)*w/4+.03,B=u+(s+1)*w/4-.02;
        q.yuz('parlak',y.gece?'#8e8b86':'#f3efe0',[A,alt+h-g,.1],[B,alt+h-g,.1],[B,alt+h,.1],[A,alt+h,.1]);
        q.kutu(u+s*w/4,alt+h-g,.105,w/2-.05,.025,.02,'#d5d1c3');
        q.kutu(u+s*(w/2+.005),alt+h/2,D/2,.02,h,D,sove);
        q.kutu(u+s*(w+ara/2)/2,H/2,D/2,ara/2,H,D,c);
      }
      q.kutu(u,alt-.025,D/2+.03,w+.06,.05,D+.08,'#ece4d4');
      q.kutu(u,(alt+h+H)/2,D/2,w,H-alt-h,D,c);
      q.kutu(u,(alt-.05)/2,D/2,w,alt-.05,D,c);
      if(o.kapak)for(const s of [-1,1]){
        q.kutu(u+s*w/4,.4,D+.012,w/2-.04,.66,.024,'#e4dccb');
        q.kutu(u+s*w/4,.74,D+.02,w/2-.08,.05,.03,'#3b3936');
        for(let j=0;j<5;j++)for(let k=0;k<4;k++){
          const U=u+s*w/4+(j-2)*.15,V=.18+k*.135,e=.033;
          q.yuz('duz','#2c2a2a',[U-e,V,D+.026],[U,V-e,D+.026],[U+e,V,D+.026],[U,V+e,D+.026]);
        }
      }else{
        q.kutu(u,.43,D+.09,w*.82,.54,.1,antrasit);
        for(let j=0;j<16;j++)q.kutu(u+(j-7.5)*w*.05,.43,D+.145,.02,.5,.012,'#5b5e68');
      }
      if(o.resim&&i<n-1){const r=q.n((i+1)*bol-L/2,0,D+.02);cerceve(r[0],r[2],a,Math.min(.72,ara-.2),1.06,'ekslibris')}
      if(!y.gece){const g=q.n(u,0,1.3);lamba(g[0],g[2],.3,1.9,[.96,1,1.05])}
    }
    q.kutu(0,.05,D+.008,L,.1,.016,supurgelik);
  }
  function cerceve(x:number,z:number,a:number,w:number,h:number,t:Doku,c='#1b1c1e',m=1.55){
    const q=yer(x,z,a);
    q.kutu(0,m,.016,w+.08,h+.08,.032,c);q.dikey(0,m,.036,w,h,t);
  }
  function afis(x:number,z:number,a:number,ilk:string,iki:string,h=1.5){
    const q=yer(x,z,a),c='#b8442c';
    q.kutu(0,h,.008,.46,.6,.012,c);
    q.levha(0,h+.1,.017,.42,.13,ilk,c);q.levha(0,h-.05,.017,.42,.13,iki,c);
    q.kutu(0,h-.2,.016,.3,.025,.004,'#2a2426');
  }

  // ---- Mobilya ----
  function sandalye(x:number,z:number,a:number,oturak:string,arka='#26272c'){
    const q=yer(x,z,a);
    q.yumusak([0,.43,.02],[.23,0,0],[0,0,.22],[0,.05,0],oturak,false);
    q.yumusak([0,.7,-.225],[.235,0,0],[0,.17,-.05],[0,.01,.045],arka);
    for(const s of [-1,1]){
      q.cubuk([s*.2,.44,.17],[s*.235,0,.24],.012,metal);
      q.cubuk([s*.2,.68,-.22],[s*.24,0,-.25],.012,metal);
      q.cubuk([s*.25,.63,-.2],[s*.25,.63,.12],.018,'#2c2d31');
    }
  }
  const oturaklar=ust?['#3b3e46','#3b3e46','#2c5f86','#3b3e46','#1f8793','#6e6a6b']:['#2d4a8c','#3b3e46','#bb3a2e','#4d5a5c','#2d4a8c','#3b3e46'];
  const oturak=(n:number)=>oturaklar[Math.floor(rast(n)*oturaklar.length)];
  /** Uzun çalışma masası: iki parça tabla, iki yanda sandalyeler. */
  function uzunMasa(x:number,z:number,dogu:boolean,boy=3.6,c=ust?mese:akca,sayi=4){
    const q=yer(x,z,dogu?0:PI/2),d=1.2;
    y.golge(x,z,dogu?boy*1.35:d*2.3,dogu?d*2.3:boy*1.35,.008);
    for(const s of [-1,1]){
      q.kutu(s*boy/4,.735,0,boy/2-.006,.036,d,c,'ahsap');
      for(const v of [-1,1])for(const e of [.07,boy/2-.07]){const m=q.n(s*e,0,v*(d/2-.08));y.donel(m[0],m[2],[[.032,.718],[.032,0]],'#b3b6bf','duz',8)}
      for(let i=0;i<sayi;i++){
        const n=x*3.1+z*7.7+i*s,m=q.n((i-(sayi-1)/2)*boy/sayi+.06*(rast(n)-.5),0,s*(d/2+.13));
        sandalye(m[0],m[2],q.a+(s>0?PI:0)+.2*(rast(n+4)-.5),oturak(n));
      }
    }
    q.engel(0,0,boy,d+.75);
  }
  function yuvarlakMasa(x:number,z:number,n=4,c=mese,r=.58,t0=.4){
    y.golge(x,z,2.6,2.6,.008);
    y.donel(x,z,[[0,.752],[r,.752]],c,'duz',24);
    y.donel(x,z,[[r,.752,.8],[r+.008,.738,.72],[r,.718,.6],[0,.718,.5]],'#b98f55','duz',24);
    y.donel(x,z,[[.04,.718],[.04,.1],[.07,.06]],'#c4c7cc','duz',10);
    for(let i=0;i<4;i++){const a=i*PI/2+.5;y.cubuk([x,.1,z],[x+.42*Math.cos(a),.025,z+.42*Math.sin(a)],.025,'#c9cbcf')}
    for(let i=0;i<n;i++){
      const a=t0+i*2*PI/n,d=r+.17;
      sandalye(x+d*Math.sin(a),z+d*Math.cos(a),a+PI+.3*(rast(x+z*3+i)-.5),oturak(x*5+z+i*2.3));
    }
    y.duvar(x,z,r*2+.55,r*2+.55);
  }
  function sehpa(x:number,z:number,w:number,d:number,c=akca){
    y.golge(x,z,w*1.5,d*1.6,.008);
    y.kutu(x,.42,z,w,.035,d,c,'ahsap');
    for(const s of [-1,1])for(const v of [-1,1])y.cubuk([x+s*(w/2-.05),.41,z+v*(d/2-.05)],[x+s*(w/2-.05),0,z+v*(d/2-.05)],.022,metal);
    y.duvar(x,z,w,d);
  }
  /** kavisli: gri kumaş, yuvarlak kollu (süreli yayınlar); değilse siyah küp koltuk (genel bölüm). */
  function koltuk(x:number,z:number,a:number,w:number,kavisli:boolean){
    const q=yer(x,z,a),c=kavisli?'#77858a':'#34343a',acik=kavisli?'#85949a':'#3e3e45',d=.78,t:Doku=kavisli?'hali':'duz';
    const n=w>1.1?2:1,g=(w-.3)/n;
    y.golge(x,z,w*1.4,1.5,.008);
    q.kutu(0,.22,0,w-.06,.28,d-.04,c,t);
    q.kutu(0,.55,-d/2+.1,w-.06,kavisli?.5:.42,.2,c,t);
    for(let i=0;i<n;i++){
      const u=(i-(n-1)/2)*g;
      q.yumusak([u,.37,.08],[g/2-.01,0,0],[0,0,.29],[0,.1,0],acik,false);
      q.yumusak([u,.62,-d/2+.2],[g/2-.01,0,0],[0,.19,-.03],[0,.02,.09],acik,false);
    }
    for(const s of [-1,1]){
      if(kavisli)q.yumusak([s*(w/2-.14),.34,0],[0,0,d/2],[0,.28,0],[s*.14,0,0],c);
      else q.kutu(s*(w/2-.08),.33,0,.16,.52,d,c);
      for(const v of [-1,1])q.kutu(s*(w/2-.12),.04,v*.28,.05,.08,.05,'#352a26');
    }
    q.engel(0,0,w,d);
  }
  /** Metal kitap rafı. sira: 'raf' dokusunda kullanılacak satırlar; cift: iki yüzlü. */
  function raf(x:number,z:number,a:number,boy:number,sira:number[],cift:boolean,yukseklik=2.2,govde=antrasit,tabla='#8f949b'){
    const q=yer(x,z,a),d=cift?.58:.32,n=Math.max(1,Math.round(boy/.95)),g=boy/n,kat=Math.floor((yukseklik-.16)/.295),ad=(yukseklik-.14)/kat;
    const yatay=Math.abs(Math.cos(a))>.5;
    y.golge(x,z,yatay?boy+.7:d+1,yatay?d+1:boy+.7,.008);
    q.kutu(0,yukseklik/2,cift?0:-d/2+.015,boy,yukseklik,.03,'#34353a');
    for(const s of [-1,1])q.kutu(s*(boy/2+.018),yukseklik/2,0,.036,yukseklik+.03,d+.03,govde);
    q.kutu(0,yukseklik,0,boy,.05,d+.02,govde);
    q.kutu(0,.04,0,boy,.08,d-.02,govde);
    for(const s of cift?[-1,1]:[1]){
      const on=s*d/2,dip=cift?s*.02:-d/2+.03;
      for(let i=1;i<n;i++)q.kutu((i-n/2)*g,yukseklik/2,on-s*.012,.03,yukseklik-.06,.024,govde);
      for(let j=0;j<kat;j++){
        const h=.1+j*ad;
        q.kutu(0,h-.012,(on+dip)/2,boy,.024,Math.abs(on-dip),tabla);
        for(let i=0;i<n;i++){
          const e=x*2.3+z*5.1+i*1.7+j*9.2+s;
          if(rast(e)<.03)continue;
          const r=sira[Math.floor(rast(e+1)*sira.length)],o=rast(e+2),v=on-s*.045;
          const U0=(i-n/2)*g+.015,U1=U0+g-.03,L=s>0?U0:U1,R=s>0?U1:U0;
          q.yuz('raf','#ffffff',[L,h,v],[R,h,v],[R,h+ad-.035,v],[L,h+ad-.035,v],[o,1-(r+1)/8+.004,o+g/2.4,1-r/8-.004]);
        }
      }
    }
    q.engel(0,0,boy+.06,d);
  }
  function rafEtiketi(x:number,z:number,a:number,satirlar:string[],fon:string,yazi:string,son:string){
    const q=yer(x,z,a);
    q.kutu(0,1.71,.005,.4,.5,.01,fon);
    satirlar.forEach((s,i)=>q.levha(0,1.85-i*.14,.013,.36,.115,s,fon,i===satirlar.length-1?son:yazi));
  }
  function dergiRafi(x:number,z:number,a:number,n:number){
    const q=yer(x,z,a),g=.98,w=n*g,c='#7d808a';
    q.kutu(0,1,-.14,w,2,.03,'#8f929c');q.kutu(0,2,0,w+.04,.04,.34,c);q.kutu(0,.05,0,w,.1,.32,c);
    for(let i=0;i<=n;i++)q.kutu(i*g-w/2,1,0,.035,2,.34,c);
    for(let j=0;j<4;j++){
      const h=.16+j*.46;
      q.yuz('duz','#b4b7c1',[-w/2,h,.15],[w/2,h,.15],[w/2,h+.4,-.1],[-w/2,h+.4,-.1]);
      q.kutu(0,h+.015,.16,w,.04,.02,'#4d6fa5');
      for(let i=0;i<n;i++){
        const o=rast(i*3.3+j*7.1),u=i*g-w/2+.04,k=rast(i+j*5)<.12?.5:1;
        q.yuz('raf','#ffffff',[u,h+.03,.146],[u+.9*k,h+.03,.146],[u+.9*k,h+.36,-.06],[u,h+.36,-.06],[o,.004,o+.42*k,1/8-.004]);
      }
    }
    q.engel(0,0,w,.34);
  }
  function saksi(x:number,z:number,h=1.5,hasir=false){
    y.golge(x,z,1.1,1.1,.008);
    y.donel(x,z,hasir?[[.12,0],[.21,.1],[.22,.2],[.17,.3],[.19,.33],[.15,.33],[0,.3]]:[[.13,0],[.2,.28],[.22,.28],[.22,.34],[.18,.34],[0,.31]],hasir?'#a88152':'#b5623c','duz',14);
    for(let i=0;i<3;i++)y.cubuk([x+.03*(i-1),.3,z],[x+.13*Math.cos(i*2.1),h*.72,z+.13*Math.sin(i*2.1)],.011,'#6b5238');
    for(let i=0;i<150;i++){
      const a=i*2.4,t=rast(i+x),b=h*(.42+.58*t),r=(.1+.36*Math.sin(Math.min(1,(1.08-t)*1.5)*PI/2))*Math.sqrt(rast(i*2.2+z));
      const X=x+r*Math.cos(a),Z=z+r*Math.sin(a),e=.075+.04*rast(i*3),f=a+rast(i)*2,k=.13+.07*rast(i*7);
      const ux=Math.cos(f)*e*.5,uz=Math.sin(f)*e*.5,vx=-Math.sin(f)*k,vz=Math.cos(f)*k,dus=-.05+.1*rast(i*5);
      y.yuzey('duz',['#4f7a35','#3c6330','#6d9344','#86a552'][i%4],.8+.3*t,[X,b,Z],[X+vx/2+ux,b+dus*.3,Z+vz/2+uz],[X+vx,b+dus,Z+vz],[X+vx/2-ux,b+dus*.3,Z+vz/2-uz]);
    }
    y.duvar(x,z,.42,.42);
  }
  function ekran(x:number,z:number,h:number,a:number){
    const q=yer(x,z,a);
    q.kutu(0,h+.02,0,.2,.02,.16,'#222327');q.kutu(0,h+.12,-.02,.04,.2,.03,'#222327');
    q.kutu(0,h+.34,0,.54,.33,.03,'#1d1e22');
    q.yuz('parlak',y.gece?'#4d7fa8':'#3c6d8f',[-.25,h+.19,.017],[.25,h+.19,.017],[.25,h+.49,.017],[-.25,h+.49,.017]);
  }
  /** Cam bölme, (x0,z0)-(x1,z1) eksene paralel. kapilar: baştan uzaklığıyla açık kapı boşlukları. */
  function cam(x0:number,z0:number,x1:number,z1:number,c:string,kapilar:number[],h:number,ustRenk:string){
    const yatay=z0===z1,L=yatay?x1-x0:z1-z0,q=yer(x0,z0,yatay?0:DOGU),g=.98;
    const bol=(a:number,b:number)=>{
      if(b-a<.06)return;
      const m=(a+b)/2,w=b-a,n=Math.max(1,Math.round(w/1.35));
      q.kutu(m,h/2,0,w,h,.016,'#c4d6d3','cam');
      q.kutu(m,.05,0,w,.1,.07,c);
      for(let i=0;i<=n;i++)q.kutu(a+w*i/n,h/2,0,.05,h,.07,c);
      q.engel(m,0,w,.1);
    };
    let son=0;
    for(const k of kapilar){
      bol(son,k-g/2);son=k+g/2;
      for(const s of [-1,1])q.kutu(k+s*g/2,h/2,0,.08,h,.09,c);
    }
    bol(son,L);
    q.kutu(L/2,h-.03,0,L,.08,.09,c);
    duvar(x0,z0,x1,z1,ustRenk,ustRenk,h+.01,H);
  }
  /** Açık duran cam kapı kanadı; menteşeden a yönünde uzanır. */
  function kanat(x:number,z:number,a:number,c:string,yazi=''){
    const q=yer(x,z,a),w=.94,h=2.25;
    q.kutu(w/2,h/2,0,w,h,.014,'#c4d6d3','cam');
    for(const u of [.035,w-.035])q.kutu(u,h/2,0,.07,h,.045,c);
    for(const b of [.06,h-.04])q.kutu(w/2,b,0,w,.1,.045,c);
    for(const s of [-1,1])q.cubuk([w-.12,.75,s*.06],[w-.12,1.35,s*.06],.016,'#8c9396');
    if(yazi){q.levha(w-.27,1.08,.025,.24,.07,yazi,lacivert);yer(x,z,a+PI).levha(.27-w,1.08,.025,.24,.07,yazi,lacivert)}
    q.engel(w/2,0,w,.06);
  }

  // ---- İki katın ortak çekirdeği ----
  const {bati,dogu,kuzey,guney,salonSon,grup,sunumSon}=KUT,{bati:hb,dogu:hd,son:hs}=dkHol;
  const duv=ust?gri:sari,bas=-1.65;
  for(const b of bolgeler)y.alan(b.x0,b.x1,b.z0,b.z1,0,b.isim==='Sunum odası'?'#d9d2c2':hali,'hali');

  function cekirdek(){
    // Asansör cephesi: damarlı mermer, derin söveler, çelik kapılar
    const k=dkHol.kapilar,yari=.6,ustH=2.2,f=hd-.17;
    for(const [a,b] of [[hs+.75,k[0]-yari],[k[0]+yari,k[1]-yari],[k[1]+yari,bas-.55]])y.kutu(hd,H/2,(a+b)/2,.34,H,b-a,'#ffffff','traverten');
    k.forEach((z,i)=>{
      y.kutu(hd,(ustH+H)/2,z,.34,H-ustH,yari*2,'#ffffff','traverten');
      y.kutu(hd+.04,ustH/2,z,.04,ustH,yari*2,'#8b8d90','celik');
      for(const s of [-1,1])y.kutu(hd,ustH/2,z+s*.285,.03,ustH-.1,.55,'#f1efea','celik');
      y.kutu(hd-.02,ustH/2,z,.012,ustH-.1,.012,'#2a2a2c');
      y.yatay(hd-.08,.006,z,.26,yari*2,'#d9d8d2','tas',1);
      const g=yer(f,z,DOGU);
      g.kutu(0,ustH+.17,.008,.34,.16,.02,'#1b1c20');g.levha(0,ustH+.17,.02,.26,.1,katNo(p.k),'#1b1c20','#8fd0ff');
      const b=yer(f,z+(i?-1:1)*(yari+.2),DOGU);
      b.kutu(0,1.12,.005,.1,.24,.02,'#63666b');for(const h of [1.07,1.17])b.kutu(0,h,.018,.05,.05,.01,'#e9e6da');
      lamba(hd-1.2,z,.12,1.6);
    });
    for(const [a,b] of [[hs,hs+.75],[bas-.55,bas]])y.kutu(hd+.02,H/2,(a+b)/2,.12,H,b-a,duv);
    afis(f,-4.5,DOGU,'SESSİZ','OLUNUZ');
    yer(f,hs+1.02,DOGU).levha(0,1.5,.012,.34,.12,'MERDİVENİ SEÇ','#1c67a8');
    // Asansör kuyusunun ve merdiven kovasının dışı
    duvar(hd,bas,-2.12,bas,duv);duvar(hd,hs,2.3,hs,duv);duvar(2.3,hs,2.3,bas,krem);
    y.duvar((hd-2.02)/2,(hs+bas)/2,-2.02-hd,bas-hs);
    y.duvar(2.14,(hs+bas)/2,.3,bas-hs);
    cerceve(-3.9,bas+.08,KUZEY,1.15,1.35,'kent','#9a8350');
    cerceve(-3.4,hs-.08,GUNEY,1.1,.85,'orman','#9a8350');cerceve(-.4,hs-.08,GUNEY,1.1,.85,'deniz','#9a8350');
    yer(0,-1.545,KUZEY).levha(0,2.62,0,2.1,.19,ust?'←  4 · SÜRELİ YAYINLAR':'5 · DANIŞMA, KOLEKSİYON  →','#3a3d46');
    cephe(kuzey,hb,2.3,4,KUZEY,duv,{stor:.6,w:1.6,nis:.3});
    // Asansör holü
    const hol=bul('Asansör holü'),t:Dikdortgen=[hb+.7,hd-.6,-8.6,.6];
    tavan(hol,[t],ust?'#6c6977':'#8a8088');tekne(t,ust?'#3a3944':'#45434c');
    for(const z of [-7.2,-4.5,-1.8])can(-7.55,z,TEKNE,.28);
    for(const isim of ['Kuzey geçidi','Merdiven holü'])tavan(bul(isim),[],ust?'#8e8a95':'#98909a');
    for(const x of [-3.6,.6]){can(x,-11.3,H,.3);can(x,-.1,H,.26)}
  }

  /** Çalışma salonu, asansörlerin karşısında: üç sütun uzun masa, batıda pencereler, kuzey ve güneyde çerçeveler. */
  function salon(){
    const b=bul('Çalışma salonu '+(ust?1:2)),c=ust?gri:sari;
    cephe(bati,kuzey,salonSon,7,BATI,ust?krem:sari,{stor:ust?.6:.86,kapak:ust,resim:ust,w:1.95});
    duvar(bati,kuzey,hb,kuzey,c);duvar(bati,salonSon,hb,salonSon,c);
    for(const [z,a] of [[kuzey+.08,KUZEY],[salonSon-.08,GUNEY]])for(let i=0;i<(ust?7:4);i++){
      if(ust)cerceve(-26.6+i*2.5,z,a,.74,1.08,'ekslibris');
      else cerceve(-25.6+i*4.4,z,a,1.15,.82,(['deniz','kent','orman','tablo'] as Doku[])[(i+(a?2:0))%4],'#a08a58',1.6);
    }
    const bitis=ust?-1.4:guney;
    duvar(hb,kuzey,hb,-9.6,duv);kolon(hb,-9.6,.5,.5,c);kolon(hb,bitis,.5,.5,c);
    afis(hb,-9.34,KUZEY,'SESSİZ','OLUNUZ');afis(hb-.26,bitis,DOGU,'LÜTFEN','SESSİZ');
    if(ust){
      // Akıl oyunları salonuna bakan yatay pencere
      duvar(hb,bitis,hb,2.35,krem,c);duvar(hb,7.45,hb,salonSon,krem,c);
      duvar(hb,2.35,hb,7.45,krem,c,0,1.2);duvar(hb,2.35,hb,7.45,krem,c,2.2);
      y.kutu(hb,1.7,4.9,.016,1,5.1,'#a9c4cb','cam');
      for(const h of [1.22,1.8,2.18])y.kutu(hb,h,4.9,.1,.05,5.1,'#262b33');
      for(let i=0;i<=6;i++)y.kutu(hb,1.7,2.37+i*.843,.1,1,.05,'#262b33');
      for(const z of [-.45,.6])cerceve(hb-.08,z,DOGU,.7,1.05,'ekslibris');
    }else duvar(hb,bitis,hb,salonSon,sari);
    const t:Dikdortgen[]=[[bati+1.2,hb-1.2,kuzey+1.1,-3.4],[bati+1.2,hb-1.2,-1.9,salonSon-1.1]];
    tavan(b,t,ust?'#8e8a95':'#a3978c');t.forEach(v=>tekne(v,ust?'#45424c':'#55585c'));
    for(let i=0;i<3;i++)for(let j=0;j<6;j++){
      const x=-25.2+i*5.15,z=-11.1+j*3.4;
      uzunMasa(x,z,true);cizgi(x,z,3.5,true,TEKNE,.2);
    }
    for(const [x,z] of [[-28.4,kuzey+.5],[-28.4,salonSon-.5],[-10,bitis+.7]])saksi(x,z,1.9);
  }

  // ---- 5. kat ----
  function akilOyunlari(){
    const c='#262b33';
    cam(hb,guney,hd,guney,c,[.95,2.85],2.25,'#4a4d5c');kanat(-8.9,guney+.06,DOGU,c);kanat(-7,guney+.06,DOGU,c);
    duvar(hd,guney,5.4,guney,krem,gri);
    for(const x of [-4.4,-2.6,2.9,4.1])cerceve(x,guney-.08,GUNEY,.72,1.06,'ekslibris');
    yer(.2,guney-.08,GUNEY).levha(0,1.6,.01,1.9,.3,'AKIL OYUNLARI SALONU',lacivert);
    duvar(5.1,guney,5.1,salonSon,krem);duvar(hb,salonSon,5.1,salonSon,krem);
    yuvarlak(5.02,4.8,DOGU,.9);
    const t:Dikdortgen=[-8.4,4.1,2.8,7];tavan(bul('Akıl oyunları salonu'),[t],'#a09ba2');tekne(t,'#4a4852');
    ([[-6.4,5.6],[-3.4,4.2],[-.4,5.6],[2.6,4.2]] as const).forEach(([x,z],n)=>{
      yuvarlakMasa(x,z,4,mese,.58,PI/4);can(x,z,TEKNE,.34);
      if(n%2===0){
        // Satranç tahtası ve taşlar
        y.kutu(x,.765,z,.46,.02,.46,'#5a3522');
        for(let i=0;i<64;i++){const r=Math.floor(i/8);y.yatay(x+(i%8-3.5)*.052,.777,z+(r-3.5)*.052,.052,.052,(i+r)%2?'#4a2d1e':'#ecd9b0')}
        for(let i=0;i<32;i++){
          const s=i<16?1:-1,on=i%16<8;
          y.donel(x+(i%8-3.5)*.052,z+s*(on?.13:.182),on?[[.015,.778],[.007,.8],[0,.818]]:[[.017,.778],[.008,.81],[.013,.83],[0,.85]],s>0?'#f1e6cd':'#2a1d18','duz',6);
        }
      }else for(let i=0;i<14;i++)for(let j=-1;j<2;j++) // üst üste dizilen tahta bloklar
        y.kutu(x+(i%2?j*.03:0),.765+i*.017,z+(i%2?0:j*.03),i%2?.028:.09,.015,i%2?.09:.028,rast(i*3+j)<.5?'#e0bd86':'#d2aa6e');
    });
    for(const x of [-7.6,-5.4,.6,2.8]){
      raf(x,salonSon-.26,GUNEY,1.9,[0,2],false,1.2,'#8c6a44','#c79f68');
      for(let i=0;i<4;i++)y.kutu(x-.6+i*.4,1.28+.025*(i%3),salonSon-.26,.32,.1+.05*(i%3),.24,['#b5382f','#23567c','#d9a63a','#2e7a5d'][i]);
    }
    cerceve(-1.9,salonSon-.08,GUNEY,1.5,1,'tablo','#8a7340');
  }
  function danisma(){
    duvar(2.3,kuzey,11,kuzey,krem);
    yuvarlak(4.9,kuzey+.08,KUZEY);yuvarlak(8.7,kuzey+.08,KUZEY);
    cam(2.3,kuzey,2.3,hs,'#6d7175',[1.75],2.4,krem);kanat(2.36,kuzey+1.27,0,'#6d7175');
    yer(2.2,(kuzey+hs)/2,DOGU).levha(0,2.57,0,1.5,.22,'KÜTÜPHANE','#2d3348');
    saksi(1.6,kuzey+.75,1.7);
    // Banko: ön yüzü güneye bakar, doğu ucunda cam vitrin
    const q=yer(7.1,-10.35,KUZEY);
    q.kutu(0,.5,0,5,1,.5,'#cdcbd0');q.kutu(0,1.03,.03,5.1,.05,.66,mese,'ahsap');q.kutu(0,.04,.265,5,.08,.02,supurgelik);
    for(let i=0;i<5;i++){q.kutu(i-2,.53,.262,.94,.84,.02,'#e1dfe2');q.kutu(i-2,.95,.27,.94,.05,.02,'#8ba0a6')}
    q.levha(0,.62,.275,1.3,.2,'DANIŞMA',bordo);q.levha(2,.62,.275,.8,.15,'ÖDÜNÇ · İADE','#2d3348');
    y.kutu(9.35,.5,-11.2,.5,1,1.2,'#8d8f97');y.kutu(9.35,1.15,-11.2,.5,.28,1.2,'#b5cbd0','cam');y.kutu(9.35,1.3,-11.2,.54,.03,1.24,supurgelik);
    y.duvar(7.1,-10.35,5.1,.62);y.duvar(9.35,-11.2,.52,1.25);
    for(const x of [5.6,7.6]){ekran(x,-10.42,1.05,GUNEY);sandalye(x,-11.25,KUZEY,bordo)}
    for(let i=0;i<5;i++)y.kutu(8.7,1.075+i*.035,-10.35,.26,.033,.2,['#26466e','#b4382c','#e9dfc5','#1f6d73','#d9a63a'][i],'duz',i*.13);
    // Arkada alçak dolaplar ve yazı, doğuda kitap arabası
    for(let i=0;i<3;i++){const x=6.2+i*.62;y.kutu(x,.42,kuzey+.3,.6,.84,.45,'#d1a869','ahsap');y.kutu(x,.86,kuzey+.3,.62,.03,.48,'#b98d51','ahsap');y.kutu(x+.22,.5,kuzey+.535,.02,.14,.02,metal)}
    y.duvar(6.82,kuzey+.3,1.9,.5);
    yer(6.8,kuzey+.08,KUZEY).levha(0,2.42,.01,1.7,.24,'KÜTÜPHANE',krem,bordo);
    raf(10.25,kuzey+.28,KUZEY,1.1,[0,1,2],false,1.35,'#a67c48','#c79f68');
    raf(10.35,-11.7,KUZEY,.9,[0,1],true,1.05,'#c79f68','#c79f68');
    // Güneyinde yeni gelenler ve okuma masaları
    cephe(guney,5.4,11,3,GUNEY,krem,{stor:.5,w:1.45,nis:.3});
    yuvarlakMasa(4.7,-4.1);yuvarlakMasa(8,-3.4);yuvarlakMasa(6.2,-6.8,3);
    raf(2.56,-6.6,BATI,2.8,[0,1,2,3],false,1.9);
    yer(2.45,-6.6,BATI).levha(0,2.2,0,1.5,.22,'YENİ GELENLER',petrol);
    cerceve(10.92,-4.6,DOGU,.72,1.06,'ekslibris');cerceve(10.92,-3.5,DOGU,.72,1.06,'ekslibris');
    const t:Dikdortgen[]=[[3.4,9.9,-12.2,-8],[3.4,9.9,-6.9,.2]];tavan(bul('Danışma'),t);t.forEach(v=>tekne(v));
    for(const x of [4.6,6.7,8.8])can(x,-9.7);
    for(const x of [4.6,8.6])for(const z of [-4.9,-1.4])can(x,z);
  }
  function genelBolum(){
    // Bordo duvarda film rafları, güney pencerelerinde siyah koltuklar, ortada yuvarlak masalar
    duvar(11,-6.5,11,guney,bordo,krem);kolon(11,-6.5,.5,.5,'#a3202c');duvar(11,kuzey,11,-12.5,krem);
    for(let i=0;i<4;i++)raf(11.25,-5.2+i*1.72,BATI,1.64,[6],false,2.25,'#4a5560','#6d7a86');
    y.donel(11.75,-6.5,[[.2,0],[.2,.7],[.17,.74],[0,.74]],'#b3202c','duz',14);y.duvar(11.75,-6.5,.4,.4);
    cephe(guney,11.07,20.2,4,GUNEY,krem,{stor:.55,w:1.6});
    cephe(kuzey,11,18.6,3,KUZEY,krem,{stor:.95,sove:'#c4473f',w:1.75});
    for(const x of [14.6,18.2]){
      koltuk(x,.62,GUNEY,1.6,false);koltuk(x-1.22,-.75,BATI,.86,false);koltuk(x+1.22,-.75,DOGU,.86,false);sehpa(x,-.55,.8,.8,'#3a3a40');
    }
    saksi(16.4,.75,1.6);
    yuvarlakMasa(14.1,-3.7);yuvarlakMasa(17.9,-3.5);yuvarlakMasa(14.5,-7.3);yuvarlakMasa(17.8,-7);yuvarlakMasa(16.6,-10.3);
    // Kitap tarayıcı, çekmeceli plan dolabı
    y.kutu(13.5,.04,-12.4,.7,.08,.6,'#1c1d20');y.kutu(13.65,.75,-12.45,.22,1.4,.24,'#e4e4e2');y.kutu(13.4,1.35,-12.45,.36,.5,.1,'#1c1d20');
    y.kutu(13.3,.86,-12.25,.5,.05,.3,'#34363b','duz',.3);y.kutu(13.5,.86,-12.25,.5,.05,.3,'#4a4d52','duz',-.3);y.duvar(13.5,-12.4,.75,.65);
    for(let i=0;i<3;i++)for(let j=0;j<6;j++){const x=15.3+i*.72;y.kutu(x,.1+j*.145,-12.4,.7,.137,.6,'#b3ada2');y.kutu(x,.11+j*.145,-12.09,.16,.035,.02,'#4d4d50')}
    y.kutu(16.02,.93,-12.4,2.24,.04,.66,'#c5bfb3');y.duvar(16.02,-12.4,2.2,.64);ekran(15.4,-12.4,.95,KUZEY);
    for(let i=0;i<6;i++)y.kutu(16.4+i*.085,1.1,-12.45,.075,.3,.24,i<4?'#a9252f':'#26272b');
    const t:Dikdortgen[]=[[12.2,19.6,-8.3,-.2],[12.2,36,-12.3,-9.5],[20.7,36.2,-8.5,-3.1]];
    tavan(bul('Genel bölüm'),t);tavan(bul('Koleksiyon'),t);tekne(t[0],'#3d3a46');tekne(t[1],'#3b4049');tekne(t[2],'#57433a');
    for(const x of [13.8,17.8])for(const z of [-6.8,-2.4])can(x,z);
    for(let x=13.6;x<36;x+=3.8)can(x,-10.9);
  }
  function koleksiyon(){
    cephe(guney,20.2,36.8,6,GUNEY,krem,{stor:.55,kapak:true,resim:true,w:1.9});duvar(18.6,kuzey,36.8,kuzey,krem);
    for(let i=0;i<4;i++)raf(20.1+i*2,kuzey+.26,KUZEY,1.92,[0,1,2,3],false,2.1);
    for(const x of [28.2,29.3])cerceve(x,kuzey+.08,KUZEY,.72,1.06,'ekslibris');
    for(let i=0;i<2;i++)raf(31.9+i*2.2,kuzey+.26,KUZEY,2.1,[0,1,2,3],false,2.1);
    for(const x of [21.6,25.4,29.2,33])yuvarlakMasa(x,-10.45,4,mese,.56);
    kolon(20.4,-9.1,.42,.42,petrol);kolon(28.2,-9.1,.42,.42,petrol);
    yer(20.18,-9.1,DOGU).levha(0,1.6,.01,.38,.12,'SESSİZ ALAN','#f0c53d','#26272b');
    // Yedi çift yüzlü raf ve pencere önünde okuma masaları
    ['A – BF','BH – DR','DS – HB','HC – JX','K – ML','N – PN','PR – Z'].forEach((aralik,i)=>{
      const x=21.6+i*2.22;
      raf(x,-5.75,BATI,5.7,[0,1,2,3],true,2.25);
      for(const [z,a] of [[-2.83,KUZEY],[-8.67,GUNEY]])rafEtiketi(x,z,a,['GENEL','KOLEKSİYON',aralik],'#f2f4ee','#3f7d3a','#26282b');
      if(i%3===1)afis(x,-2.83,KUZEY,'SESSİZ','OLUNUZ',1.1);
      if(i<6)cizgi(x+1.11,-5.75,5.2,false,TEKNE,.24,[1.08,.95,.76]);
    });
    for(let i=0;i<5;i++){const x=22+i*3.15;uzunMasa(x,-.28,false,1.9,mese,2);cizgi(x,-.3,1.8,false,H,.22)}
    // Ofis: camın arkasından görünür, girilmez
    cam(36.8,kuzey,36.8,guney,'#2d4468',[],2.4,krem);karoTavan(bul('Kütüphane ofisi'),'#e2e0db');
    duvar(dogu,kuzey,dogu,guney,krem);duvar(36.8,kuzey,dogu,kuzey,krem);duvar(36.8,guney,dogu,guney,krem);
    for(const z of [-10.6,-6,-1.4]){y.kutu(39.4,.73,z,.8,.04,1.7,mese,'ahsap');y.kutu(39.4,.36,z,.6,.7,1.5,'#b9b9bd');ekran(39.3,z,.75,BATI);sandalye(40.2,z,DOGU,'#3b3e46');panel(39,z,.6,.4)}
    raf(41.2,-8.3,DOGU,2.6,[0,4],false,2);raf(41.2,-3.7,DOGU,2.6,[1,5],false,2);
    yer(36.74,-5.8,DOGU).levha(0,1.65,.02,1.4,.2,'KÜTÜPHANE OFİSİ',lacivert);
  }

  // ---- 4. kat ----
  function multimedya(){
    const c='#3b3d47';
    cam(hb+.25,guney,-4.1,guney,c,[.85],2.3,sari);kanat(hb+.66,guney+.06,DOGU,c,'İTİNİZ');
    duvar(-4.1,guney,-3.4,guney,sari);duvar(hb,salonSon,-3.4,salonSon,sari);
    yer(-5.2,guney-.06,GUNEY).levha(0,1.75,0,.7,.17,'MULTİMEDYA',lacivert);
    yuvarlak(-6.3,salonSon-.08,GUNEY,.85);karoTavan(bul('Multimedya odası'),'#efebdf');
    for(const x of [-8,-6.4,-4.8])for(const z of [2.9,4.9,6.9])panel(x,z,.55,.2);
    yuvarlakMasa(-6.2,3.9,4,akca);yuvarlakMasa(-6.1,6.3,4,akca,.5);
    raf(hb+.28,5.2,BATI,3.2,[6],false,2.1);raf(-3.66,4.8,DOGU,4.4,[6,0],false,2.1,c);
    koltuk(-8.45,salonSon-.5,GUNEY,1.3,true);
  }
  function sunum(){
    const a0=-3.4,a1=5.1,ic='#ddd6c5',ahsap='#5d2823';
    duvar(a0,guney,3.5,guney,ic,sari);duvar(4.5,guney,a1,guney,ic,sari);duvar(3.5,guney,4.5,guney,ic,sari,2.15);
    for(const x of [3.5,4.5])y.kutu(x,1.08,guney,.07,2.16,.2,'#84868a');
    y.kutu(4,2.15,guney,1.07,.07,.2,'#84868a');
    y.kutu(4.54,1.06,guney+.55,.05,2.1,.96,'#9a9c9f');y.duvar(4.54,guney+.55,.06,.96);
    yer(2.5,guney-.08,GUNEY).levha(0,1.6,.01,1.1,.2,'SUNUM ODASI',lacivert);
    duvar(a0,guney,a0,salonSon,ic,sari);duvar(a0,salonSon,a0,sunumSon,ic);duvar(a1,guney,a1,sunumSon,ic);duvar(a0,sunumSon,a1,sunumSon,ic,'#e3dccb');
    karoTavan(bul('Sunum odası'),'#f1f0ec');
    for(const x of [-1.8,.85,3.5])for(const z of [3.2,6,8.8,11.6])panel(x,z,.6,.2);
    for(const x of [-.5,2.2])for(const z of [4.6,7.4,10.2])menfez(x,z);
    // Delikli akustik paneller
    for(const [x,a] of [[a0+.085,BATI],[a1-.085,DOGU]])for(let i=0;i<8;i++)for(let j=0;j<3;j++){
      const h=.16+j*.87;
      yer(x,3.3+i*1.2,a).yuz('delik','#f3edde',[-.54,h,0],[.54,h,0],[.54,h+.79,0],[-.54,h+.79,0],[0,0,.95,.72]);
    }
    // Sahne, perde, kürsü, konuşmacı masası
    y.kutu((a0+a1)/2,.07,11.55,a1-a0-.16,.14,2.8,'#d6cebd','hali');y.kutu((a0+a1)/2,.07,10.14,a1-a0-.16,.15,.04,'#8d9095');
    y.kutu(1,1.62,sunumSon-.12,3.3,1.95,.04,'#1a1a1c');y.kutu(1,2.62,sunumSon-.14,3.5,.1,.1,'#ecebe7');
    const q=yer(1,sunumSon-.15,GUNEY),mavi='#cfe2f5';
    q.yuz('parlak','#eceef0',[-1.58,.72,0],[1.58,.72,0],[1.58,2.52,0],[-1.58,2.52,0]);
    q.yuz('parlak',mavi,[-1.25,.95,.005],[1.25,.95,.005],[1.25,2.3,.005],[-1.25,2.3,.005]);
    q.levha(0,1.72,.01,1.3,.3,'Hoş geldiniz!',mavi,'#6f7b88');lamba(1,11.2,.2,2,[.92,.98,1.08]);
    const k=yer(-2,11,GUNEY);
    k.kutu(0,.17,0,.74,.06,.6,'#4a1f1c','ahsap');k.kutu(0,.72,.1,.62,1.05,.1,ahsap,'ahsap');k.kutu(0,1.2,-.05,.62,.04,.4,'#4a1f1c','ahsap');
    for(const e of [-1,1])k.kutu(e*.3,.75,-.06,.05,1.12,.4,ahsap,'ahsap');
    k.engel(0,0,.74,.6);
    y.kutu(3.7,.86,11.5,.8,.045,1.6,ahsap,'ahsap');for(const z of [10.9,12.1])y.kutu(3.7,.49,z,.5,.7,.06,metal);y.duvar(3.7,11.5,.85,1.65);
    y.kutu(3.65,.9,11.3,.26,.02,.36,'#26272b');y.kutu(3.53,1.02,11.3,.02,.24,.36,'#26272b','duz',-.2);sandalye(4.45,11.5,DOGU,'#9c1a34','#9c1a34');
    for(const x of [a0+.4,a1-.4])y.kutu(x,.75,12.7,.1,1.25,.12,'#1c1c1f');
    y.kutu(1,2.5,6.6,.36,.14,.3,'#e6e7e8');y.cubuk([1,2.57,6.6],[1,H,6.6],.015,metal);yer(1,6.76,KUZEY).yuz('parlak','#9fd0ff',[-.04,2.46,0],[.04,2.46,0],[.04,2.54,0],[-.04,2.54,0]);
    // Kırmızı koltuklar: ortada geçit, kapının önü boş
    for(let i=0;i<5;i++)for(let j=0;j<8;j++){
      const x=-2.35+j*.68+(j>3?.75:0),z=3.7+i*1.2,s=yer(x,z,KUZEY);
      if(x>2.4&&i===0)continue;
      s.yumusak([0,.62,-.2],[.24,0,0],[0,.24,-.06],[0,.01,.06],'#a81836');s.yumusak([0,.62,-.215],[.245,0,0],[0,.22,-.055],[0,-.01,-.03],'#1f1f22');
      s.yumusak([0,.42,.03],[.23,0,0],[0,.03,.21],[0,.06,0],'#a81836',false);
      s.kutu(0,.21,-.08,.07,.42,.07,'#29292c');s.kutu(0,.015,-.08,.4,.03,.12,'#29292c');
      s.kutu(-.29,.62,0,.05,.04,.42,'#222225');s.kutu(-.31,.48,.1,.03,.2,.28,'#222225');
      y.duvar(x,z-.05,.66,.5);
    }
    cerceve(-1.6,guney+.08,KUZEY,.9,.7,'deniz','#8d8f97');
    cerceve(-1.6,guney-.08,GUNEY,1.1,.8,'orman','#a08a58');cerceve(.5,guney-.08,GUNEY,1.1,.8,'deniz','#a08a58');
  }
  function sureliYayinlar(){
    duvar(5.1,guney,5.4,guney,sari);
    dergiRafi(2.56,-5.55,BATI,7);
    yer(2.39,-5.55,BATI).levha(0,2.3,0,2.2,.26,'SÜRELİ YAYINLAR',lacivert);
    for(const z of [-7.6,-3]){
      sehpa(6.1,z,1.5,.8);koltuk(6.1,z-1.35,KUZEY,1.6,true);koltuk(6.1,z+1.35,GUNEY,1.6,true);
      koltuk(4.6,z,BATI,.86,true);koltuk(7.65,z,DOGU,.86,true);
      for(let i=0;i<4;i++)y.kutu(5.7+i*.24,.443,z+.1*Math.sin(i*4),.2,.008,.28,['#b52b30','#25476b','#e2b32e','#2e7d6b'][i],'duz',i);
    }
    cephe(kuzey,2.3,11.4,4,KUZEY,sari,{stor:.95,w:1.7,nis:.28});cephe(guney,5.4,11.4,3,GUNEY,sari,{stor:.95,w:1.5,nis:.28});
    saksi(3,kuzey+.8,1.7,true);saksi(10.9,.8,1.7,true);
    uzunMasa(7.2,-11.6,true,1.8,akca,2);uzunMasa(10.2,-11.6,true,1.8,akca,2);
    const q=yer(9.6,.6,GUNEY);
    q.kutu(0,1,0,.8,2,.02,'#2c3036');q.levha(0,1.6,.012,.74,.18,'DİJİTAL GAZETE','#2c3036');q.levha(0,1.3,.012,.74,.18,'ve DERGİ','#4c9a3c');q.kutu(0,.7,.01,.6,.6,.01,'#4c9a3c');q.engel(0,0,.82,.14);
    const t:Dikdortgen=[3.5,10.6,-9.2,-1];tavan(bul('Süreli yayınlar'),[t],'#a7a2ad');tekne(t,'#3f4048');
    for(const x of [4.8,8.6]){for(const z of [-7.6,-3])can(x,z);can(x,-11.3,H,.28)}
    can(8,.4,H,.2);
  }
  function ciltler(){
    // Bordo ciltler, kehribar ışık
    for(let i=0;i<5;i++){
      const x=12.6+i*2.22;
      raf(x,-5.75,BATI,6.6,[4,5],true,2.2,antrasit,'#b9c3cb');
      for(const [z,a] of [[-2.38,KUZEY],[-9.12,GUNEY]])rafEtiketi(x,z,a,['CİLTLİ','DERGİLER',['A – C','D – H','I – L','M – R','S – Z'][i]],lacivert,'#ffffff','#f0c53d');
      if(i<4)cizgi(x+1.11,-5.75,5.6,false,TEKNE,.26,[1.18,.92,.55]);
    }
    cephe(kuzey,11.4,grup,5,KUZEY,sari,{stor:.95,w:1.9,nis:.28});cephe(guney,11.4,grup,5,GUNEY,sari,{stor:.8,w:1.9,nis:.28});
    for(const x of [14,18,22])for(const z of [-11.3,-.5]){uzunMasa(x,z,true,2.2,akca,2);cizgi(x,z,2,true,H,.26)}
    const t:Dikdortgen=[11.8,23,-9.3,-2.3];tavan(bul('Ciltli yayınlar'),[t],'#b09f94');tekne(t,'#7d6238');
  }
  function grupOdalari(){
    const w=(dogu-grup)/3,c='#6f766f',tepe='#6b6870';
    for(const z of [-7,-4.6]){
      const kz=z===-7,z0=kz?kuzey:-4.6,z1=kz?-7:guney,zo=(z0+z1)/2;
      cam(grup,z,dogu,z,c,[0,1,2].map(i=>i*w+.85),2.5,tepe);
      duvar(grup,z0,grup,z1,sari);
      for(let i=0;i<3;i++){
        const x0=grup+i*w,x=x0+w/2;
        kanat(x0+.39,z+(kz?-.06:.06),kz?BATI:DOGU,c,'İTİNİZ');
        yer(x0+2.1,z+(kz?.05:-.05),kz?KUZEY:GUNEY).levha(0,1.62,.01,.62,.16,'GRUP ODASI '+(i+1+(kz?0:3)),lacivert);
        if(i)cam(x0,z0,x0,z1,c,[],2.5,tepe);
        yuvarlakMasa(x+.4,zo+(kz?-.3:.3),5,i%2?mese:akca,.66,.2*i);
        for(const a of [-1.4,1.4])for(const b of [-1.5,1.5])spot(x+a,zo+b);
        y.kutu(x0+w-.5,.18,kz?kuzey+.6:guney-.6,.26,.36,.26,'#2a2b2e');
      }
      cephe(kz?kuzey:guney,grup,dogu,6,kz?KUZEY:GUNEY,sari,{stor:.95,w:1.5,nis:.2});
    }
    duvar(dogu,kuzey,dogu,guney,sari);cerceve(dogu-.08,-5.8,DOGU,.95,1.25,'ekslibris','#a08a58');
    cerceve(grup-.08,-10,DOGU,1.2,.9,'tablo','#a08a58');cerceve(grup-.08,-2.2,DOGU,1.2,.9,'kent','#a08a58');
    yer(grup-.05,-5.8,DOGU).levha(0,2.62,.02,2.2,.2,'GRUP ÇALIŞMA ODALARI',lacivert);
    for(const b of bolgeler)if(b.grup===6)karoTavan(b,'#d9cbc4');
    for(let x=grup+1.4;x<dogu;x+=2.3)spot(x,-5.8,.24);
  }

  cekirdek();salon();
  if(ust){akilOyunlari();danisma();genelBolum();koleksiyon()}
  else{multimedya();sunum();sureliYayinlar();ciltler();grupOdalari()}

  // Işık: bölgenin ortam ışığı + aynı gruptaki lambalar ve pencereler. Köşe renklerine işlenir, çalışırken maliyeti yoktur.
  const gruplar=new Map<number,Lamba[]>();
  for(const l of lambalar){const g=gruplar.get(l.grup);if(g)g.push(l);else gruplar.set(l.grup,[l])}
  const ortam=y.gece?.3:.36;
  let son:Bolge|undefined;
  return (x:number,h:number,z:number,ton:number[])=>{
    if(!son||x<son.x0||x>son.x1||z<son.z0||z>son.z1)son=bolge(x,z);
    if(!son){ton.fill(.86);return}
    let r=ortam,g=ortam,b=ortam*1.03;
    for(const l of gruplar.get(son.grup)??[]){
      const d=((x-l.x)**2+(z-l.z)**2)/(l.yay*l.yay*.72);
      if(d>12)continue;
      const e=1.5*l.guc/(1+d)**1.5*(1-d/12);
      r+=e*l.ton[0];g+=e*l.ton[1];b+=e*l.ton[2];
    }
    // Zemine yakın ve alçak tavan kenarında hafif kararma; fazla parlayan yerde sınır.
    const k=h<.5?.86+.28*Math.max(0,h):h>2.3&&h<2.8?1-.16*(h-2.3):1,s=k*Math.min(1,1.16/Math.max(r,g,b));
    ton[0]=r*s;ton[1]=g*s;ton[2]=b*s;
  };
}
