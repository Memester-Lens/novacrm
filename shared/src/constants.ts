export const OPPORTUNITY_STAGES = [
  { value: 'prospecting', label: 'Prospecting', probability: 10, color: '#6366F1' },
  { value: 'discovery', label: 'Discovery', probability: 25, color: '#8B5CF6' },
  { value: 'proposal', label: 'Proposal', probability: 50, color: '#EC4899' },
  { value: 'negotiation', label: 'Negotiation', probability: 75, color: '#F59E0B' },
  { value: 'closed_won', label: 'Closed Won', probability: 100, color: '#10B981' },
  { value: 'closed_lost', label: 'Closed Lost', probability: 0, color: '#EF4444' },
] as const;

export type OpportunityStage = typeof OPPORTUNITY_STAGES[number]['value'];

export const INDUSTRIES = [
  'Technology',
  'Healthcare',
  'Finance',
  'Manufacturing',
  'Retail',
  'Energy',
  'Education',
  'Real Estate',
  'Consulting',
  'Media',
  'Transportation',
  'Other',
] as const;

export type Industry = typeof INDUSTRIES[number];

export const ACTIVITY_TYPES = ['note', 'call', 'email', 'stage_change', 'field_change'] as const;
export type ActivityType = typeof ACTIVITY_TYPES[number];

export const ENTITY_TYPES = ['account', 'contact', 'opportunity'] as const;
export type EntityType = typeof ENTITY_TYPES[number];

export const USER_ROLES = ['admin', 'user'] as const;
export type UserRole = typeof USER_ROLES[number];
