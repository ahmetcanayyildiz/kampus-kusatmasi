import * as T from 'three';
import type { Engel } from './yerlesim';

// Duvar, döşeme ve mobilya için ortak, tekrarlanabilir dokular. Fotoğraf ya da çevrim içi doku yok.
export type Doku='mermer'|'celik'|'tas'|'cizgi'|'ahsap'|'kafes'|'tugla'|'karo'|'hali'|'golge'|'aydinlik'|'cam'|'delik'|'manzara'|'gece'|'tablo'|'orman'|'deniz'|'kent'|'kagit'|'duz'|'etiket'|'parlak'|'raf'|'ekslibris'|'traverten';
const depolanan=new Map<Doku,T.MeshBasicMaterial>();
function tuval(w=512,h=w){
  const c=document.createElement('canvas'); c.width=w;c.height=h;
  return c.getContext('2d')!;
}
function doku(g:CanvasRenderingContext2D){
  const t=new T.CanvasTexture(g.canvas);
  t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
  return t;
}
function desen(t:Doku){
  let seed=132;
  const r=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const manzara=t==='manzara'||t==='gece';
  const g=t==='raf'?tuval(2048):tuval(manzara?1536:512,512);
  const dol=(x:number,y:number,w:number,h:number,c:string)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
  const gri=(v:number)=>'rgb('+[v,v,v].join(',')+')';
  if(t==='cam'||t==='duz'||t==='parlak')return null;
  if(t==='golge'||t==='aydinlik'){
    const d=g.createRadialGradient(256,256,0,256,256,256);
    const renk=t==='golge'?'37,27,26':'255,251,221';
    for(const [a,b] of [[0,.52],[.43,.35],[.7,.15],[1,0]])d.addColorStop(a,'rgba('+renk+','+b+')');
    g.fillStyle=d;g.fillRect(0,0,512,512);
  }else if(t==='raf'){
    // Sekiz raf sırası: 0-3 karışık kitap, 4-5 ciltli süreli yayın, 6 film kutuları, 7 dergi kapakları.
    const sec=(a:string[])=>a[Math.floor(r()*a.length)];
    for(let j=0;j<8;j++){
      const alt=j*256+254;
      dol(0,j*256,2048,256,j===7?'#a3a5ae':'#2b2a2c');
      let x=0,takim='',kalan=0,sira=j;
      while(x<2048){
        if(j===7){
          const c=sec(['#d8d2c4','#25476b','#b52b30','#e2b32e','#2e7d6b','#e9e7e1','#1f2226','#d9738d','#6fa4c9']);
          const w=146+r()*14,h=204+r()*26;
          dol(x+6,alt-h,w,h,c);dol(x+6,alt-h,w,7+r()*38,sec(['#f5f1e6','#222428','#c4282d','#f0c53d']));
          g.fillStyle=sec(['#f0c9a4','#8fb5c9','#3a4d3c','#c95f3b','#efe9dc']);
          g.beginPath();g.ellipse(x+6+w*(.35+r()*.3),alt-h*(.3+r()*.2),w*(.18+r()*.18),h*(.14+r()*.16),r(),0,7);g.fill();
          for(let i=0;i<4;i++)dol(x+16,alt-20-i*11,w*(.25+r()*.55),4,i%2?'#ffffffbb':'#1c1e22aa');
          x+=w+14;continue;
        }
        if(r()<(j===6?.004:.022)){
          // Boşluk ve metal kitap desteği
          const w=26+r()*90;dol(x+w-7,alt-150,6,150,'#8d9096');x+=w;continue;
        }
        if(j>3&&j<6&&kalan--<=0){takim=['#5d1526','#6b1a2b','#1e2a4c','#54131f','#d8caa0','#641a35','#5d1526','#1d4a3c','#6b1a2b','#d8caa0'][sira++%10];kalan=takim==='#d8caa0'?2:takim[1]==='1'?5:9+r()*8;}
        const film=j===6,cilt=takim!=='';
        const kutu=takim==='#d8caa0';
        const w=film?9+r()*5:kutu?46:cilt?20+r()*5:11+r()*25;
        const h=film?178+r()*8:cilt?206+r()*10:150+r()*88;
        const c=cilt?takim:sec(film?['#e4e6e2','#b9c8d4','#dfe3e4','#31435d','#8d2f36','#e0c24a','#20242b','#93a7b8']:
          ['#efe9dc','#ddd2b8','#f4f1ea','#e9dfc5','#26466e','#1f6d73','#8c2430','#b4382c','#2d5b43','#d9a63a','#28282c','#5b3550','#c8703a','#7d97a8','#d8d4ca','#403a3a']);
        dol(x,alt-h,w,h,c);
        dol(x,alt-h,1.6,h,'#ffffff30');dol(x+w-2.4,alt-h,2.4,h,'#00000066');
        if(kutu){g.fillStyle='#7d6f4d';g.beginPath();g.arc(x+23,alt-120,9,0,7);g.fill();}
        else if(cilt){for(const v of [26,34,118])dol(x+3,alt-h+v,w-6,2.5,'#c9a45c');dol(x+w*.4,alt-h+50,w*.22,48,'#c9a45c');}
        else if(!film)dol(x+w*.36,alt-h+16+r()*14,Math.max(2,w*.3),h*(.25+r()*.3),sec(['#ffffffa0','#20202590','#e9c15ba0']));
        if(r()<.86)dol(x+1.5,alt-(film?38:46+r()*7),w-4,film?17:21,sec(['#f4f2ea','#e6e2d6','#dcd9cf']));
        x+=w+.7;
      }
      dol(0,j*256,2048,2,'#1d1c1e');
    }
  }else if(t==='ekslibris'){
    // Koyu paspartu üzerinde küçük baskılar; desenler rastgele çizilir.
    dol(0,0,512,512,'#1c2723');
    for(let j=0;j<4;j++)for(let i=0;i<3;i++){
      const w=84+r()*26,h=70+r()*28,x=92+i*164-w/2,y=74+j*120-h/2;
      dol(x,y,w,h,'#ece7d8');
      const c=['#2b2b2d','#7b2f2a','#2d5673','#4f6a3c','#8d6a34'][Math.floor(r()*5)];
      g.strokeStyle=g.fillStyle=c;g.lineWidth=2.4;
      const a=x+w/2,b=y+h/2;
      if(r()<.5){g.beginPath();g.arc(a,b,h*(.18+r()*.14),0,7);r()<.5?g.fill():g.stroke();}
      else for(let k=0;k<6;k++){g.beginPath();g.moveTo(a-w*.3+k*w*.12,b+h*.28);g.lineTo(a-w*.2+r()*w*.4,b-h*.3);g.stroke();}
      for(let k=0;k<3;k++)dol(x+12,y+h-14+k*3,w-24,1,'#77716a');
    }
  }else if(t==='traverten'){
    dol(0,0,512,512,'#f4e9da');
    for(let i=0;i<900;i++){g.fillStyle=i%2?'#fffaf01c':'#cfa48c0d';g.beginPath();g.ellipse(r()*512,r()*512,12+r()*54,5+r()*20,r()*3,0,7);g.fill();}
    for(let i=0;i<34;i++){
      let x=r()*512,y=r()*512,a=r()*6.28;
      g.beginPath();g.moveTo(x,y);
      for(let j=0;j<38;j++){a+=(r()-.5)*1.1;x+=Math.cos(a)*5;y+=Math.sin(a)*5;g.lineTo(x,y);}
      g.lineWidth=.5+r()*1.1;g.strokeStyle=i%3?'#a9745c55':'#7d4f4270';g.stroke();
    }
  }else if(t==='mermer'){
    dol(0,0,512,512,'#653d3d');
    for(let i=0;i<4000;i++){
      let x=r()*512,y=r()*512,a=r()*6.28;
      g.beginPath();g.moveTo(x,y);
      for(let j=0;j<(i<90?46:6);j++){
        a+=(r()-.5)*1.54;x+=Math.cos(a)*4;y+=Math.sin(a)*4;g.lineTo(x,y);
      }
      g.lineWidth=i<90?.85:r()*5;
      g.strokeStyle=i<90?'#ffefebac':i%2?'#16172844':'#cebaba28';g.stroke();
    }
  }else if(t==='celik'){
    const d=g.createLinearGradient(0,0,0,512);
    ['#87796e','#b99c8c','#94968b','#797674','#d4cbbc','#918e85','#beb8ab','#87796e'].forEach((c,i)=>d.addColorStop(i/7,c));
    g.fillStyle=d;g.fillRect(0,0,512,512);
    for(let i=0;i<512;i++)dol(0,i,512,1,r()>.5?'#ffffff0b':'#0000000b');
  }else if(manzara){
    const gece=t==='gece',d=g.createLinearGradient(0,0,0,310);
    d.addColorStop(0,gece?'#102345':'#84bee5');d.addColorStop(1,gece?'#53698b':'#fffdf1');
    g.fillStyle=d;g.fillRect(0,0,1536,512);
    for(let j=0;j<4;j++)for(let i=0;i<1536;i++){
      const y=244+45*j+24*Math.sin(i*Math.PI/384+j)+8*Math.sin(i*Math.PI/128-j)-r()*(j+1)*4;
      dol(i,y,1,512,['#a4bec6','#779e97','#548576','#40695c'][j]);
    }
    for(let i=0;i<13;i++){
      const x=r()*1450,y=320+r()*100;
      dol(x,y,138,110,'#d6d4c5');dol(x-5,y-6,148,10,'#a95944');
      for(let j=0;j<6;j++)for(let a=0;a<3;a++)dol(x+6+22*j,y+9+25*a,15,17,gece&&r()>.4?'#ffe2ac':'#536370');
    }
    for(let i=0;i<4200;i++){
      const x=r()*1536,y=464+Math.sin(x*Math.PI/192)*48+r()*100-r()*72;
      g.fillStyle=['#6d9359','#527850','#80a061','#b1bb72','#567955'][i%5];
      g.beginPath();g.arc(x,y,r()*16,0,Math.PI*2);g.fill();
    }
    dol(0,205,1536,307,gece?'#0a1d3ccc':'#e7f6ff44');
  }else if(t==='orman'||t==='deniz'||t==='kent'){
    dol(0,0,512,512,'#f1ede1');
    g.save();g.beginPath();g.rect(21,21,470,470);g.clip();
    dol(21,21,470,470,t==='kent'?'#e7bb85':'#96bec7');
    if(t==='orman'){
      for(let i=0;i<120;i++){
        const x=r()*512,h=100+2.8*i;
        g.fillStyle=['#33504c','#38726b','#6d9974','#c5b574'][i%4];
        g.beginPath();g.moveTo(x,h-95*r());g.lineTo(x-60,h+100);g.lineTo(x+60,h+100);g.fill();
      }
    }else if(t==='deniz'){
      dol(0,240,512,272,'#16678f');
      for(let i=0;i<360;i++)dol(r()*554-37,246+r()*266,r()*135,4,'#66adbf');
      for(let i=0;i<3;i++){
        const x=122+i*126,h=290+i%2*70;
        g.fillStyle='#fcf1d4';g.beginPath();g.moveTo(x,h-145);g.lineTo(x-68,h-8);g.lineTo(x+5,h-8);g.fill();
        dol(x-75,h,96,13,'#854535');
      }
    }else{
      for(let i=0;i<62;i++){
        const x=r()*512,h=40+6*i+90*r();
        dol(x,h,74,332,['#e79053','#814038','#295055','#bb6d53'][i%4]);
        for(let j=0;j<4;j++)dol(x+10+j*15,h+20,8,25,'#f1dcbb');
      }
    }
    g.restore();
  }else if(t==='tablo'||t==='kagit'){
    dol(0,0,512,512,'#f1ede1');
    if(t==='tablo'){
      dol(21,21,470,470,'#e5aa58');
      g.fillStyle='#ffefcc';g.beginPath();g.arc(334,130,74,0,7);g.fill();
      for(let j=0;j<5;j++)for(let x=21;x<491;x++){
        const y=224+54*Math.sin(x/85+j)+47*j;
        dol(x,y,1,491-y,['#bd6745','#854b42','#45636a','#194556','#182e3f'][j]);
      }
    }else{
      for(let i=0;i<20;i++)dol(50,60+20*i,170+r()*250,5,'#627882');
      dol(46,30,240,18,'#0c6773');
    }
  }else{
    dol(0,0,512,512,'white');
    if(t==='tugla')for(let j=0;j<16;j++)for(let i=-1;i<6;i++)
      dol(i*102.4+(j%2)*51.2+2,32*j+2,98,28,'rgb('+(170+r()*37)+','+(79+r()*28)+',54)');
    if(t==='kafes'||t==='delik')for(let i=0;i<512;i+=t==='delik'?12.8:32)for(let j=0;j<512;j+=t==='delik'?12.8:32){
      if(t==='delik')dol(i+4,j+4,3,3,'#606363');
      else{dol(i,j,32,32,'#c2c1bc');dol(i,j,29,29,'#626464');dol(i,j,26,26,'#343437')}
    }
    if(t==='tas'||t==='karo'||t==='cizgi'){
      const h=t==='cizgi'?32:128;
      for(let j=0;j<512;j+=h)for(let i=-128;i<512;i+=128){
        const x=i+(t==='cizgi'?(j/32%4)*32:0);
        dol(x,j,129,h,'#a6a5a6');dol(x+1,j+1,126,h-2,gri(248-r()*(t==='cizgi'?78:10)));
      }
    }
    if(t==='ahsap')for(let j=0;j<800;j++)dol(r()*600-200,r()*512,r()*450,1+r()*2,'#70260012');
    const a=g.getImageData(0,0,512,512);
    for(let i=0;i<a.data.length;i+=4){
      const u=(r()-.62)*(t==='hali'?68:t==='tas'?38:16);
      for(let j=0;j<3;j++)a.data[i+j]+=u;
    }
    g.putImageData(a,0,0);
  }
  return doku(g);
}
function malzeme(t:Doku){
  let m=depolanan.get(t); if(m)return m;
  const saydam=t==='cam'||t==='golge'||t==='aydinlik';
  m=new T.MeshBasicMaterial({map:desen(t),vertexColors:true,fog:false,side:T.DoubleSide,transparent:saydam,depthWrite:!saydam,opacity:t==='cam'?.22:1});
  depolanan.set(t,m);return m;
}
export type Nokta=[number,number,number];
type Parti={p:number[],r:number[],uv:number[],i:number[]};
const renk=new T.Color();
export class Yapi{
  private veri=new Map<Doku,Parti>();
  private levhalar=new Map<string,number>();
  private atlas?:CanvasRenderingContext2D;
  engel:Engel[]=[];
  constructor(public gece=false){}
  private yuz(t:Doku,c:string,l:number,a:Nokta,b:Nokta,d:Nokta,e:Nokta,u:number,v:number,alt=1,u0=0,v0=0){
    let p=this.veri.get(t);
    if(!p){p={p:[],r:[],uv:[],i:[]};this.veri.set(t,p)}
    const k=p.p.length/3;
    p.p.push(...a,...b,...d,...e);p.i.push(k,k+1,k+2,k,k+2,k+3);
    p.uv.push(u0,v0,u,v0,u,v,u0,v);
    renk.set(c).multiplyScalar(l);
    const {r,g,b:m}=renk;
    p.r.push(r*alt,g*alt,m*alt,r*alt,g*alt,m*alt,r,g,m,r,g,m);
  }
  kutu(x:number,y:number,z:number,w:number,h:number,d:number,c:string,t:Doku='duz',aci=0,katı=false){
    const cos=Math.cos(aci),sin=Math.sin(aci);
    const q=(a:number,b:number,f:number):Nokta=>[x+(a*w*cos+f*d*sin)/2,y+b*h/2,z+(f*d*cos-a*w*sin)/2];
    const a=q(-1,-1,1),b=q(1,-1,1),e=q(1,-1,-1),f=q(-1,-1,-1);
    const A=q(-1,1,1),B=q(1,1,1),E=q(1,1,-1),F=q(-1,1,-1);
    const s=t==='tugla'?1.4:2.4,alt=h>1?.66:.89;
    this.yuz(t,c,.94,a,b,B,A,w/s,h/s,alt);
    this.yuz(t,c,.79,e,f,F,E,w/s,h/s,alt);
    this.yuz(t,c,.68,b,e,E,B,d/s,h/s,alt);
    this.yuz(t,c,.77,f,a,A,F,d/s,h/s,alt);
    this.yuz(t,c,1.04,A,B,E,F,w/s,d/s);
    this.yuz(t,c,.59,f,e,b,a,w/s,d/s);
    if(katı)this.duvar(x,z,w,d);
  }
  duvar(x:number,z:number,w:number,d:number){this.engel.push([x-w/2,x+w/2,z-d/2,z+d/2])}
  yatay(x:number,y:number,z:number,w:number,d:number,c:string,t:Doku='duz',s=0,l=1){
    this.yuz(t,c,l,[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2],s?w/s:1,s?d/s:1);
  }
  levha(x:number,y:number,z:number,w:number,h:number,a:number,yazi:string,fon='#175d51',r='#ffffff'){
    const g=this.atlas??=tuval(2048,2048);
    const key=yazi+fon+r;
    let i=this.levhalar.get(key);
    if(i===undefined){
      i=this.levhalar.size;this.levhalar.set(key,i);
      const u=(i%4)*512,v=Math.floor(i/4)*128;
      g.fillStyle=fon;g.fillRect(u,v,512,128);g.font='bold 74px Arial';g.textAlign='center';g.textBaseline='middle';g.fillStyle=r;
      g.fillText(yazi,u+256,v+67,472);
    }
    this.dikey(x,y,z,w,h,a,'etiket','#ffffff',i);
  }
  dikey(x:number,y:number,z:number,w:number,h:number,a:number,t:Doku,c='#ffffff',i=-1){
    if(t==='tablo')t=(['tablo','orman','deniz','kent'] as const)[Math.abs(Math.round(x*1.27)+Math.round(z*1.73))%4];
    const l=Math.cos(a)*w/2,m=-Math.sin(a)*w/2;
    if(t==='manzara'||t==='gece'){
      const start=((x*0.047+9)%1)*.58;
      this.yuz(t,c,1,[x-l,y-h/2,z-m],[x+l,y-h/2,z+m],[x+l,y+h/2,z+m],[x-l,y+h/2,z-m],start+Math.min(.42,.333*w/h),.997,1,start,.003);
      return;
    }
    const u=i<0?0:i%4/4+.001,v=i<0?0:1-(Math.floor(i/4)+1)/16+.001;
    this.yuz(t,c,1,[x-l,y-h/2,z-m],[x+l,y-h/2,z+m],[x+l,y+h/2,z+m],[x-l,y+h/2,z-m],i<0?1:u+.248,i<0?1:v+.0605,1,u,v);
  }
  golge(x:number,z:number,w:number,d:number,y=.012){this.yatay(x,y,z,w,d,'#ffffff','golge')}
  // Genel amaçlı dörtgen (a-b alt kenar, d-e üst kenar) ve köşe ışığını taşıyabilmesi için bölünmüş yatay/düşey yüzeyler.
  yuzey(t:Doku,c:string,l:number,a:Nokta,b:Nokta,d:Nokta,e:Nokta,u0=0,v0=0,u1=1,v1=1,alt=1){this.yuz(t,c,l,a,b,d,e,u1,v1,alt,u0,v0)}
  alan(x0:number,x1:number,z0:number,z1:number,h:number,c:string,t:Doku,s=2.4,l=1,adim=1.3){
    const n=Math.max(1,Math.ceil((x1-x0)/adim)),m=Math.max(1,Math.ceil((z1-z0)/adim));
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){
      const a=x0+(x1-x0)*i/n,b=x0+(x1-x0)*(i+1)/n,e=z0+(z1-z0)*j/m,f=z0+(z1-z0)*(j+1)/m;
      this.yuz(t,c,l,[a,h,f],[b,h,f],[b,h,e],[a,h,e],b/s,-e/s,1,a/s,-f/s);
    }
  }
  perde(x0:number,z0:number,x1:number,z1:number,h0:number,h1:number,c:string,t:Doku='duz',l=1,s=2.4){
    const L=Math.hypot(x1-x0,z1-z0),n=Math.max(1,Math.ceil(L/1.3)),m=Math.max(1,Math.round((h1-h0)/.95));
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){
      const p=i/n,q=(i+1)/n,a=h0+(h1-h0)*j/m,b=h0+(h1-h0)*(j+1)/m;
      const A=x0+(x1-x0)*p,B=z0+(z1-z0)*p,C=x0+(x1-x0)*q,D=z0+(z1-z0)*q;
      this.yuz(t,c,l,[A,a,B],[C,a,D],[C,b,D],[A,b,B],q*L/s,b/s,1,p*L/s,a/s);
    }
  }
  // İki nokta arasında ince çubuk: sandalye ayağı, askı teli, masa ayağı.
  cubuk(a:Nokta,b:Nokta,r:number,c:string,t:Doku='duz'){
    const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],L=Math.hypot(d[0],d[1],d[2])||1;
    const dik=Math.abs(d[1])>L*.8;
    const u=dik?[1,0,0]:[-d[2]/Math.hypot(d[0],d[2]),0,d[0]/Math.hypot(d[0],d[2])],v=dik?[0,0,1]:[0,1,0];
    const k=(p:Nokta,i:number):Nokta=>{const e=i===0||i===3?-r:r,f=i<2?-r:r;return [p[0]+u[0]*e+v[0]*f,p[1]+u[1]*e+v[1]*f,p[2]+u[2]*e+v[2]*f]};
    for(let i=0;i<4;i++)this.yuz(t,c,[.7,.82,1,.9][i],k(a,i),k(a,(i+1)%4),k(b,(i+1)%4),k(b,i),1,1);
  }
  // Köşeleri yuvarlatılmış plaka: u ve v yarı kenarlar, n kalınlık vektörü (ön yüz +n).
  yumusak(o:Nokta,u:Nokta,v:Nokta,n:Nokta,c:string,arka=true){
    const N=12,us=.55;
    const p=(i:number,k:number):Nokta=>{
      const a=(i+.5)/N*Math.PI*2,e=Math.sign(Math.cos(a))*Math.abs(Math.cos(a))**us,f=Math.sign(Math.sin(a))*Math.abs(Math.sin(a))**us;
      return [0,1,2].map(j=>o[j]+u[j]*e+v[j]*f+n[j]*k) as Nokta;
    };
    const m=(k:number)=>[0,1,2].map(j=>o[j]+n[j]*k) as Nokta;
    for(let i=0;i<N;i++){
      this.yuz('duz',c,.78+.14*Math.sin(i/N*6.28),p(i,0),p(i+1,0),p(i+1,1),p(i,1),1,1);
      this.yuz('duz',c,1,p(i,1),p(i+1,1),m(1),m(1),1,1,.93);
      if(arka)this.yuz('duz',c,.72,p(i,0),p(i+1,0),m(0),m(0),1,1);
    }
  }
  // Düşey eksen çevresinde döndürülmüş profil: [yarıçap, yükseklik, parlaklık]
  donel(x:number,z:number,profil:[number,number,number?][],c:string,t:Doku='duz',n=16){
    const k=(i:number,[r,h]:[number,number,number?]):Nokta=>[x+Math.cos(i/n*Math.PI*2)*r,h,z+Math.sin(i/n*Math.PI*2)*r];
    for(let j=1;j<profil.length;j++)for(let i=0;i<n;i++)
      this.yuz(t,c,(profil[j][2]??1)*(t==='parlak'?1:.9+.1*Math.cos(i/n*6.28)),k(i,profil[j-1]),k(i+1,profil[j-1]),k(i+1,profil[j]),k(i,profil[j]),1,1);
  }
  // Basamakların altında kalan eğimli betonarme plak.
  plak(x:number,z:number,a:number,b:number){
    const l=x-.944,r=x+.944,v=z-4;
    const A:Nokta=[l,a-.33,z],B:Nokta=[r,a-.33,z],C:Nokta=[r,b-.33,v],D:Nokta=[l,b-.33,v];
    this.yuz('duz','#b9b7b0',.85,A,B,C,D,1,1);
    for(const u of [l,r])this.yuz('duz','#e9e5da',1,[u,a-.33,z],[u,b-.33,v],[u,b+.012,v],[u,a+.012,z],1,1,.74);
  }
  // Kenarlarda kararan mermer ve pencere önünde dağılmış gün ışığı.
  kenar(x:number,z:number,w:number,d:number,s:number){
    this.yuz('golge','#ffffff',1,[x-w/2,.022,z],[x+w/2,.022,z],[x+w/2,.022,z+s*d],[x-w/2,.022,z+s*d],.52,1,1,.48,.52);
  }
  // Yumuşatılmış minderler ve yuvarlak masalar aynı geometriye yazılır.
  oval(x:number,y:number,z:number,w:number,h:number,d:number,c:string,r:number){
    const q=(i:number,k:number):Nokta=>{
      const a=(Math.floor(i/5)+i%5/4)*Math.PI/2;
      const j=Math.floor(i/5);
      return [x+(j===0||j===3?1:-1)*(w/2-r)+r*Math.cos(a),y+k*h/2,
        z+(j<2?1:-1)*(d/2-r)+r*Math.sin(a)];
    };
    for(let i=0;i<20;i++){
      const j=(i+1)%20;
      this.yuz('duz',c,.75+.18*Math.cos(i*.31),q(i,-1),q(j,-1),q(j,1),q(i,1),1,1,.68);
      this.yuz('duz',c,1,q(i,1),q(j,1),[x,y+h/2,z],[x,y+h/2,z],1,1);
    }
  }
  yuvarlakCam(x:number,y:number,z:number,r:number){
    const nokta=(i:number,a:number,d:number):Nokta=>[x+a*Math.cos(i*Math.PI/32),y+a*Math.sin(i*Math.PI/32),z+d];
    for(let i=0;i<64;i++){
      const j=i+1;
      this.yuz('duz','#19768b',.78+.21*Math.cos(i*.098),nokta(i,r,0),nokta(j,r,0),nokta(j,r,.21),nokta(i,r,.21),1,1);
      this.yuz('duz','#29869a',1,nokta(i,r,.21),nokta(j,r,.21),nokta(j,r+.057,.21),nokta(i,r+.057,.21),1,1);
      this.yuz('duz',this.gece?'#344960':'#d6e7ea',1,nokta(i,r,0),nokta(j,r,0),[x,y,z],[x,y,z],1,1,.74);
    }
    this.kutu(x,y,z+.024,.048,r*2,.045,'#fffef6');
    this.kutu(x,y+.22,z+.027,1.86*r,.044,.048,'#fffef6');
  }
  sarkit(x:number,z:number,h:number){
    const n=16;
    const c=(i:number,r:number,a:number):Nokta=>[x+Math.cos(2*Math.PI*i/n)*r,h+a,z+Math.sin(2*Math.PI*i/n)*r];
    const profil=[[.048,.23],[.085,.195],[.18,.14],[.229,.049],[.238,0]];
    for(let i=0;i<n;i++){
      const l=.74+.22*Math.sin(2*Math.PI*i/n);
      for(let j=1;j<profil.length;j++){
        const [r,a]=profil[j],[r0,a0]=profil[j-1];
        this.yuz('duz','#b9c9d0',l,c(i,r,a),c(i+1,r,a),c(i+1,r0,a0),c(i,r0,a0),1,1,.79);
      }
      this.yuz('duz','#fffce6',1,c(i,.238,0),c(i+1,.238,0),[x,h,z],[x,h,z],1,1);
    }
  }
  kupeste(x:number,y0:number,y1:number,z0:number,z1:number){
    for(const h of [.36,.64,.94])this.yuz('duz','#969ea2',1,[x,y0+h,z0],[x,y1+h,z1],[x,y1+h+.048,z1],[x,y0+h+.048,z0],1,1);
    for(let i=0;i<5;i++)this.kutu(x,y0+(y1-y0)*i/4+.49,z0+(z1-z0)*i/4,.045,.98,.045,'#89989f');
  }
  // isikla verilirse köşe renkleri o noktadaki ışıkla çarpılır (kütüphane katları).
  bitir(dkKat?:number,isikla?:(x:number,h:number,z:number,ton:number[])=>void){
    const grup=new T.Group();
    let tabela:T.MeshBasicMaterial|undefined;
    for(const [t,p] of this.veri){
      // Statik yüzeylerde kat ve pencere yönüne göre dolgu ışığı.
      if(dkKat!==undefined&&!['etiket','golge','aydinlik','manzara','gece'].includes(t)){
        for(let i=0;i<p.p.length;i+=3){
          const x=p.p[i],h=p.p[i+1],z=p.p[i+2];
          const gun=this.gece?0:Math.max(0,1-Math.abs(z-2.16)/4)*Math.max(0,1-Math.abs(x-14)/10);
          const dip=Math.min(1,Math.max(0,h)*2.3);
          const l=(dkKat<=0?.66:.79)+gun*.31-.115*(1-dip)-.062*Math.cos(x*1.78);
          for(let j=0;j<3;j++)p.r[i+j]*=l;
        }
      }
      if(isikla&&!['etiket','golge','aydinlik','manzara','gece','parlak','cam'].includes(t)){
        const ton=[1,1,1];
        for(let i=0;i<p.p.length;i+=3){
          isikla(p.p[i],p.p[i+1],p.p[i+2],ton);
          for(let j=0;j<3;j++)p.r[i+j]*=ton[j];
        }
      }
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(p.p,3));
      geo.setAttribute('color',new T.Float32BufferAttribute(p.r,3));
      geo.setAttribute('uv',new T.Float32BufferAttribute(p.uv,2));
      geo.setIndex(p.i);
      const m=t==='etiket'?(tabela=new T.MeshBasicMaterial({map:doku(this.atlas!),vertexColors:true,fog:false})):malzeme(t);
      const mesh=new T.Mesh(geo,m);grup.add(mesh);
      if(t==='golge'||t==='aydinlik')mesh.renderOrder=-1;
    }
    this.veri.clear();
    return {grup,sil:()=>{for(const m of grup.children)(m as T.Mesh).geometry.dispose();tabela?.map?.dispose();tabela?.dispose()}};
  }
}
