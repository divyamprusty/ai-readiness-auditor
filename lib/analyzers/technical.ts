import type { CheerioAPI } from 'cheerio';
import type { TechnicalAccessibilityResult, Issue } from '../types';

const AI_BOTS = [
  'GPTBot',
  'ClaudeBot',
  'PerplexityBot',
  'Google-Extended',
  'CCBot',
  'anthropic-ai',
  'Bytespider',
];

const FRAMEWORK_INDICATORS = [
  { name: 'React', patterns: ['data-reactroot', 'data-react-', '__NEXT_DATA__'] },
  { name: 'Vue', patterns: ['v-app', 'data-v-', '__NUXT__'] },
  { name: 'Angular', patterns: ['ng-version', 'ng-app', 'ng-controller'] },
  { name: 'Svelte', patterns: ['svelte-', 'data-svelte-'] },
];

export async function analyzeTechnicalAccessibility(
  url: string,
  html: string,
  $: CheerioAPI
): Promise<TechnicalAccessibilityResult> {
  const issues: Issue[] = [];
  let score = 0;

  const robotsAnalysis = await parseRobotsTxt(url);
  const metaRobotsAnalysis = checkMetaRobots($);
  const sitemapAnalysis = await validateSitemap(url, robotsAnalysis.robotsTxtContent);
  const linkAnalysis = analyzeLinkQuality($, url);
  const jsAnalysis = checkJavaScriptDependency(html, $);

  if (robotsAnalysis.aiBotsBlocked.length === 0) {
    score += 30;
  } else if (robotsAnalysis.aiBotsBlocked.length < AI_BOTS.length) {
    score += 15;
    issues.push({
      category: 'technical',
      severity: 'warning',
      description: `Some AI crawlers are blocked in robots.txt: ${robotsAnalysis.aiBotsBlocked.join(', ')}`,
      recommendation: 'Consider allowing all AI crawlers to access your content. Update your robots.txt to remove restrictions for AI bots.',
    });
  } else {
    issues.push({
      category: 'technical',
      severity: 'critical',
      description: 'All AI crawlers are blocked in robots.txt',
      recommendation: 'Remove or modify robots.txt restrictions to allow AI crawlers (GPTBot, ClaudeBot, PerplexityBot, etc.) to access your content.',
    });
  }

  if (metaRobotsAnalysis.hasNoindex) {
    issues.push({
      category: 'technical',
      severity: 'critical',
      description: 'Page has noindex meta tag, preventing AI crawlers from indexing',
      recommendation: 'Remove the noindex directive from your meta robots tag to allow AI crawlers to index your content.',
    });
  } else if (metaRobotsAnalysis.hasNofollow) {
    score += 10;
    issues.push({
      category: 'technical',
      severity: 'warning',
      description: 'Page has nofollow meta tag, limiting AI crawler navigation',
      recommendation: 'Consider removing the nofollow directive to allow AI crawlers to discover linked content.',
    });
  } else {
    score += 20;
  }

  if (sitemapAnalysis.found && sitemapAnalysis.isValid) {
    score += 20;
  } else if (sitemapAnalysis.found && !sitemapAnalysis.isValid) {
    score += 10;
    issues.push({
      category: 'technical',
      severity: 'warning',
      description: 'XML sitemap found but appears to be malformed',
      recommendation: 'Validate and fix your XML sitemap to ensure AI crawlers can properly discover your content.',
    });
  } else {
    score += 5;
    issues.push({
      category: 'technical',
      severity: 'warning',
      description: 'No XML sitemap found',
      recommendation: 'Create an XML sitemap at /sitemap.xml to help AI crawlers discover all your content efficiently.',
    });
  }

  if (linkAnalysis.brokenPercentage < 2) {
    score += 15;
  } else if (linkAnalysis.brokenPercentage < 5) {
    score += 10;
    issues.push({
      category: 'technical',
      severity: 'info',
      description: `${linkAnalysis.brokenPercentage.toFixed(1)}% of internal links appear broken`,
      recommendation: 'Review and fix broken internal links to improve AI crawler navigation.',
    });
  } else {
    score += 5;
    issues.push({
      category: 'technical',
      severity: 'warning',
      description: `${linkAnalysis.brokenPercentage.toFixed(1)}% of internal links appear broken`,
      recommendation: 'Fix broken internal links to ensure AI crawlers can navigate your site effectively.',
    });
  }

  if (jsAnalysis.wordCount >= 100) {
    score += 15;
  } else if (jsAnalysis.wordCount >= 50) {
    score += 10;
    issues.push({
      category: 'technical',
      severity: 'info',
      description: `Only ${jsAnalysis.wordCount} words found in raw HTML`,
      recommendation: 'Consider adding more content directly in HTML to ensure AI crawlers can access it without JavaScript execution.',
    });
  } else if (jsAnalysis.hasFramework) {
    issues.push({
      category: 'technical',
      severity: 'critical',
      description: `Page appears to rely heavily on JavaScript for content rendering (${jsAnalysis.frameworkName} detected, only ${jsAnalysis.wordCount} words in raw HTML)`,
      recommendation: 'Implement server-side rendering (SSR) or static site generation (SSG) to ensure AI crawlers can access your content without executing JavaScript.',
    });
  } else {
    score += 5;
    issues.push({
      category: 'technical',
      severity: 'warning',
      description: `Very little content in raw HTML (${jsAnalysis.wordCount} words)`,
      recommendation: 'Add more content directly in HTML or implement server-side rendering to improve AI crawler accessibility.',
    });
  }

  score = Math.min(score, 100);

  return {
    score,
    issues,
    metadata: {
      robotsTxt: {
        exists: robotsAnalysis.exists,
        aiBotsAllowed: robotsAnalysis.aiBotsAllowed,
        aiBotsBlocked: robotsAnalysis.aiBotsBlocked,
      },
      metaRobots: {
        hasNoindex: metaRobotsAnalysis.hasNoindex,
        hasNofollow: metaRobotsAnalysis.hasNofollow,
        blockingTags: metaRobotsAnalysis.blockingTags,
      },
      sitemap: {
        found: sitemapAnalysis.found,
        url: sitemapAnalysis.url,
        isValid: sitemapAnalysis.isValid,
      },
      links: {
        totalInternal: linkAnalysis.totalInternal,
        brokenCount: linkAnalysis.brokenCount,
        brokenPercentage: linkAnalysis.brokenPercentage,
      },
      javascript: {
        wordCount: jsAnalysis.wordCount,
        hasFramework: jsAnalysis.hasFramework,
        frameworkName: jsAnalysis.frameworkName,
        contentAvailable: jsAnalysis.contentAvailable,
      },
    },
  };
}

