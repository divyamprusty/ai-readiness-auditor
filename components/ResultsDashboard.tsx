'use client';

import type { AuditResult } from '@/lib/types';

interface ResultsDashboardProps {
  result: AuditResult;
}

export default function ResultsDashboard({ result }: ResultsDashboardProps) {
  const getScoreColor = (score: number) => {
    if (score >= 71) return 'text-green-700 bg-green-100 border-green-300';
    if (score >= 41) return 'text-yellow-700 bg-yellow-100 border-yellow-300';
    return 'text-red-700 bg-red-100 border-red-300';
  };

  const getSeverityStyle = (severity: string) => {
    switch (severity) {
      case 'critical':
        return 'border-red-300 bg-red-50';
      case 'warning':
        return 'border-yellow-300 bg-yellow-50';
      case 'info':
        return 'border-blue-300 bg-blue-50';
      default:
        return 'border-gray-300 bg-gray-50';
    }
  };

  const getSeverityBadgeStyle = (severity: string) => {
    switch (severity) {
      case 'critical':
        return 'bg-red-100 text-red-800';
      case 'warning':
        return 'bg-yellow-100 text-yellow-800';
      case 'info':
        return 'bg-blue-100 text-blue-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-8">
      <div className={`p-8 rounded-lg border-2 ${getScoreColor(result.score)}`}>
        <div className="text-center">
          <h2 className="text-2xl font-semibold mb-2">AI Readiness Score</h2>
          <div className="text-6xl font-bold mb-2">{result.score}</div>
          <p className="text-sm opacity-80">out of 100</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-6 bg-white border border-gray-200 rounded-lg shadow-sm">
          <h3 className="text-lg font-semibold mb-2">Technical Access</h3>
          <div className="text-3xl font-bold text-gray-900 mb-1">
            {result.metrics.technical.score}
          </div>
          <p className="text-sm text-gray-600">
            Weight: {(result.metrics.technical.weight * 100).toFixed(0)}%
          </p>
          <p className="text-xs text-gray-500 mt-2">
            Crawler permissions and site accessibility
          </p>
        </div>

        <div className="p-6 bg-white border border-gray-200 rounded-lg shadow-sm">
          <h3 className="text-lg font-semibold mb-2">Semantic Structure</h3>
          <div className="text-3xl font-bold text-gray-900 mb-1">
            {result.metrics.semantic.score}
          </div>
          <p className="text-sm text-gray-600">
            Weight: {(result.metrics.semantic.weight * 100).toFixed(0)}%
          </p>
          <p className="text-xs text-gray-500 mt-2">
            Heading hierarchy and semantic HTML elements
          </p>
        </div>

        <div className="p-6 bg-white border border-gray-200 rounded-lg shadow-sm">
          <h3 className="text-lg font-semibold mb-2">Entity Context</h3>
          <div className="text-3xl font-bold text-gray-900 mb-1">
            {result.metrics.entity.score}
          </div>
          <p className="text-sm text-gray-600">
            Weight: {(result.metrics.entity.weight * 100).toFixed(0)}%
          </p>
          <p className="text-xs text-gray-500 mt-2">
            Schema.org structured data markup
          </p>
        </div>

        <div className="p-6 bg-white border border-gray-200 rounded-lg shadow-sm">
          <h3 className="text-lg font-semibold mb-2">Training Formats</h3>
          <div className="text-3xl font-bold text-gray-900 mb-1">
            {result.metrics.trainingFormat.score}
          </div>
          <p className="text-sm text-gray-600">
            Weight: {(result.metrics.trainingFormat.weight * 100).toFixed(0)}%
          </p>
          <p className="text-xs text-gray-500 mt-2">
            FAQ and Q&A content patterns
          </p>
        </div>
      </div>

      {result.issues.length > 0 && (
        <div>
          <h3 className="text-xl font-semibold mb-4">Issues & Recommendations</h3>
          <div className="space-y-4">
            {result.issues.map((issue, index) => (
              <div
                key={index}
                className={`p-4 border-l-4 rounded-r-lg ${getSeverityStyle(issue.severity)}`}
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2 py-1 text-xs font-semibold rounded ${getSeverityBadgeStyle(
                        issue.severity
                      )}`}
                    >
                      {issue.severity.toUpperCase()}
                    </span>
                    <span className="text-xs text-gray-600 capitalize">
                      {issue.category}
                    </span>
                  </div>
                </div>
                <h4 className="font-semibold text-gray-900 mb-2">{issue.description}</h4>
                <p className="text-sm text-gray-700">
                  <span className="font-medium">Recommendation:</span> {issue.recommendation}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="text-center text-sm text-gray-500">
        <p>Audited: {new Date(result.timestamp).toLocaleString()}</p>
        <p className="mt-1">URL: {result.url}</p>
      </div>
    </div>
  );
}
