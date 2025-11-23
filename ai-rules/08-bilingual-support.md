# Bilingual Support (English + Malayalam)

## Overview
DataTrack must handle documents in English, Malayalam, and mixed-language content. Kerala government organizations like KMRL frequently use both languages.

## OCR Strategy

### Google Cloud Vision (Primary)
- ✅ Best Malayalam recognition accuracy
- ✅ Handles mixed English-Malayalam text
- ✅ Preserves text layout and structure
- ✅ Good with government forms and official documents

### Setup
```typescript
// lib/ai/ocr.ts
import vision from '@google-cloud/vision';

const visionClient = new vision.ImageAnnotatorClient({
  keyFilename: process.env.GOOGLE_APPLICATION_CREDENTIALS
});

export async function extractText(imageBuffer: Buffer) {
  const [result] = await visionClient.textDetection({
    image: { content: imageBuffer.toString('base64') },
    imageContext: {
      languageHints: ['en', 'ml'], // English and Malayalam
    }
  });

  const detections = result.textAnnotations || [];

  return {
    fullText: detections[0]?.description || '',
    confidence: calculateConfidence(detections),
    language: detectPrimaryLanguage(detections[0]?.description || ''),
    blocks: extractTextBlocks(detections)
  };
}
```

## Language Detection

### Detect Primary Language
```typescript
// lib/utils/language.ts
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
```

## Translation (Optional for Demo)

### Using Google Translate API
```typescript
// lib/ai/translate.ts
import { Translate } from '@google-cloud/translate/build/src/v2';

const translate = new Translate({
  key: process.env.GOOGLE_TRANSLATE_API_KEY
});

export async function translateText(
  text: string,
  targetLanguage: 'en' | 'ml'
): Promise<string> {
  try {
    const [translation] = await translate.translate(text, targetLanguage);
    return translation;
  } catch (error) {
    console.error('Translation error:', error);
    return text; // Return original if translation fails
  }
}

// Batch translation for efficiency
export async function translateBatch(
  texts: string[],
  targetLanguage: 'en' | 'ml'
): Promise<string[]> {
  const [translations] = await translate.translate(texts, targetLanguage);
  return Array.isArray(translations) ? translations : [translations];
}
```

## UI Text Management (i18n)

### Setup next-intl
```bash
npm install next-intl
```

### Configuration
```typescript
// i18n.ts
import { getRequestConfig } from 'next-intl/server';

export default getRequestConfig(async ({ locale }) => ({
  messages: (await import(`./messages/${locale}.json`)).default
}));
```

### Message Files
```json
// messages/en.json
{
  "common": {
    "loading": "Loading...",
    "error": "An error occurred",
    "submit": "Submit",
    "cancel": "Cancel"
  },
  "documents": {
    "title": "Documents",
    "upload": "Upload Document",
    "categories": {
      "engineering": "Engineering",
      "maintenance": "Maintenance",
      "safety": "Safety",
      "financial": "Financial"
    }
  }
}
```

```json
// messages/ml.json
{
  "common": {
    "loading": "ലോഡ് ചെയ്യുന്നു...",
    "error": "ഒരു പിശക് സംഭവിച്ചു",
    "submit": "സമർപ്പിക്കുക",
    "cancel": "റദ്ദാക്കുക"
  },
  "documents": {
    "title": "രേഖകൾ",
    "upload": "രേഖ അപ്‌ലോഡ് ചെയ്യുക",
    "categories": {
      "engineering": "എഞ്ചിനീയറിംഗ്",
      "maintenance": "അറ്റകുറ്റപ്പണി",
      "safety": "സുരക്ഷ",
      "financial": "സാമ്പത്തിക"
    }
  }
}
```

### Usage in Components
```typescript
'use client';

import { useTranslations } from 'next-intl';

export function DocumentUploader() {
  const t = useTranslations('documents');

  return (
    <div>
      <h2>{t('title')}</h2>
      <button>{t('upload')}</button>
    </div>
  );
}
```

## Language Switcher Component

```typescript
'use client';

import { useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export function LanguageSwitcher() {
  const router = useRouter();
  const pathname = usePathname();
  const [locale, setLocale] = useState('en');

  const handleLanguageChange = (newLocale: string) => {
    setLocale(newLocale);

    // Update locale in path
    const newPathname = pathname.replace(/^\/[a-z]{2}/, `/${newLocale}`);
    router.push(newPathname);

    // Store preference
    localStorage.setItem('preferred-language', newLocale);
  };

  return (
    <Select value={locale} onValueChange={handleLanguageChange}>
      <SelectTrigger className="w-32">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="en">English</SelectItem>
        <SelectItem value="ml">മലയാളം</SelectItem>
      </SelectContent>
    </Select>
  );
}
```

## Malayalam Text Rendering

