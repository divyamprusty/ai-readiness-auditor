import { FetchError } from './types';

const MAX_CONTENT_SIZE = 5 * 1024 * 1024;
const FETCH_TIMEOUT = 10000;
const USER_AGENT = 'AI-Readiness-Auditor/1.0 (Lead Generation Tool)';

export async function fetchHTML(url: string): Promise<string> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), FETCH_TIMEOUT);

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': USER_AGENT,
        'Accept': 'text/html,application/xhtml+xml',
      },
      redirect: 'follow',
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new FetchError(
        `HTTP ${response.status}: ${response.statusText}`,
        'ACCESS_DENIED',
        { status: response.status, statusText: response.statusText }
      );
    }

    const contentLength = response.headers.get('content-length');
    if (contentLength && parseInt(contentLength, 10) > MAX_CONTENT_SIZE) {
      throw new FetchError(
        `Content size ${contentLength} bytes exceeds maximum allowed size of ${MAX_CONTENT_SIZE} bytes`,
        'CONTENT_TOO_LARGE',
        { contentLength: parseInt(contentLength, 10), maxSize: MAX_CONTENT_SIZE }
      );
    }

    const html = await response.text();
    const actualSize = new Blob([html]).size;
    if (actualSize > MAX_CONTENT_SIZE) {
      throw new FetchError(
        `Content size ${actualSize} bytes exceeds maximum allowed size of ${MAX_CONTENT_SIZE} bytes`,
        'CONTENT_TOO_LARGE',
        { actualSize, maxSize: MAX_CONTENT_SIZE }
      );
    }

    return html;
  } catch (error) {
    clearTimeout(timeoutId);

    if (error instanceof Error && error.name === 'AbortError') {
      throw new FetchError(
        `Request timeout after ${FETCH_TIMEOUT / 1000} seconds`,
        'TIMEOUT',
        { timeout: FETCH_TIMEOUT }
      );
    }

    if (error instanceof FetchError) {
      throw error;
    }

    throw new FetchError(
      `Failed to fetch URL: ${error instanceof Error ? error.message : 'Unknown error'}`,
      'FETCH_FAILED',
      { originalError: error }
    );
  }
}
