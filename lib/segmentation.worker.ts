import { analyzeSegmentation } from './segmentation';
self.onmessage=(event:MessageEvent<{values:ArrayBuffer;byteLabels:boolean;dims:[number,number,number];spacingMm:[number,number,number]|null}>)=>{
 try{const {values,byteLabels,dims,spacingMm}=event.data;const data=byteLabels?new Uint8Array(values):new Float32Array(values);const result=analyzeSegmentation(data,dims,spacingMm);(self as unknown as Worker).postMessage({ok:true,result})}
 catch(error){(self as unknown as Worker).postMessage({ok:false,error:error instanceof Error?error.message:'Segmentation analysis failed.'})}
};
