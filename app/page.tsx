'use client';

import { useState } from 'react';
import URLInputForm from '@/components/URLInputForm';
import ResultsDashboard from '@/components/ResultsDashboard';
import ErrorBoundary from '@/components/ErrorBoundary';
import type { AuditResult } from '@/lib/types';

export default function Home() {
  const [auditResult, setAuditResult] = useState<AuditResult | null>(null);

  const handleAuditComplete = (result: AuditResult) => {
    setAuditResult(result);
  };

  const handleNewAudit = () => {
    setAuditResult(null);
  };

  return (
    <ErrorBoundary>
      <main className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100 py-12 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
            AI Readiness Auditor
          </h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Analyze your website's compatibility with modern AI crawlers and get actionable
            recommendations to improve your AI readiness score.
          </p>
        </div>

        {!auditResult ? (
          <URLInputForm onAuditComplete={handleAuditComplete} />
        ) : (
          <div className="space-y-6">
            <div className="text-center">
              <button
                onClick={handleNewAudit}
                className="px-6 py-2 text-sm font-medium text-blue-600 hover:text-blue-700 hover:underline focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 rounded"
              >
                ← Analyze Another Website
              </button>
            </div>
            <ResultsDashboard result={auditResult} />
          </div>
        )}

        <footer className="mt-16 text-center text-sm text-gray-500">
          <p>
            AI Readiness Auditor analyzes semantic structure, entity context, and training-friendly
            formats to help you optimize your website for AI systems.
          </p>
        </footer>
      </div>
    </main>
    </ErrorBoundary>
  );
}
