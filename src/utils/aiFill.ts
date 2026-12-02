import type { SectionKey, SyncConfig } from '../types';

const STORAGE_AI_KEY = 'kitty_bear_ai_key_v1';
const LEGACY_GEMINI_KEY = 'kitty_bear_gemini_key_v1';
const STORAGE_OPENAI_MODEL = 'kitty_bear_openai_model_v2';

export type AiProvider = 'openai' | 'gemini' | 'none';

export const OPENAI_MODELS = [
  { id: 'gpt-6.2-sol', label: 'GPT-6.2 Sol (recommended · fast + web search)' },
  { id: 'gpt-6.2-astra', label: 'GPT-6.2 Astra (flagship · deep research)' },
  { id: 'gpt-6.1-terra', label: 'GPT-6.1 Terra' },
  { id: 'gpt-6-luna', label: 'GPT-6 Luna (ultra-fast)' },
] as const;

export const DEFAULT_OPENAI_MODEL = 'gpt-6.2-sol';
export const CLOUD_AI_PROXY_URL = 'https://kitty-dates-ai.franekmat.workers.dev';

export interface CloudAiStatus {
  configured: boolean;
  provider: AiProvider;
}

let cachedCloudStatus: CloudAiStatus | null = null;

export async function checkCloudAiStatus(force = false): Promise<CloudAiStatus> {
  if (cachedCloudStatus && !force) return cachedCloudStatus;
  try {
    const res = await fetch(`${CLOUD_AI_PROXY_URL}/health`, { method: 'GET' });
    if (res.ok) {
      const json = (await res.json()) as { configured?: boolean; provider?: AiProvider };
      cachedCloudStatus = {
        configured: Boolean(json.configured),
        provider: json.provider === 'openai' || json.provider === 'gemini' ? json.provider : 'none',
      };
      return cachedCloudStatus;
    }
  } catch {
    // ignore network failure
  }
  return { configured: false, provider: 'none' };
}

export function detectProvider(key: string): AiProvider {
  const clean = key.trim();
  if (!clean) return 'none';
  if (clean.startsWith('sk-')) return 'openai';
  return 'gemini';
}

export function loadAiKey(): string {
  try {
    return localStorage.getItem(STORAGE_AI_KEY) || localStorage.getItem(LEGACY_GEMINI_KEY) || '';
  } catch {
    return '';
  }
}

export function saveAiKey(key: string) {
  const clean = key.trim();
  if (clean) {
    localStorage.setItem(STORAGE_AI_KEY, clean);
  } else {
    localStorage.removeItem(STORAGE_AI_KEY);
    localStorage.removeItem(LEGACY_GEMINI_KEY);
  }
}

export function loadOpenAiModel(): string {
  try {
    return localStorage.getItem(STORAGE_OPENAI_MODEL) || DEFAULT_OPENAI_MODEL;
  } catch {
    return DEFAULT_OPENAI_MODEL;
  }
}

export function saveOpenAiModel(model: string) {
  try {
    localStorage.setItem(STORAGE_OPENAI_MODEL, model);
  } catch {
    // ignore
  }
}