### Font Setup
```css
/* app/globals.css */
@import url('https://fonts.googleapis.com/css2?family=Noto+Sans+Malayalam:wght@400;500;600;700&display=swap');

.malayalam-text {
  font-family: 'Noto Sans Malayalam', sans-serif;
  line-height: 1.8; /* Malayalam needs more line height */
}

/* Ensure Malayalam renders properly everywhere */
html {
  font-family: 'Inter', 'Noto Sans Malayalam', sans-serif;
}
```

### Component with Malayalam Support
```typescript
interface TextDisplayProps {
  text: string;
  language: 'en' | 'ml' | 'mixed';
}

export function TextDisplay({ text, language }: TextDisplayProps) {
  const className = language === 'ml' || language === 'mixed'
    ? 'malayalam-text'
    : '';

  return (
    <p className={`${className} text-base leading-relaxed`}>
      {text}
    </p>
  );
}
```

## Mixed Language Search

### Search Query Handling
```typescript
// lib/search/query-processor.ts
export function processSearchQuery(query: string) {
  const language = detectLanguage(query);

  // Transliteration for Malayalam queries
  if (language === 'ml') {
    // Search both original Malayalam and transliterated English
    return {
      original: query,
      transliterated: transliterateToEnglish(query),
      language: 'ml'
    };
  }

  return {
    original: query,
    transliterated: null,
    language
  };
}

// Simple Malayalam to English transliteration mapping
const malayalamToEnglish: Record<string, string> = {
  'സ്റ്റേഷൻ': 'station',
  'ട്രെയിൻ': 'train',
  'സുരക്ഷ': 'safety',
  'അപകടം': 'accident',
  'അറ്റകുറ്റപ്പണി': 'maintenance',
  // Add more as needed
};

export function transliterateToEnglish(malayalamText: string): string {
  let transliterated = malayalamText;

  Object.entries(malayalamToEnglish).forEach(([ml, en]) => {
    transliterated = transliterated.replace(new RegExp(ml, 'g'), en);
  });

  return transliterated;
}
```

## AI Prompts for Malayalam Content

### Classification with Malayalam Support
```typescript
const classificationPrompt = `
Analyze this document which may be in English, Malayalam, or both languages.
Classify it into one of these KMRL categories:
ENGINEERING, MAINTENANCE, SAFETY, FINANCIAL, REGULATORY, HR, LEGAL, OPERATIONAL

Document text:
${documentText}

The document language is: ${detectedLanguage}

If the document is in Malayalam (മലയാളം), understand the content and classify appropriately.

Common Malayalam terms to recognize:
- സുരക്ഷ (Safety)
- അറ്റകുറ്റപ്പണി (Maintenance)
- സാമ്പത്തിക (Financial)
- എഞ്ചിനീയറിംഗ് (Engineering)

Return JSON with: category, confidence, reasoning (in English)
`;
```

### Entity Extraction for Malayalam
```typescript
const entityExtractionPrompt = `
Extract key information from this ${language} document:

Document:
${documentText}

Extract:
1. Dates (in any format - DD/MM/YYYY or Malayalam date format)
2. Amounts (₹, INR, or Malayalam numerals)
3. Location/Station names (English or Malayalam)
4. Person names (English or Malayalam)
5. Reference numbers (PO numbers, Job card numbers, etc.)

If Malayalam numerals are present, convert to Arabic numerals.
If dates are in Malayalam format, convert to ISO format.

Return structured JSON.
`;
```

## Gemini API for Malayalam

### Gemini 2.5 Flash with Malayalam
```typescript
import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

export async function processMalayalam Document(text: string) {
  const model = genAI.getGenerativeModel({
    model: 'gemini-2.5-flash',
    generationConfig: {
      temperature: 0.2, // Lower for accuracy
    }
  });

  const prompt = `
You are analyzing a KMRL (Kochi Metro) document that contains Malayalam text.

Task: Provide a comprehensive summary in English, even if the source is Malayalam.

Document:
${text}

Provide:
1. Document type
2. Key information extracted
3. Priority level (1-10)
4. Action items (if any)
5. Departments to notify

Format as JSON.
`;

  const result = await model.generateContent(prompt);
  const response = result.response.text();

  return JSON.parse(response);
}
```

## Date Format Handling

### Parse Malayalam Date Formats
```typescript
// Common Kerala date formats
export function parseDateFromText(text: string): Date | null {
  // English format: DD/MM/YYYY, DD-MM-YYYY
  const englishRegex = /(\d{1,2})[/-](\d{1,2})[/-](\d{4})/;
  const englishMatch = text.match(englishRegex);

  if (englishMatch) {
    const [, day, month, year] = englishMatch;
    return new Date(`${year}-${month}-${day}`);
  }

  // Malayalam numerals: ൧൨-൦൧-൨൦൨൪ (12-01-2024)
  const malayalamNumerals = '൦൧൨൩൪൫൬൭൮൯';
  const malayalamRegex = new RegExp(`[${malayalamNumerals}]{1,2}[-/][${malayalamNumerals}]{1,2}[-/][${malayalamNumerals}]{4}`);
  const malayalamMatch = text.match(malayalamRegex);

  if (malayalamMatch) {
    const arabicDate = malayalamToArabicNumerals(malayalamMatch[0]);
    return parseDateFromText(arabicDate); // Recursively parse
  }

  return null;
}

function malayalamToArabicNumerals(text: string): string {
  const malayalamDigits = '൦൧൨൩൪൫൬൭൮൯';
  let result = '';

  for (const char of text) {
    const index = malayalamDigits.indexOf(char);
    result += index !== -1 ? index.toString() : char;
  }

  return result;
}
```

