import type { CheerioAPI } from 'cheerio';
import type { SemanticAnalysisResult, Issue } from '../types';

export function analyzeSemanticStructure($: CheerioAPI): SemanticAnalysisResult {
  const issues: Issue[] = [];
  let score = 0;

  const h1Count = $('h1').length;
  const headingLevels: number[] = [];
  for (let level = 1; level <= 6; level++) {
    const count = $(`h${level}`).length;
    if (count > 0) {
      headingLevels.push(level);
    }
  }

  const semanticElements = ['article', 'section', 'nav', 'main', 'aside', 'header', 'footer'];
  const hasSemanticElements = semanticElements.some(tag => $(tag).length > 0);

  if (h1Count === 1) {
    score += 40;
  } else if (h1Count > 1) {
    score += 20;
    issues.push({
      category: 'semantic',
      severity: 'warning',
      description: `Found ${h1Count} h1 elements. Best practice is to have exactly one h1 per page.`,
      recommendation: 'Use only one h1 element as the main page heading. Use h2-h6 for subheadings.',
    });
  } else {
    issues.push({
      category: 'semantic',
      severity: 'critical',
      description: 'No h1 element found on the page.',
      recommendation: 'Add an h1 element as the main heading of your page to improve semantic structure and AI comprehension.',
    });
  }

  const hasValidHierarchy = validateHeadingHierarchy(headingLevels);
  if (hasValidHierarchy) {
    score += 30;
  } else {
    score += 15;
    issues.push({
      category: 'semantic',
      severity: 'warning',
      description: 'Heading hierarchy has skipped levels (e.g., h1 followed by h3 without h2).',
      recommendation: 'Maintain a logical heading hierarchy without skipping levels. Follow h1 with h2, h2 with h3, etc.',
    });
  }

  if (hasSemanticElements) {
    score += 30;
  } else {
    issues.push({
      category: 'semantic',
      severity: 'warning',
      description: 'No semantic HTML5 elements (article, section, nav, main, aside, header, footer) found.',
      recommendation: 'Use semantic HTML5 elements to structure your content. This helps AI systems understand the purpose and organization of different page sections.',
    });
  }

  score = Math.min(score, 100);

  return {
    score,
    issues,
    metadata: {
      h1Count,
      headingLevels,
      hasSemanticElements,
    },
  };
}

function validateHeadingHierarchy(levels: number[]): boolean {
  if (levels.length === 0) return true;

  const sortedLevels = [...levels].sort((a, b) => a - b);

  for (let i = 0; i < sortedLevels.length - 1; i++) {
    if (sortedLevels[i + 1] - sortedLevels[i] > 1) {
      return false;
    }
  }

  return true;
}
