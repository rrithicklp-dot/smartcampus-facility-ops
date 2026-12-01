import { Complaint, ComplaintCategory, ComplaintUrgency, DepartmentInfo, RecurringProblemCluster } from '../types';

export const CAMPUS_DEPARTMENTS: DepartmentInfo[] = [
  {
    id: 'dept-elec',
    name: 'Electrical Maintenance Wing',
    shortCode: 'ELEC-ENG',
    hodName: 'Er. S. Ramanathan',
    hodTitle: 'Chief Electrical Engineer & Division Head',
    hodEmail: 'hod.electrical@university.edu',
    contactPhone: '+91 98401 22301',
    leadTechnician: 'Eng. Ramesh Kumar',
    technicianPhone: 'Ext #402',
    categoryKeys: ['Electrical'],
    slaStandardHours: {
      critical: 2,
      high: 6,
      medium: 24,
      low: 48,
    },
  },
  {
    id: 'dept-civil',
    name: 'Civil Works & Water Supply Services',
    shortCode: 'CIVIL-WTR',
    hodName: 'Dr. K. Meenakshi',
    hodTitle: 'Head of Civil Infrastructure & Public Health',
    hodEmail: 'hod.civil@university.edu',
    contactPhone: '+91 98401 22302',
    leadTechnician: 'Karthik Rao',
    technicianPhone: 'Ext #312',
    categoryKeys: ['Water & Plumb', 'Civil Work'],
    slaStandardHours: {
      critical: 2,
      high: 6,
      medium: 24,
      low: 48,
    },
  },
  {
    id: 'dept-it',
    name: 'Campus IT & Network Operations Center (NOC)',
    shortCode: 'IT-NOC',
    hodName: 'Prof. V. Anand',
    hodTitle: 'Director of University Computing & Networks',
    hodEmail: 'hod.it@university.edu',
    contactPhone: '+91 98401 22303',
    leadTechnician: 'Sanjay Verma',
    technicianPhone: 'Ext #108',
    categoryKeys: ['Wi-Fi / Network'],
    slaStandardHours: {
      critical: 1,
      high: 4,
      medium: 12,
      low: 24,
    },
  },
  {
    id: 'dept-academic',
    name: 'Academic Facilities & AV Media Operations',
    shortCode: 'ACAD-AV',
    hodName: 'Dr. T. Sundaram',
    hodTitle: 'Dean of Academic Infrastructure & Classroom Technology',
    hodEmail: 'dean.acad@university.edu',
    contactPhone: '+91 98401 22304',
    leadTechnician: 'David Raj',
    technicianPhone: 'Ext #215',
    categoryKeys: ['Classroom', 'Furniture'],
    slaStandardHours: {
      critical: 2,
      high: 6,
      medium: 18,
      low: 36,
    },
  },
  {
    id: 'dept-hostel',
    name: 'Hostel & Residential Facilities Desk',
    shortCode: 'RES-WARDEN',
    hodName: 'Prof. M. Suresh',
    hodTitle: 'Chief Warden & Residential Estate Supervisor',
    hodEmail: 'chief.warden@university.edu',
    contactPhone: '+91 98401 22305',
    leadTechnician: 'Inspector Natarajan',
    technicianPhone: 'Ext #550',
    categoryKeys: ['Hostel'],
    slaStandardHours: {
      critical: 2,
      high: 8,
      medium: 24,
      low: 48,
    },
  },
  {
    id: 'dept-lab',
    name: 'Laboratory Safety & Science Instrumentation',
    shortCode: 'LAB-SAFETY',
    hodName: 'Dr. Deepa Swaminathan',
    hodTitle: 'Campus Lab Safety & Hazardous Equipment Officer',
    hodEmail: 'lab.safety@university.edu',
    contactPhone: '+91 98401 22306',
    leadTechnician: 'Pradeep S.',
    technicianPhone: 'Ext #340',
    categoryKeys: ['Laboratory'],
    slaStandardHours: {
      critical: 1,
      high: 4,
      medium: 12,
      low: 36,
    },
  },
  {
    id: 'dept-sanitation',
    name: 'Environmental Sanitation & Housekeeping',
    shortCode: 'EST-CLEAN',
    hodName: 'Mr. G. Kumar',
    hodTitle: 'Estate Sanitation & Health Superintendent',
    hodEmail: 'estate.sanitation@university.edu',
    contactPhone: '+91 98401 22307',
    leadTechnician: 'Anil Kumar',
    technicianPhone: 'Ext #204',
    categoryKeys: ['Cleaning', 'Other Issue'],
    slaStandardHours: {
      critical: 2,
      high: 6,
      medium: 12,
      low: 24,
    },
  },
];