function buildPrompt(section: SectionKey, current: Record<string, unknown>): string {
  const baseRules = `You are filling missing fields for Kitty & Bear's London planning guide.
Their home is right next to Stratford Station (E20, London).
For "travel", estimate door-to-door time from Stratford (home) formatted like:
- "★ ~18 min · 6m walk + 7m Greater Anglia (Liverpool St) + 5m walk" (Tier 1 ★ = walk, Greater Anglia, Southeastern Highspeed, or direct Overground)
- "◆ ~27 min · 6m walk + 13m Elizabeth Line (Tottenham Ct Rd) + 8m walk" (Tier 2 ◆ = Elizabeth Line)
- "● ~26 min · 6m walk + 15m Jubilee Line (London Bridge) + 5m walk" (Tier 3 ● = direct Jubilee/Central/DLR)
- "○ ~45 min · ..." (Tier 4 ○ = requires transfer or out-of-London day trip)
Prioritise Greater Anglia / Overground / Highspeed (★) or Elizabeth Line (◆) whenever convenient.
Return ONLY a valid JSON object (no markdown fences, no commentary) containing ONLY the keys requested below. Keep strings concise and factual.`;

  if (section === 'restaurants') {
    return `${baseRules}
Restaurant info provided by user: ${JSON.stringify(current)}
Research this London restaurant and return JSON with keys:
{
  "cuisine": "short cuisine label e.g. Chinese, Dim Sum / Malaysian / Japanese / Italian / Seafood / Oysters",
  "area": "London neighbourhood e.g. Soho, Shoreditch, Stratford",
  "travel": "Tier symbol + door-to-door estimate & route from Stratford",
  "romance": 1-5 integer (1=casual, 3=nice, 5=very romantic/celebration),
  "budget": integer GBP estimate for dinner for two incl. typical mains/starter/service,
  "occasion": "short tag e.g. Casual / Date night / Celebration / Traditional Dim Sum",
  "booking": "one of: Walk-in | Reserve | Booked | Not checked",
  "mustTry": "2-4 signature dishes separated by commas",
  "linkLabel": "Menu · <Short Name>",
  "linkUrl": "official website or menu https URL (or empty string if unsure)",
  "notes": "1 concise helpful sentence (prices/vibe/tips)",
  "rating": number Google Maps rating out of 5 e.g. 4.6 (or null),
  "lat": number exact latitude in London e.g. 51.5136 (or null if unsure),
  "lng": number exact longitude in London e.g. -0.1355 (or null if unsure)
}`;
  }

  if (section === 'dates') {
    return `${baseRules}
Date idea provided by user: ${JSON.stringify(current)}
Research this London/UK date activity and return JSON with keys:
{
  "kind": "one of: At home | Outing | Experience | Day trip | Other",
  "area": "London area or destination",
  "travel": "Tier symbol + door-to-door estimate & route from Stratford (or '★ 0 min · Right at home ♡')",
  "romance": 1-5 integer,
  "budget": integer GBP estimate for two people,
  "timeNeeded": "e.g. 2 hours / Half day / Evening",
  "setting": "one of: Indoor | Outdoor | Either",
  "bestMoment": "e.g. Sunset / Friday evening / Sunday morning",
  "linkLabel": "short venue name",
  "linkUrl": "official https URL (or empty string if at home/unsure)",
  "notes": "1 concise helpful sentence",
  "lat": number exact latitude e.g. 51.5111 (or null if At home/unsure),
  "lng": number exact longitude e.g. -0.1171 (or null if At home/unsure)
}`;
  }

  if (section === 'winter') {
    return `${baseRules}
Winter wardrobe item/store provided by user: ${JSON.stringify(current)}
Return JSON with keys:
{
  "item": "one of: Winter jacket | Winter shoes | Leggings / tights | Knitwear & layers | Accessories | Other",
  "entryType": "one of: Specific item | Physical store | Online store",
  "requirements": "key warmth/material/style notes",
  "price": integer typical GBP price (or null for general store),
  "area": "e.g. Westfield Stratford (3m walk) & Regent St / Online",
  "priority": "one of: Must-have | Nice to have | Maybe",
  "linkLabel": "short label",
  "linkUrl": "official UK https URL (or empty string)",
  "notes": "1 concise shopping tip",
  "lat": number exact latitude of nearest London branch e.g. 51.5434 (or null if Online),
  "lng": number exact longitude of nearest London branch e.g. -0.0068 (or null if Online)
}`;
  }

  return `${baseRules}
Home item provided by user: ${JSON.stringify(current)}
Return JSON with keys:
{
  "room": "one of: Kitchen | Bedroom | Bathroom | Living room | Hallway / storage | Whole flat | Other",
  "when": "one of: Before move-in | First week | First month | Later",
  "priority": "one of: Essential | Soon | Useful | Nice to have | Not sure",
  "budget": integer realistic UK GBP estimate (or null),
  "store": "suggested UK store e.g. IKEA / John Lewis / Argos / Amazon",
  "details": "practical size/spec tip for a compact 2-person London flat",
  "linkLabel": "short label or empty",
  "linkUrl": "https URL or empty",
  "notes": "1 concise helpful note"
}`;
}

function extractJson(text: string): Record<string, unknown> {
  const cleaned = text
    .replace(/```json\s*/gi, '')
    .replace(/```\s*/g, '')
    .trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end === -1) throw new Error('AI response did not contain valid JSON');
  return JSON.parse(cleaned.slice(start, end + 1)) as Record<string, unknown>;
}

