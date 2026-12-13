import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import 'leaflet/dist/leaflet.css';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents, useMap } from 'react-leaflet';
import L from 'leaflet';
import { formatINR } from '../utils/formatters';

const createPinIcon = (color = '#312e81') =>
  L.divIcon({
    className: 'rentloop-map-pin',
    html: `<div style="width:28px;height:28px;border-radius:9999px;background:${color};border:3px solid #ffffff;box-shadow:0 4px 10px rgba(15,23,42,0.35);display:flex;align-items:center;justify-content:center;"><div style="width:8px;height:8px;border-radius:9999px;background:#10b981;"></div></div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14],
  });

const defaultPin = createPinIcon('#312e81');
const userPin = createPinIcon('#059669');

const RecenterMap = ({ center }) => {
  const map = useMap();
  useEffect(() => {
    if (center && center.length === 2) {
      map.setView(center, map.getZoom());
    }
  }, [center, map]);
  return null;
};

const MapClickSelector = ({ onPickLocation }) => {
  useMapEvents({
    click(e) {
      if (onPickLocation) {
        onPickLocation({
          lat: Number(e.latlng.lat.toFixed(6)),
          lng: Number(e.latlng.lng.toFixed(6)),
        });
      }
    },
  });
  return null;
};

export const LocationMap = ({
  products = [],
  center = [12.9716, 77.5946],
  zoom = 12,
  height = '380px',
  pickerMode = false,
  selectedPosition = null,
  onPickLocation = null,
  userPosition = null,
}) => {
  return (
    <div
      className="rounded-2xl overflow-hidden border border-slate-200 shadow-sm bg-slate-100"
      style={{ height }}
    >
      <MapContainer
        center={center}
        zoom={zoom}
        scrollWheelZoom={true}
        style={{ height: '100%', width: '100%' }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <RecenterMap center={center} />

        {pickerMode && <MapClickSelector onPickLocation={onPickLocation} />}

        {pickerMode && selectedPosition && (
          <Marker position={[selectedPosition.lat, selectedPosition.lng]} icon={userPin}>
            <Popup>
              Selected Pickup Location ({selectedPosition.lat}, {selectedPosition.lng})
            </Popup>
          </Marker>
        )}

        {userPosition && (
          <Marker position={[userPosition.lat, userPosition.lng]} icon={userPin}>
            <Popup>Your current search center</Popup>
          </Marker>
        )}

        {products.map((product) => {
          const coords = product.pickupLocation?.coordinates?.coordinates;
          if (!coords || coords.length !== 2) return null;
          const [lng, lat] = coords;
          return (
            <Marker key={product._id} position={[lat, lng]} icon={defaultPin}>
              <Popup>
                <div className="min-w-[180px] space-y-1">
                  <p className="font-semibold text-slate-900 text-sm leading-tight">
                    {product.title}
                  </p>
                  <p className="text-xs text-slate-600">
                    {product.pickupLocation?.address}, {product.pickupLocation?.city}
                  </p>
                  <p className="text-sm font-bold text-indigo-700">
                    {formatINR(product.dailyPrice)} / day
                  </p>
                  <Link
                    to={`/products/${product._id}`}
                    className="inline-block text-xs font-semibold text-emerald-700 hover:underline pt-1"
                  >
                    View Listing →
                  </Link>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
};
