const FREE_MAX_SOURCE_CHARS = 32000;
const PREMIUM_MAX_SOURCE_CHARS = 40000;
const MAX_UPLOAD_CHARS = 120000;
// Leave space for instructions, output schemas and the provider estimate's overhead.
const FREE_PROMPT_HEADROOM_TOKENS = 3000;

function positiveSetting(env, name, fallback, max = Number.MAX_SAFE_INTEGER) {
  const raw = env[name];
  if (raw == null || String(raw).trim() === '') return fallback;
  const value = Number(raw);
  if (!Number.isSafeInteger(value) || value <= 0 || value > max) {
    throw Object.assign(new Error('The document generation allowance is misconfigured. Contact the site owner.'), { statusCode: 503 });
  }
  return value;
}

function generationSourceLimit({ premium = false } = {}, env = process.env) {
  if (premium) return PREMIUM_MAX_SOURCE_CHARS;
  const requested = positiveSetting(env, 'FREE_MAX_SOURCE_CHARS', FREE_MAX_SOURCE_CHARS, MAX_UPLOAD_CHARS);
  const minuteTokens = positiveSetting(env, 'GOOGLE_FREE_INPUT_TOKENS_PER_MINUTE', 14000);
  const quotaChars = (minuteTokens - FREE_PROMPT_HEADROOM_TOKENS) * 3;
  if (quotaChars < 512) {
    throw Object.assign(new Error('The free AI allowance is too small for document generation. Contact the site owner.'), { statusCode: 503 });
  }
  return Math.min(requested, quotaChars, MAX_UPLOAD_CHARS);
}

function selectSource(value, limit = generationSourceLimit()) {
  const raw = String(value || '').trim();
  if (raw.length <= limit) return { text: raw, warning: null };
  const size = Math.floor((limit - 300) / 3);
  const starts = [0, Math.floor((raw.length - size) / 2), raw.length - size];
  const excerpts = starts.map((start, index) => {
    const end = Math.min(raw.length, start + size);
    return `[Excerpt ${index + 1}, characters ${start + 1}-${end} of ${raw.length}]\n${raw.slice(start, end)}`;
  });
  return {
    text: excerpts.join('\n\n'),
    warning: `This document exceeds the ${limit.toLocaleString()}-character generation limit. Excerpts from its beginning, middle, and end were used; some content is omitted. Split it into smaller uploads for complete coverage.`,
  };
}
module.exports = { selectSource, generationSourceLimit, FREE_MAX_SOURCE_CHARS, PREMIUM_MAX_SOURCE_CHARS };
