'use client';
import { useEffect, useRef, useState } from 'react';
import type { Volume } from '@/lib/nifti';

type Plane='axial'|'coronal'|'sagittal';
export function SliceViewer({ volume, mask, label, plane, index, opacity, windowWidth, windowLevel }: {volume:Volume;mask:Volume|null;label:number;plane:Plane;index:number;opacity:number;windowWidth:number;windowLevel:number}) {
  const ref=useRef<HTMLCanvasElement>(null); const [zoom,setZoom]=useState(1); const [pan,setPan]=useState({x:0,y:0}); const drag=useRef<{x:number,y:number,px:number,py:number}|null>(null);
  useEffect(()=>{const canvas=ref.current;if(!canvas)return;const rect=canvas.getBoundingClientRect(),dpr=window.devicePixelRatio||1;canvas.width=Math.max(1,Math.floor(rect.width*dpr));canvas.height=Math.max(1,Math.floor(rect.height*dpr));const ctx=canvas.getContext('2d');if(!ctx)return;ctx.fillStyle='#101917';ctx.fillRect(0,0,canvas.width,canvas.height);
    const [nx,ny,nz]=volume.dims;const w=plane==='sagittal'?ny:nx;const h=plane==='axial'?ny:nz;const sx=canvas.width/w,sy=canvas.height/h,scale=Math.min(sx,sy)*zoom,ox=(canvas.width-w*scale)/2+pan.x*dpr,oy=(canvas.height-h*scale)/2+pan.y*dpr;const lo=windowLevel-windowWidth/2,hi=windowLevel+windowWidth/2;const image=ctx.createImageData(w,h);const id=(x:number,y:number,z:number)=>x+nx*(y+ny*z);
    for(let py=0;py<h;py++)for(let px=0;px<w;px++){let x=0,y=0,z=0;if(plane==='axial'){x=px;y=ny-1-py;z=index}else if(plane==='coronal'){x=px;y=index;z=nz-1-py}else{x=index;y=px;z=nz-1-py}const value=volume.data[id(x,y,z)];const g=Math.max(0,Math.min(255,Math.round((value-lo)/(hi-lo)*255)));const p=(px+w*py)*4;image.data[p]=g;image.data[p+1]=g;image.data[p+2]=g;image.data[p+3]=255;if(mask&&mask.data[id(x,y,z)]===label){image.data[p]=Math.round(g*(1-opacity)+255*opacity);image.data[p+1]=Math.round(g*(1-opacity)+70*opacity);image.data[p+2]=Math.round(g*(1-opacity)+70*opacity)}}
    const tmp=document.createElement('canvas');tmp.width=w;tmp.height=h;tmp.getContext('2d')?.putImageData(image,0,0);ctx.imageSmoothingEnabled=false;ctx.drawImage(tmp,ox,oy,w*scale,h*scale);
  },[volume,mask,label,plane,index,opacity,windowWidth,windowLevel,zoom,pan]);
  return <canvas ref={ref} style={{width:'100%',height:275,display:'block',cursor:drag.current?'grabbing':'grab',touchAction:'none'}} onWheel={e=>{e.preventDefault();setZoom(z=>Math.max(.5,Math.min(8,z*(e.deltaY<0?1.12:.89))))}} onPointerDown={e=>{(e.currentTarget as HTMLCanvasElement).setPointerCapture(e.pointerId);drag.current={x:e.clientX,y:e.clientY,px:pan.x,py:pan.y}}} onPointerMove={e=>{if(drag.current)setPan({x:drag.current.px+e.clientX-drag.current.x,y:drag.current.py+e.clientY-drag.current.y})}} onPointerUp={()=>{drag.current=null}} aria-label={`${plane} slice ${index}`}/>;
}
