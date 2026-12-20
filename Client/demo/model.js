// The engine and weights are fetched only when a visitor opts in. Inference stays on their GPU.
const library = 'https://cdn.jsdelivr.net/npm/@mlc-ai/web-llm@0.2.89/lib/index.js';
let engine;

export async function loadModel(report) {
  if (engine) return;
  const adapter = await navigator.gpu?.requestAdapter();
  if (!adapter) throw new Error('WebGPU unavailable');
  const format = adapter.features.has('shader-f16') ? 'q4f16_1' : 'q4f32_1';
  const model = `Qwen2.5-1.5B-Instruct-${format}-MLC`;
  const { CreateMLCEngine } = await import(/* @vite-ignore */ library);
  engine = await CreateMLCEngine(model, { initProgressCallback: event => report(event.text) },
    { context_window_size: 2048 });
}
export const modelReady = () => Boolean(engine);
export async function generate(question, history, facts, lang) {
  const instructions = [
    'You advise prospective students at Ruppin. Respond briefly in ' + (lang === 'ar' ? 'Arabic.' : 'Hebrew.'),
    'Use only the project snapshot below for factual claims. These are historical demo data.',
    'Do not invent admissions decisions, dates, prices or details. Ask for clarification when needed.',
    ...facts.map(f => f[lang]),
  ].join('\n');
  const prior = history.slice(-2).flatMap(turn => [
    { role: 'user', content: turn.question.slice(0, 350) }, { role: 'assistant', content: turn.answer.slice(0, 450) },
  ]);
  const result = await engine.chat.completions.create({
    messages: [{ role: 'system', content: instructions }, ...prior, { role: 'user', content: question }],
    temperature: 0.2, max_tokens: 220,
  });
  return result.choices[0].message.content?.trim();
}
