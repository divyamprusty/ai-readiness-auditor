import { NextRequest, NextResponse } from 'next/server';
import { fetchHTML } from '@/lib/fetcher';
import { parseDOM } from '@/lib/parser';
import { analyzeTechnicalAccessibility } from '@/lib/analyzers/technical';
import { analyzeSemanticStructure } from '@/lib/analyzers/semantic';
import { analyzeEntityContext } from '@/lib/analyzers/entity';
import { analyzeTrainingFormats } from '@/lib/analyzers/training-format';
import { calculateScore } from '@/lib/calculator';
import { FetchError, URL_REGEX, type AuditResult } from '@/lib/types';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { url } = body;

    if (!url || typeof url !== 'string') {
      return NextResponse.json(
        {
          error: 'URL is required',
          code: 'INVALID_URL',
        },
        { status: 400 }
      );
    }

    if (!URL_REGEX.test(url) || url.length > 2048) {
      return NextResponse.json(
        {
          error: 'Invalid URL format. URL must be a valid HTTP or HTTPS URL under 2048 characters.',
          code: 'INVALID_URL',
        },
        { status: 400 }
      );
    }

    console.log(`[Audit] Starting audit for URL: ${url}`);

    let html: string;
    try {
      html = await fetchHTML(url);
      console.log(`[Audit] Successfully fetched HTML (${html.length} bytes)`);
    } catch (error) {
      if (error instanceof FetchError) {
        console.error(`[Audit] Fetch error: ${error.code} - ${error.message}`);
        return NextResponse.json(
          {
            error: error.message,
            code: error.code,
            details: error.details,
          },
          { status: 502 }
        );
      }
      throw error;
    }

    const $ = parseDOM(html);
    console.log('[Audit] HTML parsed successfully');

    const [technicalResult, semanticResult, entityResult, trainingFormatResult] = await Promise.all([
      analyzeTechnicalAccessibility(url, html, $),
      Promise.resolve(analyzeSemanticStructure($)),
      Promise.resolve(analyzeEntityContext($)),
      Promise.resolve(analyzeTrainingFormats($)),
    ]);

    console.log('[Audit] Analysis complete:', {
      technical: technicalResult.score,
      semantic: semanticResult.score,
      entity: entityResult.score,
      trainingFormat: trainingFormatResult.score,
    });

    // Calculate overall score
    const overallScore = calculateScore({
      technical: technicalResult,
      semantic: semanticResult,
      entity: entityResult,
      trainingFormat: trainingFormatResult,
    });

    const allIssues = [
      ...technicalResult.issues,
      ...semanticResult.issues,
      ...entityResult.issues,
      ...trainingFormatResult.issues,
    ];

    const auditResult: AuditResult = {
      score: overallScore,
      url,
      timestamp: new Date().toISOString(),
      metrics: {
        technical: {
          score: technicalResult.score,
          weight: 0.20,
        },
        semantic: {
          score: semanticResult.score,
          weight: 0.30,
        },
        entity: {
          score: entityResult.score,
          weight: 0.30,
        },
        trainingFormat: {
          score: trainingFormatResult.score,
          weight: 0.20,
        },
      },
      issues: allIssues,
    };

    console.log(`[Audit] Audit complete. Overall score: ${overallScore}`);

    return NextResponse.json(auditResult, { status: 200 });
  } catch (error) {
    console.error('[Audit] Unexpected error:', error);

    return NextResponse.json(
      {
        error: 'An unexpected error occurred during the audit',
        code: 'PARSE_ERROR',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