function extractOpenAiResponseText(json: Record<string, unknown>): string {
  if (typeof json.output_text === 'string' && json.output_text.trim()) {
    return json.output_text;
  }
  const output = Array.isArray(json.output) ? json.output : [];
  const parts: string[] = [];
  for (const item of output) {
    const rec = item as { type?: string; content?: Array<{ type?: string; text?: string }> };
    if (rec.type === 'message' && Array.isArray(rec.content)) {
      for (const c of rec.content) {
        if ((c.type === 'output_text' || c.type === 'text') && typeof c.text === 'string') {
          parts.push(c.text);
        }
      }
    }
  }
  return parts.join('\n').trim();
}

async function callOpenAi(apiKey: string, prompt: string, model: string): Promise<Record<string, unknown>> {
  const targetModel = model.trim() || DEFAULT_OPENAI_MODEL;

  // Use OpenAI Responses API with native web_search so London venues/prices/ratings are fresh
  const res = await fetch('https://api.openai.com/v1/responses', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: targetModel,
      tools: [{ type: 'web_search' }],
      input: prompt,
    }),
  });

  if (res.ok) {
    const json = (await res.json()) as Record<string, unknown>;
    const text = extractOpenAiResponseText(json);
    if (!text) throw new Error('OpenAI returned an empty response');
    return extractJson(text);
  }

  // Fallback to Responses API without web_search if the chosen model/tier doesn't support it
  if (res.status === 400) {
    const fallbackRes = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: targetModel,
        input: prompt,
      }),
    });
    if (fallbackRes.ok) {
      const json = (await fallbackRes.json()) as Record<string, unknown>;
      const text = extractOpenAiResponseText(json);
      if (!text) throw new Error('OpenAI returned an empty response');
      return extractJson(text);
    }
    const errTxt = await fallbackRes.text();
    throw new Error(`OpenAI API error (${fallbackRes.status}): ${errTxt.slice(0, 180)}`);
  }

  const errTxt = await res.text();
  throw new Error(`OpenAI API error (${res.status}): ${errTxt.slice(0, 180)}`);
}

async function callGemini(apiKey: string, prompt: string): Promise<Record<string, unknown>> {
  const res = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    body: JSON.stringify({
      model: 'gemini-3.8-flash',
      tools: [{ type: 'google_search' }],
      input: prompt,
    }),
  });

  if (!res.ok) {
    const errTxt = await res.text();
    throw new Error(`Gemini API error (${res.status}): ${errTxt.slice(0, 180)}`);
  }

  const json = await res.json();
  const outputs: Array<{ type?: string; text?: string }> = json.outputs || [];
  const text =
    json.output_text ||
    outputs
      .filter((o) => o.type === 'text' && o.text)
      .map((o) => o.text)
      .join('\n');

  if (!text) throw new Error('Gemini returned an empty response');
  return extractJson(text);
}

export async function aiFillEmptyFields(
  section: SectionKey,
  current: Record<string, unknown>,
  syncCfg: SyncConfig,
  browserApiKey: string,
  openAiModel = loadOpenAiModel()
): Promise<{ data: Record<string, unknown>; provider: string }> {
  const prompt = buildPrompt(section, current);
  const key = browserApiKey.trim();

  // Path 1: Browser-stored OpenAI (sk-...) or Gemini (AIza...) override key
  if (key) {
    const provider = detectProvider(key);
    if (provider === 'openai') {
      const data = await callOpenAi(key, prompt, openAiModel);
      return { data, provider: `OpenAI (${openAiModel})` };
    }
    const data = await callGemini(key, prompt);
    return { data, provider: 'Gemini' };
  }

  // Path 2: Persistent Cloud AI Proxy (Cloudflare Worker with encrypted secret — works on every device!)
  try {
    const cloudRes = await fetch(`${CLOUD_AI_PROXY_URL}/ai-fill`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt,
        model: openAiModel,
      }),
    });
    const cloudJson = (await cloudRes.json()) as {
      ok?: boolean;
      text?: string;
      provider?: string;
      error?: string;
    };
    if (cloudRes.ok && cloudJson.ok && cloudJson.text) {
      return {
        data: extractJson(String(cloudJson.text)),
        provider: `${cloudJson.provider || 'Cloud AI'} · Cloud`,
      };
    }
    if (cloudJson.error && cloudJson.error !== 'NO_KEY') {
      throw new Error(cloudJson.error);
    }
  } catch (err) {
    // Only rethrow real provider errors; if NO_KEY or offline, fall through to Apps Script / prompt
    if (err instanceof Error && !err.message.includes('Failed to fetch') && err.message !== 'NO_KEY') {
      throw err;
    }
  }

  // Path 3: Server-side Apps Script AI Fill (if key is set inside Code.gs)
  if (syncCfg.endpointUrl) {
    const res = await fetch(syncCfg.endpointUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'aiFill',
        passcode: syncCfg.passcode || '',
        prompt,
      }),
    });
    const text = await res.text();
    if (res.ok && !text.trimStart().startsWith('<')) {
      const json = JSON.parse(text) as { ok?: boolean; text?: string; error?: string };
      if (json.ok && json.text) {
        return { data: extractJson(String(json.text)), provider: 'AI' };
      }
      throw new Error(json.error || 'NO_KEY');
    }
  }

  throw new Error('NO_KEY');
}

