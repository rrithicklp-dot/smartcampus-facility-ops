import React, { useState } from 'react';
import { Complaint } from '../types';
import { SatisfactionFeedbackModal } from './SatisfactionFeedbackModal';

interface IssueDetailsProps {
  complaint: Complaint;
  onBack: () => void;
  onCancelTicket?: (complaintId: string) => void;
  onInspectImage?: (imageUrl: string, caption: string) => void;
  onRateComplaint?: (complaintId: string, rating: number, feedback: string) => void;
}

export const IssueDetails: React.FC<IssueDetailsProps> = ({
  complaint,
  onBack,
  onCancelTicket,
  onInspectImage,
  onRateComplaint,
}) => {
  const [showWithdrawConfirm, setShowWithdrawConfirm] = useState(false);
  const [showContactDesk, setShowContactDesk] = useState(false);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [feedbackSuccess, setFeedbackSuccess] = useState<string | null>(null);

  const isResolved = complaint.status === 'Resolved';
  const isActive = complaint.status !== 'Resolved';

  const handleWithdraw = () => {
    if (onCancelTicket) {
      onCancelTicket(complaint.id);
    }
    setShowWithdrawConfirm(false);
    setFeedbackSuccess(`Ticket ${complaint.id} has been withdrawn.`);
    setTimeout(() => {
      onBack();
    }, 1200);
  };

  return (
    <div className="flex flex-col w-full max-w-2xl mx-auto px-4 pb-28 pt-2 gap-4">
      {/* Top Flash Pill & Status Summary */}
      <div className="flex items-center justify-between pt-1">
        <div className="inline-flex items-center gap-1.5 bg-[#dde1ff] text-[#0b1746] px-3 py-1 rounded-full shadow-2xs font-inter text-[12px] font-bold">
          <span className="material-symbols-outlined text-[15px]">confirmation_number</span>
          <span>{complaint.id}</span>
        </div>

        <div
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-inter text-[12px] font-semibold ${
            isResolved
              ? 'bg-[#ecfdf5] text-[#047857]'
              : 'bg-[#e5eeff] text-[#0051d5]'
          }`}
        >
          {isActive ? (
            <span className="w-2 h-2 rounded-full bg-[#0051d5] animate-pulse"></span>
          ) : (
            <span
              className="material-symbols-outlined text-[14px] text-[#10b981]"
              style={{ fontVariationSettings: "'FILL' 1" }}
            >
              check_circle
            </span>
          )}
          <span>{isResolved ? 'Resolved Ticket' : 'Active Ticket'}</span>
        </div>
      </div>

      {/* Primary Ticket Card */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#e5eeff] shadow-xs flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="bg-[#dde1ff] text-[#061343] font-inter text-[11px] font-bold px-2.5 py-0.5 rounded-full">
            ⚡ {complaint.category}
          </span>
          {complaint.facilityTagId && (
            <span className="bg-emerald-50 border border-emerald-300 text-emerald-800 font-mono text-[11px] font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1">
              <span className="material-symbols-outlined text-[13px] text-emerald-600">qr_code_2</span>
              <span>{complaint.facilityTagId}</span>
              {complaint.facilityAssetName && (
                <span className="font-sans font-medium text-emerald-700 ml-1">
                  • {complaint.facilityAssetName}
                </span>
              )}
            </span>
          )}
          <span className="bg-[#f8f9ff] border border-[#e5eeff] text-[#45464f] font-inter text-[11px] font-medium px-2.5 py-0.5 rounded-full flex items-center gap-1">
            <span className="material-symbols-outlined text-[13px] text-[#767680]">pin_drop</span>
            <span>{complaint.room}</span>
          </span>
        </div>

        <div>
          <h2 className="font-jakarta text-[20px] font-extrabold text-[#061343] leading-snug">
            {complaint.title}
          </h2>
          <p className="font-jakarta text-[13px] text-[#45464f] mt-1 leading-relaxed">
            {complaint.description}
          </p>
        </div>

        {/* Student Metadata Chipset */}
        <div className="bg-[#f8f9ff] border border-[#e5eeff] rounded-xl p-3 flex items-center justify-between mt-0.5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-[#061343] text-white flex items-center justify-center font-inter text-[11px] font-bold">
              {complaint.studentRollNo ? complaint.studentRollNo.slice(0, 3) : '24B'}
            </div>
            <div className="flex flex-col">
              <span className="font-inter text-[12px] font-bold text-[#061343]">
                Student {complaint.studentRollNo} ({complaint.studentName})
              </span>
              <span className="font-inter text-[11px] text-[#767680]">
                Filed {complaint.createdAt}
              </span>
            </div>
          </div>
          <span className="material-symbols-outlined text-[#0051d5] text-[20px]">verified_user</span>
        </div>
      </div>

      {/* Interactive Campus Stepper - Live Resolution Track */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#e5eeff] shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <span className="font-jakarta text-[16px] font-bold text-[#061343]">
            Live Resolution Track
          </span>
          <span className="font-inter text-[11px] font-semibold bg-[#e5eeff] text-[#0051d5] px-2.5 py-0.5 rounded-full">
            {isResolved
              ? 'Stage 4 of 4'
              : complaint.status === 'In Progress'
              ? 'Stage 3 of 4'
              : complaint.status === 'Acknowledged'
              ? 'Stage 2 of 4'
              : 'Stage 1 of 4'}
          </span>
        </div>

        <div className="relative flex flex-col space-y-4 pl-2">
          {/* Continuous Background Track Line */}
          <div className="absolute left-[19px] top-3 bottom-4 w-0.5 bg-[#d3e4fe]"></div>

          {complaint.timeline.map((step) => {
            const isCompleted = step.status === 'completed';
            const isCurrent = step.status === 'active';

            return (
              <div key={step.stageNumber} className="relative flex items-start gap-3">
                {/* Node indicator */}
                <div className="relative flex items-center justify-center z-10 shrink-0 mt-0.5">
                  {isCompleted ? (
                    <div className="w-6 h-6 rounded-full bg-[#10b981] text-white flex items-center justify-center shadow-xs">
                      <span
                        className="material-symbols-outlined text-[15px]"
                        style={{ fontVariationSettings: "'FILL' 1" }}
                      >
                        check
                      </span>
                    </div>
                  ) : isCurrent ? (
                    <div className="relative flex items-center justify-center">
                      <span className="absolute w-7 h-7 rounded-full bg-[#316bf3] opacity-35 animate-ping"></span>
                      <div className="w-6 h-6 rounded-full bg-[#0051d5] text-white flex items-center justify-center shadow-xs">
                        <span className="material-symbols-outlined text-[13px]">build</span>
                      </div>
                    </div>
                  ) : (
                    <div className="w-6 h-6 rounded-full bg-[#e5eeff] border border-[#d3e4fe] text-[#767680] flex items-center justify-center">
                      <span className="material-symbols-outlined text-[13px]">hourglass_empty</span>
                    </div>
                  )}
                </div>

                {/* Step card */}
                <div
                  className={`flex-1 flex flex-col rounded-xl p-2.5 transition-all ${
                    isCurrent
                      ? 'bg-[#eff4ff] border border-[#b4c5ff] shadow-2xs'
                      : isCompleted
                      ? 'bg-[#f8f9ff] border border-[#e5eeff]'
                      : 'bg-white border border-[#f1f5f9] opacity-70'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`font-inter text-[12px] font-bold ${
                          isCurrent
                            ? 'text-[#0051d5]'
                            : isCompleted
                            ? 'text-[#061343]'
                            : 'text-[#767680]'
                        }`}
                      >
                        {step.stageName}
                      </span>
                      {isCurrent && (
                        <span className="bg-[#0051d5] text-white text-[9px] font-extrabold px-1.5 py-0.2 rounded-full uppercase tracking-wider">
                          Active
                        </span>
                      )}
                    </div>
                    <span className="font-inter text-[11px] text-[#767680]">
                      {step.timeLabel}
                    </span>
                  </div>
                  <span className="font-jakarta text-[12px] text-[#45464f] mt-0.5">
                    {step.description}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Facilities Response Card */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#e5eeff] shadow-xs flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[#0051d5] text-[20px]">engineering</span>
            <h3 className="font-jakarta text-[16px] font-bold text-[#061343]">
              Facilities Response
            </h3>
          </div>
          <span className="bg-[#dde1ff] text-[#00174b] font-inter text-[11px] font-semibold px-2 py-0.5 rounded-md">
            Priority: {complaint.urgency.toUpperCase()}
          </span>
        </div>

        {/* Assigned Department & Technician */}
        <div className="grid grid-cols-1 gap-2">
          <div className="bg-[#f8f9ff] p-2.5 rounded-xl border border-[#e5eeff] flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-[#dde1ff] text-[#061343] flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[19px]">domain</span>
            </div>
            <div className="flex flex-col min-w-0">
              <span className="font-inter text-[10px] text-[#767680] uppercase tracking-wider font-bold">
                Assigned Department
              </span>
              <span className="font-inter text-[12px] font-semibold text-[#061343] truncate">
                {complaint.assignedDept || 'Central Facilities Dispatch'}
              </span>
            </div>
          </div>

          <div className="bg-[#f8f9ff] p-2.5 rounded-xl border border-[#e5eeff] flex items-center justify-between">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-[#dbe1ff] text-[#0051d5] flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[19px]">person_check</span>
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-inter text-[10px] text-[#767680] uppercase tracking-wider font-bold">
                  Assigned Technician
                </span>
                <span className="font-inter text-[12px] font-semibold text-[#061343] truncate">
                  {complaint.assignedTechName || 'Field Technician Queue'}{' '}
                  {complaint.assignedTechExt && (
                    <span className="text-[#0051d5] font-normal">({complaint.assignedTechExt})</span>
                  )}
                </span>
              </div>
            </div>

            <button
              onClick={() => setShowContactDesk(true)}
              className="w-8 h-8 rounded-full bg-[#0051d5] text-white flex items-center justify-center hover:opacity-90 active:scale-95 transition-all shadow-xs cursor-pointer"
              title="Call technician extension"
            >
              <span className="material-symbols-outlined text-[16px]">call</span>
            </button>
          </div>
        </div>

        {/* Latest Official Remark Callout */}
        {complaint.officialNote && (
          <div className="bg-[#061343] text-white rounded-xl p-3.5 flex flex-col gap-1 shadow-xs">
            <div className="flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[#b9c4fc] text-[16px]">
                chat_bubble_outline
              </span>
              <span className="font-inter text-[11px] font-bold text-[#b9c4fc] uppercase tracking-wider">
                Official Technician Dispatch Note
              </span>
            </div>
            <p className="font-jakarta text-[13px] text-white leading-relaxed">
              “{complaint.officialNote}”
            </p>
            <div className="flex justify-end pt-0.5">
              <span className="font-inter text-[10px] text-[#dce9ff]">
                Updated {complaint.updatedAt}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Photographic Evidence Card */}
      {complaint.imageUrl && (
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#e5eeff] shadow-xs flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[#767680] text-[19px]">
                photo_camera
              </span>
              <h3 className="font-jakarta text-[16px] font-bold text-[#061343]">Visual Evidence</h3>
            </div>
            <span className="inline-flex items-center gap-1 bg-[#10b981]/15 text-[#047857] px-2 py-0.5 rounded-full font-inter text-[11px] font-bold">
              <span className="material-symbols-outlined text-[13px]">check_circle</span>
              <span>Verified Capture</span>
            </span>
          </div>

          <div className="relative w-full rounded-xl overflow-hidden bg-[#e5eeff] border border-[#d3e4fe] shadow-2xs group">
            <img
              src={complaint.imageUrl}
              alt={complaint.imageAlt || 'Damage capture'}
              className="w-full h-48 object-cover group-hover:scale-102 transition-transform duration-300"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#061343]/80 via-transparent to-transparent pointer-events-none"></div>
            <div className="absolute bottom-2 left-3 right-3 flex items-center justify-between text-white">
              <div className="flex items-center gap-1">
                <span className="material-symbols-outlined text-[14px]">schedule</span>
                <span className="font-inter text-[11px]">{complaint.createdAt}</span>
              </div>
              <button
                onClick={() =>
                  onInspectImage?.(
                    complaint.imageUrl!,
                    `${complaint.id} - ${complaint.room} (${complaint.category})`
                  )
                }
                className="bg-white/90 hover:bg-white text-[#061343] font-inter text-[11px] font-bold px-3 py-1 rounded-full backdrop-blur-md flex items-center gap-1 active:scale-95 transition-all shadow-xs cursor-pointer"
              >
                <span className="material-symbols-outlined text-[14px]">visibility</span>
                <span>Inspect</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Activity Log */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#e5eeff] shadow-xs flex flex-col gap-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[#0051d5] text-[19px]">
              notifications_active
            </span>
            <h3 className="font-jakarta text-[16px] font-bold text-[#061343]">Activity Log</h3>
          </div>
          <span className="font-inter text-[11px] text-[#767680] font-medium">
            {complaint.activityLog.length} Events
          </span>
        </div>

        <div className="space-y-2">
          {complaint.activityLog.map((log) => (
            <div
              key={log.id}
              className="flex items-start gap-2.5 p-2.5 rounded-xl bg-[#f8f9ff] border border-[#e5eeff]"
            >
              <span className="text-[17px] leading-none pt-0.5">🔔</span>
              <div className="flex-1 flex flex-col">
                <span className="font-inter text-[12px] font-bold text-[#061343]">{log.title}</span>
                <span className="font-jakarta text-[11px] text-[#45464f] mt-0.5">
                  {log.description}
                </span>
                <span className="font-inter text-[10px] text-[#0051d5] font-semibold mt-1">
                  {log.timestamp}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Student Satisfaction Feedback Section */}
      {isResolved && (
        <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col gap-3 animate-fadeIn">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-amber-500 text-white flex items-center justify-center">
                <span className="material-symbols-outlined text-[18px]">reviews</span>
              </div>
              <div>
                <h4 className="font-outfit text-sm font-bold text-[#061343]">
                  Student Resolution Sign-Off & Feedback
                </h4>
                <p className="font-inter text-xs text-amber-800">
                  {complaint.satisfactionRating
                    ? `You rated this resolution ${complaint.satisfactionRating} out of 5 stars`
                    : 'How satisfied are you with this repair? Your rating evaluates technician performance.'}
                </p>
              </div>
            </div>

            {complaint.satisfactionRating ? (
              <div className="flex items-center gap-0.5 text-amber-500 bg-white px-2 py-1 rounded-lg border border-amber-200">
                {[1, 2, 3, 4, 5].map((star) => (
                  <span
                    key={star}
                    className="material-symbols-outlined text-[16px]"
                    style={{
                      fontVariationSettings:
                        star <= (complaint.satisfactionRating || 0) ? "'FILL' 1" : "'FILL' 0",
                    }}
                  >
                    star
                  </span>
                ))}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowFeedbackModal(true)}
                className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-inter text-xs font-bold transition-all shadow-xs cursor-pointer shrink-0"
              >
                Rate Service
              </button>
            )}
          </div>

          {complaint.satisfactionFeedback && (
            <div className="bg-white/80 p-3 rounded-xl border border-amber-200/80 text-xs text-[#061343] italic font-inter">
              "{complaint.satisfactionFeedback}"
            </div>
          )}
        </div>
      )}

      {/* Bottom Action Buttons */}
      <div className="pt-2 flex flex-col gap-2">
        <button
          onClick={() => setShowContactDesk(true)}
          className="w-full h-12 rounded-xl bg-[#0051d5] hover:bg-[#316bf3] text-white font-inter text-[13px] font-bold flex items-center justify-center gap-1.5 shadow-xs active:scale-[0.98] transition-all cursor-pointer"
        >
          <span className="material-symbols-outlined text-[19px]">support_agent</span>
          <span>Contact Facility Desk</span>
        </button>

        {isActive && (
          <button
            onClick={() => setShowWithdrawConfirm(true)}
            className="w-full h-12 rounded-xl bg-[#ffdad6]/60 border border-[#ffdad6] text-[#ba1a1a] hover:bg-[#ffdad6] font-inter text-[13px] font-bold flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all cursor-pointer"
          >
            <span className="material-symbols-outlined text-[19px]">cancel</span>
            <span>Cancel / Withdraw Ticket</span>
          </button>
        )}
      </div>

      {/* Withdraw Ticket Confirmation Dialog */}
      {showWithdrawConfirm && (
        <div className="fixed inset-0 z-50 bg-[#061343]/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-5 max-w-sm w-full shadow-2xl flex flex-col gap-3">
            <div className="w-11 h-11 rounded-full bg-[#ffdad6] text-[#ba1a1a] flex items-center justify-center">
              <span className="material-symbols-outlined text-[24px]">warning</span>
            </div>
            <div>
              <h4 className="font-jakarta text-[17px] font-bold text-[#061343]">
                Withdraw Ticket {complaint.id}?
              </h4>
              <p className="font-jakarta text-[13px] text-[#45464f] mt-1">
                Are you sure you want to cancel this complaint? Current technician dispatch and work orders will be halted.
              </p>
            </div>
            <div className="flex items-center gap-2 pt-2">
              <button
                onClick={() => setShowWithdrawConfirm(false)}
                className="flex-1 h-11 rounded-xl bg-[#e5eeff] text-[#061343] font-inter text-[12px] font-bold hover:bg-[#d3e4fe] cursor-pointer"
              >
                Keep Ticket
              </button>
              <button
                onClick={handleWithdraw}
                className="flex-1 h-11 rounded-xl bg-[#ba1a1a] text-white font-inter text-[12px] font-bold hover:bg-[#93000a] cursor-pointer"
              >
                Yes, Withdraw
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Contact Helpdesk Modal */}
      {showContactDesk && (
        <div className="fixed inset-0 z-50 bg-[#061343]/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-5 max-w-sm w-full shadow-2xl flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-[#0051d5] text-white flex items-center justify-center">
                  <span className="material-symbols-outlined text-[20px]">headset_mic</span>
                </div>
                <div>
                  <h4 className="font-jakarta text-[15px] font-bold text-[#061343]">
                    Campus Facility Desk
                  </h4>
                  <span className="font-inter text-[11px] text-[#0051d5] font-semibold">
                    Ticket Reference: {complaint.id}
                  </span>
                </div>
              </div>
              <button
                onClick={() => setShowContactDesk(false)}
                className="text-[#767680] hover:text-[#061343]"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <div className="flex flex-col gap-2 bg-[#f8f9ff] border border-[#e5eeff] p-3 rounded-xl">
              <div className="flex items-center justify-between text-[12px]">
                <span className="text-[#45464f] font-inter">Helpdesk Hotline:</span>
                <a
                  href="tel:1800226787"
                  className="text-[#0051d5] font-bold hover:underline font-mono"
                >
                  1800-CAMPUS-FIX (Ext 400)
                </a>
              </div>
              <div className="flex items-center justify-between text-[12px]">
                <span className="text-[#45464f] font-inter">Assigned Desk:</span>
                <span className="text-[#061343] font-semibold">{complaint.assignedDept}</span>
              </div>
              <div className="flex items-center justify-between text-[12px]">
                <span className="text-[#45464f] font-inter">Field Tech Line:</span>
                <span className="text-[#0051d5] font-bold font-mono">
                  {complaint.assignedTechExt || 'Ext 402'}
                </span>
              </div>
            </div>

            <p className="font-jakarta text-[11px] text-[#45464f]">
              Operating hours: 24/7 emergency dispatch for power, fire hazards, and active water leaks.
            </p>

            <button
              onClick={() => {
                setShowContactDesk(false);
                setFeedbackSuccess('Connecting to campus VoIP operator...');
                setTimeout(() => setFeedbackSuccess(null), 3000);
              }}
              className="w-full h-11 rounded-xl bg-[#0051d5] text-white font-inter text-[12px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[17px]">call</span>
              <span>Connect Call Now</span>
            </button>
          </div>
        </div>
      )}

      {/* Satisfaction Feedback Modal */}
      <SatisfactionFeedbackModal
        isOpen={showFeedbackModal}
        complaint={complaint}
        onClose={() => setShowFeedbackModal(false)}
        onSubmitFeedback={(rating, feedback) => {
          if (onRateComplaint) {
            onRateComplaint(complaint.id, rating, feedback);
          }
          setFeedbackSuccess('Thank you! Your feedback has been recorded.');
          setTimeout(() => setFeedbackSuccess(null), 3000);
        }}
      />

      {/* Success feedback toast */}
      {feedbackSuccess && (
        <div className="fixed bottom-20 inset-x-4 max-w-sm mx-auto z-50 bg-[#061343] text-white p-3.5 rounded-xl shadow-xl flex items-center gap-2.5">
          <span className="material-symbols-outlined text-[#6ffbbe] text-[20px]">
            check_circle
          </span>
          <span className="font-inter text-[12px] font-semibold">{feedbackSuccess}</span>
        </div>
      )}
    </div>
  );
};
