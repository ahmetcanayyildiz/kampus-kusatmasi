import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as T from 'three';
import { kapilar,kapilariBul,ad,X,Z,G } from './yerlesim';
import { katKur } from './kat';
import { Yapi } from './malzeme';
import { katY, lobi, useIc } from './gecis';
import { useArayuz } from '../durum';
import { carpisma } from '../oyun/carpisma';

function girisler(){
  kapilariBul();
  const g=new Yapi();
  for(const {b,x,z,nx,nz,y} of kapilar){
    const a=Math.atan2(nx,nz);
    function parca(u:number,v:number,h:number,w:number,d:number,boy:number,c:string){
      g.kutu(x+u*nz+nx*v,y+h,z-u*nx+nz*v,w,boy,d,c,'duz',a);
    }
    const v=b.g.giris ? .53 : .32;
    parca(0,v-.19,1.05,2.34,.42,3.08,'#37474d');
    for(const m of [-1,1]){
      parca(.52*m,v+.04,1.16,.97,.056,2.26,'#668c9b');
      parca(.52*m,v+.08,.66,.97,.04,.1,'#cadae0');
      parca(.11*m,v+.11,1.2,.038,.06,.52,'#f4f3de');
      parca(1.12*m,v+.06,1.26,.094,.12,2.59,'#dbdcd5');
    }
    parca(0,v+.04,2.54,2.55,.35,.31,'#134b4a');
    parca(0,v+.06,2.726,2.6,.44,.056,'#96fbd2');
    const isim=ad(b);
    g.levha(x+nx*(v+.23),y+2.54,z+nz*(v+.23),2.28,.28,a,isim+'  •  GİRİŞ','#134b4a');
    parca(0,v+.1,.016,2.43,.85,.056,'#687078');
    // Kapının öne taşan yüzüne yürürken kameranın camı kesmesini önle.
    carpisma.ekleCizgi([-1,1].map(m=>[x+nx*(v+.1)+m*nz*1.12,z+nz*(v+.1)-m*nx*1.12] as [number,number]),y+2.8);
  }
  return g.bitir();
}

export function Mekanlar(){
  const plan=useIc(s=>s.plan), gece=useArayuz(s=>s.gece);
  const dis=useRef<T.Group>(null);
  const zemin=useMemo(()=>katKur(lobi,gece),[gece]);
  const kat=useMemo(()=>plan&&!plan.zemin?katKur(plan,gece):null,[plan,gece]);
  const kapilar3d=useMemo(()=>girisler(),[]);
  useEffect(()=>{
    for(const [a,b,c,d] of lobi.engeller){
      carpisma.ekleCizgi([[a+X,c+Z],[b+X,c+Z],[b+X,d+Z],[a+X,d+Z],[a+X,c+Z]],G+3);
    }
    return kapilar3d.sil;
  },[kapilar3d]);
  useEffect(()=>zemin.sil,[zemin]);
  useEffect(()=>kat?.sil,[kat]);
  useFrame(({camera})=>{
    if(dis.current)dis.current.visible=!kat&&useArayuz.getState().faz!=='inis'&&Math.hypot(camera.position.x-X,camera.position.z-Z)<95;
  });
  return <>
    <group ref={dis} position={[X,G,Z]}><primitive object={zemin.grup}/></group>
    <primitive object={kapilar3d.grup} visible={!kat}/>
    {kat&&plan&&<primitive object={kat.grup} position={[X,katY(plan),Z]}/>}
  </>;
}
