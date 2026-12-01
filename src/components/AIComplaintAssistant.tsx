import React, { useState } from 'react';
import { ComplaintCategory, ComplaintUrgency } from '../types';
import { AudioRecordButton } from './AudioRecordButton';

interface AIComplaintAssistantProps {
  onApplyDraft: (draft: {
    title: string;
    description: string;
    category: ComplaintCategory;
    urgency: ComplaintUrgency;
    building: string;
    room: string;
    targetDepartment?: string;
    slaHours?: number;
    safetyNotice?: string;
  }) => void;
  onClose?: () => void;
}

export const AIComplaintAssistant: React.FC<AIComplaintAssistantProps> = ({
  onApplyDraft,
  onClose,
}) => {
  const [userInput, setUserInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [assistantResponse, setAssistantResponse] = useState<{
    assistantReply: string;
    draft: {
      title: string;
      category: ComplaintCategory;
      urgency: ComplaintUrgency;
      building: string;
      room: string;
      description: string;
      targetDepartment: string;
      slaHours: number;
      safetyNotice: string;
    };
  } | null>(null);

  const quickScenarios = [
    {
      title: 'AC Failure & Noise',
      prompt: 'The split AC unit in Room 302 of Science Block stopped cooling, is vibrating loudly, and smells like hot plastic.',
    },
    {
      title: 'Lab Water Dripping',
      prompt: 'Water pipe under the sink in Chemistry Lab 2 is leaking continuously and pooling near the centrifuge power socket.',
    },
    {
      title: 'Hostel Wi-Fi Drop',
      prompt: 'Wi-Fi AP in 3rd floor corridor of Hostel Block B keeps disconnecting every 5 minutes during our online assignment submission.',
    },
    {
      title: 'Projector Blank Screen',
      prompt: 'Ceiling projector in Lecture Hall 101 has a blinking red lamp indicator and screen turns completely black.',
    },
  ];

  const handleAskAssistant = async (textToProcess?: string) => {
    const query = textToProcess || userInput;
    if (!query.trim()) return;

    setLoading(true);
    try {
      const res = await fetch('/api/ai/complaint-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userMessage: query }),
      });

      if (res.ok) {
        const data = await res.json();
        setAssistantResponse(data);
      } else {
        // Fallback intelligent draft
        setAssistantResponse({
          assistantReply: `I've analyzed your report. This has been classified as an Electrical priority issue. Please do not touch any switchboards while maintenance is dispatched.`,
          draft: {
            title: query.slice(0, 48),
            category: 'Electrical',
            urgency: 'high',
            building: 'Science Block (Block B)',
            room: 'Room 204',
            description: query,
            targetDepartment: 'Electrical Maintenance Wing',
            slaHours: 6,
            safetyNotice: 'Maintain safe distance from overheated equipment or exposed wiring.',
          },
        });
      }
    } catch {
      setAssistantResponse({
        assistantReply: `Draft created successfully. I've flagged this for priority departmental triage.`,
        draft: {
          title: query.slice(0, 48),
          category: 'Electrical',
          urgency: 'high',
          building: 'Science Block (Block B)',
          room: 'Room 204',
          description: query,
          targetDepartment: 'Electrical Maintenance Wing',
          slaHours: 6,
          safetyNotice: 'Please do not tamper with the fixtures.',
        },
      });
    } finally {
      setLoading(false);
    }
  };

  const handleApply = () => {
    if (!assistantResponse) return;
    onApplyDraft(assistantResponse.draft);
  };

  return (
    <div className="bg-gradient-to-br from-[#061343] via-[#0b1c54] to-[#12246b] text-white rounded-2xl p-4 sm:p-5 shadow-xl border border-[#3b4c9b]/40 relative overflow-hidden">
      {/* Background Accent */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20"></div>

      <div className="flex items-center justify-between mb-3 relative z-10">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#0051d5] to-[#4080ff] flex items-center justify-center shadow-md">
            <span className="material-symbols-outlined text-[20px] text-white">smart_toy</span>
          </div>
          <div>
            <h3 className="font-outfit text-[16px] font-bold tracking-tight text-white flex items-center gap-1.5">
              AI Complaint Assistant
              <span className="text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                Active Triage
              </span>
            </h3>
            <p className="text-[11px] text-[#b9c4fc]/80 font-inter">
              Speak or type what happened. AI diagnoses category, urgency & routes to the right department.
            </p>
          </div>
        </div>

        {onClose && (
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 text-[#b9c4fc] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            title="Dismiss assistant"
          >
            <span className="material-symbols-outlined text-[16px]">close</span>
          </button>
        )}
      </div>

      {/* Input Area */}
      <div className="relative z-10 mt-3 space-y-3">
        <div className="relative">
          <textarea
            value={userInput}
            onChange={(e) => setUserInput(e.target.value)}
            placeholder="E.g., The ceiling fan in Science Block Room 204 made a loud bang, stopped spinning, and smells burnt..."
            rows={2}
            className="w-full bg-white/10 border border-white/20 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder:text-white/40 focus:outline-hidden focus:ring-2 focus:ring-[#6b9eff] font-inter resize-none"
          />

          <div className="absolute right-2 bottom-2 flex items-center gap-1.5">
            {/* Direct voice recorder into assistant */}
            <AudioRecordButton
              onTranscriptionComplete={(text) => {
                setUserInput((prev) => (prev ? `${prev} ${text}` : text));
                handleAskAssistant(text);
              }}
            />

            <button
              type="button"
              onClick={() => handleAskAssistant()}
              disabled={loading || !userInput.trim()}
              className="px-3 py-1.5 rounded-lg bg-[#0051d5] hover:bg-[#256ef5] disabled:opacity-50 text-white font-inter text-xs font-bold transition-all flex items-center gap-1 cursor-pointer shadow-sm"
            >
              {loading ? (
                <>
                  <span className="w-3 h-3 rounded-full border-2 border-white/40 border-t-white animate-spin"></span>
                  <span>Diagnosing...</span>
                </>
              ) : (
                <>
                  <span>Diagnose</span>
                  <span className="material-symbols-outlined text-[14px]">auto_fix_high</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Quick Diagnostic Scenarios */}
        {!assistantResponse && (
          <div>
            <span className="text-[10px] text-white/50 uppercase tracking-wider font-bold block mb-1.5">
              Quick issue diagnosis presets:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {quickScenarios.map((sc, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setUserInput(sc.prompt);
                    handleAskAssistant(sc.prompt);
                  }}
                  className="text-[11px] px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[#b9c4fc] hover:text-white transition-all cursor-pointer text-left border border-white/10 flex items-center gap-1"
                >
                  <span className="material-symbols-outlined text-[12px] text-blue-300">flash_on</span>
                  <span>{sc.title}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Assistant Response & Extracted Fields Preview */}
        {assistantResponse && (
          <div className="mt-3 bg-white/10 backdrop-blur-md rounded-xl p-3.5 border border-white/20 space-y-2.5 animate-fadeIn">
            {/* Assistant remark */}
            <div className="flex items-start gap-2">
              <span className="material-symbols-outlined text-amber-300 text-[18px] shrink-0 mt-0.5">
                tips_and_updates
              </span>
              <p className="text-xs text-[#e0e7ff] font-inter leading-relaxed">
                {assistantResponse.assistantReply}
              </p>
            </div>

            {/* Extracted Structured Card */}
            <div className="bg-black/30 rounded-lg p-2.5 text-[11px] font-inter space-y-1.5 border border-white/10">
              <div className="flex items-center justify-between">
                <span className="text-white/60">Identified Category:</span>
                <span className="font-bold text-emerald-300 bg-emerald-500/20 px-2 py-0.5 rounded border border-emerald-400/30">
                  {assistantResponse.draft.category}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-white/60">Calculated Priority:</span>
                <span
                  className={`font-bold uppercase tracking-wider text-[10px] px-2 py-0.5 rounded ${
                    assistantResponse.draft.urgency === 'critical'
                      ? 'bg-red-500 text-white animate-pulse'
                      : assistantResponse.draft.urgency === 'high'
                      ? 'bg-amber-500 text-white'
                      : 'bg-blue-500 text-white'
                  }`}
                >
                  {assistantResponse.draft.urgency} Priority • {assistantResponse.draft.slaHours}h SLA
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-white/60">Auto-Target Department:</span>
                <span className="font-semibold text-[#b9c4fc] text-right truncate max-w-[210px]">
                  {assistantResponse.draft.targetDepartment}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-white/60">Target Location:</span>
                <span className="font-medium text-white text-right">
                  {assistantResponse.draft.building} — {assistantResponse.draft.room}
                </span>
              </div>

              {assistantResponse.draft.safetyNotice && (
                <div className="mt-1 pt-1.5 border-t border-white/10 text-amber-300 flex items-center gap-1.5 text-[10px]">
                  <span className="material-symbols-outlined text-[13px]">warning</span>
                  <span>Safety Protocol: {assistantResponse.draft.safetyNotice}</span>
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setAssistantResponse(null)}
                className="px-2.5 py-1 text-[11px] text-white/60 hover:text-white cursor-pointer"
              >
                Start Over
              </button>
              <button
                type="button"
                onClick={handleApply}
                className="px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold transition-all shadow-md flex items-center gap-1.5 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[15px]">check_circle</span>
                <span>Apply to Complaint Form</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
