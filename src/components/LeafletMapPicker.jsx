import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, Circle, Popup, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
import { MAP_PROVIDER_CONFIG, OUTLET_CONFIG } from '../lib/outletConfig';
import { reverseGeocodeSuggestion } from '../lib/geoService';
import { MapPin, Check, X } from 'lucide-react';

// Perbaikan ikon marker default Leaflet pada bundler Vite
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: markerIcon2x,
    iconUrl: markerIcon,
    shadowUrl: markerShadow,
});

function MapViewportUpdater({ center }) {
    const map = useMap();
    useEffect(() => {
        if (center?.lat && center?.lng) {
            map.setView([center.lat, center.lng], map.getZoom(), { animate: true });
        }
    }, [center?.lat, center?.lng, map]);
    return null;
}

function MapClickSelector({ disabled, onPick }) {
    useMapEvents({
        click(e) {
            if (!disabled) {
                onPick(e.latlng.lat, e.latlng.lng);
            }
        },
    });
    return null;
}

export default function LeafletMapPicker({
    lat,
    lng,
    addressText = '',
    isAddressEditedManually = false,
    routePolyline = null,
    readOnly = false,
    onLocationChange,
    onAcceptSuggestedAddress,
}) {
    const [suggestedAddress, setSuggestedAddress] = useState('');
    const [loadingGeo, setLoadingGeo] = useState(false);

    const activeLat = typeof lat === 'number' && !Number.isNaN(lat) ? lat : OUTLET_CONFIG.coordinates.lat;
    const activeLng = typeof lng === 'number' && !Number.isNaN(lng) ? lng : OUTLET_CONFIG.coordinates.lng;

    // Debounce reverse geocode (750 ms) saat koordinat berubah
    useEffect(() => {
        if (readOnly) return;
        const timer = setTimeout(async () => {
            setLoadingGeo(true);
            const suggestion = await reverseGeocodeSuggestion(activeLat, activeLng);
            setLoadingGeo(false);
            if (!suggestion) return;

            // Jangan pernah menimpa otomatis jika pelanggan sudah mengetik alamatnya sendiri
            if (!isAddressEditedManually && !addressText.trim()) {
                onAcceptSuggestedAddress?.(suggestion);
                setSuggestedAddress('');
            } else if (suggestion !== addressText.trim()) {
                setSuggestedAddress(suggestion);
            }
        }, 750);

        return () => clearTimeout(timer);
    }, [activeLat, activeLng, readOnly]);

    const tileUrl =
        MAP_PROVIDER_CONFIG.provider === 'google' && MAP_PROVIDER_CONFIG.googleMapsApiKey
            ? `https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}&key=${MAP_PROVIDER_CONFIG.googleMapsApiKey}`
            : MAP_PROVIDER_CONFIG.osmTileUrl;

    const attribution =
        MAP_PROVIDER_CONFIG.provider === 'google' && MAP_PROVIDER_CONFIG.googleMapsApiKey
            ? '© Google Maps'
            : MAP_PROVIDER_CONFIG.osmAttribution;

    return (
        <div className="space-y-2">
            <div className="h-64 w-full overflow-hidden rounded-2xl border border-slate-300 shadow-inner">
                <MapContainer
                    center={[activeLat, activeLng]}
                    zoom={15}
                    scrollWheelZoom={false}
                    className="h-full w-full z-0"
                >
                    <TileLayer url={tileUrl} attribution={attribution} />
                    <MapViewportUpdater center={{ lat: activeLat, lng: activeLng }} />
                    <MapClickSelector
                        disabled={readOnly}
                        onPick={(newLat, newLng) => onLocationChange?.(newLat, newLng)}
                    />

                    {/* Lingkaran Radius Maksimal Layanan Kurir (5 km) */}
                    <Circle
                        center={[OUTLET_CONFIG.coordinates.lat, OUTLET_CONFIG.coordinates.lng]}
                        radius={(OUTLET_CONFIG.deliveryRules?.maxRadiusKm || 5) * 1000}
                        pathOptions={{
                            color: '#0284c7',
                            fillColor: '#38bdf8',
                            fillOpacity: 0.08,
                            weight: 1.5,
                            dashArray: '6 4',
                        }}
                    />

                    {/* Pin Outlet Chesa Laundry */}
                    <Marker position={[OUTLET_CONFIG.coordinates.lat, OUTLET_CONFIG.coordinates.lng]}>
                        <Popup>
                            <strong>{OUTLET_CONFIG.name}</strong>
                            <br />
                            {OUTLET_CONFIG.address}
                        </Popup>
                    </Marker>

                    {/* Pin Lokasi Pelanggan */}
                    <Marker
                        position={[activeLat, activeLng]}
                        draggable={!readOnly}
                        eventHandlers={{
                            dragend: (e) => {
                                const pos = e.target.getLatLng();
                                onLocationChange?.(pos.lat, pos.lng);
                            },
                        }}
                    >
                        <Popup>Titik Penjemputan / Pengantaran</Popup>
                    </Marker>

                    {Array.isArray(routePolyline) && routePolyline.length > 1 && (
                        <Polyline positions={routePolyline} color="#2563eb" weight={4} opacity={0.85} />
                    )}
                </MapContainer>
            </div>

            {!readOnly && loadingGeo && (
                <p className="text-xs text-slate-600">Mencari nama jalan di sekitar pin...</p>
            )}

            {!readOnly && suggestedAddress && (
                <div className="flex flex-col gap-2 rounded-xl border border-blue-200 bg-blue-50 p-3 text-sm sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-2 text-blue-900">
                        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                        <div>
                            <span className="font-semibold">Saran alamat dari pin peta:</span>{' '}
                            <span>{suggestedAddress}</span>
                        </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                        <button
                            type="button"
                            onClick={() => {
                                onAcceptSuggestedAddress?.(suggestedAddress);
                                setSuggestedAddress('');
                            }}
                            className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                        >
                            <Check className="h-3.5 w-3.5" />
                            Gunakan
                        </button>
                        <button
                            type="button"
                            onClick={() => setSuggestedAddress('')}
                            className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                            <X className="h-3.5 w-3.5" />
                            Abaikan
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}