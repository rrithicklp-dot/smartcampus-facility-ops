import React, { useState } from 'react';
import { Complaint, ComplaintStatus } from '../types';

interface AdminComplaintModalProps {
  complaint: Complaint;
  onClose: () => void;
  onUpdateComplaint: (updated: Complaint) => void;
  onInspectImage?: (imageUrl: string, caption: string) => void;
}

export const AdminComplaintModal: React.FC<AdminComplaintModalProps> = ({
  complaint,
  onClose,
  onUpdateComplaint,
  onInspectImage,
}) => {
  const [status, setStatus] = useState<ComplaintStatus>(complaint.status);
  const [assignedDept, setAssignedDept] = useState(
    complaint.assignedDept || 'Electrical Department - Campus Facilities'
  );
  const [assignedTechName, setAssignedTechName] = useState(
    complaint.assignedTechName || 'Ramesh Kumar'
  );
  const [assignedTechExt, setAssignedTechExt] = useState(complaint.assignedTechExt || 'Ext #402');
  const [officialNote, setOfficialNote] = useState(
    complaint.officialNote || 'Inspection scheduled. Work order issued to maintenance field team.'
  );
  const [saving, setSaving] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    const now = new Date();
    const timeStr = `Today, ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;

    let progressPercent = 25;
    if (status === 'Acknowledged') progressPercent = 50;
    if (status === 'In Progress') progressPercent = 75;
    if (status === 'Resolved') progressPercent = 100;

    // Update timeline stages based on new status
    const updatedTimeline = complaint.timeline.map((step) => {
      if (status === 'Submitted') {
        if (step.stageNumber === 1) return { ...step, status: 'active' as const, timeLabel: 'Now' };
        return { ...step, status: 'pending' as const };
      }
      if (status === 'Acknowledged') {
        if (step.stageNumber === 1) return { ...step, status: 'completed' as const };
        if (step.stageNumber === 2) return { ...step, status: 'active' as const, timeLabel: timeStr };
        return { ...step, status: 'pending' as const };
      }
      if (status === 'In Progress') {
        if (step.stageNumber <= 2) return { ...step, status: 'completed' as const };
        if (step.stageNumber === 3)
          return {
            ...step,
            status: 'active' as const,
            timeLabel: timeStr,
            description: officialNote || 'Field technician on-site performing maintenance.',
          };
        return { ...step, status: 'pending' as const };
      }
      if (status === 'Resolved') {
        return {
          ...step,
          status: 'completed' as const,
          timeLabel: step.timeLabel === 'Pending' ? timeStr : step.timeLabel,
        };
      }
      return step;
    });

    const newActivityLogItem = {
      id: `act-${Date.now()}`,
      title: `Status Changed to ${status}`,
      description: `Updated by Admin: "${officialNote}" (Tech: ${assignedTechName})`,
      timestamp: timeStr,
    };

    const updatedComplaint: Complaint = {
      ...complaint,
      status,
      assignedDept,
      assignedTechName,
      assignedTechExt,
      officialNote,
      progressPercent,
      updatedAt: timeStr,
      timeline: updatedTimeline,
      activityLog: [newActivityLogItem, ...complaint.activityLog],
    };

    setTimeout(() => {
      setSaving(false);
      onUpdateComplaint(updatedComplaint);
      onClose();
    }, 300);
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#061343]/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl w-full max-w-xl max-h-[92vh] overflow-y-auto shadow-2xl border border-[#e5eeff] flex flex-col my-auto">
        {/* Modal Header */}
        <div className="sticky top-0 bg-white/95 backdrop-blur-md px-5 py-4 border-b border-[#e5eeff] flex items-center justify-between z-10">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#061343] text-white flex items-center justify-center">
              <span className="material-symbols-outlined text-[22px] text-[#b9c4fc]">
                edit_document
              </span>
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <span className="font-jakarta text-[17px] font-bold text-[#061343]">
                  Manage Complaint
                </span>
                <span className="bg-[#dde1ff] text-[#061343] font-inter text-[11px] font-bold px-2 py-0.5 rounded-md">
                  {complaint.id}
                </span>
              </div>
              <span className="font-inter text-[11px] text-[#45464f]">
                Filed by {complaint.studentName} ({complaint.studentRollNo})
              </span>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#767680] hover:bg-[#e5eeff] hover:text-[#061343] transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSave} className="p-5 flex flex-col gap-4">
          {/* Complaint Summary Card */}
          <div className="bg-[#f8f9ff] border border-[#e5eeff] rounded-xl p-3.5 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="bg-[#e5eeff] text-[#0051d5] font-inter text-[11px] font-bold px-2 py-0.5 rounded-md">
                  {complaint.category}
                </span>
                <span className="font-inter text-[12px] font-bold text-[#061343] flex items-center gap-1">
                  <span className="material-symbols-outlined text-[14px] text-[#767680]">
                    pin_drop
                  </span>
                  {complaint.room}
                </span>
              </div>
              <span className="font-inter text-[10px] text-[#767680]">{complaint.createdAt}</span>
            </div>

            <h4 className="font-jakarta text-[14px] font-bold text-[#061343]">{complaint.title}</h4>
            <p className="font-jakarta text-[12px] text-[#45464f] leading-relaxed">
              {complaint.description}
            </p>

            {/* Evidence Photo Preview */}
            {complaint.imageUrl && (
              <div className="flex items-center gap-3 pt-1">
                <img
                  src={complaint.imageUrl}
                  alt="Complaint Evidence"
                  className="w-16 h-16 rounded-lg object-cover border border-[#d3e4fe] cursor-pointer hover:opacity-90"
                  onClick={() =>
                    onInspectImage?.(
                      complaint.imageUrl!,
                      `${complaint.id} - ${complaint.room} (${complaint.category})`
                    )
                  }
                  referrerPolicy="no-referrer"
                />
                <div className="flex flex-col">
                  <span className="font-inter text-[11px] font-bold text-[#061343]">
                    Visual Evidence Attached
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onInspectImage?.(
                        complaint.imageUrl!,
                        `${complaint.id} - ${complaint.room} (${complaint.category})`
                      )
                    }
                    className="text-[11px] font-inter text-[#0051d5] font-semibold hover:underline flex items-center gap-1 text-left mt-0.5"
                  >
                    <span className="material-symbols-outlined text-[13px]">zoom_in</span>
                    <span>Click to inspect full image</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Status Selector */}
          <div className="flex flex-col gap-1.5">
            <label className="font-inter text-[12px] font-bold text-[#061343] flex items-center gap-1">
              <span>Status Level</span>
              <span className="text-[#ba1a1a]">*</span>
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(['Submitted', 'Acknowledged', 'In Progress', 'Resolved'] as ComplaintStatus[]).map(
                (st) => {
                  const isCurrent = status === st;
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatus(st)}
                      className={`py-2 px-2.5 rounded-xl font-inter text-[12px] font-bold transition-all border cursor-pointer ${
                        isCurrent
                          ? st === 'Resolved'
                            ? 'bg-[#047857] text-white border-[#047857] shadow-xs'
                            : st === 'In Progress'
                            ? 'bg-[#0051d5] text-white border-[#0051d5] shadow-xs'
                            : 'bg-[#061343] text-white border-[#061343] shadow-xs'
                          : 'bg-white text-[#45464f] border-[#e5eeff] hover:bg-[#e5eeff]'
                      }`}
                    >
                      {st}
                    </button>
                  );
                }
              )}
            </div>
          </div>

          {/* Assigned Department */}
          <div className="flex flex-col gap-1.5">
            <label className="font-inter text-[12px] font-bold text-[#061343]">
              Assigned Department
            </label>
            <select
              value={assignedDept}
              onChange={(e) => setAssignedDept(e.target.value)}
              className="bg-[#f8f9ff] border border-[#e5eeff] rounded-xl px-3 py-2 font-inter text-[13px] text-[#061343] font-semibold focus:outline-hidden focus:border-[#0051d5]"
            >
              <option value="Electrical Department - Campus Facilities">
                Electrical Department - Campus Facilities
              </option>
              <option value="Network Operations Center (NOC)">
                Network Operations Center (NOC)
              </option>
              <option value="Campus Plumbing Services">Campus Plumbing Services</option>
              <option value="Housekeeping & Environmental Sanitation">
                Housekeeping & Environmental Sanitation
              </option>
              <option value="AV & Media Support Services">AV & Media Support Services</option>
              <option value="Campus Security & Civil Maintenance">
                Campus Security & Civil Maintenance
              </option>
            </select>
          </div>

          {/* Assigned Technician & Extension */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <label className="font-inter text-[12px] font-bold text-[#061343]">
                Assigned Technician / Lead
              </label>
              <input
                type="text"
                value={assignedTechName}
                onChange={(e) => setAssignedTechName(e.target.value)}
                placeholder="e.g. Ramesh Kumar"
                className="bg-[#f8f9ff] border border-[#e5eeff] rounded-xl px-3 py-2 font-inter text-[13px] text-[#061343] font-semibold focus:outline-hidden focus:border-[#0051d5]"
                required
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="font-inter text-[12px] font-bold text-[#061343]">
                Extension / Contact
              </label>
              <input
                type="text"
                value={assignedTechExt}
                onChange={(e) => setAssignedTechExt(e.target.value)}
                placeholder="e.g. Ext #402"
                className="bg-[#f8f9ff] border border-[#e5eeff] rounded-xl px-3 py-2 font-inter text-[13px] text-[#061343] font-semibold focus:outline-hidden focus:border-[#0051d5]"
              />
            </div>
          </div>

          {/* Remarks / Official Note */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label className="font-inter text-[12px] font-bold text-[#061343]">
                Remarks / Official Technician Note
              </label>
              <span className="font-inter text-[11px] text-[#0051d5] font-semibold">
                Visible to student
              </span>
            </div>
            <textarea
              rows={3}
              value={officialNote}
              onChange={(e) => setOfficialNote(e.target.value)}
              placeholder="Provide technician diagnosis, replacement parts details, or completion report..."
              className="bg-[#f8f9ff] border border-[#e5eeff] rounded-xl p-3 font-jakarta text-[13px] text-[#061343] focus:outline-hidden focus:border-[#0051d5] resize-none leading-relaxed"
              required
            />
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#e5eeff]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-[#e5eeff] text-[#45464f] hover:text-[#061343] font-inter text-[12px] font-bold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 bg-[#0051d5] hover:bg-[#316bf3] text-white rounded-xl font-inter text-[12px] font-bold flex items-center gap-1.5 shadow-sm active:scale-95 transition-all cursor-pointer disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-[17px]">save</span>
              <span>{saving ? 'Updating...' : 'Update Complaint'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
