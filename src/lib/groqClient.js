const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY;
const GROQ_BASE_URL = 'https://api.groq.com/openai/v1';
const GROQ_MODEL = 'llama-3.3-70b-versatile';
const REQUEST_TIMEOUT_MS = 60_000;

function assertGroqKey() {
  if (!GROQ_API_KEY?.trim()) {
    throw new Error(
      'Groq API key is missing. Add VITE_GROQ_API_KEY to your .env file and restart the dev server (npm run dev).'
    );
  }
}

async function groqRequest(body) {
  assertGroqKey();
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(`${GROQ_BASE_URL}/chat/completions`, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${GROQ_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      let message = 'Groq API request failed';
      try {
        const err = await response.json();
        message = err.error?.message || message;
      } catch { /* ignore parse errors */ }
      throw new Error(message);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;
    if (!content?.trim()) {
      throw new Error('AI returned an empty response. Please try again.');
    }
    return content;
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error('AI request timed out. Please check your connection and try again.');
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function callGroq(messages, systemPrompt, maxTokens = 1024) {
  try {
    return await groqRequest({
      model: GROQ_MODEL,
      messages: [{ role: 'system', content: systemPrompt }, ...messages],
      max_tokens: maxTokens,
      temperature: 0.7,
    });
  } catch (error) {
    console.error('Groq API error:', error);
    throw error;
  }
}

export async function callGroqJSON(prompt, systemPrompt) {
  try {
    const enhancedSystem =
      (systemPrompt || '') + '\nReturn only valid JSON, no other text, no markdown code blocks.';
    const raw = await groqRequest({
      model: GROQ_MODEL,
      messages: [
        { role: 'system', content: enhancedSystem },
        { role: 'user', content: prompt },
      ],
      max_tokens: 1024,
      temperature: 0.3,
    });
    const cleaned = raw.trim().replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');
    return JSON.parse(cleaned);
  } catch (error) {
    console.error('Groq JSON API error:', error);
    throw error;
  }
}
