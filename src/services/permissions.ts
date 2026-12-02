import { ModuleKey, UserRole } from '../types';

export class PermissionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PermissionError';
  }
}

export const TEACHER_ONLY_MODULES: ModuleKey[] = ['fees', 'activity-logs', 'student-profile'];

export const STUDENT_ALLOWED_MODULES: ModuleKey[] = [
  'dashboard',
  'school-updates',
  'textbooks',
  'lesson-notes',
  'revision-library',
  'enrichment',
  'homework',
  'weekly-tests',
  'model-papers',
  'mock-tests',
  'class-summaries',
  'rewards',
  'quizzes',
  'live-classes',
  'chat',
  'presentations',
  'timetable',
  'performance',
  'progress',
  'reports',
  'notifications',
  'settings',
];

export const TEACHER_ALLOWED_MODULES: ModuleKey[] = [
  ...STUDENT_ALLOWED_MODULES,
  ...TEACHER_ONLY_MODULES,
];

export function canAccessModule(role: UserRole, module: ModuleKey): boolean {
  if (role === 'teacher') return TEACHER_ALLOWED_MODULES.includes(module);
  return STUDENT_ALLOWED_MODULES.includes(module);
}

export function assertTeacher(role: UserRole, actionDescription: string): void {
  if (role !== 'teacher') {
    throw new PermissionError(
      `Access denied: Student role is not permitted to ${actionDescription}.`
    );
  }
}

export function assertModuleAccess(role: UserRole, module: ModuleKey): void {
  if (!canAccessModule(role, module)) {
    throw new PermissionError(
      `Access denied: "${module}" module is restricted for ${role} accounts.`
    );
  }
}

/**
 * Strips teacher-only private fields before returning objects to student views.
 */
export function sanitizeForStudent<T extends object>(
  record: T,
  privateKeys: (keyof T)[]
): T {
  const clone = { ...record };
  for (const key of privateKeys) {
    delete clone[key];
  }
  return clone;
}
