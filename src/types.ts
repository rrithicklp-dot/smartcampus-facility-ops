export type ComplaintCategory =
  | 'Electrical'
  | 'Classroom'
  | 'Hostel'
  | 'Wi-Fi / Network'
  | 'Laboratory'
  | 'Water & Plumb'
  | 'Cleaning'
  | 'Furniture'
  | 'Civil Work'
  | 'Other Issue';

export type ComplaintStatus = 'Submitted' | 'Acknowledged' | 'In Progress' | 'Escalated' | 'Resolved';

export type ComplaintUrgency = 'low' | 'medium' | 'high' | 'critical';

export type EscalationLevel = 0 | 1 | 2 | 3; // 0 = Normal, 1 = Lead Tech Alert, 2 = HOD Escalated, 3 = Dean & Estate Director

export interface TimelineStep {
  stageNumber: number;
  stageName: string;
  timeLabel: string;
  description: string;
  status: 'completed' | 'active' | 'pending';
}

export interface ActivityLogItem {
  id: string;
  title: string;
  description: string;
  timestamp: string;
  icon?: string;
}

export interface Complaint {
  id: string;
  title: string;
  description: string;
  category: ComplaintCategory;
  building: string;
  room: string;
  status: ComplaintStatus;
  urgency: ComplaintUrgency;
  studentId: string;
  studentName: string;
  studentRollNo: string;
  studentEmail: string;
  createdAt: string;
  updatedAt: string;
  imageUrl?: string;
  imageAlt?: string;
  videoUrl?: string;
  videoName?: string;
  audioUrl?: string;
  voiceTranscript?: string;
  assignedDept?: string;
  assignedDeptId?: string;
  assignedHodName?: string;
  assignedHodEmail?: string;
  assignedTechName?: string;
  assignedTechExt?: string;
  officialNote?: string;
  progressPercent: number;
  timeline: TimelineStep[];
  activityLog: ActivityLogItem[];
  priorityAlert?: string;
  confidence?: number;
  facilityTagId?: string;
  facilityAssetName?: string;
  targetSlaHours?: number;
  slaDeadlineIso?: string;
  isDelayed?: boolean;
  isEscalated?: boolean;
  escalationLevel?: EscalationLevel;
  escalatedTo?: string;
  escalatedAt?: string;
  escalationNotice?: string;
  aiIdentifiedReason?: string;
  satisfactionRating?: number; // 1 to 5 stars
  satisfactionFeedback?: string;
  satisfactionSubmittedAt?: string;
}

export interface CampusAsset {
  id: string;
  tagId: string;
  name: string;
  category: ComplaintCategory;
  building: string;
  room: string;
  installedDate: string;
  warrantyExpiry: string;
  lastServicedDate: string;
  nextScheduledService: string;
  status: 'Operational' | 'Degraded' | 'Under Maintenance' | 'Replacement Due';
  healthScore: number; // 0 - 100
  failureRisk: 'Low' | 'Medium' | 'High' | 'Critical';
  predictedFailureReason?: string;
  serialNumber: string;
  totalComplaintsLogged: number;
  maintenanceHistory: Array<{
    date: string;
    action: string;
    technician: string;
    costEstimate?: string;
    complaintId?: string;
  }>;
}

export interface FacilityTagInfo {
  tagId: string;
  assetName: string;
  building: string;
  room: string;
  category: ComplaintCategory;
  defaultUrgency?: ComplaintUrgency;
  descriptionHint?: string;
  serialNumber?: string;
  lastServiced?: string;
}

export interface DepartmentInfo {
  id: string;
  name: string;
  shortCode: string;
  hodName: string;
  hodTitle: string;
  hodEmail: string;
  contactPhone: string;
  leadTechnician: string;
  technicianPhone: string;
  categoryKeys: ComplaintCategory[];
  slaStandardHours: {
    critical: number;
    high: number;
    medium: number;
    low: number;
  };
}

export interface RecurringProblemCluster {
  id: string;
  clusterTitle: string;
  category: ComplaintCategory;
  building: string;
  roomArea: string;
  occurrencesCount: number;
  relatedComplaintIds: string[];
  severity: 'critical' | 'high' | 'medium';
  rootCauseDiagnosis: string;
  suggestedPreventativeAction: string;
  trend: 'increasing' | 'stable' | 'new';
  lastReported: string;
}

export interface AppNotification {
  id: string;
  complaintId?: string;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  type: 'status_update' | 'update' | 'resolved' | 'notice' | 'dispatch';
}

export interface StudentUser {
  id: string;
  name: string;
  rollNo: string;
  email: string;
  block: string;
  avatarUrl: string;
}

export interface AdminUser {
  id: string;
  name: string;
  staffId: string;
  email: string;
  department: string;
  roleTitle?: string;
  role?: string;
  avatarUrl?: string;
}

export type ActiveTab = 'dashboard' | 'report' | 'my-issues' | 'alerts' | 'ai-chat' | 'campus-map';

export type PortalMode = 'student' | 'admin';

export type ChatRole = 'triage_specialist' | 'technical_advisor' | 'policy_officer';
export type ChatModelType = 'general' | 'fast' | 'complex';

export interface GroundingWebSource {
  title: string;
  url: string;
}

export interface GroundingMapPlace {
  title: string;
  uri: string;
  address?: string;
  lat?: number;
  lng?: number;
  reviewSnippets?: Array<{
    content?: string;
    author?: string;
    googleMapsUri?: string;
  }>;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
  modelUsed?: string;
  searchSources?: GroundingWebSource[];
  mapPlaces?: GroundingMapPlace[];
}

