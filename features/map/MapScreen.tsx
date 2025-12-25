import React, { useState, useEffect, useRef } from 'react';
import { Devotee } from '../../types';
import { CloseIcon, SearchIcon, LocationPinIcon } from '../../components/icons';

// Leaflet is loaded globally via index.html script tag
declare const L: any;

export const MapScreen: React.FC<{ devotees: Devotee[], userUid?: string, isVisible?: boolean, onMarkerClick: (d: Devotee) => void }> = ({ devotees, isVisible, onMarkerClick }) => {
    // Leaflet map integration
    const mapRef = useRef<any>(null);
    const mapContainerRef = useRef<HTMLDivElement>(null);
    
    // Search State
    const [locationQuery, setLocationQuery] = useState("");
    const [suggestions, setSuggestions] = useState<any[]>([]);
    const [searchMarker, setSearchMarker] = useState<[number, number] | null>(null);
    const [isMapReady, setIsMapReady] = useState(false);

    // Watch for visibility changes using ResizeObserver to fix blank map
    useEffect(() => {
        if (!mapContainerRef.current) return;
        
        const resizeObserver = new ResizeObserver(() => {
            if (mapRef.current) {
                mapRef.current.invalidateSize();
            }
        });
        
        resizeObserver.observe(mapContainerRef.current);
        
        return () => {
            resizeObserver.disconnect();
        };
    }, []);

    // Lazy Init: Only init when visible for the first time
    useEffect(() => {
        if (!mapContainerRef.current || mapRef.current) return;
        if (!isVisible) return; // Wait until visible!

        // Initialize Map
        // Default center: India (approx)
        const Leaflet = (window as any).L;
        if (!Leaflet) return;

        const map = Leaflet.map(mapContainerRef.current).setView([20.5937, 78.9629], 5);
        mapRef.current = map;

        // Add Tile Layer (OpenStreetMap)
        Leaflet.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        }).addTo(map);
        
        setIsMapReady(true);

        // No cleanup return here to keep map instance alive during tab switches
    }, [isVisible]);

    useEffect(() => {
        if (isVisible && mapRef.current) {
             // Force refresh multiple times to catch container resize after tab switch
             mapRef.current.invalidateSize();
             setTimeout(() => { mapRef.current?.invalidateSize(); }, 200);
             setTimeout(() => { mapRef.current?.invalidateSize(); }, 500);
        }
    }, [isVisible]);

    // Update Markers
    useEffect(() => {
        if (!isMapReady || !mapRef.current) return;
        const map = mapRef.current;
        const Leaflet = (window as any).L;

        // Clear existing layers (except tiles)
        map.eachLayer((layer: any) => {
            if (layer instanceof Leaflet.Marker) {
                map.removeLayer(layer);
            }
        });

        const bounds = Leaflet.latLngBounds([]);
        let hasMarkers = false;

        // Plot Devotees
        const validDevotees = devotees.filter(d => d.gmap_lat && d.gmap_lng);
        validDevotees.forEach(d => {
            if (d.gmap_lat && d.gmap_lng) {
                const latLng = Leaflet.latLng(d.gmap_lat, d.gmap_lng);
                
                // Create Custom Icon
                const iconHtml = d.avatarUrl 
                    ? `<img src="${d.avatarUrl}" class="w-full h-full rounded-full object-cover border-2 border-white shadow-md" />` 
                    : `<div class="w-full h-full rounded-full bg-teal-600 text-white flex items-center justify-center font-bold text-xs border-2 border-white shadow-md">${d.avatarInitial}</div>`;

                const customIcon = Leaflet.divIcon({
                    className: 'bg-transparent',
                    html: `<div class="w-10 h-10 relative -ml-5 -mt-5 transition-transform hover:scale-110 cursor-pointer">${iconHtml}</div>`,
                    iconSize: [40, 40],
                    iconAnchor: [20, 20]
                });

                const marker = Leaflet.marker(latLng, { icon: customIcon }).addTo(map);
                
                // Handle Click to show QuickView
                marker.on('click', () => {
                    onMarkerClick(d);
                });

                bounds.extend(latLng);
                hasMarkers = true;
            }
        });

        // Plot Search Result
        if (searchMarker) {
            const latLng = Leaflet.latLng(searchMarker[0], searchMarker[1]);
            const pinIcon = Leaflet.divIcon({
                className: 'bg-transparent',
                html: `<div class="text-red-600 drop-shadow-md transform -translate-x-1/2 -translate-y-full"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" class="w-10 h-10"><path fill-rule="evenodd" d="M11.54 22.351l.07.04.028.016a.76.76 0 00.723 0l.028-.015.071-.041a16.975 16.975 0 001.144-.742 19.58 19.58 0 002.683-2.282c1.944-1.99 3.963-4.98 3.963-8.827a8.25 8.25 0 00-16.5 0c0 3.846 2.02 6.837 3.963 8.827a19.58 19.58 0 002.682 2.282 16.975 16.975 0 001.145.742zM12 13.5a3 3 0 100-6 3 3 0 000 6z" clip-rule="evenodd" /></svg></div>`,
                iconSize: [40, 40],
                iconAnchor: [20, 40]
            });
            Leaflet.marker(latLng, { icon: pinIcon }).addTo(map);
            bounds.extend(latLng);
            hasMarkers = true;
        }

        // Fit bounds if we have markers
        if (hasMarkers && !searchMarker) { // Don't auto-fit if user just searched (search handles flyTo)
            map.fitBounds(bounds, { padding: [50, 50] });
        }

    }, [devotees, searchMarker, isMapReady]);
    
    // Autocomplete Logic
    useEffect(() => {
        const fetchSuggestions = async () => {
            if (!locationQuery.trim()) {
                setSuggestions([]);
                return;
            }
            try {
                const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(locationQuery)}&addressdetails=1&limit=5`);
                const data = await res.json();
                setSuggestions(data || []);
            } catch (e) {
                console.warn("Autocomplete failed", e);
            }
        };
        
        const timeoutId = setTimeout(fetchSuggestions, 500);
        return () => clearTimeout(timeoutId);
    }, [locationQuery]);

    const handleSelectSuggestion = (item: any) => {
        const lat = parseFloat(item.lat);
        const lon = parseFloat(item.lon);
        setSearchMarker([lat, lon]);
        setLocationQuery(item.display_name);
        setSuggestions([]); // Close dropdown
        if (mapRef.current) {
            mapRef.current.flyTo([lat, lon], 14);
        }
    };

    return (
        <div className="h-full w-full relative z-0">
            <div ref={mapContainerRef} id="map" className="absolute inset-0 z-0" />
            
            {/* Search Bar - Floating Glass */}
            <div className="absolute top-4 right-4 z-[400] w-72 max-w-[60vw] flex flex-col items-end">
                <div className="relative bg-white/90 backdrop-blur-md rounded-2xl shadow-lg border border-white/50 w-full group focus-within:ring-2 focus-within:ring-teal-500/50 transition-all overflow-visible">
                    <div className="flex items-center p-1">
                        <input 
                            type="text" 
                            value={locationQuery}
                            onChange={(e) => setLocationQuery(e.target.value)}
                            placeholder="Search places..." 
                            className="bg-transparent border-none outline-none text-sm text-gray-700 px-3 py-2 w-full placeholder-gray-400"
                        />
                        {locationQuery && (
                            <button onClick={() => { setLocationQuery(""); setSuggestions([]); setSearchMarker(null); }} className="p-1.5 hover:bg-gray-100 rounded-full text-gray-400 mr-1">
                                <CloseIcon className="w-4 h-4" />
                            </button>
                        )}
                        <div className="p-2 bg-teal-50 text-teal-600 rounded-xl flex-shrink-0">
                            <SearchIcon className="w-4 h-4" />
                        </div>
                    </div>
                    
                    {/* Suggestions Dropdown */}
                    {suggestions.length > 0 && (
                        <div className="absolute top-full right-0 left-0 mt-2 bg-white/95 backdrop-blur-xl rounded-xl shadow-xl border border-white/50 overflow-hidden z-[500]">
                            {suggestions.map((item) => (
                                <button
                                    key={item.place_id}
                                    onClick={() => handleSelectSuggestion(item)}
                                    className="w-full text-left px-4 py-3 hover:bg-teal-50 flex items-start gap-3 border-b border-gray-100 last:border-0 transition-colors"
                                >
                                    <div className="mt-0.5 text-teal-500 shrink-0"><LocationPinIcon className="w-4 h-4" /></div>
                                    <div>
                                        <p className="text-sm font-semibold text-gray-800 line-clamp-1">{item.name || item.display_name.split(',')[0]}</p>
                                        <p className="text-xs text-gray-500 line-clamp-1">{item.display_name}</p>
                                    </div>
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 bg-white/90 backdrop-blur-md px-4 py-2 rounded-full shadow-md z-[400] text-xs font-bold text-teal-700 pointer-events-none border border-white/50">
                {devotees.filter(d => d.gmap_lat && d.gmap_lng).length} Devotees on Map
            </div>
        </div>
    );
};