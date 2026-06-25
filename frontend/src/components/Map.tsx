"use client";

import { MapContainer, TileLayer, Marker, Popup, WMSTileLayer } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect } from 'react';
import L from 'leaflet';

export default function Map() {
  useEffect(() => {
    // Fix leaflet marker icon issue in Next.js
    delete (L.Icon.Default.prototype as any)._getIconUrl;
    L.Icon.Default.mergeOptions({
      iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
      iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
      shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
    });
  }, []);

  return (
    <div className="w-full h-full rounded-2xl overflow-hidden border border-slate-700/50 shadow-2xl relative z-0">
      <MapContainer center={[-10.0, -55.0]} zoom={4} style={{ height: '100%', width: '100%' }} className="z-0">
        <TileLayer
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
        />
        {/* Placeholder WMS Layer for NDVI */}
        <WMSTileLayer
          url="https://ows.terreiris.tiles.data.gov.uk/wms"
          layers="ndvi_layer"
          format="image/png"
          transparent={true}
          opacity={0.5}
        />
        
        <Marker position={[-3.1190, -60.0217]}>
          <Popup className="text-slate-800 font-medium">AM-04 (Amazonas) <br/> NDVI: 0.74</Popup>
        </Marker>
        <Marker position={[-5.5397, -52.2908]}>
          <Popup className="text-slate-800 font-medium">PA-09 (Pará) <br/> NDVI: 0.47</Popup>
        </Marker>
        <Marker position={[-12.6819, -56.9211]}>
          <Popup className="text-slate-800 font-medium">MT-03 (Mato Grosso) <br/> NDVI: 0.29</Popup>
        </Marker>
        <Marker position={[-10.8300, -63.3100]}>
          <Popup className="text-slate-800 font-medium">RO-07 (Rondônia) <br/> NDVI: 0.62</Popup>
        </Marker>
      </MapContainer>
    </div>
  );
}
