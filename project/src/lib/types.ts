export type UserRole = 'admin' | 'editor' | 'reporter';

export type AccountStatus =
  | 'pending'
  | 'approved'
  | 'temporarily_suspended'
  | 'suspended'
  | 'expired'
  | 'rejected';

export type ArticleStatus =
  | 'draft'
  | 'submitted'
  | 'under_review'
  | 'approved'
  | 'published'
  | 'rejected';

export interface Profile {
  id: string;
  full_name: string;
  phone: string;
  role: UserRole;
  status: AccountStatus;
  application_no: string | null;
  reporter_id: string | null;
  designation: string;
  district: string;
  upazila: string;
  address: string;
  experience: string;
  photo_url: string | null;
  organization: string;
  rejection_reason: string | null;
  qr_token: string | null;
  id_valid_until: string | null;
  suspension_type: 'temporary' | 'permanent' | null;
  suspension_reason: string | null;
  suspension_reason_bn: string | null;
  suspension_start: string | null;
  suspension_end: string | null;
  show_suspension_public: boolean;
  internal_notes: string | null;
  approved_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface NewsArticle {
  id: string;
  author_id: string;
  author_name: string | null;
  headline: string;
  slug: string | null;
  summary: string;
  body: string;
  category: string;
  location: string;
  district: string;
  upazila: string;
  incident_date: string | null;
  photo_url: string | null;
  video_url: string | null;
  attachment_url: string | null;
  status: ArticleStatus;
  review_note: string | null;
  is_breaking: boolean;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AuditLog {
  id: string;
  actor_id: string | null;
  actor_name: string | null;
  action: string;
  details: string;
  created_at: string;
}

export interface StatusHistory {
  id: string;
  profile_id: string;
  old_status: string | null;
  new_status: string;
  note: string | null;
  actor_name: string | null;
  created_at: string;
}

export interface StaffInvitation {
  id: string;
  email: string;
  role: 'admin' | 'editor';
  used_at: string | null;
  used_by: string | null;
  created_at: string;
}

export interface VerifyResult {
  full_name: string;
  reporter_id: string;
  designation: string;
  organization: string;
  district: string;
  upazila: string;
  photo_url: string | null;
  status: AccountStatus;
  approved_at: string | null;
  id_valid_until: string | null;
  suspension_type: 'temporary' | 'permanent' | null;
  suspension_end: string | null;
  suspension_reason_public: string | null;
  suspension_reason_public_bn: string | null;
}

export const NEWS_CATEGORIES = [
  'Politics',
  'Business',
  'Sports',
  'Technology',
  'Entertainment',
  'Health',
  'Education',
  'General',
] as const;

export const ARTICLE_STATUS_LABELS: Record<ArticleStatus, string> = {
  draft: 'Draft',
  submitted: 'Pending Review',
  under_review: 'Under Review',
  approved: 'Approved',
  published: 'Published',
  rejected: 'Rejected',
};

export const DISTRICTS = [
  'Dhaka', 'Chattogram', 'Rajshahi', 'Khulna', 'Barishal', 'Sylhet',
  'Rangpur', 'Mymensingh', 'Cumilla', 'Cox\u2019s Bazar', 'Gazipur', 'Narayanganj',
];
