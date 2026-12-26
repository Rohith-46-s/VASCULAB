import vtkDataArray from '@kitware/vtk.js/Common/Core/DataArray';
import vtkImageData from '@kitware/vtk.js/Common/DataModel/ImageData';
import vtkImageMarchingCubes from '@kitware/vtk.js/Filters/General/ImageMarchingCubes';
import vtkWindowedSincPolyDataFilter from '@kitware/vtk.js/Filters/General/WindowedSincPolyDataFilter';
import { measureTriangleMesh } from './mesh-metrics';

type Request={dims:[number,number,number];values:ArrayBuffer;affine:number[][];smooth:boolean};
self.onmessage=(event:MessageEvent<Request>)=>{
 try{
  const {dims,values,affine,smooth}=event.data;const binary=new Uint8Array(values);const image=vtkImageData.newInstance();image.setDimensions(dims);
  const vectors=[0,1,2].map(c=>[affine[0][c],affine[1][c],affine[2][c]]);const spacing=vectors.map(v=>Math.hypot(...v));if(spacing.some(s=>!Number.isFinite(s)||s<=0))throw new Error('Mask affine has invalid physical spacing.');
  const direction=[vectors[0][0]/spacing[0],vectors[1][0]/spacing[1],vectors[2][0]/spacing[2],vectors[0][1]/spacing[0],vectors[1][1]/spacing[1],vectors[2][1]/spacing[2],vectors[0][2]/spacing[0],vectors[1][2]/spacing[1],vectors[2][2]/spacing[2]];
  image.setOrigin([affine[0][3],affine[1][3],affine[2][3]]);image.setSpacing(spacing);image.setDirection(direction as [number,number,number,number,number,number,number,number,number]);image.getPointData().setScalars(vtkDataArray.newInstance({name:'mask',numberOfComponents:1,values:binary}));
  const marching=vtkImageMarchingCubes.newInstance({contourValue:0.5,computeNormals:true,mergePoints:true});marching.setInputData(image);marching.update();let poly=marching.getOutputData();
  const trianglesOf=(data:typeof poly)=>{const cells=data.getPolys().getData();const indices:number[]=[];for(let i=0;i<cells.length;){const n=cells[i++];if(n===3){indices.push(cells[i],cells[i+1],cells[i+2]);i+=3}else{i+=n}}return indices};
  const initialPoints=Float32Array.from(poly.getPoints().getData());const initialMetrics=measureTriangleMesh(initialPoints,trianglesOf(poly));
  if(smooth){const filter=vtkWindowedSincPolyDataFilter.newInstance({numberOfIterations:8,passBand:0.12,featureEdgeSmoothing:false,boundarySmoothing:false,normalizeCoordinates:true});filter.setInputData(poly);filter.update();poly=filter.getOutputData()}
  const pointBuffer=Float32Array.from(poly.getPoints().getData());const indices=trianglesOf(poly);const metrics=measureTriangleMesh(pointBuffer,indices);const result={points:pointBuffer,triangles:new Uint32Array(indices),...metrics,componentCountBeforeSmoothing:initialMetrics.componentCount,smoothingChangedComponentCount:initialMetrics.componentCount!==metrics.componentCount};(self as unknown as Worker).postMessage({ok:true,result},[result.points.buffer,result.triangles.buffer]);
 }catch(error){(self as unknown as Worker).postMessage({ok:false,error:error instanceof Error?error.message:'Surface extraction failed.'})}
};
