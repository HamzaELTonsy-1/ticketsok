import { AppError } from '../../shared/errors.js';
import { getFeedbackConfig } from './config.js';
import { buildSummaryMessages } from './ai-summary.js';

export async function summarizeComments(comments) {
  if (!comments.length) return { summary: '', provider: 'none' };

  const { url, apiKey: key, model } = getFeedbackConfig();

  if (!url || !key || !model) {
    throw new AppError(
      503,
      'SUMMARY_UNAVAILABLE',
      'Comment summary provider is not configured'
    );
  }

  const commentTexts = comments.map((comment) => comment.text);
  const text = JSON.stringify(commentTexts);

  if (text.length > 100_000) {
    throw new AppError(
      503,
      'SUMMARY_UNAVAILABLE',
      'Comments exceed the configured summary input limit'
    );
  }

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${key}`,
      },
      signal: AbortSignal.timeout(15_000),
      body: JSON.stringify({
        model,
        messages: buildSummaryMessages(commentTexts),
      }),
    });

    const responseText = await response.text();

    if (!response.ok) {
      console.error('[AI SUMMARY] Provider rejected request:', {
        status: response.status,
        response: responseText.slice(0, 1000),
      });

      throw new Error(`Provider returned HTTP ${response.status}`);
    }

    const data = JSON.parse(responseText);
    const summary = data.choices?.[0]?.message?.content;

    if (typeof summary !== 'string' || !summary.trim()) {
      throw new Error('Invalid provider response');
    }

    return {
      summary: summary.trim(),
      provider: model,
    };
  } catch (error) {
    console.error('[AI SUMMARY] Request failed:', {
      name: error.name,
      message: error.message,
    });

    throw new AppError(
      502,
      'SUMMARY_PROVIDER_ERROR',
      'Comment summary service is unavailable'
    );
  }
}
