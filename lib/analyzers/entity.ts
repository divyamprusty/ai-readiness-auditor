import type { CheerioAPI } from 'cheerio';
import type { EntityAnalysisResult, Issue } from '../types';

const RECOGNIZED_SCHEMA_TYPES = [
  'Organization',
  'Person',
  'Article',
  'BlogPosting',
  'NewsArticle',
  'WebPage',
  'WebSite',
  'Product',
  'Event',
  'FAQPage',
  'HowTo',
  'Recipe',
  'Review',
  'LocalBusiness',
  'BreadcrumbList',
];

export function analyzeEntityContext($: CheerioAPI): EntityAnalysisResult {
  const issues: Issue[] = [];
  let score = 0;
  let jsonLdCount = 0;
  const schemaTypes: string[] = [];
  let hasMalformed = false;

  const jsonLdScripts = $('script[type="application/ld+json"]');

  if (jsonLdScripts.length === 0) {
    issues.push({
      category: 'entity',
      severity: 'critical',
      description: 'No Schema.org structured data (JSON-LD) found on the page.',
      recommendation: 'Add JSON-LD structured data to help AI systems understand your content entities. Start with basic Organization or WebPage schema.',
    });
  } else {
    jsonLdScripts.each((_, element) => {
      const scriptContent = $(element).html();
      if (!scriptContent) return;

      try {
        const jsonData = JSON.parse(scriptContent);
        jsonLdCount++;

        const types = extractSchemaTypes(jsonData);
        schemaTypes.push(...types);
      } catch (error) {
        hasMalformed = true;
        issues.push({
          category: 'entity',
          severity: 'warning',
          description: 'Found malformed JSON-LD structured data that could not be parsed.',
          recommendation: 'Validate your JSON-LD markup using the Schema.org validator or Google\'s Rich Results Test tool.',
        });
      }
    });

    if (jsonLdCount > 0) {
      score += 60;
    }

    if (jsonLdCount > 1) {
      score += 20;
    }

    const hasRecognizedTypes = schemaTypes.some(type =>
      RECOGNIZED_SCHEMA_TYPES.includes(type)
    );

    if (hasRecognizedTypes) {
      score += 20;
    } else if (jsonLdCount > 0 && !hasMalformed) {
      issues.push({
        category: 'entity',
        severity: 'info',
        description: 'JSON-LD structured data found, but no commonly recognized Schema.org types detected.',
        recommendation: 'Consider adding widely-recognized Schema.org types like Organization, Article, or Product to maximize AI comprehension.',
      });
    }

    if (hasMalformed && jsonLdCount > 0) {
      score = Math.max(score - 10, 10);
    }
  }

  score = Math.min(score, 100);

  return {
    score,
    issues,
    metadata: {
      jsonLdCount,
      schemaTypes: [...new Set(schemaTypes)],
      hasMalformed,
    },
  };
}

function extractSchemaTypes(data: any): string[] {
  const types: string[] = [];

  if (!data) return types;

  if (data['@type']) {
    if (Array.isArray(data['@type'])) {
      types.push(...data['@type']);
    } else if (typeof data['@type'] === 'string') {
      types.push(data['@type']);
    }
  }

  if (Array.isArray(data['@graph'])) {
    data['@graph'].forEach((item: any) => {
      types.push(...extractSchemaTypes(item));
    });
  }

  if (typeof data === 'object' && !Array.isArray(data)) {
    Object.values(data).forEach(value => {
      if (typeof value === 'object' && value !== null && !('@type' in value)) {
        types.push(...extractSchemaTypes(value));
      }
    });
  }

  return types;
}
