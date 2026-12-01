import React, { useState } from 'react';
import { Complaint } from '../types';

interface TicketGeneratedModalProps {
  complaint: Complaint;
  onClose: () => void;
  onTrackStatus: (complaint: Complaint) => void;
}

export const TicketGeneratedModal: React.FC<TicketGeneratedModalProps> = ({
  complaint,
  onClose,
  onTrackStatus,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopyId = () => {
    navigator.clipboard.writeText(complaint.id);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
      <div className="bg-white rounded-3xl max-w-md w-full overflow-hidden shadow-2xl border border-slate-200 animate-scaleUp">
        {/* Top Header Banner */}
        <div className="bg-gradient-to-br from-[#061343] via-[#0b1c54] to-[#0051d5] text-white p-6 text-center relative overflow-hidden">
          <div className="w-16 h-16 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center mx-auto mb-3 shadow-lg">
            <span className="material-symbols-outlined text-[36px] text-emerald-400">
              task_alt
            </span>
          </div>

          <span className="inline-flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-widest px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 mb-2">
            Auto-Dispatched Successfully
          </span>

          <h2 className="font-outfit text-2xl font-black tracking-tight text-white">
            Complaint Registered
          </h2>
          <p className="text-xs text-[#b9c4fc] mt-1 font-inter">
            Routed to designated department with SLA deadline timer.
          </p>

          <button
            onClick={onClose}
            className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>

        {/* Digital Ticket Pass Card */}
        <div className="p-5 space-y-4">
          <div className="bg-[#f4f7fd] rounded-2xl p-4 border border-[#d6e0f5] relative">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div>
                <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">
                  Unique Report ID
                </span>
                <span className="font-mono text-xl font-black text-[#061343]">
                  {complaint.id}
                </span>
              </div>
              <button
                type="button"
                onClick={handleCopyId}
                className="px-2.5 py-1 text-xs font-bold text-[#0051d5] bg-white rounded-lg border border-[#c4d4f7] hover:bg-blue-50 transition-all flex items-center gap-1 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[14px]">
                  {copied ? 'check' : 'content_copy'}
                </span>
                <span>{copied ? 'Copied!' : 'Copy'}</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-3 text-xs font-inter">
              {complaint.facilityTagId && (
                <div className="col-span-2 bg-blue-50/80 border border-blue-200 rounded-xl p-2.5 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-[18px] text-[#0051d5]">qr_code_2</span>
                    <div>
                      <span className="text-[10px] text-blue-700 font-bold uppercase tracking-wider block">
                        Facility Tag
                      </span>
                      <span className="font-mono text-xs font-bold text-[#061343]">
                        {complaint.facilityTagId}
                      </span>
                    </div>
                  </div>
                  {complaint.facilityAssetName && (
                    <span className="text-[11px] font-semibold text-blue-900 max-w-[180px] text-right truncate">
                      {complaint.facilityAssetName}
                    </span>
                  )}
                </div>
              )}

              <div>
                <span className="text-[10px] text-slate-500 font-bold uppercase block">
                  Category
                </span>
                <span className="font-bold text-[#061343]">{complaint.category}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 font-bold uppercase block">
                  Priority
                </span>
                <span
                  className={`inline-block font-extrabold text-[10px] uppercase px-2 py-0.5 rounded-md ${
                    complaint.urgency === 'critical'
                      ? 'bg-red-500 text-white'
                      : complaint.urgency === 'high'
                      ? 'bg-amber-500 text-white'
                      : 'bg-blue-500 text-white'
                  }`}
                >
                  {complaint.urgency}
                </span>
              </div>
              <div className="col-span-2">
                <span className="text-[10px] text-slate-500 font-bold uppercase block">
                  Auto-Dispatched Department
                </span>
                <span className="font-bold text-[#0051d5] block">
                  {complaint.assignedDept || 'Electrical Maintenance Wing'}
                </span>
                {complaint.assignedHodName && (
                  <span className="text-[11px] text-slate-600 block mt-0.5">
                    Lead HOD: <strong>{complaint.assignedHodName}</strong>
                  </span>
                )}
              </div>
              <div>
                <span className="text-[10px] text-slate-500 font-bold uppercase block">
                  Resolution Target SLA
                </span>
                <span className="font-extrabold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded inline-block">
                  {complaint.targetSlaHours || 6} Hours
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 font-bold uppercase block">
                  Location
                </span>
                <span className="font-semibold text-slate-700 truncate block">
                  {complaint.building}
                </span>
              </div>
            </div>

            {/* Visual Barcode & QR Stamp */}
            <div className="mt-4 pt-3 border-t border-dashed border-slate-300 flex items-center justify-between">
              <div className="flex flex-col">
                <div className="flex gap-1 h-6 items-center">
                  {[4, 2, 6, 2, 8, 4, 3, 7, 2, 5, 2, 6, 4, 8, 2, 4, 7, 3, 5].map((w, i) => (
                    <span
                      key={i}
                      className="bg-[#061343] inline-block h-full"
                      style={{ width: `${w}px` }}
                    ></span>
                  ))}
                </div>
                <span className="text-[9px] font-mono text-slate-400 mt-0.5">
                  SMARTCAMPUS-VERIFIED-GATEPASS
                </span>
              </div>

              <div className="w-11 h-11 bg-white border border-slate-300 rounded-lg p-1 flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[24px] text-[#061343]">
                  qr_code_2
                </span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 font-bold text-xs transition-colors cursor-pointer"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => onTrackStatus(complaint)}
              className="flex-2 py-2.5 rounded-xl bg-[#0051d5] hover:bg-[#003da6] text-white font-bold text-xs transition-all shadow-md flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <span>Live Status Tracking</span>
              <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
