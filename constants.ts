
import { Language, Progress, Voice } from './types';

export const LANGUAGES: Language[] = [
  { code: 'en', name: 'English' },
  { code: 'da', name: 'Danish' },
  { code: 'es', name: 'Spanish' },
  { code: 'de', name: 'German' },
];

export const VOICES: Voice[] = [
  { name: 'Kore', gender: 'Female' },
  { name: 'Puck', gender: 'Male' },
  { name: 'Charon', gender: 'Male' },
  { name: 'Fenrir', gender: 'Male' },
  { name: 'Zephyr', gender: 'Female' },
];

export const INITIAL_PROGRESS: Progress = {
  metadata: 'pending',
  outline: 'pending',
  elements: 'pending',
  synthesis: 'pending',
};
