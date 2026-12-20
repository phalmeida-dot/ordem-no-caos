import type { Language } from '@/contexts/LanguageContext';
import { pt } from './pt';
import { en } from './en';
import { es } from './es';
import { fr } from './fr';
import { it } from './it';
import { zh } from './zh';
import { ja } from './ja';

export const translations: Record<Language, Record<string, string>> = {
  pt,
  en,
  es,
  fr,
  it,
  zh,
  ja,
};