async function parseRobotsTxt(url: string): Promise<{
  exists: boolean;
  aiBotsAllowed: string[];
  aiBotsBlocked: string[];
  robotsTxtContent?: string;
}> {
  try {
    const urlObj = new URL(url);
    const robotsUrl = `${urlObj.protocol}//${urlObj.host}/robots.txt`;
    
    const response = await fetch(robotsUrl, {
      headers: { 'User-Agent': 'AI-Readiness-Auditor/1.0' },
      signal: AbortSignal.timeout(5000), // 5 second timeout
    });

    if (!response.ok) {
      return {
        exists: false,
        aiBotsAllowed: [...AI_BOTS],
        aiBotsBlocked: [],
      };
    }

    const robotsTxtContent = await response.text();
    const aiBotsAllowed: string[] = [];
    const aiBotsBlocked: string[] = [];

    for (const bot of AI_BOTS) {
      const isBlocked = isUserAgentDisallowed(robotsTxtContent, bot);
      if (isBlocked) {
        aiBotsBlocked.push(bot);
      } else {
        aiBotsAllowed.push(bot);
      }
    }

    return {
      exists: true,
      aiBotsAllowed,
      aiBotsBlocked,
      robotsTxtContent,
    };
  } catch (error) {
    return {
      exists: false,
      aiBotsAllowed: [...AI_BOTS],
      aiBotsBlocked: [],
    };
  }
}

function isUserAgentDisallowed(robotsTxt: string, userAgent: string): boolean {
  const lines = robotsTxt.split('\n');
  let currentUserAgent: string | null = null;
  let isDisallowed = false;

  for (const line of lines) {
    const trimmed = line.trim().toLowerCase();
    
    if (trimmed.startsWith('user-agent:')) {
      const agent = trimmed.substring('user-agent:'.length).trim();
      currentUserAgent = agent;
    }
    
    if (currentUserAgent === userAgent.toLowerCase() || currentUserAgent === '*') {
      if (trimmed.startsWith('disallow:')) {
        const path = trimmed.substring('disallow:'.length).trim();
        if (path === '/' || path === '') {
          isDisallowed = true;
        }
      }
      if (trimmed.startsWith('allow:')) {
        const path = trimmed.substring('allow:'.length).trim();
        if (path === '/' || path === '') {
          isDisallowed = false;
        }
      }
    }
  }

  return isDisallowed;
}

