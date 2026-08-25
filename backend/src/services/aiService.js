const { VertexAI } = require('@google-cloud/vertexai');

/**
 * Call Vertex AI (Gemini) via service account / Application Default Credentials.
 * Requires GCP_PROJECT_ID and GCP_LOCATION (or GOOGLE_APPLICATION_CREDENTIALS env).
 */
async function callVertexAI(prompt) {
  const vertexAI = new VertexAI({
    project: process.env.GCP_PROJECT_ID,
    location: process.env.GCP_LOCATION || 'us-central1',
  });

  const model = vertexAI.getGenerativeModel({
    model: process.env.VERTEX_MODEL || 'gemini-2.0-flash-001',
  });

  try {
    const result = await model.generateContent({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { maxOutputTokens: 1000 },
    });

    const response = result.response;
    const text = response.candidates?.[0]?.content?.parts?.map((p) => p.text).join('') || '';
    return text.trim();
  } catch (error) {
    throw new Error(`Vertex AI error: ${error.message || 'Unknown error'}`);
  }
}

/**
 * Call Anthropic's Claude model.
 */
async function callAnthropic(prompt) {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': process.env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-6',
      max_tokens: 1000,
      messages: [{ role: 'user', content: prompt }],
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Anthropic API error (${res.status}): ${text}`);
  }

  const data = await res.json();
  const textBlock = data.content?.find((b) => b.type === 'text');
  return textBlock?.text?.trim() || '';
}

/**
 * Call OpenAI's ChatGPT model.
 */
async function callOpenAI(prompt) {
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      max_tokens: 1000,
      messages: [{ role: 'user', content: prompt }],
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`OpenAI API error (${res.status}): ${text}`);
  }

  const data = await res.json();
  return data.choices?.[0]?.message?.content?.trim() || '';
}

function buildPrompt({ type, jobPosting, application, priorDrafts }) {
  const historyBlock = priorDrafts.length
    ? priorDrafts
        .map(
          (d, i) =>
            `--- Prior ${d.type} #${i + 1} (for tone/style reference only) ---\n${d.contents}`
        )
        .join('\n\n')
    : 'No prior drafts available yet.';

  const base = `You are helping a job applicant write a ${
    type === 'cover_letter' ? 'tailored cover letter' : 'polite follow-up email'
  } for the following role.

Company: ${jobPosting.company || 'Unknown'}
Role: ${jobPosting.role || 'Unknown'}
Location: ${jobPosting.location || 'Unknown'}
Job type: ${jobPosting.type || 'Unknown'}
Job description:
${jobPosting.description}

Current application status: ${application?.status || 'Applied'}

Use the applicant's past drafts below to match their voice and style where possible:
${historyBlock}

Write only the ${type === 'cover_letter' ? 'cover letter' : 'follow-up email'} content itself — no preamble, no explanation, no markdown formatting, just the letter/email text ready to send.`;

  return base;
}

async function generateDraft({ type, jobPosting, application, priorDrafts = [] }) {
  const prompt = buildPrompt({ type, jobPosting, application, priorDrafts });
  const provider = process.env.AI_PROVIDER || 'anthropic';

  if (provider === 'openai') {
    return callOpenAI(prompt);
  }
  if (provider === 'vertex') {
    return callVertexAI(prompt);
  }
  return callAnthropic(prompt);
}

module.exports = { generateDraft };