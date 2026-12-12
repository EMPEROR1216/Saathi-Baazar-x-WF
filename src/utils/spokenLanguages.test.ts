import { describe, expect, it } from 'vitest';
import {
  detectSpokenLanguage,
  getSpokenLanguageMeta,
  SPOKEN_LANGUAGES,
} from './spokenLanguages';

describe('spokenLanguages helpers', () => {
  it('includes 11 Indian shop languages including Marathi and Marwadi', () => {
    expect(SPOKEN_LANGUAGES.length).toBe(11);
    expect(getSpokenLanguageMeta('mwr-IN').speechCode).toBe('hi-IN');
    expect(getSpokenLanguageMeta('mr-IN').speechCode).toBe('mr-IN');
  });

  it('detects regional Unicode scripts and Romanized Marathi/Marwadi clues', () => {
    expect(detectSpokenLanguage('आज वसुली किती झाली?', 'en-IN')).toBe('mr-IN');
    expect(detectSpokenLanguage('aaj vasuli kiti jhali', 'en-IN')).toBe('mr-IN');
    expect(detectSpokenLanguage('आजो कतरो वसूली हुई?', 'en-IN')).toBe('mwr-IN');
    expect(detectSpokenLanguage('எவ்வளவு பாக்கி', 'en-IN')).toBe('ta-IN');
    expect(detectSpokenLanguage('ಬಾಕಿ ಎಷ್ಟು', 'en-IN')).toBe('kn-IN');
    expect(detectSpokenLanguage('કેટલા બાકી છે', 'en-IN')).toBe('gu-IN');
  });
});
