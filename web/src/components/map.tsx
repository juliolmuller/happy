import leaflet, {
  type LatLngExpression,
  type LeafletEventHandlerFnMap,
  type Map as LeafletMap,
  type Marker as LeafletMarker,
  type MapOptions,
  type MarkerOptions,
  type PopupOptions,
  type TileLayerOptions,
} from 'leaflet';
import {
  createContext,
  type CSSProperties,
  type ReactNode,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';

const MapInstanceContext = createContext<LeafletMap | null>(null);
const MarkerInstanceContext = createContext<LeafletMarker | null>(null);

export function useMap() {
  const map = useContext(MapInstanceContext);
  if (!map) throw new Error('useMap must be used inside <MapContainer>');
  return map;
}

export function useMapEvent<T extends keyof LeafletEventHandlerFnMap>(
  type: T,
  handler: NonNullable<LeafletEventHandlerFnMap[T]>,
) {
  const map = useMap();

  useEffect(() => {
    map.on(type, handler);
    return () => {
      map.off(type, handler);
    };
  }, [map, type, handler]);
}

export interface MapContainerProps extends Omit<MapOptions, 'center' | 'zoom'> {
  center: LatLngExpression;
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
  zoom: number;
}

/**
 * Creates the Leaflet map once, on mount. Later changes to its props are
 * ignored.
 */
export function MapContainer({
  center,
  zoom,
  style,
  className,
  children,
  ...options
}: MapContainerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const initialOptions = useRef<MapOptions>({ ...options, center, zoom });
  const [map, setMap] = useState<LeafletMap | null>(null);

  useEffect(() => {
    const instance = leaflet.map(containerRef.current!, initialOptions.current);
    setMap(instance);

    return () => {
      instance.remove();
      setMap(null);
    };
  }, []);

  return (
    <div ref={containerRef} style={style} className={className}>
      {map && <MapInstanceContext.Provider value={map}>{children}</MapInstanceContext.Provider>}
    </div>
  );
}

export interface TileLayerProps extends TileLayerOptions {
  url: string;
}

export function TileLayer({ url, ...options }: TileLayerProps) {
  const map = useMap();
  const initialOptions = useRef(options);

  useEffect(() => {
    const layer = leaflet.tileLayer(url, initialOptions.current).addTo(map);
    return () => {
      layer.remove();
    };
  }, [map, url]);

  return null;
}

export interface MarkerProps extends MarkerOptions {
  children?: ReactNode;
  position: [number, number];
}

export function Marker({ position, children, ...options }: MarkerProps) {
  const map = useMap();
  const [lat, lng] = position;
  const initialPosition = useRef(position);
  const initialOptions = useRef(options);
  const [marker, setMarker] = useState<LeafletMarker | null>(null);

  useEffect(() => {
    const instance = leaflet.marker(initialPosition.current, initialOptions.current).addTo(map);
    setMarker(instance);

    return () => {
      instance.remove();
      setMarker(null);
    };
  }, [map]);

  useEffect(() => {
    marker?.setLatLng([lat, lng]);
  }, [marker, lat, lng]);

  return marker ? (
    <MarkerInstanceContext.Provider value={marker}>{children}</MarkerInstanceContext.Provider>
  ) : null;
}

export interface PopupProps extends PopupOptions {
  children?: ReactNode;
}

/**
 * Binds a popup to the parent <Marker>, rendering its React children inside it.
 */
export function Popup({ children, ...options }: PopupProps) {
  const marker = useContext(MarkerInstanceContext);
  const [content] = useState(() => {
    const element = document.createElement('div');
    // Let the children lay out as direct children of Leaflet's popup content node.
    element.style.display = 'contents';
    return element;
  });
  const initialOptions = useRef(options);

  useEffect(() => {
    if (!marker) return;

    marker.bindPopup(content, initialOptions.current);
    return () => {
      marker.unbindPopup();
    };
  }, [marker, content]);

  if (!marker) throw new Error('Popup must be used inside <Marker>');

  return createPortal(children, content);
}
