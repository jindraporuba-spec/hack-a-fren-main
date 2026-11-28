export type DocumentType = 'essay' | 'documentation' | 'report' | 'freewrite';

export type SessionStatus = 'idle' | 'active' | 'danger' | 'completed' | 'failed';

export interface DocumentTemplate {
  id: DocumentType;
  label: string;
  description: string;
  defaultWords: number;
  defaultMinutes: number;
  initialStructure: string;
}

export interface SessionConfig {
  docType: DocumentType;
  targetWords: number;
  durationMinutes: number;
  inactivityLimitSeconds: number;
  usePresetStructure: boolean;
  requirePhoneLock: boolean;
  sessionId: string;
}

export interface SavedProject {
  id: string;
  title: string;
  docTypeLabel: string;
  wordCount: number;
  text: string;
  createdAt: string;
  success: boolean;
}