function checkMetaRobots($: CheerioAPI): {
  hasNoindex: boolean;
  hasNofollow: boolean;
  blockingTags: string[];
} {
  let hasNoindex = false;
  let hasNofollow = false;
  const blockingTags: string[] = [];

  $('meta[name="robots"]').each((_, element) => {
    const content = $(element).attr('content')?.toLowerCase() || '';
    if (content.includes('noindex')) {
      hasNoindex = true;
      blockingTags.push('robots: noindex');
    }
    if (content.includes('nofollow')) {
      hasNofollow = true;
      blockingTags.push('robots: nofollow');
    }
  });

  const aiMetaTags = ['googlebot', 'gptbot', 'claudebot'];
  for (const tag of aiMetaTags) {
    $(`meta[name="${tag}"]`).each((_, element) => {
      const content = $(element).attr('content')?.toLowerCase() || '';
      if (content.includes('noindex')) {
        hasNoindex = true;
        blockingTags.push(`${tag}: noindex`);
      }
      if (content.includes('nofollow')) {
        hasNofollow = true;
        blockingTags.push(`${tag}: nofollow`);
      }
    });
  }

  return { hasNoindex, hasNofollow, blockingTags };
}

async function validateSitemap(url: string, robotsTxtContent?: string): Promise<{
  found: boolean;
  url?: string;
  isValid: boolean;
}> {
  const urlObj = new URL(url);
  const baseUrl = `${urlObj.protocol}//${urlObj.host}`;
  
  if (robotsTxtContent) {
    const sitemapMatch = robotsTxtContent.match(/^sitemap:\s*(.+)$/im);
    if (sitemapMatch) {
      const sitemapUrl = sitemapMatch[1].trim();
      const isValid = await checkSitemapUrl(sitemapUrl);
      if (isValid !== null) {
        return { found: true, url: sitemapUrl, isValid };
      }
    }
  }

  const commonLocations = [
    `${baseUrl}/sitemap.xml`,
    `${baseUrl}/sitemap_index.xml`,
    `${baseUrl}/sitemap-index.xml`,
  ];

  for (const sitemapUrl of commonLocations) {
    const isValid = await checkSitemapUrl(sitemapUrl);
    if (isValid !== null) {
      return { found: true, url: sitemapUrl, isValid };
    }
  }

  return { found: false, isValid: false };
}

async function checkSitemapUrl(sitemapUrl: string): Promise<boolean | null> {
  try {
    const response = await fetch(sitemapUrl, {
      headers: { 'User-Agent': 'AI-Readiness-Auditor/1.0' },
      signal: AbortSignal.timeout(5000),
    });

    if (!response.ok) {
      return null;
    }

    const content = await response.text();
    
    const hasXmlDeclaration = content.trim().startsWith('<?xml');
    const hasUrlset = content.includes('<urlset') || content.includes('<sitemapindex');
    
    return hasXmlDeclaration && hasUrlset;
  } catch (error) {
    return null;
  }
}

function analyzeLinkQuality($: CheerioAPI, baseUrl: string): {
  totalInternal: number;
  brokenCount: number;
  brokenPercentage: number;
} {
  const urlObj = new URL(baseUrl);
  const domain = urlObj.host;
  
  let totalInternal = 0;
  let brokenCount = 0;

  $('a[href]').each((_, element) => {
    const href = $(element).attr('href');
    if (!href) return;

    const isInternal = 
      href.startsWith('/') || 
      href.startsWith(baseUrl) ||
      href.includes(domain);

    if (isInternal) {
      totalInternal++;

      const isBroken = 
        href === '#' ||
        href === '' ||
        href === 'javascript:void(0)' ||
        href === 'javascript:;' ||
        href.startsWith('javascript:');

      if (isBroken) {
        brokenCount++;
      }
    }
  });

  const brokenPercentage = totalInternal > 0 ? (brokenCount / totalInternal) * 100 : 0;

  return {
    totalInternal,
    brokenCount,
    brokenPercentage,
  };
}

function checkJavaScriptDependency(html: string, $: CheerioAPI): {
  wordCount: number;
  hasFramework: boolean;
  frameworkName?: string;
  contentAvailable: boolean;
} {
  const $clone = $.load(html);
  $clone('script, style, noscript, svg').remove();
  
  const textContent = $clone('body').text();
  const words = textContent.trim().split(/\s+/).filter(word => word.length > 0);
  const wordCount = words.length;

  let hasFramework = false;
  let frameworkName: string | undefined;

  for (const framework of FRAMEWORK_INDICATORS) {
    for (const pattern of framework.patterns) {
      if (html.includes(pattern)) {
        hasFramework = true;
        frameworkName = framework.name;
        break;
      }
    }
    if (hasFramework) break;
  }

  const contentAvailable = wordCount >= 50;

  return {
    wordCount,
    hasFramework,
    frameworkName,
    contentAvailable,
  };
}
