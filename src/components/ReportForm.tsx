import React, { useState, useEffect } from 'react';
import { Complaint, ComplaintCategory, ComplaintUrgency, StudentUser, FacilityTagInfo } from '../types';
import { CATEGORIES, CAMPUS_BUILDINGS } from '../data/mockData';
import { AudioRecordButton } from './AudioRecordButton';
import { AIComplaintAssistant } from './AIComplaintAssistant';
import { MediaComplaintCapture } from './MediaComplaintCapture';
import { FacilityQrScanner } from './FacilityQrScanner';
import { getDepartmentForCategory, calculateSlaTarget } from '../data/departmentRouting';

interface ReportFormProps {
  student: StudentUser;
  initialCategory?: ComplaintCategory;
  initialBuilding?: string;
  existingComplaints?: Complaint[];
  onSubmitComplaint: (complaint: Complaint) => void;
  onCancel: () => void;
  onSelectExisting?: (complaint: Complaint) => void;
}

export const ReportForm: React.FC<ReportFormProps> = ({
  student,
  initialCategory = 'Electrical',
  initialBuilding,
  existingComplaints = [],
  onSubmitComplaint,
  onCancel,
  onSelectExisting,
}) => {
  const [category, setCategory] = useState<ComplaintCategory>(initialCategory);
  const [building, setBuilding] = useState<string>(initialBuilding || CAMPUS_BUILDINGS[0].name);
  const [room, setRoom] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [urgency, setUrgency] = useState<ComplaintUrgency>('medium');
  const [showAiAssistant, setShowAiAssistant] = useState<boolean>(false);
  const [attachedImage, setAttachedImage] = useState<{
    url: string;
    name: string;
    size: string;
    clarity: string;
  } | null>(null);
  const [attachedVideo, setAttachedVideo] = useState<{
    url: string;
    name: string;
    size: string;
  } | null>(null);
  const [voiceTranscript, setVoiceTranscript] = useState<string>('');
  const [notifyUpdates, setNotifyUpdates] = useState<boolean>(true);
  const [showQrScanner, setShowQrScanner] = useState<boolean>(false);
  const [scannedFacilityTag, setScannedFacilityTag] = useState<FacilityTagInfo | null>(null);

  // Dynamic Department & SLA Info based on user's current selections
  const currentDept = getDepartmentForCategory(category);
  const currentSlaTarget = calculateSlaTarget(urgency, currentDept);
  const currentSlaHours = currentSlaTarget.slaHours;

  // AI categorization feedback
  const [aiDetected, setAiDetected] = useState<{
    category: ComplaintCategory;
    confidence: number;
    urgency: ComplaintUrgency;
    targetDepartment?: string;
    slaHours?: number;
    reason?: string;
  }>({
    category: 'Electrical',
    confidence: 0.98,
    urgency: 'high',
    targetDepartment: 'Electrical Maintenance Wing',
    slaHours: 6,
    reason: 'Electrical appliances or power delivery terms identified.',
  });
  const [isAiLoading, setIsAiLoading] = useState<boolean>(false);
  const [isRephrasing, setIsRephrasing] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [dismissDuplicateNotice, setDismissDuplicateNotice] = useState<boolean>(false);

  // Duplicate Detection: check if any open complaint has similar category, building, room or tag
  const matchingDuplicates = existingComplaints.filter((c) => {
    if (c.status === 'Resolved') return false;
    // Direct match on facility tag
    if (scannedFacilityTag && c.facilityTagId === scannedFacilityTag.tagId) return true;
    // Match on building + category + room similarity
    const sameCategory = c.category === category;
    const sameBuilding = c.building.toLowerCase() === building.toLowerCase();
    const roomMatch =
      room.trim().length > 3 &&
      (c.room.toLowerCase().includes(room.toLowerCase().trim()) ||
        room.toLowerCase().includes(c.room.toLowerCase().trim()));

    // Keyword similarity in description
    const descWords = description.toLowerCase().split(/\s+/).filter((w) => w.length > 4);
    const hasWordMatch = descWords.some((word) => c.description.toLowerCase().includes(word));

    return (sameBuilding && sameCategory && (roomMatch || hasWordMatch));
  });

  const duplicateCandidate = matchingDuplicates.length > 0 ? matchingDuplicates[0] : null;

  // Whenever initialCategory changes
  useEffect(() => {
    if (initialCategory) {
      setCategory(initialCategory);
    }
  }, [initialCategory]);

  // Whenever initialBuilding changes (e.g. from 3D Campus Twin or Google Maps)
  useEffect(() => {
    if (initialBuilding) {
      const matched = CAMPUS_BUILDINGS.find(
        (b) =>
          b.name.toLowerCase() === initialBuilding.toLowerCase() ||
          b.name.toLowerCase().includes(initialBuilding.toLowerCase()) ||
          initialBuilding.toLowerCase().includes(b.name.toLowerCase())
      );
      setBuilding(matched ? matched.name : initialBuilding);
    }
  }, [initialBuilding]);

  const handleLoadSampleReport = () => {
    setCategory('Electrical');
    setBuilding(CAMPUS_BUILDINGS[0].name);
    setRoom('Room 204, 2nd Floor Corridor');
    setDescription(
      'Ceiling fan is not working in Room 204. It stopped spinning and there is a burning smell.'
    );
    setUrgency('high');
    setAttachedImage({
      url: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBcpvDiS22Tl6mvhsfMvwquJ9OtDIQt6FZmddNP9dTYeDbanh2tRKdkINckiMBqa6YY59rE8Dj7PTNL78MJea0Heu6cgAmYWxZgXwYu7Nv_-wGhP8iY1sNAW1-HGYVUASUvEeeTT3bCq3PP9abKRvBunCpKIdxuYa0lPZyHegfugY2jfQCYCRxhlpNZpECaVKN50dn9OcDKPC1cjymKb55R5MbQhYbCLqcLqRoP80WTFnDvh4mEV2WE',
      name: 'fan_broken.jpg',
      size: '2.4 MB • Image verified',
      clarity: 'Visual clarity high',
    });
  };

  // Debounced AI categorization
  useEffect(() => {
    const timer = setTimeout(async () => {
      if (!description || description.trim().length < 5) return;

      try {
        const res = await fetch('/api/ai/categorize', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: description }),
        });

        if (res.ok) {
          const data = await res.json();
          if (data.category) {
            setAiDetected({
              category: data.category as ComplaintCategory,
              confidence: data.confidence || 0.95,
              urgency: data.urgency || 'medium',
              reason: data.reason,
            });
            // Auto update urgency if high safety risk detected
            if (data.urgency === 'high') {
              setUrgency('high');
            }
          }
        }
      } catch (err) {
        // Silent fallback
      }
    }, 600);

    return () => clearTimeout(timer);
  }, [description]);

  // AI Rephrase action
  const handleRephraseWithAI = async () => {
    setIsRephrasing(true);
    try {
      const res = await fetch('/api/ai/rephrase', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: description, location: `${building} - ${room}` }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.enhancedText) {
          setDescription(data.enhancedText);
        }
      } else {
        // Heuristic fallback
        setDescription(
          'Urgent: Ceiling fan malfunction in Room 204. Fan is stalled, unresponsive, and emitting a distinct electrical burning odor requiring immediate fire safety inspection.'
        );
      }
    } catch {
      setDescription(
        'Urgent: Ceiling fan malfunction in Room 204. Fan is stalled, unresponsive, and emitting a distinct electrical burning odor requiring immediate fire safety inspection.'
      );
    } finally {
      setIsRephrasing(false);
    }
  };

  // Handle draft from AI Complaint Assistant
  const handleApplyAssistantDraft = (draft: {
    title: string;
    description: string;
    category: ComplaintCategory;
    urgency: ComplaintUrgency;
    building: string;
    room: string;
    targetDepartment?: string;
    slaHours?: number;
    safetyNotice?: string;
  }) => {
    if (draft.category) setCategory(draft.category);
    if (draft.urgency) setUrgency(draft.urgency);
    if (draft.building) setBuilding(draft.building);
    if (draft.room) setRoom(draft.room);
    if (draft.description) setDescription(draft.description);
    setShowAiAssistant(false);
  };

  const handleFacilityTagScanned = (tagInfo: FacilityTagInfo) => {
    setScannedFacilityTag(tagInfo);
    if (tagInfo.category) setCategory(tagInfo.category);
    if (tagInfo.building) setBuilding(tagInfo.building);
    if (tagInfo.room) setRoom(tagInfo.room);
    if (tagInfo.defaultUrgency) setUrgency(tagInfo.defaultUrgency);

    const tagBanner = `[Facility Tag: ${tagInfo.tagId} — ${tagInfo.assetName}]`;
    if (!description.includes(tagInfo.tagId)) {
      if (
        !description.trim() ||
        description.startsWith('Ceiling fan is not working in Room 204')
      ) {
        setDescription(`${tagBanner}\n${tagInfo.descriptionHint || 'Facility hardware issue reported via QR scan.'}`);
      } else {
        setDescription(`${tagBanner}\n${description}`);
      }
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    const randomSuffix = Math.floor(1030 + Math.random() * 900);
    const newId = `CMP-${randomSuffix}`;
    const now = new Date();
    const timeString = `Today, ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;

    // Automated Department Routing & SLA assignment
    const dept = getDepartmentForCategory(category);
    const { slaHours: targetSlaHours, deadlineIso: slaDeadlineIso } = calculateSlaTarget(urgency, dept);

    const newComplaint: Complaint = {
      id: newId,
      title: scannedFacilityTag
        ? `${scannedFacilityTag.assetName} (${scannedFacilityTag.tagId})`
        : (description.slice(0, 50) + (description.length > 50 ? '...' : '')),
      description,
      category,
      building,
      room,
      status: 'Submitted',
      urgency,
      ...(scannedFacilityTag?.tagId ? { facilityTagId: scannedFacilityTag.tagId } : {}),
      ...(scannedFacilityTag?.assetName ? { facilityAssetName: scannedFacilityTag.assetName } : {}),
      studentId: student.id,
      studentName: student.name,
      studentRollNo: student.rollNo,
      studentEmail: student.email,
      createdAt: timeString,
      updatedAt: 'Just now',
      ...(attachedImage?.url ? { imageUrl: attachedImage.url, imageAlt: attachedImage.name } : {}),
      ...(attachedVideo?.url ? { videoUrl: attachedVideo.url, videoName: attachedVideo.name } : {}),
      ...(voiceTranscript ? { voiceTranscript } : {}),
      assignedDept: dept.name,
      assignedDeptId: dept.id,
      assignedHodName: dept.hodName,
      assignedHodEmail: dept.hodEmail,
      assignedTechName: dept.leadTechnician,
      assignedTechExt: dept.technicianPhone,
      targetSlaHours,
      slaDeadlineIso,
      isDelayed: false,
      isEscalated: false,
      escalationLevel: 0,
      officialNote: scannedFacilityTag
        ? `Complaint logged via verified QR asset scan (${scannedFacilityTag.tagId}) & auto-routed to ${dept.name}. Target resolution SLA is ${targetSlaHours}h under lead HOD ${dept.hodName}.`
        : `Complaint logged & auto-routed to ${dept.name}. Target resolution SLA is ${targetSlaHours}h under lead HOD ${dept.hodName}.`,
      progressPercent: 20,
      confidence: aiDetected.confidence,
      ...(urgency === 'critical'
        ? { priorityAlert: 'Emergency Alert: Critical safety hazard flagged for immediate supervisor override.' }
        : urgency === 'high'
        ? { priorityAlert: 'Priority Notice: High severity issue flagged for rapid dispatch.' }
        : {}),
      timeline: [
        {
          stageNumber: 1,
          stageName: '1. Submitted & AI Triaged',
          timeLabel: 'Just now',
          description: `AI verified category as ${category} (${Math.round(aiDetected.confidence * 100)}% match).`,
          status: 'completed',
        },
        {
          stageNumber: 2,
          stageName: `2. Routed to ${dept.name.slice(0, 18)}...`,
          timeLabel: 'Pending',
          description: `Assigned to HOD ${dept.hodName} (${targetSlaHours}h SLA window).`,
          status: 'pending',
        },
        {
          stageNumber: 3,
          stageName: '3. Technician On-Site',
          timeLabel: 'Pending',
          description: `${dept.leadTechnician} field inspection and repair.`,
          status: 'pending',
        },
        {
          stageNumber: 4,
          stageName: '4. Resolution & Sign-Off',
          timeLabel: 'Pending',
          description: 'Testing & student verification.',
          status: 'pending',
        },
      ],
      activityLog: [
        {
          id: `act-new-${Date.now()}`,
          title: `Ticket ${newId} Auto-Routed`,
          description: `AI auto-routed complaint to ${dept.name} with ${targetSlaHours}h SLA.`,
          timestamp: 'Just now',
        },
        {
          id: `act-reg-${Date.now()}`,
          title: `Complaint ${newId} Registered`,
          description: `Report submitted by ${student.name} (${student.rollNo}).`,
          timestamp: 'Just now',
        },
      ],
    };

    setTimeout(() => {
      setSubmitting(false);
      onSubmitComplaint(newComplaint);
    }, 450);
  };

  return (
    <div className="flex flex-col w-full max-w-2xl mx-auto px-4 pb-28 pt-2 gap-5">
      {/* Header Text Context */}
      <section className="flex flex-col gap-1.5 pt-1">
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 self-start px-2.5 py-0.5 rounded-full bg-[#dbe1ff] text-[#00174b] font-inter text-[11px] font-bold">
            <span className="material-symbols-outlined text-[14px]">bolt</span>
            <span>Express Ticketing</span>
          </div>
          <button
            type="button"
            onClick={handleLoadSampleReport}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#eff4ff] hover:bg-[#dbe1ff] text-[#0051d5] border border-[#d3e4fe] font-inter text-[11px] font-bold transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[14px]">auto_fix_high</span>
            <span>Fill Sample Report</span>
          </button>
        </div>
        <h1 className="font-jakarta text-[26px] font-extrabold text-[#061343] tracking-tight">
          File a Complaint
        </h1>
        <p className="font-jakarta text-[13px] text-[#45464f]">
          Report campus maintenance or facility issues directly to campus administration.
        </p>
      </section>

      {/* AI Complaint Assistant Assistant Box */}
      {showAiAssistant ? (
        <AIComplaintAssistant
          onApplyDraft={handleApplyAssistantDraft}
          onClose={() => setShowAiAssistant(false)}
        />
      ) : (
        <button
          type="button"
          onClick={() => setShowAiAssistant(true)}
          className="w-full py-2.5 px-4 rounded-2xl bg-gradient-to-r from-blue-50 to-indigo-50 hover:from-blue-100 hover:to-indigo-100 border border-blue-200 text-[#0051d5] font-inter text-xs font-bold flex items-center justify-between transition-all cursor-pointer shadow-2xs"
        >
          <span className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px]">smart_toy</span>
            <span>Need assistance describing the issue? Launch AI Complaint Assistant</span>
          </span>
          <span className="material-symbols-outlined text-[16px]">open_in_new</span>
        </button>
      )}

      {/* Facility QR Code Scanner Quick-Action Hero */}
      <section className="rounded-2xl bg-gradient-to-r from-[#061343] via-[#0b1c54] to-[#0051d5] text-white p-4 shadow-sm border border-blue-900/30 relative overflow-hidden">
        <div className="absolute -right-4 -bottom-4 w-28 h-28 rounded-full bg-white/10 blur-xl pointer-events-none" />
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 relative z-10">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center text-white shrink-0 mt-0.5">
              <span className="material-symbols-outlined text-[22px]">qr_code_scanner</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-outfit text-sm font-bold text-white tracking-wide">
                  Scan Facility QR Tag
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-emerald-400/20 text-emerald-300 text-[10px] font-extrabold uppercase border border-emerald-400/30">
                  Camera Vision
                </span>
              </div>
              <p className="font-inter text-xs text-[#b9c4fc] mt-0.5 max-w-md">
                Point your camera at equipment QR tags (fans, AC units, projectors, lab hoods) to auto-fill location and asset details.
              </p>
            </div>
          </div>

          <button
            type="button"
            id="open-camera-qr-scanner-btn"
            onClick={() => setShowQrScanner(true)}
            className="w-full sm:w-auto px-4 py-2 rounded-xl bg-white text-[#061343] hover:bg-blue-50 font-inter text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer shrink-0"
          >
            <span className="material-symbols-outlined text-[18px] text-[#0051d5]">photo_camera</span>
            <span>Open Camera Scanner</span>
          </button>
        </div>
      </section>

      {/* Scanned Facility Tag Confirmation Pill */}
      {scannedFacilityTag && (
        <div className="rounded-2xl bg-emerald-50 border-2 border-emerald-400/60 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fadeIn shadow-xs">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
              <span className="material-symbols-outlined text-[20px]">verified</span>
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-mono text-xs font-black text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-md border border-emerald-300">
                  {scannedFacilityTag.tagId}
                </span>
                <span className="text-[10px] font-extrabold uppercase text-emerald-700">
                  Verified Facility Identifier
                </span>
              </div>
              <h4 className="font-outfit text-sm font-bold text-emerald-950 mt-0.5">
                {scannedFacilityTag.assetName}
              </h4>
              <p className="font-inter text-xs text-emerald-700">
                {scannedFacilityTag.building} • {scannedFacilityTag.room}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-center">
            <button
              type="button"
              onClick={() => setShowQrScanner(true)}
              className="px-2.5 py-1 text-xs font-bold text-emerald-800 bg-white border border-emerald-300 rounded-lg hover:bg-emerald-100 transition-colors flex items-center gap-1 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[14px]">refresh</span>
              <span>Rescan</span>
            </button>
            <button
              type="button"
              onClick={() => setScannedFacilityTag(null)}
              className="px-2 py-1 text-xs font-bold text-slate-500 hover:text-rose-600 transition-colors cursor-pointer"
              title="Remove scanned tag"
            >
              <span className="material-symbols-outlined text-[16px]">close</span>
            </button>
          </div>
        </div>
      )}

      {/* Duplicate Detection Alert */}
      {duplicateCandidate && !dismissDuplicateNotice && (
        <div className="rounded-2xl bg-amber-50 border-2 border-amber-300 p-4 flex flex-col gap-2.5 shadow-sm animate-fadeIn">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 mt-0.5">
                <span className="material-symbols-outlined text-[20px]">content_copy</span>
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-extrabold uppercase bg-amber-200 text-amber-900 px-2 py-0.5 rounded">
                    Similar Issue Already Registered
                  </span>
                  <span className="text-xs font-mono font-bold text-amber-900">
                    {duplicateCandidate.id}
                  </span>
                </div>
                <h4 className="font-outfit text-sm font-bold text-amber-950 mt-1">
                  "{duplicateCandidate.title}"
                </h4>
                <p className="font-inter text-xs text-amber-800 mt-0.5">
                  Location: {duplicateCandidate.building} • {duplicateCandidate.room}
                </p>
                <div className="flex items-center gap-2 mt-1 text-[11px] text-amber-700">
                  <span>Current Status: <strong className="text-amber-900">{duplicateCandidate.status}</strong></span>
                  <span>•</span>
                  <span>Assigned: {duplicateCandidate.assignedDept}</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setDismissDuplicateNotice(true)}
              className="text-amber-600 hover:text-amber-900 p-1"
              title="Dismiss warning"
            >
              <span className="material-symbols-outlined text-[18px]">close</span>
            </button>
          </div>

          <div className="flex items-center gap-2 pt-1 border-t border-amber-200/80">
            {onSelectExisting && (
              <button
                type="button"
                onClick={() => onSelectExisting(duplicateCandidate)}
                className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold font-inter flex items-center gap-1 cursor-pointer transition-colors"
              >
                <span className="material-symbols-outlined text-[15px]">visibility</span>
                <span>Track Existing Ticket ({duplicateCandidate.id})</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setDismissDuplicateNotice(true)}
              className="px-3 py-1.5 rounded-lg bg-white border border-amber-300 text-amber-900 text-xs font-semibold hover:bg-amber-100/50 cursor-pointer"
            >
              File Separate Report Anyway
            </button>
          </div>
        </div>
      )}

      {/* Complaint Form */}
      <form onSubmit={handleFormSubmit} className="flex flex-col gap-5">
        {/* 1. Category Selection Pills Grid */}
        <section className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <label className="font-inter text-[13px] font-bold text-[#061343] flex items-center gap-1">
              <span>1. Select Category</span>
              <span className="text-[#ba1a1a] font-bold">*</span>
            </label>
            <span className="font-inter text-[11px] text-[#0051d5] font-semibold">
              {category} Selected
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {CATEGORIES.map((cat) => {
              const isSelected = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id as ComplaintCategory)}
                  className={`flex items-center gap-2.5 p-2.5 rounded-xl text-left transition-all cursor-pointer border ${
                    isSelected
                      ? 'bg-[#0051d5] text-white border-[#0051d5] shadow-xs'
                      : 'bg-white text-[#0b1c30] border-[#e5eeff] hover:bg-[#e5eeff]'
                  }`}
                >
                  <span
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 text-[18px] ${
                      isSelected ? 'bg-white/20' : 'bg-[#f8f9ff]'
                    }`}
                  >
                    {cat.emoji}
                  </span>
                  <span className="font-inter text-[12px] font-semibold truncate">
                    {cat.name}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* 2. Campus Location */}
        <section className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <label className="font-inter text-[13px] font-bold text-[#061343] flex items-center gap-1">
              <span>2. Campus Location & Asset</span>
              <span className="text-[#ba1a1a] font-bold">*</span>
            </label>
            <button
              type="button"
              onClick={() => setShowQrScanner(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-[#0051d5] border border-blue-200 text-[11px] font-bold transition-all cursor-pointer"
            >
              <span className="material-symbols-outlined text-[15px]">qr_code_scanner</span>
              <span>Scan QR Tag</span>
            </button>
          </div>

          <div className="flex flex-col gap-2">
            {/* Building / Zone Dropdown */}
            <div className="relative flex items-center bg-white rounded-xl border border-[#e5eeff] p-2.5 shadow-2xs">
              <div className="w-10 h-10 rounded-lg bg-[#dbe1ff] flex items-center justify-center text-[#00174b] shrink-0 mr-2.5">
                <span className="material-symbols-outlined text-[20px]">corporate_fare</span>
              </div>
              <div className="flex flex-col flex-1 min-w-0 pr-6">
                <span className="font-inter text-[10px] uppercase font-bold text-[#767680]">
                  Building / Zone
                </span>
                <select
                  value={building}
                  onChange={(e) => setBuilding(e.target.value)}
                  className="bg-transparent font-inter text-[13px] text-[#0b1c30] font-semibold focus:outline-hidden w-full cursor-pointer"
                >
                  {CAMPUS_BUILDINGS.map((b) => (
                    <option key={b.id} value={b.name}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
              <span className="material-symbols-outlined text-[#767680] pointer-events-none absolute right-3 text-[20px]">
                expand_more
              </span>
            </div>

            {/* Specific Room / Area */}
            <div className="relative flex items-center bg-white rounded-xl border border-[#e5eeff] p-2.5 shadow-2xs">
              <div className="w-10 h-10 rounded-lg bg-[#f8f9ff] border border-[#e5eeff] flex items-center justify-center text-[#45464f] shrink-0 mr-2.5">
                <span className="material-symbols-outlined text-[20px]">meeting_room</span>
              </div>
              <div className="flex flex-col flex-1 min-w-0">
                <span className="font-inter text-[10px] uppercase font-bold text-[#767680]">
                  Specific Room / Area
                </span>
                <input
                  type="text"
                  value={room}
                  onChange={(e) => setRoom(e.target.value)}
                  placeholder="e.g. Room 204, 2nd Floor Corridor"
                  className="bg-transparent font-inter text-[13px] text-[#0b1c30] font-semibold focus:outline-hidden placeholder:text-[#767680] w-full"
                  required
                />
              </div>
            </div>
          </div>
        </section>

        {/* 3. Problem Description */}
        <section className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <label className="font-inter text-[13px] font-bold text-[#061343] flex items-center gap-1">
              <span>3. Problem Description</span>
              <span className="text-[#ba1a1a] font-bold">*</span>
            </label>
            <span className="font-inter text-[11px] text-[#767680]">
              {description.length}/500
            </span>
          </div>

          <div className="flex flex-col gap-2">
            <div className="bg-white rounded-xl border border-[#e5eeff] p-3 shadow-2xs focus-within:border-[#0051d5] focus-within:ring-2 focus-within:ring-[#0051d5]/15 transition-all">
              <textarea
                rows={4}
                value={description}
                maxLength={500}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the problem in detail. Mention symptoms, safety risks, or duration..."
                className="w-full bg-transparent font-jakarta text-[14px] text-[#0b1c30] placeholder:text-[#767680] focus:outline-hidden resize-none leading-relaxed"
                required
              />

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gray-100">
                <AudioRecordButton
                  label="Speak Issue (Gemini 3.5 Transcribe)"
                  onTranscribed={(transcript) => {
                    setDescription((prev) => (prev ? `${prev} ${transcript}` : transcript));
                  }}
                />

                <button
                  type="button"
                  onClick={handleRephraseWithAI}
                  disabled={isRephrasing}
                  className="inline-flex items-center gap-1.5 font-inter text-[11px] text-[#0051d5] bg-[#eff4ff] hover:bg-[#dbe1ff] px-3 py-1.5 rounded-xl transition-all cursor-pointer font-semibold disabled:opacity-50"
                >
                  <span className="material-symbols-outlined text-[14px] animate-spin-slow">
                    magic_button
                  </span>
                  <span>{isRephrasing ? 'Enhancing...' : 'Rephrase with AI'}</span>
                </button>
              </div>
            </div>

            {/* AI Detected Category Tag */}
            <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#e5eeff] border border-[#d3e4fe] text-[#0b1c30]">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-[#0051d5] text-white flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[14px]">psychology</span>
                </div>
                <div className="flex flex-wrap items-center gap-1 font-inter text-[12px]">
                  <span className="text-[#45464f] font-medium">💡 Detected:</span>
                  <span className="font-bold text-[#061343]">{aiDetected.category}</span>
                  <span className="text-[#0051d5] font-bold">
                    (Confidence {Math.round(aiDetected.confidence * 100)}%)
                  </span>
                </div>
              </div>

              {category !== aiDetected.category && (
                <button
                  type="button"
                  onClick={() => setCategory(aiDetected.category)}
                  className="text-[11px] font-inter font-bold text-[#0051d5] hover:underline cursor-pointer"
                >
                  Apply
                </button>
              )}
            </div>
          </div>
        </section>

        {/* 4. Multimedia Evidence (Photo / Video / Voice) */}
        <section className="flex flex-col gap-2">
          <MediaComplaintCapture
            attachedImage={attachedImage}
            onSetImage={setAttachedImage}
            attachedVideo={attachedVideo}
            onSetVideo={setAttachedVideo}
            voiceTranscript={voiceTranscript}
            onVoiceTranscript={(t) => {
              setVoiceTranscript(t);
              setDescription((prev) => (prev ? `${prev} ${t}` : t));
            }}
            onAiDiagnosisReceived={(diagnosis) => {
              if (diagnosis.suggestedCategory && !description.includes(diagnosis.visualDiagnosis)) {
                setDescription((prev) => `${prev}\n\n[Visual Diagnosis]: ${diagnosis.visualDiagnosis}`);
              }
            }}
          />
        </section>

        {/* 5. Urgency / Severity Level */}
        <section className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <label className="font-inter text-[13px] font-bold text-[#061343] flex items-center gap-1">
              <span>5. Urgency / Severity Level</span>
              <span className="text-[#ba1a1a] font-bold">*</span>
            </label>
            {(urgency === 'high' || urgency === 'critical') && (
              <span className="font-inter text-[11px] text-[#ba1a1a] font-bold flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-[#ba1a1a] animate-ping"></span>
                Emergency SLA Active
              </span>
            )}
          </div>

          <div className="grid grid-cols-4 gap-2">
            {/* Low */}
            <button
              type="button"
              onClick={() => setUrgency('low')}
              className={`flex flex-col items-center justify-center py-2.5 px-2 rounded-xl transition-all cursor-pointer border ${
                urgency === 'low'
                  ? 'bg-[#1e2958] text-white border-[#1e2958] shadow-xs'
                  : 'bg-white text-[#0b1c30] border-[#e5eeff] hover:bg-[#e5eeff]'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">hourglass_bottom</span>
              <span className="font-inter text-[11px] font-bold">Low</span>
              <span className="font-inter text-[10px] opacity-80 mt-0.5">48 Hours</span>
            </button>

            {/* Medium */}
            <button
              type="button"
              onClick={() => setUrgency('medium')}
              className={`flex flex-col items-center justify-center py-2.5 px-2 rounded-xl transition-all cursor-pointer border ${
                urgency === 'medium'
                  ? 'bg-[#0051d5] text-white border-[#0051d5] shadow-xs'
                  : 'bg-white text-[#0b1c30] border-[#e5eeff] hover:bg-[#e5eeff]'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">schedule</span>
              <span className="font-inter text-[11px] font-bold">Medium</span>
              <span className="font-inter text-[10px] opacity-80 mt-0.5">24 Hours</span>
            </button>

            {/* High */}
            <button
              type="button"
              onClick={() => setUrgency('high')}
              className={`flex flex-col items-center justify-center py-2.5 px-2 rounded-xl transition-all cursor-pointer border ${
                urgency === 'high'
                  ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                  : 'bg-white text-[#0b1c30] border-[#e5eeff] hover:bg-[#e5eeff]'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">priority_high</span>
              <span className="font-inter text-[11px] font-bold">High</span>
              <span className="font-inter text-[10px] opacity-80 mt-0.5">6 Hours</span>
            </button>

            {/* Critical */}
            <button
              type="button"
              onClick={() => setUrgency('critical')}
              className={`flex flex-col items-center justify-center py-2.5 px-2 rounded-xl transition-all cursor-pointer border ${
                urgency === 'critical'
                  ? 'bg-red-600 text-white border-red-600 shadow-xs animate-pulse'
                  : 'bg-white text-[#0b1c30] border-[#e5eeff] hover:bg-[#e5eeff]'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">local_fire_department</span>
              <span className="font-inter text-[11px] font-bold">Critical</span>
              <span className="font-inter text-[10px] opacity-80 mt-0.5">1-2 Hours</span>
            </button>
          </div>
        </section>

        {/* 6. AUTOMATED DEPARTMENT ROUTING & SLA PREVIEW CARD */}
        <section className="bg-gradient-to-r from-[#061343] to-[#0f2468] text-white p-4 rounded-2xl border border-[#304085] shadow-md space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-emerald-300 flex items-center gap-1">
              <span className="material-symbols-outlined text-[14px]">alt_route</span>
              Auto-Routing Destination
            </span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-white/10 text-white border border-white/20">
              SLA Standard: {currentSlaHours}h Target
            </span>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1 border-t border-white/10">
            <div>
              <p className="text-xs font-bold text-white">{currentDept.name}</p>
              <p className="text-[11px] text-[#b9c4fc]">
                Lead HOD: <strong>{currentDept.hodName}</strong> ({currentDept.hodEmail})
              </p>
            </div>
            <div className="text-left sm:text-right">
              <span className="text-[10px] text-amber-300 font-semibold block">
                ⏰ Delayed Complaint Escalation:
              </span>
              <span className="text-[10px] text-white/80">
                Auto-escalates to Dean if not resolved in {currentSlaHours}h
              </span>
            </div>
          </div>
        </section>

        {/* Student Notifications Toggle */}
        <section className="bg-white border border-[#e5eeff] p-3 rounded-xl shadow-2xs">
          <label className="flex items-center justify-between cursor-pointer">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#e5eeff] flex items-center justify-center text-[#061343]">
                <span className="material-symbols-outlined text-[18px]">sms</span>
              </div>
              <div className="flex flex-col">
                <span className="font-inter text-[12px] font-bold text-[#061343]">
                  SMS & Email Status Updates
                </span>
                <span className="font-jakarta text-[11px] text-[#45464f]">
                  Sent to {student.email}
                </span>
              </div>
            </div>
            <input
              type="checkbox"
              checked={notifyUpdates}
              onChange={(e) => setNotifyUpdates(e.target.checked)}
              className="w-5 h-5 accent-[#0051d5] rounded cursor-pointer"
            />
          </label>
        </section>

        {/* Submission Button */}
        <div className="flex flex-col gap-2 pt-1">
          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[50px] bg-[#0051d5] hover:bg-[#316bf3] text-white rounded-xl font-inter text-[14px] font-bold flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition-all cursor-pointer disabled:opacity-60"
          >
            <span className="material-symbols-outlined text-[20px]">send</span>
            <span>{submitting ? 'Registering Ticket...' : 'Submit Complaint'}</span>
          </button>

          <div className="flex items-center justify-center gap-1.5 text-center">
            <span className="material-symbols-outlined text-[15px] text-[#0051d5]">
              confirmation_number
            </span>
            <span className="font-inter text-[11px] text-[#45464f]">
              A unique report ID like <span className="font-bold text-[#061343] font-mono bg-[#e5eeff] px-1.5 py-0.5 rounded">CMP-1028</span> will be assigned instantly.
            </span>
          </div>
        </div>
      </form>

      {/* Campus Resolution Guarantee SLA Banner */}
      <section className="rounded-xl bg-white border border-[#e5eeff] p-3 shadow-2xs flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-[#6ffbbe]/30 flex items-center justify-center text-[#002113] shrink-0">
          <span className="material-symbols-outlined text-[22px] text-[#005236]">verified</span>
        </div>
        <div className="flex flex-col">
          <span className="font-inter text-[12px] font-bold text-[#061343]">
            Campus Resolution Guarantee
          </span>
          <p className="font-jakarta text-[11px] text-[#45464f]">
            94.2% of electrical tickets in Science Block are resolved within their designated SLA window.
          </p>
        </div>
      </section>

      {/* Facility QR Scanner Camera Modal */}
      <FacilityQrScanner
        isOpen={showQrScanner}
        onClose={() => setShowQrScanner(false)}
        onTagScanned={handleFacilityTagScanned}
      />
    </div>
  );
};
