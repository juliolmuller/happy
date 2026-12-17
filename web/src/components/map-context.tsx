import { type LeafletMouseEventHandlerFn } from 'leaflet';

import { useMapEvent } from './map';

export interface MapContextProps {
  onClick: LeafletMouseEventHandlerFn;
}

export function MapContext({ onClick }: MapContextProps) {
  useMapEvent('click', onClick);

  return <>{null}</>;
}