export function getDepartmentForCategory(category: ComplaintCategory): DepartmentInfo {
  const match = CAMPUS_DEPARTMENTS.find((d) => d.categoryKeys.includes(category));
  return match || CAMPUS_DEPARTMENTS[0];
}

export function calculateSlaTarget(
  urgency: ComplaintUrgency,
  dept: DepartmentInfo
): { slaHours: number; deadlineIso: string } {
  let hours = 24;
  if (urgency === 'critical') hours = dept.slaStandardHours.critical;
  else if (urgency === 'high') hours = dept.slaStandardHours.high;
  else if (urgency === 'medium') hours = dept.slaStandardHours.medium;
  else hours = dept.slaStandardHours.low;

  const targetDate = new Date(Date.now() + hours * 60 * 60 * 1000);
  return {
    slaHours: hours,
    deadlineIso: targetDate.toISOString(),
  };
}

// Escalation levels hierarchy
export const ESCALATION_TIERS = [
  { level: 0, title: 'Standard Service Queue', authority: 'Field Technician Assigned' },
  { level: 1, title: 'Tier 1 Escalation', authority: 'Lead Field Supervisor Alert' },
  { level: 2, title: 'Tier 2 Escalation (HOD Direct)', authority: 'Department Head (HOD) Intervention' },
  { level: 3, title: 'Tier 3 Dean Escalation', authority: 'Campus Dean & Central Infrastructure Directorate' },
];

/**
 * Checks if a complaint is delayed past SLA deadline and escalates it automatically.
 */
export function checkAndAutoEscalateComplaint(complaint: Complaint): {
  updated: Complaint;
  didEscalate: boolean;
  message?: string;
} {
  // If already resolved or no deadline, do not escalate
  if (complaint.status === 'Resolved' || !complaint.slaDeadlineIso) {
    return { updated: complaint, didEscalate: false };
  }

  const deadline = new Date(complaint.slaDeadlineIso).getTime();
  const now = Date.now();
  const isPastDeadline = now > deadline;

  if (isPastDeadline && !complaint.isEscalated) {
    const dept = complaint.assignedDeptId
      ? CAMPUS_DEPARTMENTS.find((d) => d.id === complaint.assignedDeptId)
      : getDepartmentForCategory(complaint.category);

    const hodName = dept?.hodName || 'Department Head';
    const nowTimeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const updatedComplaint: Complaint = {
      ...complaint,
      isDelayed: true,
      isEscalated: true,
      escalationLevel: 2,
      status: 'Escalated',
      escalatedTo: `${hodName} (${dept?.shortCode || 'HOD'})`,
      escalatedAt: `Today, ${nowTimeStr}`,
      escalationNotice: `AUTOMATIC SLA BREACH: Target resolution time of ${complaint.targetSlaHours || 6} hours exceeded. Issue escalated directly to ${hodName} for emergency intervention.`,
      updatedAt: `Escalated ${nowTimeStr}`,
      timeline: [
        ...complaint.timeline.map((step) =>
          step.stageNumber === 2 || step.stageNumber === 3
            ? { ...step, status: 'completed' as const }
            : step
        ),
        {
          stageNumber: 99,
          stageName: '⏰ Auto-Escalated to HOD',
          timeLabel: `Breached (${nowTimeStr})`,
          description: `Target resolution breached. Escalated to ${hodName} for priority action.`,
          status: 'active' as const,
        },
      ],
      activityLog: [
        {
          id: `esc-${Date.now()}`,
          title: '🚨 SLA Breached - Auto-Escalated to HOD',
          description: `Delayed past target SLA deadline. Transferred to ${hodName} for urgent dispatch.`,
          timestamp: `Today, ${nowTimeStr}`,
        },
        ...complaint.activityLog,
      ],
    };

    return {
      updated: updatedComplaint,
      didEscalate: true,
      message: `Complaint ${complaint.id} breached SLA deadline and has been automatically escalated to ${hodName}!`,
    };
  }

  return { updated: complaint, didEscalate: false };
}

