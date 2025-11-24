export function detectLanguage(text: string): 'en' | 'ml' | 'mixed' {
  // Malayalam Unicode range: 0x0D00-0x0D7F
  const malayalamRegex = /[\u0D00-\u0D7F]/g;
  const englishRegex = /[a-zA-Z]/g;

  const malayalamMatches = (text.match(malayalamRegex) || []).length;
  const englishMatches = (text.match(englishRegex) || []).length;

  const total = malayalamMatches + englishMatches;

  if (total === 0) return 'en'; // Default to English

  const malayalamRatio = malayalamMatches / total;

  if (malayalamRatio > 0.7) return 'ml';
  if (malayalamRatio < 0.3) return 'en';
  return 'mixed';
}

export function isPredomiantlyMalayalam(text: string): boolean {
  return detectLanguage(text) === 'ml';
}

export function hasMalayalamContent(text: string): boolean {
  const malayalamRegex = /[\u0D00-\u0D7F]/;
  return malayalamRegex.test(text);
}

export function malayalamToEnglishNumerals(text: string): string {
  const malayalamDigits = '൦൧൨൩൪൫൬൭൮൯';
  let result = '';

  for (const char of text) {
    const index = malayalamDigits.indexOf(char);
    result += index !== -1 ? index.toString() : char;
  }

  return result;
}

export function englishToMalayalamNumerals(text: string): string {
  const malayalamDigits = '൦൧൨൩൪൫൬൭൮൯';
  const englishDigits = '0123456789';

  let result = '';

  for (const char of text) {
    const index = englishDigits.indexOf(char);
    result += index !== -1 ? malayalamDigits[index] : char;
  }

  return result;
}

// Common Malayalam terms used in KMRL documents
export const malayalamTerms = {
  safety: 'സുരക്ഷ',
  station: 'സ്റ്റേഷൻ',
  date: 'തീയതി',
  maintenance: 'അറ്റകുറ്റപ്പണി',
  financial: 'സാമ്പത്തിക',
  engineering: 'എഞ്ചിനീയറിംഗ്',
  operational: 'പ്രവർത്തനം',
  urgent: 'അടിയന്തര',
  emergency: 'അപകടം',
  important: 'പ്രധാനപ്പെട്ട',
  immediately: 'ഉടനെ',
  quickly: 'വേഗത്തിൽ'
};

export function getLanguageDisplayName(language: 'en' | 'ml' | 'mixed'): string {
  switch (language) {
    case 'en':
      return 'English';
    case 'ml':
      return 'Malayalam';
    case 'mixed':
      return 'Mixed (English + Malayalam)';
    default:
      return 'Unknown';
  }
}

export function extractMalayalamWords(text: string): string[] {
  const malayalamWordRegex = /[\u0D00-\u0D7F]+/g;
  return text.match(malayalamWordRegex) || [];
}

export function containsKnownMalayalamTerms(text: string): { term: string; meaning: string }[] {
  const foundTerms: { term: string; meaning: string }[] = [];

  Object.entries(malayalamTerms).forEach(([meaning, term]) => {
    if (text.includes(term)) {
      foundTerms.push({ term, meaning });
    }
  });

  return foundTerms;
}

export function getLanguageStatistics(text: string) {
  const malayalamRegex = /[\u0D00-\u0D7F]/g;
  const englishRegex = /[a-zA-Z]/g;
  const digitRegex = /\d/g;
  const malayalamDigitRegex = /[൦൧൨൩൪൫൬൭൮൯]/g;

  const malayalamChars = (text.match(malayalamRegex) || []).length;
  const englishChars = (text.match(englishRegex) || []).length;
  const englishDigits = (text.match(digitRegex) || []).length;
  const malayalamDigits = (text.match(malayalamDigitRegex) || []).length;

  const total = malayalamChars + englishChars + englishDigits + malayalamDigits;

  return {
    malayalam: {
      characters: malayalamChars,
      digits: malayalamDigits,
      percentage: total > 0 ? Math.round((malayalamChars / total) * 100) : 0
    },
    english: {
      characters: englishChars,
      digits: englishDigits,
      percentage: total > 0 ? Math.round((englishChars / total) * 100) : 0
    },
    total,
    predominantLanguage: detectLanguage(text)
  };
}
