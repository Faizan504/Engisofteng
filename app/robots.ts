import type { MetadataRoute } from 'next';
import { NOINDEX, SITE_URL } from '@/lib/content';

/**
 * AI search / answer-engine crawlers, allowed explicitly so the site can be cited in ChatGPT search,
 * Perplexity, Claude, Google AI Overviews / Gemini, Copilot and Apple Intelligence answers.
 * To opt out of one, move it into the `disallow: '/'` group below.
 */
const AI_CRAWLERS = [
  'GPTBot', 'OAI-SearchBot', 'ChatGPT-User', // OpenAI
  'ClaudeBot', 'Claude-SearchBot', 'Claude-User', // Anthropic
  'PerplexityBot', 'Perplexity-User', // Perplexity
  'Google-Extended', // Gemini / AI Overviews grounding
  'Applebot', 'Applebot-Extended', // Apple
  'Bingbot', // Bing + Microsoft Copilot
  'DuckAssistBot', 'MistralAI-User', 'Meta-ExternalAgent', 'CCBot',
];

export default function robots(): MetadataRoute.Robots {
  // Staging / preview: block everything (set SITE_NOINDEX=1). Remove the variable when going live.
  if (NOINDEX) return { rules: [{ userAgent: '*', disallow: '/' }] };
  return {
    rules: [
      { userAgent: '*', allow: '/', disallow: ['/api/'] },
      { userAgent: AI_CRAWLERS, allow: '/', disallow: ['/api/'] },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
