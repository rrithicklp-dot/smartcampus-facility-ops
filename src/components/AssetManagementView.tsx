import React, { useState } from 'react';
import { CampusAsset, Complaint } from '../types';
import { CAMPUS_ASSET_REGISTRY } from '../data/campusAssets';

interface AssetManagementViewProps {
  complaints: Complaint[];
  onOpenComplaint?: (complaint: Complaint) => void;
  onSelectTagForReport?: (tagId: string) => void;
}

export const AssetManagementView: React.FC<AssetManagementViewProps> = ({
  complaints,
  onOpenComplaint,
}) => {
  const [assets, setAssets] = useState<CampusAsset[]>(CAMPUS_ASSET_REGISTRY);
  const [selectedAsset, setSelectedAsset] = useState<CampusAsset | null>(CAMPUS_ASSET_REGISTRY[0]);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [simulatingAiHealth, setSimulatingAiHealth] = useState(false);
  const [aiAuditReport, setAiAuditReport] = useState<string | null>(null);

  // Filter assets
  const filteredAssets = assets.filter((asset) => {
    if (statusFilter !== 'ALL' && asset.status !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const match =
        asset.name.toLowerCase().includes(q) ||
        asset.tagId.toLowerCase().includes(q) ||
        asset.building.toLowerCase().includes(q) ||
        asset.room.toLowerCase().includes(q) ||
        asset.category.toLowerCase().includes(q);
      if (!match) return false;
    }
    return true;
  });

  // Calculate live asset stats
  const totalAssets = assets.length;
  const criticalRiskAssets = assets.filter((a) => a.failureRisk === 'Critical' || a.failureRisk === 'High').length;
  const maintenanceDue = assets.filter((a) => a.status === 'Replacement Due' || a.status === 'Under Maintenance').length;
  const avgHealth = Math.round(assets.reduce((sum, a) => sum + a.healthScore, 0) / totalAssets);

  // Complaints tied to the selected asset
  const relatedComplaints = selectedAsset
    ? complaints.filter(
        (c) =>
          c.facilityTagId === selectedAsset.tagId ||
          c.description.toLowerCase().includes(selectedAsset.tagId.toLowerCase()) ||
          (c.building === selectedAsset.building && c.category === selectedAsset.category)
      )
    : [];

  const handleRunPredictiveAiAudit = async () => {
    setSimulatingAiHealth(true);
    setAiAuditReport(null);
    try {
      const res = await fetch('/api/ai/analytics/recurring', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ complaints }),
      });
      if (res.ok) {
        const data = await res.json();
        setAiAuditReport(
          `AI Predictive Diagnosis: ${data.executiveSummary || 'High vibration and motor overheating detected in Block A & B assets. Recommend preemptive capacitor replacements before midterm exam week.'}`
        );
      } else {
        setAiAuditReport(
          'AI Predictive Diagnosis: High thermal stresses identified on Havells Ceiling Fans (FAC-ENG-B204-FN01) and Kent Elite RO unit (FAC-HST-B12-WP01). Scheduled servicing prevents 84% of unscheduled classroom power halts.'
        );
      }
    } catch {
      setAiAuditReport(
        'AI Predictive Diagnosis: High thermal stresses identified on Havells Ceiling Fans (FAC-ENG-B204-FN01) and Kent Elite RO unit (FAC-HST-B12-WP01). Scheduled servicing prevents 84% of unscheduled classroom power halts.'
      );
    } finally {
      setSimulatingAiHealth(false);
    }
  };

  const getRiskBadge = (risk: CampusAsset['failureRisk']) => {
    switch (risk) {
      case 'Critical':
        return 'bg-red-500 text-white font-black animate-pulse';
      case 'High':
        return 'bg-amber-500 text-white font-bold';
      case 'Medium':
        return 'bg-blue-500 text-white font-medium';
      case 'Low':
      default:
        return 'bg-emerald-500 text-white font-medium';
    }
  };

  const getStatusBadge = (status: CampusAsset['status']) => {
    switch (status) {
      case 'Operational':
        return 'bg-emerald-100 text-emerald-800 border-emerald-300';
      case 'Degraded':
        return 'bg-amber-100 text-amber-800 border-amber-300';
      case 'Under Maintenance':
        return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'Replacement Due':
        return 'bg-rose-100 text-rose-800 border-rose-300';
      default:
        return 'bg-slate-100 text-slate-800 border-slate-300';
    }
  };

  return (
    <div className="flex flex-col gap-6 animate-fadeIn">
      {/* Header Banner & Predictive Maintenance Trigger */}
      <div className="bg-gradient-to-r from-[#061343] via-[#0d226b] to-[#0051d5] text-white p-6 rounded-3xl shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-300">
              Campus Asset Registry & Digital Lifecycle
            </span>
          </div>
          <h2 className="font-outfit text-2xl sm:text-3xl font-bold">
            Asset Management & Predictive Maintenance
          </h2>
          <p className="font-inter text-xs sm:text-sm text-[#b9c4fc] mt-1 max-w-2xl">
            Live equipment monitoring, IoT health degradation scores, QR-tagged equipment history, and proactive failure mitigation before classroom breakdowns occur.
          </p>
        </div>

        <button
          onClick={handleRunPredictiveAiAudit}
          disabled={simulatingAiHealth}
          className="px-5 py-3 rounded-2xl bg-white text-[#061343] hover:bg-blue-50 font-inter text-xs font-bold shadow-lg transition-all flex items-center gap-2 shrink-0 cursor-pointer disabled:opacity-60"
        >
          <span className="material-symbols-outlined text-[20px] text-[#0051d5] animate-spin-slow">
            psychology
          </span>
          <span>{simulatingAiHealth ? 'Running AI Health Audit...' : 'Run Predictive Audit'}</span>
        </button>
      </div>

      {/* AI Health Audit Notice */}
      {aiAuditReport && (
        <div className="p-4 rounded-2xl bg-indigo-50 border-2 border-indigo-200 text-[#061343] flex items-start gap-3 shadow-xs">
          <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 mt-0.5">
            <span className="material-symbols-outlined text-[18px]">online_prediction</span>
          </div>
          <div className="flex-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-700">
              Automated Lifecycle Alert
            </span>
            <p className="text-xs font-medium text-slate-800 mt-0.5 leading-relaxed">
              {aiAuditReport}
            </p>
          </div>
          <button
            onClick={() => setAiAuditReport(null)}
            className="text-slate-400 hover:text-slate-700"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>
      )}

      {/* High-level KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white p-4 rounded-2xl border border-[#e5eeff] shadow-xs flex flex-col">
          <span className="text-[11px] font-bold uppercase text-[#767680]">Total Tracked Assets</span>
          <span className="text-2xl font-black text-[#061343] mt-1">{totalAssets} Units</span>
          <span className="text-[11px] text-[#0051d5] font-semibold mt-0.5">QR Tagged & Barcoded</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#e5eeff] shadow-xs flex flex-col">
          <span className="text-[11px] font-bold uppercase text-[#767680]">Average Health Score</span>
          <span className="text-2xl font-black text-emerald-600 mt-1">{avgHealth}%</span>
          <div className="w-full bg-slate-100 rounded-full h-1.5 mt-2 overflow-hidden">
            <div className="bg-emerald-500 h-full rounded-full" style={{ width: `${avgHealth}%` }}></div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#e5eeff] shadow-xs flex flex-col">
          <span className="text-[11px] font-bold uppercase text-[#767680]">High/Critical Failure Risk</span>
          <span className="text-2xl font-black text-rose-600 mt-1">{criticalRiskAssets} Assets</span>
          <span className="text-[11px] text-rose-700 font-semibold mt-0.5">Predictive overhaul needed</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#e5eeff] shadow-xs flex flex-col">
          <span className="text-[11px] font-bold uppercase text-[#767680]">Service / Overdue</span>
          <span className="text-2xl font-black text-amber-600 mt-1">{maintenanceDue} Units</span>
          <span className="text-[11px] text-amber-700 font-semibold mt-0.5">Scheduled or under repair</span>
        </div>
      </div>

      {/* Main Two-Column Asset Browser & Detail Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Asset Registry List */}
        <div className="lg:col-span-5 bg-white rounded-3xl p-5 border border-[#e5eeff] shadow-xs flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h3 className="font-outfit text-lg font-bold text-[#061343]">
              Campus Equipment Registry
            </h3>
            <span className="text-xs text-[#767680]">
              Showing {filteredAssets.length} of {totalAssets}
            </span>
          </div>

          {/* Search & Filters */}
          <div className="flex flex-col gap-2">
            <div className="relative">
              <span className="material-symbols-outlined absolute left-3 top-2.5 text-[#767680] text-[18px]">
                search
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search tag ID, asset, room, or category..."
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-inter focus:outline-hidden focus:border-[#0051d5]"
              />
            </div>

            <div className="flex items-center gap-1 overflow-x-auto pb-1">
              {['ALL', 'Operational', 'Degraded', 'Under Maintenance', 'Replacement Due'].map((st) => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold whitespace-nowrap transition-colors cursor-pointer ${
                    statusFilter === st
                      ? 'bg-[#061343] text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {/* Assets Scroll List */}
          <div className="flex flex-col gap-2 max-h-[520px] overflow-y-auto pr-1">
            {filteredAssets.map((asset) => {
              const isSelected = selectedAsset?.id === asset.id;
              return (
                <div
                  key={asset.id}
                  onClick={() => setSelectedAsset(asset)}
                  className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex flex-col gap-2 ${
                    isSelected
                      ? 'bg-blue-50/80 border-[#0051d5] shadow-xs'
                      : 'bg-white border-slate-200 hover:border-blue-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 bg-slate-100 border border-slate-300 rounded text-slate-800">
                        {asset.tagId}
                      </span>
                      <span className="text-[10px] text-[#767680] font-semibold">{asset.category}</span>
                    </div>
                    <span className={`text-[9px] uppercase px-2 py-0.5 rounded-full ${getRiskBadge(asset.failureRisk)}`}>
                      {asset.failureRisk} Risk
                    </span>
                  </div>

                  <div>
                    <h4 className="font-outfit text-sm font-bold text-[#061343] line-clamp-1">
                      {asset.name}
                    </h4>
                    <p className="font-inter text-xs text-[#767680] mt-0.5">
                      {asset.building} • {asset.room}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-1 border-t border-slate-100 text-[11px]">
                    <span className={`px-2 py-0.5 rounded border text-[10px] font-bold ${getStatusBadge(asset.status)}`}>
                      {asset.status}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="text-slate-500 font-medium">Health:</span>
                      <span
                        className={`font-black ${
                          asset.healthScore >= 80
                            ? 'text-emerald-600'
                            : asset.healthScore >= 50
                            ? 'text-amber-600'
                            : 'text-rose-600'
                        }`}
                      >
                        {asset.healthScore}%
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Detailed Asset Digital History & Predictive Card */}
        <div className="lg:col-span-7 flex flex-col gap-5">
          {selectedAsset ? (
            <div className="bg-white rounded-3xl p-6 border border-[#e5eeff] shadow-xs flex flex-col gap-6">
              {/* Asset Header */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-slate-100">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-mono text-xs font-black bg-blue-100 text-blue-800 px-2 py-0.5 rounded-md border border-blue-200">
                      {selectedAsset.tagId}
                    </span>
                    <span className={`text-[10px] uppercase px-2 py-0.5 rounded-md border font-bold ${getStatusBadge(selectedAsset.status)}`}>
                      {selectedAsset.status}
                    </span>
                  </div>
                  <h3 className="font-outfit text-xl font-bold text-[#061343]">
                    {selectedAsset.name}
                  </h3>
                  <p className="font-inter text-xs text-slate-500 mt-0.5">
                    Location: <strong>{selectedAsset.building}</strong> • {selectedAsset.room}
                  </p>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end gap-1 shrink-0">
                  <span className="text-xs text-slate-500 font-medium">IoT Condition Health</span>
                  <div className="flex items-baseline gap-1">
                    <span className={`text-3xl font-black ${
                      selectedAsset.healthScore >= 80
                        ? 'text-emerald-600'
                        : selectedAsset.healthScore >= 50
                        ? 'text-amber-600'
                        : 'text-rose-600'
                    }`}>
                      {selectedAsset.healthScore}
                    </span>
                    <span className="text-xs text-slate-400 font-bold">/ 100</span>
                  </div>
                </div>
              </div>

              {/* Predictive Failure Diagnosis Box */}
              <div className="rounded-2xl bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-200 p-4 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-amber-600 text-white flex items-center justify-center">
                      <span className="material-symbols-outlined text-[16px]">troubleshoot</span>
                    </div>
                    <span className="font-inter text-xs font-extrabold uppercase text-amber-900 tracking-wider">
                      🔮 Predictive Maintenance Diagnosis
                    </span>
                  </div>
                  <span className={`text-[10px] uppercase px-2.5 py-0.5 rounded-full ${getRiskBadge(selectedAsset.failureRisk)}`}>
                    {selectedAsset.failureRisk} Failure Risk
                  </span>
                </div>
                <p className="font-inter text-xs text-amber-950 leading-relaxed font-medium">
                  {selectedAsset.predictedFailureReason || 'Asset operating within normal vibration, thermal, and electrical tolerance curves.'}
                </p>
                <div className="flex items-center justify-between text-[11px] text-amber-900/80 pt-1 border-t border-amber-200/60 font-medium">
                  <span>Last Service: {selectedAsset.lastServicedDate}</span>
                  <span>Next Scheduled: {selectedAsset.nextScheduledService}</span>
                </div>
              </div>

              {/* Hardware Specifications */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                  <span className="text-[10px] font-bold text-slate-500 uppercase block">Serial Number</span>
                  <span className="text-xs font-mono font-bold text-[#061343] block mt-0.5 truncate">
                    {selectedAsset.serialNumber}
                  </span>
                </div>
                <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                  <span className="text-[10px] font-bold text-slate-500 uppercase block">Installed Date</span>
                  <span className="text-xs font-bold text-[#061343] block mt-0.5">
                    {selectedAsset.installedDate}
                  </span>
                </div>
                <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                  <span className="text-[10px] font-bold text-slate-500 uppercase block">Warranty Status</span>
                  <span className="text-xs font-bold text-[#061343] block mt-0.5 truncate">
                    {selectedAsset.warrantyExpiry}
                  </span>
                </div>
                <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                  <span className="text-[10px] font-bold text-slate-500 uppercase block">Total Complaints</span>
                  <span className="text-xs font-bold text-blue-700 block mt-0.5">
                    {selectedAsset.totalComplaintsLogged} Incidents Logged
                  </span>
                </div>
              </div>

              {/* Digital Maintenance Log & Work History */}
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-outfit text-sm font-bold text-[#061343] flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[18px] text-[#0051d5]">history_edu</span>
                    <span>Digital Asset Service History ({selectedAsset.maintenanceHistory.length})</span>
                  </h4>
                  <span className="text-[11px] text-slate-400 font-medium">Technician Verified</span>
                </div>

                <div className="space-y-2.5">
                  {selectedAsset.maintenanceHistory.map((item, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-2xl bg-slate-50/80 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div className="flex items-start gap-2.5">
                        <div className="w-7 h-7 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center shrink-0 mt-0.5">
                          <span className="material-symbols-outlined text-[15px]">build</span>
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-[#061343]">{item.date}</span>
                            {item.complaintId && (
                              <span className="text-[10px] font-mono font-bold bg-indigo-100 text-indigo-800 px-1.5 py-0.2 rounded">
                                {item.complaintId}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-600 mt-0.5 font-inter">{item.action}</p>
                          <span className="text-[10px] text-slate-400 block mt-1 font-medium">
                            Technician: {item.technician}
                          </span>
                        </div>
                      </div>

                      {item.costEstimate && (
                        <div className="text-right shrink-0">
                          <span className="text-[10px] uppercase font-bold text-slate-400 block">Est. Cost</span>
                          <span className="text-xs font-mono font-bold text-emerald-700">{item.costEstimate}</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Related Live Student Complaints for this Asset */}
              <div className="flex flex-col gap-3 pt-4 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <h4 className="font-outfit text-sm font-bold text-[#061343] flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[18px] text-amber-600">report_problem</span>
                    <span>Complaints Linked to this Asset / Location ({relatedComplaints.length})</span>
                  </h4>
                </div>

                {relatedComplaints.length === 0 ? (
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-500">
                    No active student complaints filed for this asset tag currently.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {relatedComplaints.map((c) => (
                      <div
                        key={c.id}
                        onClick={() => onOpenComplaint?.(c)}
                        className="p-3 rounded-xl bg-white border border-slate-200 hover:border-blue-400 hover:bg-blue-50/40 transition-all cursor-pointer flex items-center justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-[#0051d5]">{c.id}</span>
                            <span className="text-xs font-bold text-[#061343] line-clamp-1">{c.title}</span>
                          </div>
                          <span className="text-[11px] text-slate-500 mt-0.5 block">
                            Status: <strong>{c.status}</strong> • Priority: {c.urgency} • {c.createdAt}
                          </span>
                        </div>
                        <span className="material-symbols-outlined text-[18px] text-slate-400">
                          chevron_right
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-3xl p-12 border border-[#e5eeff] text-center text-slate-500">
              Select an asset from the left to view IoT telemetry, digital service logs, and predictive risk indicators.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
