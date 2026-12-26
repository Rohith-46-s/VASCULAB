declare module '@kitware/vtk.js/Filters/General/ImageMarchingCubes' {
  import type vtkImageData from '@kitware/vtk.js/Common/DataModel/ImageData';
  import type vtkPolyData from '@kitware/vtk.js/Common/DataModel/PolyData';

  const vtkImageMarchingCubes: {
    newInstance(options?: { contourValue?: number; computeNormals?: boolean; mergePoints?: boolean }): {
      setInputData(input: vtkImageData): void;
      update(): void;
      getOutputData(): vtkPolyData;
    };
  };
  export default vtkImageMarchingCubes;
}

declare module '@kitware/vtk.js/Filters/General/WindowedSincPolyDataFilter' {
  import type vtkPolyData from '@kitware/vtk.js/Common/DataModel/PolyData';

  const vtkWindowedSincPolyDataFilter: {
    newInstance(options?: {
      numberOfIterations?: number;
      passBand?: number;
      featureEdgeSmoothing?: boolean;
      boundarySmoothing?: boolean;
      normalizeCoordinates?: boolean;
    }): {
      setInputData(input: vtkPolyData): void;
      update(): void;
      getOutputData(): vtkPolyData;
    };
  };
  export default vtkWindowedSincPolyDataFilter;
}
