import vtkDataArray from '@kitware/vtk.js/Common/Core/DataArray';
import vtkImageData from '@kitware/vtk.js/Common/DataModel/ImageData';
import vtkImageMarchingCubes from '@kitware/vtk.js/Filters/General/ImageMarchingCubes';
import vtkWindowedSincPolyDataFilter from '@kitware/vtk.js/Filters/General/WindowedSincPolyDataFilter';

type Request={dims:[number,number,number];values:ArrayBuffer;affine:number[][];smooth:boolean};
self.onmessage=(event:MessageEvent<Request>)=>{
 try{
  const {dims,values,affine,smooth}=event.data;const binary=new Uint8Array(values);const input=vtkImageData.newInstance();input.setDimensions(...dims);
  const origin=[affine[0][3],affine[1][3],affine[2][3]];const vectors=[0,1,2].map(c=>[affine[0][c],affine[1][c],affine[2][c]]);const spacing=vectors.map(v=>Math.hypot(...v));const direction=[vectors[0][0]/spacing[0],vectors[1][0]/spacing[1],vectors[2][0]/spacing[2],vectors[0][1]/spacing[0],vectors[1][1]/spacing[1],vectors[2][1]/spacing[2],vectors[0][2]/spacing[0],vectors[1][2]/spacing[1],vectors[2][2]/spacing[2]];
  input.setOrigin(...origin);input.setSpacing(...spacing);input.setDirection(...direction);input.getPointData().setScalars(vtkDataArray.newInstance({name:'mask',numberOfComponents:1,values:binary}));
  const marching=vtkImageMarchingCubes.newInstance({contourValue:0.5,computeNormals:true,mergePoints:true});marching.setInputData(input);marching.update();let poly=marching.getOutputData();
  if(smooth){const filter=vtkWindowedSincPolyDataFilter.newInstance({numberOfIterations:8,passBand:0.12,featureEdgeSmoothing:false,boundarySmoothing:false,normalizeCoordinates:true});filter.setInputData(poly);filter.update();poly=filter.getOutputData()}
  const pts=poly.getPoints().getData();const cells=poly.getPolys().getData();const triangles:number[]=[];for(let i=0;i<cells.length;){const n=cells[i++];if(n===3){triangles.push(cells[i],cells[i+1],cells[i+2]);i+=3}else{i+=n}}
  const edgeCount=new Map<string,number>();let area=0,signedVolume=0;for(let i=0;i<triangles.length;i+=3){const a=triangles[i]*3,b=triangles[i+1]*3,c=triangles[i+2]*3;const ax=pts[a],ay=pts[a+1],az=pts[a+2],bx=pts[b],by=pts[b+1],bz=pts[b+2],cx=pts[c],cy=pts[c+1],cz=pts[c+2];const ux=bx-ax,uy=by-ay,uz=bz-az,vx=cx-ax,vy=cy-ay,vz=cz-az;area+=Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)/2;signedVolume+=(ax*(by*cz-bz*cy)+ay*(bz*cx-bx*cz)+az*(bx*cy-by*cx))/6;for(const [u,v] of [[triangles[i],triangles[i+1]],[triangles[i+1],triangles[i+2]],[triangles[i+2],triangles[i]]]){const key=u<v?`${u}:${v}`:`${v}:${u}`;edgeCount.set(key,(edgeCount.get(key)||0)+1)}}
  const boundaryEdges=[...edgeCount.values()].filter(n=>n===1).length;const invalidEdges=[...edgeCount.values()].filter(n=>n>2).length;const result={points:pts,triangles:new Uint32Array(triangles),areaMm2:area,volumeMm3:Math.abs(signedVolume),boundaryEdges,invalidEdges};(self as unknown as Worker).postMessage({ok:true,result},[result.points.buffer,result.triangles.buffer]);
 }catch(error){(self as unknown as Worker).postMessage({ok:false,error:error instanceof Error?error.message:'Surface extraction failed.'})}
};