## Number Format Handling

### Parse Malayalam and Indian Number Formats
```typescript
export function parseAmount(text: string): number | null {
  // Indian lakhs/crores format: ₹10,50,000 or 10,50,000
  const lakhsRegex = /₹?\s*(\d+(?:,\d{2})*(?:,\d{3}))/;
  const lakhsMatch = text.match(lakhsRegex);

  if (lakhsMatch) {
    const cleanedNumber = lakhsMatch[1].replace(/,/g, '');
    return parseFloat(cleanedNumber);
  }

  // Malayalam numerals: ₹൧൦,൫൦,൦൦൦
  const malayalamAmount = extractMalayalamAmount(text);
  if (malayalamAmount) {
    return parseFloat(malayalamToArabicNumerals(malayalamAmount));
  }

  // Standard format: ₹10000 or 10000
  const standardRegex = /₹?\s*(\d+(?:\.\d{2})?)/;
  const standardMatch = text.match(standardRegex);

  if (standardMatch) {
    return parseFloat(standardMatch[1]);
  }

  return null;
}
```

## Demo-Ready Bilingual Content

### Sample Documents
```typescript
export const demoDocumentsMalayalam = [
  {
    id: 'demo-ml-1',
    title: 'വൈറ്റില സ്റ്റേഷൻ അറ്റകുറ്റപ്പണി റിപ്പോർട്ട്', // Vyttila Station Maintenance Report
    content: `
സ്റ്റേഷൻ: വൈറ്റില
തീയതി: 15-11-2024
അറ്റകുറ്റപ്പണി തരം: എസ്കലേറ്റർ സർവീസിങ്

പ്രധാന കണ്ടെത്തലുകൾ:
1. എസ്കലേറ്റർ # 2 ലെ മോട്ടോർ ബെയറിംഗ് തേയ്മാനം
2. സുരക്ഷാ സെൻസറുകൾ പരിശോധിച്ചു - സാധാരണ നിലയിൽ
3. അടുത്ത സർവീസിംഗ്: 15-01-2025

ചെലവ്: ₹35,000
`,
    language: 'ml' as const,
    category: 'MAINTENANCE',
    priority: 6
  },
  {
    id: 'demo-mixed-1',
    title: 'Safety Audit Report - സുരക്ഷാ പരിശോധന റിപ്പോർട്ട്',
    content: `
KMRL Safety Audit - December 2024
പരിശോധന കാലയളവ്: ഡിസംബർ 1-15, 2024

Findings / കണ്ടെത്തലുകൾ:

1. Fire Safety Equipment
   - എല്ലാ സ്റ്റേഷനുകളിലും അഗ്നി നിർവ്വാപക ഉപകരണങ്ങൾ പരിശോധിച്ചു
   - Status: Satisfactory / തൃപ്തികരം

2. Emergency Evacuation Drills
   - Staff training completed at 18/22 stations
   - കുറവുള്ള സ്റ്റേഷനുകൾ: Aluva, Edapally, Kadavanthra, Petta

Priority Actions:
- Complete pending drills by 31-12-2024
- Update emergency contact lists
- പുതുക്കിയ സുരക്ഷാ നടപടിക്രമങ്ങൾ വിതരണം ചെയ്യുക
`,
    language: 'mixed' as const,
    category: 'SAFETY',
    priority: 8
  }
];
```

## Testing Malayalam Support

```typescript
// __tests__/language.test.ts
describe('Malayalam Language Support', () => {
  it('should detect Malayalam text', () => {
    const malayalamText = 'സുരക്ഷാ പരിശോധന';
    expect(detectLanguage(malayalamText)).toBe('ml');
  });

  it('should detect mixed language text', () => {
    const mixedText = 'Safety Report - സുരക്ഷാ റിപ്പോർട്ട്';
    expect(detectLanguage(mixedText)).toBe('mixed');
  });

  it('should parse Malayalam numerals', () => {
    const amount = parseAmount('₹൧൦,൫൦,൦൦൦');
    expect(amount).toBe(1050000);
  });

  it('should parse Malayalam dates', () => {
    const date = parseDateFromText('൧൫-൧൧-൨൦൨൪');
    expect(date?.toISOString().split('T')[0]).toBe('2024-11-15');
  });
});
```

---

**Remember:**
- Always test with real Malayalam documents
- Use appropriate fonts (Noto Sans Malayalam)
- Increase line-height for Malayalam text
- Handle both Malayalam and Arabic numerals
- Support mixed-language content
- Translate summaries to English for uniformity
- Test OCR with Malayalam official documents
- Consider right-to-left text handling (rare but possible)
