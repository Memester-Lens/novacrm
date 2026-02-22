export type {
  Account,
  Contact,
  Opportunity,
  Activity,
  User,
  ApiResponse,
  LoginInput,
  RegisterInput,
  AccountCreateInput,
  AccountUpdateInput,
  ContactCreateInput,
  ContactUpdateInput,
  OpportunityCreateInput,
  OpportunityUpdateInput,
  ActivityCreateInput,
  ListQueryInput,
} from '@novacrm/shared';

export type {
  OpportunityStage,
  Industry,
  ActivityType,
  EntityType,
} from '@novacrm/shared';

// Frontend-specific types

export type SortDirection = 'asc' | 'desc';
export type ViewMode = 'table' | 'kanban';

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  message: string;
  duration?: number;
}
