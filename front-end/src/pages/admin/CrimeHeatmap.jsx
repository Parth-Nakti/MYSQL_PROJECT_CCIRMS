import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import axiosClient from '../../api/axiosClient';
import { downloadCSV, downloadTextReport } from '../../utils/exportReport';

const CrimeHeatmap = () => {
  const [filters, setFilters] = useState({ type: 'All', district: 'All' });
  const [points, setPoints] = useState([]);
  const position = [18.5204, 73.8567]; // Pune Coordinates

  useEffect(() => {
    const load = async () => {
      try {
        const { data: firs } = await axiosClient.get('/fir');
        // Generate approximate coordinates based on crime location names
        const locationCoords = {
          'FC Road': [18.5196, 73.8400],
          'Kothrud': [18.5074, 73.8077],
          'Hadapsar': [18.5089, 73.9260],
          'Shivajinagar': [18.5314, 73.8446],
          'Camp Area': [18.5130, 73.8800],
        };
        const mapped = firs.map((f, idx) => {
          const coords = locationCoords[f.crimeLocation] || [
            18.5204 + (Math.random() - 0.5) * 0.04,
            73.8567 + (Math.random() - 0.5) * 0.04,
          ];
          return {
            id: f.id || idx,
            lat: coords[0],
            lng: coords[1],
            intensity: f.status === 'closed' ? 0.3 : f.status === 'chargesheet-filed' ? 0.6 : 0.9,
            type: f.crimeType || 'Unknown',
            location: f.crimeLocation || 'Unknown',
          };
        });
        setPoints(mapped);
      } catch { setPoints([]); }
    };
    load();
  }, []);

  return (
    <div className="relative h-[calc(100vh-64px)] w-full animate-fade-in overflow-hidden">
      {/* Map Content */}
      <div className="absolute inset-0 z-0">
        <MapContainer 
          center={position} 
          zoom={13} 
          scrollWheelZoom={true}
          className="h-full w-full"
        >
          <TileLayer
            attribution='&copy; <a href="https://carto.com/attributions">CARTO</a>'
            url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          />
          
          {points.map(point => (
            <CircleMarker 
              key={point.id}
              center={[point.lat, point.lng]}
              radius={20 * point.intensity}
              pathOptions={{ 
                fillColor: point.intensity > 0.7 ? '#ff7351' : '#f4c542',
                color: 'transparent',
                fillOpacity: 0.6
              }}
            >
              <Popup>
                <div className="bg-surface p-xs text-on-surface">
                  <h4 className="font-bold">{point.type} Zone</h4>
                  <p className="text-body-sm opacity-80">Intensity: {(point.intensity * 100).toFixed(0)}%</p>
                </div>
              </Popup>
            </CircleMarker>
          ))}
        </MapContainer>
      </div>

      {/* Filter Sidebar Overlay */}
      <div className="absolute left-lg top-lg bottom-lg w-72 bg-surface-container/90 backdrop-blur border border-outline-variant rounded-xl p-lg z-[1000] shadow-2xl flex flex-col gap-xl">
        <div>
          <h3 className="font-label-caps text-label-caps uppercase text-on-surface tracking-widest mb-lg">Jurisdiction Heatmap</h3>
          <p className="text-[11px] text-slate-500 leading-relaxed italic">
            Visualizing crime density across the city. High intensity zones are marked in red.
          </p>
        </div>

        <div className="space-y-lg">
          <div className="space-y-xs">
            <label className="font-label-caps text-[10px] uppercase text-slate-400 tracking-widest">Offense Type</label>
            <select className="w-full bg-slate-900 border border-slate-700 rounded p-md text-on-surface text-body-sm outline-none focus:border-admin-accent">
              <option>All Offenses</option>
              <option>Theft</option>
              <option>Assault</option>
              <option>Cyber Fraud</option>
            </select>
          </div>

          <div className="space-y-xs">
            <label className="font-label-caps text-[10px] uppercase text-slate-400 tracking-widest">Date Range</label>
            <div className="flex flex-col gap-sm">
              <input type="date" className="bg-slate-900 border border-slate-700 rounded p-sm text-on-surface text-body-sm" />
              <input type="date" className="bg-slate-900 border border-slate-700 rounded p-sm text-on-surface text-body-sm" />
            </div>
          </div>

          <div className="space-y-xs">
            <label className="font-label-caps text-[10px] uppercase text-slate-400 tracking-widest">District</label>
            <select className="w-full bg-slate-900 border border-slate-700 rounded p-md text-on-surface text-body-sm outline-none focus:border-admin-accent">
              <option>Pune Central</option>
              <option>Hinjewadi</option>
              <option>Viman Nagar</option>
            </select>
          </div>
        </div>

        <div className="mt-auto space-y-md">
          <div className="flex items-center gap-md">
            <div className="w-3 h-3 rounded-full bg-error animate-pulse"></div>
            <span className="text-[10px] font-bold text-on-surface uppercase tracking-widest">High Density (Red)</span>
          </div>
          <div className="flex items-center gap-md">
            <div className="w-3 h-3 rounded-full bg-warning"></div>
            <span className="text-[10px] font-bold text-on-surface uppercase tracking-widest">Medium Density (Amber)</span>
          </div>
          
          <button onClick={() => {
            if (!points.length) return alert('No data to export.');
            downloadTextReport('Crime_Heatmap_Report', [
              { heading: 'Report Summary', items: [
                `Total Crime Points: ${points.length}`,
                `High Intensity Zones (>70%): ${points.filter(p => p.intensity > 0.7).length}`,
                `Medium Intensity Zones: ${points.filter(p => p.intensity > 0.3 && p.intensity <= 0.7).length}`,
                `Low Intensity Zones: ${points.filter(p => p.intensity <= 0.3).length}`,
              ]},
              { heading: 'Crime Type Breakdown', items: [...new Set(points.map(p => p.type))].map(type => {
                const count = points.filter(p => p.type === type).length;
                return `${type}: ${count} incident${count !== 1 ? 's' : ''}`;
              })},
              { heading: 'All Crime Points', items: points.map((p, i) =>
                `${p.type} at ${p.location} — Intensity: ${(p.intensity * 100).toFixed(0)}% — Coords: [${p.lat.toFixed(4)}, ${p.lng.toFixed(4)}]`
              )},
            ]);
          }} className="w-full py-md bg-admin-accent text-[#3d2e00] font-black uppercase tracking-widest text-[12px] rounded shadow-lg active:scale-95 transition-all mt-lg">
            GENERATE REPORT
          </button>

          <button onClick={() => {
            if (!points.length) return alert('No data to export.');
            downloadCSV(points, 'Crime_Heatmap_Data', [
              { key: 'type', label: 'Crime Type' },
              { key: 'location', label: 'Location' },
              { key: 'lat', label: 'Latitude' },
              { key: 'lng', label: 'Longitude' },
              { key: 'intensity', label: 'Intensity' },
            ]);
          }} className="w-full py-md bg-slate-800 text-slate-300 font-bold uppercase tracking-widest text-[11px] rounded border border-slate-700 hover:bg-slate-700 transition-all">
            EXPORT CSV
          </button>
        </div>
      </div>
    </div>
  );
};

export default CrimeHeatmap;
