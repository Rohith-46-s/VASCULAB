const palette=['#e45a55','#e6a23c','#4c9f70','#4386c6','#a56bc2','#46a5a8','#d66f9d','#879a3b'];
export function labelColor(label:number){return palette[Math.abs(Math.trunc(label))%palette.length]}
export function labelColorRgb(label:number):[number,number,number]{const color=labelColor(label).slice(1);return [0,2,4].map(i=>parseInt(color.slice(i,i+2),16)) as [number,number,number]}
