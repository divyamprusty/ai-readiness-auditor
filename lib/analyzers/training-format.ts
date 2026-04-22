import type { CheerioAPI } from 'cheerio';
import type { TrainingFormatAnalysisResult, Issue } from '../types';

export function analyzeTrainingFormats($: CheerioAPI): TrainingFormatAnalysisResult {
  const issues: Issue[] = [];
  let score = 0;

  const hasFAQSchema = checkForFAQSchema($);
  const faqPatternCount = detectFAQPatterns($);
  const qaPairCount = countQAPairs($);

  if (hasFAQSchema) {
    score += 50;
  }

  if (faqPatternCount > 0) {
    score += 30;
  }

  if (qaPairCount >= 5) {
    score += 20;
  } else if (qaPairCount >= 1) {
    score += 10;
  }

  if (!hasFAQSchema && faqPatternCount === 0 && qaPairCount === 0) {
    issues.push({
      category: 'trainingFormat',
      severity: 'warning',
      description: 'No training-friendly content formats (FAQ, Q&A) detected on the page.',
      recommendation: 'Add FAQ or Q&A content with proper markup (FAQPage schema or semantic HTML) to help AI systems extract knowledge from your site.',
    });
  } else if (!hasFAQSchema && (faqPatternCount > 0 || qaPairCount > 0)) {
    issues.push({
      category: 'trainingFormat',
      severity: 'info',
      description: 'FAQ or Q&A content detected, but no FAQPage Schema.org markup found.',
      recommendation: 'Add FAQPage Schema.org markup to your FAQ content to maximize AI training value and search engine visibility.',
    });
  }

  score = Math.min(score, 100);

  return {
    score,
    issues,
    metadata: {
      hasFAQSchema,
      faqPatternCount,
      qaPairCount,
    },
  };
}

function checkForFAQSchema($: CheerioAPI): boolean {
  const jsonLdScripts = $('script[type="application/ld+json"]');
  let hasFAQSchema = false;

  jsonLdScripts.each((_, element) => {
    const scriptContent = $(element).html();
    if (!scriptContent) return;

    try {
      const jsonData = JSON.parse(scriptContent);
      if (containsFAQType(jsonData)) {
        hasFAQSchema = true;
      }
    } catch (error) {
      // Ignore malformed JSON
    }
  });

  return hasFAQSchema;
}

function containsFAQType(data: any): boolean {
  if (!data) return false;

  if (data['@type']) {
    const types = Array.isArray(data['@type']) ? data['@type'] : [data['@type']];
    if (types.some((type: string) => type === 'FAQPage' || type === 'QAPage')) {
      return true;
    }
  }

  if (Array.isArray(data['@graph'])) {
    return data['@graph'].some((item: any) => containsFAQType(item));
  }

  return false;
}

function detectFAQPatterns($: CheerioAPI): number {
  let count = 0;

  $('[class*="faq" i], [id*="faq" i]').each(() => {
    count++;
  });

  const definitionLists = $('dl');
  definitionLists.each((_, dl) => {
    const dtCount = $(dl).find('dt').length;
    const ddCount = $(dl).find('dd').length;
    if (dtCount > 0 && ddCount > 0) {
      count++;
    }
  });

  return count;
}

function countQAPairs($: CheerioAPI): number {
  let qaPairCount = 0;

  $('dl').each((_, dl) => {
    const dtElements = $(dl).find('dt');
    const ddElements = $(dl).find('dd');
    qaPairCount += Math.min(dtElements.length, ddElements.length);
  });

  const questionPattern = /\b(question|q)[\s:]/i;
  const answerPattern = /\b(answer|a)[\s:]/i;

  let lastWasQuestion = false;
  $('*').each((_, element) => {
    const text = $(element).text().trim();
    const tagName = (element as any).tagName?.toLowerCase();

    if (['script', 'style', 'noscript', 'svg'].includes(tagName)) {
      return;
    }

    if (questionPattern.test(text.substring(0, 100))) {
      lastWasQuestion = true;
    } else if (lastWasQuestion && answerPattern.test(text.substring(0, 100))) {
      qaPairCount++;
      lastWasQuestion = false;
    }
  });

  return qaPairCount;
}
