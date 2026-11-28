export type DocumentType = 'essay' | 'documentation' | 'report';

export interface DocumentTemplate {
  id: DocumentType;
  label: string;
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

export type SessionStatus = 'active' | 'danger';