import React, { useState } from 'react';
import { Complaint } from '../types';

interface SatisfactionFeedbackModalProps {
  isOpen: boolean;
  complaint: Complaint;
  onClose: () => void;
  onSubmitFeedback: (rating: number, comment: string) => Promise<void> | void;
}

export const SatisfactionFeedbackModal: React.FC<SatisfactionFeedbackModalProps> = ({
  isOpen,
  complaint,
  onClose,
  onSubmitFeedback,
}) => {
  const [rating, setRating] = useState<number>(complaint.satisfactionRating || 5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [feedback, setFeedback] = useState<string>(complaint.satisfactionFeedback || '');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (rating < 1) return;
    setSubmitting(true);
    try {
      await onSubmitFeedback(rating, feedback);
      setSubmitted(true);
      setTimeout(() => {
        onClose();
      }, 1200);
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const getRatingLabel = (val: number) => {
    switch (val) {
      case 5:
        return 'Excellent! Problem completely solved promptly.';
      case 4:
        return 'Good resolution, timely service.';
      case 3:
        return 'Acceptable, but had minor delays.';
      case 2:
        return 'Needs improvement, issue reoccurred or took too long.';
      case 1:
        return 'Poor service, issue unresolved or unsatisfactory.';
      default:
        return 'Select your rating';
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#061343]/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
      <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-[#dbe1ff] flex flex-col gap-4 relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-[#767680] hover:text-[#061343] p-1 rounded-full hover:bg-slate-100 transition-colors"
        >
          <span className="material-symbols-outlined text-[20px]">close</span>
        </button>

        {submitted ? (
          <div className="py-8 flex flex-col items-center justify-center text-center gap-3">
            <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
              <span className="material-symbols-outlined text-[32px]">thumb_up</span>
            </div>
            <h3 className="font-outfit text-xl font-bold text-[#061343]">
              Thank You for Your Feedback!
            </h3>
            <p className="font-inter text-xs text-[#45464f] max-w-xs">
              Your rating helps improve campus facilities response times and technician evaluation.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-500 flex items-center justify-center shrink-0 border border-amber-200">
                <span className="material-symbols-outlined text-[24px]">grade</span>
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#0051d5]">
                  Post-Resolution Verification
                </span>
                <h3 className="font-outfit text-lg font-bold text-[#061343]">
                  Rate Facilities Service
                </h3>
              </div>
            </div>

            <div className="bg-[#f8f9ff] border border-[#e5eeff] p-3 rounded-2xl">
              <div className="text-xs font-semibold text-[#061343]">{complaint.title}</div>
              <div className="text-[11px] text-[#767680] mt-0.5">
                Ticket {complaint.id} • {complaint.assignedDept || 'Facilities Maintenance'}
              </div>
            </div>

            {/* Star Rating Selector */}
            <div className="flex flex-col items-center justify-center gap-1.5 py-2">
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => {
                  const active = (hoverRating || rating) >= star;
                  return (
                    <button
                      key={star}
                      type="button"
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(0)}
                      onClick={() => setRating(star)}
                      className="p-1 text-3xl focus:outline-hidden transition-transform active:scale-125 cursor-pointer"
                    >
                      <span
                        className={`material-symbols-outlined text-[36px] transition-colors ${
                          active ? 'text-amber-400' : 'text-slate-300'
                        }`}
                        style={{ fontVariationSettings: active ? "'FILL' 1" : "'FILL' 0" }}
                      >
                        star
                      </span>
                    </button>
                  );
                })}
              </div>
              <span className="text-xs font-semibold text-[#0051d5] min-h-[18px] text-center">
                {getRatingLabel(hoverRating || rating)}
              </span>
            </div>

            {/* Comment Area */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-[#061343] flex items-center justify-between">
                <span>Comments or Technician Feedback (Optional)</span>
                <span className="text-[10px] text-[#767680]">Student sign-off</span>
              </label>
              <textarea
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder="Was the work done cleanly? Did the technician arrive on time? Any remaining issues?"
                rows={3}
                className="w-full text-xs font-inter p-3 rounded-xl border border-[#d3e4fe] focus:border-[#0051d5] focus:outline-hidden resize-none bg-slate-50/50"
              />
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 h-10 rounded-xl bg-slate-100 text-slate-700 font-inter text-xs font-bold hover:bg-slate-200 transition-colors"
              >
                Skip / Later
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 h-10 rounded-xl bg-[#0051d5] hover:bg-[#003da5] text-white font-inter text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-1.5 disabled:opacity-60"
              >
                {submitting ? (
                  <span>Submitting...</span>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-[16px]">check</span>
                    <span>Submit Rating</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
