export interface AuditRequest {
  url: string;
}

export interface AuditResult {
  score: number;
  url: string;
  timestamp: string;
  metrics: {
    technical: MetricResult;
    semantic: MetricResult;
    entity: MetricResult;
    trainingFormat: MetricResult;
  };
  issues: Issue[];
}

export interface MetricResult {
  score: number;
  weight: number;
}

export interface Issue {
  category: 'technical' | 'semantic' | 'entity' | 'trainingFormat';
  severity: 'critical' | 'warning' | 'info';
  description: string;
  recommendation: string;
}

export interface SemanticAnalysisResult {
  score: number;
  issues: Issue[];
  metadata: {
    h1Count: number;
    headingLevels: number[];
    hasSemanticElements: boolean;
  };
}

export interface EntityAnalysisResult {
  score: number;
  issues: Issue[];
  metadata: {
    jsonLdCount: number;
    schemaTypes: string[];
    hasMalformed: boolean;
  };
}

export interface TrainingFormatAnalysisResult {
  score: number;
  issues: Issue[];
  metadata: {
    hasFAQSchema: boolean;
    faqPatternCount: number;
    qaPairCount: number;
  };
}

export interface TechnicalAccessibilityResult {
  score: number;
  issues: Issue[];
  metadata: {
    robotsTxt: {
      exists: boolean;
      aiBotsAllowed: string[];
      aiBotsBlocked: string[];
    };
    metaRobots: {
      hasNoindex: boolean;
      hasNofollow: boolean;
      blockingTags: string[];
    };
    sitemap: {
      found: boolean;
      url?: string;
      isValid: boolean;
    };
    links: {
      totalInternal: number;
      brokenCount: number;
      brokenPercentage: number;
    };
    javascript: {
      wordCount: number;
      hasFramework: boolean;
      frameworkName?: string;
      contentAvailable: boolean;
    };
  };
}

export class FetchError extends Error {
  constructor(
    message: string,
    public code: string,
    public details?: any
  ) {
    super(message);
    this.name = 'FetchError';
  }
}

export const URL_REGEX = /^https?:\/\/(www\.)?[-a-zA-Z0-9@:%._\+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_\+.~#?&//=]*)$/;
