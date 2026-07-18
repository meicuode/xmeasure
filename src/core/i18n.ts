/**
 * Tiny i18n. Locale comes from settings ('en' default); the settings webview
 * can switch it. Missing keys fall back to English, then to the key itself.
 */
import en from './locales/en.json';
import zhCn from './locales/zh-cn.json';
import { getSetting } from './settings';

const DICTS: Record<string, Record<string, string>> = {
  en: en as Record<string, string>,
  'zh-cn': zhCn as Record<string, string>,
};

export function t(key: string): string {
  let locale = 'en';
  try {
    locale = getSetting('locale') || 'en';
  } catch (e) {
    // outside Sketch (unit tests) settings are unavailable — use English
  }
  const dict = DICTS[locale] || DICTS.en;
  return dict[key] || DICTS.en[key] || key;
}