// Initial Recurring Campus Problem Clusters for Analytics
export const INITIAL_RECURRING_CLUSTERS: RecurringProblemCluster[] = [
  {
    id: 'cluster-ac-block4',
    clusterTitle: 'Recurrent Air Conditioner Motor Overheating',
    category: 'Electrical',
    building: 'Science Block (Block B)',
    roomArea: 'Kalpana Chawla Hall, 3rd & 4th Floors',
    occurrencesCount: 7,
    relatedComplaintIds: ['CMP-1025', 'CMP-1033', 'CMP-1039', 'CMP-1044'],
    severity: 'critical',
    rootCauseDiagnosis:
      'Phase voltage unbalance from Substation 3 transformer causing compressor capacitor breakdown under peak thermal load between 12:00 PM - 03:00 PM.',
    suggestedPreventativeAction:
      'Replace primary 440V distribution tap changers and install 3-phase automated voltage stabilizer across Block B chillers before summer semester.',
    trend: 'increasing',
    lastReported: '18-09-2026',
  },
  {
    id: 'cluster-wifi-ap',
    clusterTitle: 'Repeated 5GHz Wi-Fi Dropouts & Channel Congestion',
    category: 'Wi-Fi / Network',
    building: 'Hostel Block B (Boys)',
    roomArea: 'Floors 2 & 3 Corridors (AP-04 & AP-07)',
    occurrencesCount: 12,
    relatedComplaintIds: ['CMP-1026', 'CMP-1031', 'CMP-1037'],
    severity: 'high',
    rootCauseDiagnosis:
      'Over-saturated 80MHz channel width with heavy packet collision during evening peak hours (08:00 PM - 11:30 PM). Mesh backhaul bandwidth throttled.',
    suggestedPreventativeAction:
      'Split corridor access points onto dedicated DFS channels (Channel 52/100) and deploy secondary Wi-Fi 6 AP in common study lounge.',
    trend: 'stable',
    lastReported: '18-09-2026',
  },
  {
    id: 'cluster-water-pipe',
    clusterTitle: 'Chronic Drainage Valve Backflow in Chemistry Wing',
    category: 'Water & Plumb',
    building: 'Science Block (Block B)',
    roomArea: 'Ground Floor Wet Laboratories 1 & 2',
    occurrencesCount: 5,
    relatedComplaintIds: ['CMP-1027', 'CMP-1042'],
    severity: 'high',
    rootCauseDiagnosis:
      'Corrosive chemical sediment accumulation in cast iron u-traps leading to partial blockages and water backup under continuous faucet flow.',
    suggestedPreventativeAction:
      'Retrofit high-density polypropylene (HDP) chemical-resistant acid waste piping and implement monthly pneumatic line purging.',
    trend: 'stable',
    lastReported: '17-09-2026',
  },
  {
    id: 'cluster-av-projector',
    clusterTitle: 'High Temperature Projector Bulb Failure in Tech Halls',
    category: 'Classroom',
    building: 'Block A (Engineering & Tech)',
    roomArea: 'Lecture Theatres 101, 102 & 205',
    occurrencesCount: 6,
    relatedComplaintIds: ['CMP-1028', 'CMP-1035'],
    severity: 'medium',
    rootCauseDiagnosis:
      'Exhaust air filter clogging due to chalk dust ingress and poor false-ceiling ventilation causing thermal shutdown sensors to trigger.',
    suggestedPreventativeAction:
      'Transition lecture hall overhead projectors to sealed solid-state laser light engines and install electrostatic dust filtration grilles.',
    trend: 'increasing',
    lastReported: '19-09-2026',
  },
];
