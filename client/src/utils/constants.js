export const ROLES = {
  ADMIN: 'admin',
  MANAGER: 'manager',
  MEMBER: 'member',
};

export const ROLE_LABELS = {
  admin: 'Admin',
  manager: 'Manager',
  member: 'Team Member',
};

export const PROJECT_STATUSES = [
  { value: 'active', label: 'Active' },
  { value: 'on-hold', label: 'On Hold' },
  { value: 'completed', label: 'Completed' },
];

export const TASK_STATUSES = [
  { value: 'todo', label: 'To Do' },
  { value: 'in-progress', label: 'In Progress' },
  { value: 'completed', label: 'Completed' },
];

export const TASK_PRIORITIES = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];

export const STATUS_BADGE_MAP = {
  todo: { label: 'To Do', variant: 'neutral' },
  'in-progress': { label: 'In Progress', variant: 'warning' },
  completed: { label: 'Completed', variant: 'success' },
  active: { label: 'Active', variant: 'info' },
  'on-hold': { label: 'On Hold', variant: 'warning' },
};

export const PRIORITY_BADGE_MAP = {
  low: { label: 'Low', variant: 'neutral' },
  medium: { label: 'Medium', variant: 'warning' },
  high: { label: 'High', variant: 'danger' },
};

export const ROLE_BADGE_MAP = {
  admin: { label: 'Admin', variant: 'primary' },
  manager: { label: 'Manager', variant: 'info' },
  member: { label: 'Member', variant: 'neutral' },
};
