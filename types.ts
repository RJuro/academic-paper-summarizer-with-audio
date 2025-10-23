export type LanguageCode = 'en' | 'da' | 'es' | 'de';

export interface Language {
  code: LanguageCode;
  name: string;
}

export interface Voice {
  name: string;
  gender: 'Male' | 'Female' | 'Neutral';
}

export type AppState = 'language_selection' | 'upload' | 'processing' | 'results';

export type ProgressStep = 'metadata' | 'outline' | 'elements' | 'synthesis';

export type ProgressStatus = 'pending' | 'in_progress' | 'completed' | 'error';

export type Progress = Record<ProgressStep, ProgressStatus>;

export interface Metadata {
  title: string;
  authors: string;
  field: string;
  year: string;
}

export interface SummaryData {
  metadata: Metadata;
  outline: string;
  keyElements: string;
  finalSummary: string;
}

export interface AudioData {
  audioBase64: string;
  script: string;
  // FIX: Add optional 'audioBlob' property to store the generated audio blob and resolve type errors in App.tsx.
  audioBlob?: Blob;
  voiceName?: string;
}

export interface PdfData {
  base64: string;
  mimeType: string;
}