export interface ScoutedRestaurant {
  name: string;
  cuisine: string;
  area: string;
  travel: string;
  romance: number;
  budget: number | null;
  occasion: string;
  booking: string;
  mustTry: string;
  linkLabel: string;
  linkUrl: string;
  notes: string;
  rating: number | null;
  lat: number | null;
  lng: number | null;
  whyMatch: string;
}

export interface ScoutCriteria {
  budgetTier: 'any' | 'cheap' | 'mid' | 'special';
  cuisineVibe: string;
  areaVibe: string;
  extraNote: string;
  existingNames: string[];
  favouriteSamples: string[];
}

export async function scoutNewRestaurants(
  criteria: ScoutCriteria,
  syncCfg: SyncConfig,
  browserApiKey = loadAiKey(),
  openAiModel = loadOpenAiModel()
): Promise<{ picks: ScoutedRestaurant[]; provider: string }> {
  const budgetDesc =
    criteria.budgetTier === 'cheap'
      ? 'Cheap & cheerful (under £40 total for two)'
      : criteria.budgetTier === 'mid'
        ? 'Mid-range (£40–£80 total for two)'
        : criteria.budgetTier === 'special'
          ? 'Special date night / celebration (£80+ total for two)'
          : 'Any budget (mix of great value & date-night gems)';

  const isExploreNew = criteria.cuisineVibe.toLowerCase().includes('new cuisines') || criteria.cuisineVibe.toLowerCase().includes('surprise us');

  const prompt = `You are a selective London food concierge curating NEW restaurant discoveries for Kitty & Bear (a couple living right by Stratford Station E20; Kitty is from Malaysia and they love bold authentic flavours, memorable craftsmanship, cosy atmosphere, and high quality-to-price — NO bland tourist traps or generic chains).

Their existing favourite style samples (for quality bar & vibe): ${criteria.favouriteSamples.slice(0, 12).join(', ')}.

STRICT EXCLUSION LIST — DO NOT recommend ANY of these restaurants they already have (or close spelling variants):
${criteria.existingNames.join(', ')}

Requested criteria:
- Budget: ${budgetDesc}
- Cuisine / vibe: ${criteria.cuisineVibe || 'Any great match for their taste'}
${
  isExploreNew
    ? '- EXPLORATION RULE: Deliberately pick 4 DIFFERENT, exciting cuisines they do NOT already have many of (skip Malaysian, Cantonese dim sum, oysters & standard Italian). Think extraordinary London gems like Sri Lankan, Georgian, Taiwanese, Turkish wood-fired grill, Basque/Spanish tapas, Vietnamese, Regional South Indian, Peruvian, Persian, Ethiopian, or authentic Mexican taquerias!'
    : ''
}
- Area / commute from Stratford: ${criteria.areaVibe || 'Easy direct link from Stratford (walk, Greater Anglia, Elizabeth Line, Central or Jubilee)'}
${criteria.extraNote.trim() ? `- Extra request: ${criteria.extraNote.trim()}` : ''}

QUALITY BAR:
- Recommend EXACTLY 4 real, currently open, genuinely acclaimed London restaurants (Google rating >= 4.4★).
- Prioritise real authenticity, memorable signature dishes, and convenient transit from Stratford (★ walk/Greater Anglia/Overground, ◆ Elizabeth Line, ● Jubilee/Central/DLR).
- Return ONLY a valid JSON object (no markdown fences) with shape:
{
  "picks": [
    {
      "name": "Exact restaurant name",
      "cuisine": "short label e.g. Malaysian / Chinese, Dim Sum / Italian / Japanese / Seafood / Oysters",
      "area": "London neighbourhood",
      "travel": "Tier symbol + door-to-door estimate & route from Stratford e.g. ◆ ~24 min · 6m walk + 12m Elizabeth Line (Tottenham Ct Rd) + 6m walk",
      "romance": 1-5 integer,
      "budget": integer GBP total for dinner for two,
      "occasion": "short tag e.g. Casual / Date night / Special",
      "booking": "Walk-in | Reserve",
      "mustTry": "2-4 signature dishes",
      "linkLabel": "Menu · <Short Name>",
      "linkUrl": "official https URL or empty string",
      "notes": "1 crisp sentence on vibe/pricing/tips",
      "rating": number Google rating e.g. 4.6,
      "lat": number latitude or null,
      "lng": number longitude or null,
      "whyMatch": "1 short enthusiastic sentence explaining why Kitty & Bear will love it"
    }
  ]
}`;

  const key = browserApiKey.trim();
  let raw: Record<string, unknown> | null = null;
  let provider = 'AI';

  if (key) {
    const p = detectProvider(key);
    if (p === 'openai') {
      raw = await callOpenAi(key, prompt, openAiModel);
      provider = `OpenAI (${openAiModel})`;
    } else {
      raw = await callGemini(key, prompt);
      provider = 'Gemini';
    }
  } else {
    try {
      const cloudRes = await fetch(`${CLOUD_AI_PROXY_URL}/ai-fill`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, model: openAiModel }),
      });
      const cloudJson = (await cloudRes.json()) as {
        ok?: boolean;
        text?: string;
        provider?: string;
        error?: string;
      };
      if (cloudRes.ok && cloudJson.ok && cloudJson.text) {
        raw = extractJson(String(cloudJson.text));
        provider = `${cloudJson.provider || 'Cloud AI'} · Cloud`;
      } else if (cloudJson.error && cloudJson.error !== 'NO_KEY') {
        throw new Error(cloudJson.error);
      }
    } catch (err) {
      if (err instanceof Error && !err.message.includes('Failed to fetch') && err.message !== 'NO_KEY') {
        throw err;
      }
    }

    if (!raw && syncCfg.endpointUrl) {
      const res = await fetch(syncCfg.endpointUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'aiFill', passcode: syncCfg.passcode || '', prompt }),
      });
      const text = await res.text();
      if (res.ok && !text.trimStart().startsWith('<')) {
        const json = JSON.parse(text) as { ok?: boolean; text?: string; error?: string };
        if (json.ok && json.text) {
          raw = extractJson(String(json.text));
          provider = 'AI';
        }
      }
    }
  }

  if (!raw) throw new Error('NO_KEY');

  const rawPicks = Array.isArray(raw.picks) ? raw.picks : [];
  const existingSet = new Set(criteria.existingNames.map((n) => n.trim().toLowerCase()));
  const picks: ScoutedRestaurant[] = rawPicks
    .map((p) => p as Record<string, unknown>)
    .filter((p) => typeof p.name === 'string' && p.name.trim() && !existingSet.has(p.name.trim().toLowerCase()))
    .map((p) => ({
      name: String(p.name || '').trim(),
      cuisine: String(p.cuisine || '').trim(),
      area: String(p.area || '').trim(),
      travel: String(p.travel || '').trim(),
      romance: typeof p.romance === 'number' ? Math.max(1, Math.min(5, Math.round(p.romance))) : 3,
      budget: typeof p.budget === 'number' && !Number.isNaN(p.budget) ? Math.round(p.budget) : null,
      occasion: String(p.occasion || 'Date night').trim(),
      booking: String(p.booking || 'Reserve').trim(),
      mustTry: String(p.mustTry || '').trim(),
      linkLabel: String(p.linkLabel || `Menu · ${String(p.name || '').trim()}`).trim(),
      linkUrl: String(p.linkUrl || '').trim(),
      notes: String(p.notes || '').trim(),
      rating: typeof p.rating === 'number' && !Number.isNaN(p.rating) ? p.rating : null,
      lat: typeof p.lat === 'number' && !Number.isNaN(p.lat) ? p.lat : null,
      lng: typeof p.lng === 'number' && !Number.isNaN(p.lng) ? p.lng : null,
      whyMatch: String(p.whyMatch || '').trim(),
    }));

  return { picks, provider };
}
