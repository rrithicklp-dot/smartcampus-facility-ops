import React, { useState } from 'react';
import { Complaint } from '../types';
import { CAMPUS_BUILDINGS } from '../data/mockData';

interface CampusHeatmapViewProps {
  complaints: Complaint[];
  onSelectComplaint?: (complaint: Complaint) => void;
}

interface BuildingHeatData {
  id: string;
  name: string;
  shortCode: string;
  coordinates: { x: number; y: number }; // percentage on 2D campus map
  totalComplaints: number;
  criticalComplaints: number;
  highComplaints: number;
  delayedComplaints: number;
  topCategory: string;
  intensity: 'critical' | 'high' | 'moderate' | 'low';
}

export const CampusHeatmapView: React.FC<CampusHeatmapViewProps> = ({
  complaints,
  onSelectComplaint,
}) => {
  const [selectedBuildingId, setSelectedBuildingId] = useState<string>('science_block');
  const [filterCategory, setFilterCategory] = useState<string>('ALL');

  // Compute heatmap density by building
  const buildingHeatMap: BuildingHeatData[] = [
    {
      id: 'science_block',
      name: 'Science Block (Block B)',
      shortCode: 'SCI-B',
      coordinates: { x: 30, y: 35 },
      totalComplaints: 0,
      criticalComplaints: 0,
      highComplaints: 0,
      delayedComplaints: 0,
      topCategory: 'Electrical',
      intensity: 'low',
    },
    {
      id: 'block_a',
      name: 'Block A (Engineering & Tech)',
      shortCode: 'ENG-A',
      coordinates: { x: 62, y: 28 },
      totalComplaints: 0,
      criticalComplaints: 0,
      highComplaints: 0,
      delayedComplaints: 0,
      topCategory: 'Electrical',
      intensity: 'low',
    },
    {
      id: 'hostel_b',
      name: 'Hostel Block B (Boys)',
      shortCode: 'HST-B',
      coordinates: { x: 22, y: 72 },
      totalComplaints: 0,
      criticalComplaints: 0,
      highComplaints: 0,
      delayedComplaints: 0,
      topCategory: 'Wi-Fi / Network',
      intensity: 'low',
    },
    {
      id: 'hostel_g',
      name: 'Hostel Block G (Girls)',
      shortCode: 'HST-G',
      coordinates: { x: 78, y: 75 },
      totalComplaints: 0,
      criticalComplaints: 0,
      highComplaints: 0,
      delayedComplaints: 0,
      topCategory: 'Water & Plumb',
      intensity: 'low',
    },
    {
      id: 'central_library',
      name: 'Central Library Complex',
      shortCode: 'LIB',
      coordinates: { x: 48, y: 55 },
      totalComplaints: 0,
      criticalComplaints: 0,
      highComplaints: 0,
      delayedComplaints: 0,
      topCategory: 'Electrical',
      intensity: 'low',
    },
    {
      id: 'student_center',
      name: 'Student Center & Cafeteria',
      shortCode: 'STU-CTR',
      coordinates: { x: 45, y: 82 },
      totalComplaints: 0,
      criticalComplaints: 0,
      highComplaints: 0,
      delayedComplaints: 0,
      topCategory: 'Cleaning',
      intensity: 'low',
    },
  ];

  // Aggregate live complaint statistics into buildings
  buildingHeatMap.forEach((b) => {
    const bComplaints = complaints.filter(
      (c) =>
        c.building.toLowerCase().includes(b.shortCode.toLowerCase()) ||
        c.building.toLowerCase().includes(b.name.toLowerCase()) ||
        b.name.toLowerCase().includes(c.building.toLowerCase())
    );

    const activeComplaints = bComplaints.filter((c) =>
      filterCategory === 'ALL' ? true : c.category === filterCategory
    );

    b.totalComplaints = activeComplaints.length;
    b.criticalComplaints = activeComplaints.filter((c) => c.urgency === 'critical').length;
    b.highComplaints = activeComplaints.filter((c) => c.urgency === 'high').length;
    b.delayedComplaints = activeComplaints.filter((c) => c.isDelayed || c.isEscalated).length;

    // Find top category
    const catCounts = activeComplaints.reduce((acc, curr) => {
      acc[curr.category] = (acc[curr.category] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    let topCat = 'General';
    let topCount = 0;
    Object.entries(catCounts).forEach(([cat, count]) => {
      if (count > topCount) {
        topCount = count;
        topCat = cat;
      }
    });
    b.topCategory = topCat;

    // Set intensity level
    if (b.criticalComplaints > 0 || b.totalComplaints >= 3 || b.delayedComplaints > 0) {
      b.intensity = 'critical';
    } else if (b.highComplaints > 0 || b.totalComplaints >= 2) {
      b.intensity = 'high';
    } else if (b.totalComplaints === 1) {
      b.intensity = 'moderate';
    } else {
      b.intensity = 'low';
    }
  });

  const selectedBuilding =
    buildingHeatMap.find((b) => b.id === selectedBuildingId) || buildingHeatMap[0];

  const selectedBuildingComplaints = complaints.filter(
    (c) =>
      c.building.toLowerCase().includes(selectedBuilding.shortCode.toLowerCase()) ||
      c.building.toLowerCase().includes(selectedBuilding.name.toLowerCase()) ||
      selectedBuilding.name.toLowerCase().includes(c.building.toLowerCase())
  );

  const getIntensityBadge = (intensity: BuildingHeatData['intensity']) => {
    switch (intensity) {
      case 'critical':
        return 'bg-red-500 text-white animate-pulse';
      case 'high':
        return 'bg-amber-500 text-white';
      case 'moderate':
        return 'bg-blue-500 text-white';
      case 'low':
      default:
        return 'bg-emerald-500 text-white';
    }
  };

  const getHeatGlow = (intensity: BuildingHeatData['intensity']) => {
    switch (intensity) {
      case 'critical':
        return 'bg-red-500/35 border-red-500 ring-8 ring-red-500/20';
      case 'high':
        return 'bg-amber-500/30 border-amber-500 ring-6 ring-amber-500/15';
      case 'moderate':
        return 'bg-blue-500/25 border-blue-500 ring-4 ring-blue-500/10';
      case 'low':
      default:
        return 'bg-emerald-500/20 border-emerald-400';
    }
  };

  return (
    <div className="flex flex-col gap-5 animate-fadeIn">
      {/* Controls & Category Filter */}
      <div className="bg-white p-4 rounded-2xl border border-[#e5eeff] shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center font-bold">
            <span className="material-symbols-outlined text-[20px]">heat_pump</span>
          </div>
          <div>
            <h4 className="font-outfit text-sm font-bold text-[#061343]">
              Campus Incident Density Heatmap
            </h4>
            <span className="text-[11px] text-[#767680]">
              Visual breakdown of geographic maintenance workload & hot zones
            </span>
          </div>
        </div>

        {/* Filter Category */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {['ALL', 'Electrical', 'Wi-Fi / Network', 'Water & Plumb', 'Classroom'].map((cat) => (
            <button
              key={cat}
              onClick={() => setFilterCategory(cat)}
              className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                filterCategory === cat
                  ? 'bg-[#0051d5] text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Main 2D Campus Map & Heat Nodes */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Interactive Schematic Campus Map */}
        <div className="lg:col-span-8 bg-gradient-to-br from-slate-900 via-[#0a1638] to-[#040c24] rounded-3xl p-5 sm:p-6 border border-[#23356e] shadow-xl relative min-h-[460px] overflow-hidden">
          {/* Subtle Grid Canvas Background */}
          <div
            className="absolute inset-0 opacity-15 pointer-events-none"
            style={{
              backgroundImage: 'radial-gradient(#60a5fa 1px, transparent 1px)',
              backgroundSize: '24px 24px',
            }}
          ></div>

          {/* Campus Map Top Legend */}
          <div className="relative z-10 flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping"></span>
              <span className="text-xs font-mono font-bold text-[#b9c4fc] uppercase tracking-wider">
                Interactive Campus Zone Grid (Live)
              </span>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-mono">
              <span className="flex items-center gap-1 text-red-400">
                <span className="w-2 h-2 rounded-full bg-red-500"></span> High Density
              </span>
              <span className="flex items-center gap-1 text-amber-400">
                <span className="w-2 h-2 rounded-full bg-amber-500"></span> Moderate
              </span>
              <span className="flex items-center gap-1 text-emerald-400">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span> Normal
              </span>
            </div>
          </div>

          {/* Schematic Campus Footprint Paths */}
          <div className="relative z-0 w-full h-[380px] rounded-2xl bg-white/5 border border-white/10 p-3 overflow-hidden">
            {/* Campus Pathways (SVG Connectors) */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none stroke-blue-500/20 stroke-2 stroke-dasharray-4">
              <line x1="30%" y1="35%" x2="48%" y2="55%" />
              <line x1="62%" y1="28%" x2="48%" y2="55%" />
              <line x1="22%" y1="72%" x2="45%" y2="82%" />
              <line x1="78%" y1="75%" x2="45%" y2="82%" />
              <line x1="48%" y1="55%" x2="45%" y2="82%" />
            </svg>

            {/* Heatmap Nodes on Campus */}
            {buildingHeatMap.map((b) => {
              const isSelected = selectedBuildingId === b.id;
              return (
                <div
                  key={b.id}
                  onClick={() => setSelectedBuildingId(b.id)}
                  style={{ left: `${b.coordinates.x}%`, top: `${b.coordinates.y}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer group z-10 transition-transform active:scale-95"
                >
                  {/* Heat Glow Pulse */}
                  <div
                    className={`w-14 h-14 rounded-full border flex items-center justify-center transition-all ${getHeatGlow(
                      b.intensity
                    )} ${isSelected ? 'scale-125' : 'group-hover:scale-110'}`}
                  >
                    <div className="w-8 h-8 rounded-full bg-[#061343] border border-white/30 text-white flex flex-col items-center justify-center shadow-lg">
                      <span className="text-[11px] font-black leading-none">{b.totalComplaints}</span>
                      <span className="text-[7px] font-mono uppercase text-slate-300">Tix</span>
                    </div>
                  </div>

                  {/* Building Label Tag */}
                  <div className="absolute top-full left-1/2 -translate-x-1/2 mt-1 whitespace-nowrap bg-black/80 backdrop-blur-md px-2 py-0.5 rounded-md border border-white/20 text-white text-[10px] font-bold text-center pointer-events-none">
                    {b.shortCode}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Selected Zone Breakdown & Complaints */}
        <div className="lg:col-span-4 bg-white rounded-3xl p-5 border border-[#e5eeff] shadow-xs flex flex-col gap-4">
          <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-1.5 mb-1">
                <span className="font-mono text-xs font-bold text-blue-700 bg-blue-100 px-2 py-0.5 rounded">
                  {selectedBuilding.shortCode}
                </span>
                <span
                  className={`text-[9px] uppercase px-2 py-0.5 rounded-full font-bold ${getIntensityBadge(
                    selectedBuilding.intensity
                  )}`}
                >
                  {selectedBuilding.intensity} Heat
                </span>
              </div>
              <h3 className="font-outfit text-base font-bold text-[#061343]">
                {selectedBuilding.name}
              </h3>
            </div>
          </div>

          {/* Quick Metrics for Building */}
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-[10px] uppercase font-bold text-slate-500 block">Total Active</span>
              <span className="text-lg font-black text-[#061343]">{selectedBuilding.totalComplaints}</span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-[10px] uppercase font-bold text-slate-500 block">Top Category</span>
              <span className="text-xs font-bold text-[#0051d5] block truncate mt-1">
                {selectedBuilding.topCategory}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-[10px] uppercase font-bold text-slate-500 block">High/Critical</span>
              <span className="text-base font-bold text-rose-600">
                {selectedBuilding.criticalComplaints + selectedBuilding.highComplaints}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-[10px] uppercase font-bold text-slate-500 block">Delayed SLA</span>
              <span className="text-base font-bold text-amber-600">
                {selectedBuilding.delayedComplaints}
              </span>
            </div>
          </div>

          {/* Ticket list for this zone */}
          <div className="flex flex-col gap-2 pt-2">
            <span className="text-xs font-bold text-[#061343]">
              Tickets in {selectedBuilding.shortCode} ({selectedBuildingComplaints.length})
            </span>

            {selectedBuildingComplaints.length === 0 ? (
              <div className="p-4 rounded-xl bg-slate-50 text-slate-500 text-xs text-center">
                No active complaints filed in this building zone.
              </div>
            ) : (
              <div className="space-y-2 max-h-[240px] overflow-y-auto pr-1">
                {selectedBuildingComplaints.map((c) => (
                  <div
                    key={c.id}
                    onClick={() => onSelectComplaint?.(c)}
                    className="p-2.5 rounded-xl bg-slate-50 hover:bg-blue-50 border border-slate-200 hover:border-blue-300 transition-all cursor-pointer flex items-center justify-between gap-2"
                  >
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-[10px] font-bold text-blue-700">{c.id}</span>
                        <span className="text-xs font-bold text-[#061343] line-clamp-1">{c.title}</span>
                      </div>
                      <span className="text-[10px] text-slate-500 mt-0.5 block">
                        {c.room} • {c.category} • <strong className="text-slate-700">{c.status}</strong>
                      </span>
                    </div>
                    <span className="material-symbols-outlined text-[16px] text-slate-400">
                      chevron_right
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
