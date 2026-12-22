import { randomInt } from 'node:crypto';
import { spawnSync } from 'node:child_process';

const { GEMINI_API_KEY, GEMINI_MODEL, GEMINI_PROMPT, GH_REPO, GH_TOKEN } = process.env;

for (const [name, value] of Object.entries({ GEMINI_API_KEY, GEMINI_MODEL, GEMINI_PROMPT, GH_REPO, GH_TOKEN })) {
  if (!value?.trim()) throw new Error(`필수 설정이 비어 있습니다: ${name}`);
}

const model = GEMINI_MODEL.trim().replace(/^models\//, '');
if (!/^[a-zA-Z0-9._-]+$/.test(model)) throw new Error('GEMINI_MODEL 값이 올바르지 않습니다.');

function drawLotto() {
  const pool = Array.from({ length: 45 }, (_, i) => i + 1);
  for (let i = 0; i < 6; i++) {
    const j = i + randomInt(pool.length - i);
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, 6).sort((a, b) => a - b);
}

function kstDate() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
}

async function generateFortune(date) {
  const prompt = `${GEMINI_PROMPT.trim()}\n\n기준 날짜: ${date} (한국시간). 오늘의 운세를 한국어로 작성하세요. 읽기 쉬운 마크다운 형식으로 작성하고, 재미를 위한 창작 콘텐츠임을 고려하세요. 로또 번호는 작성하지 마세요.`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 60000);
  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': GEMINI_API_KEY },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
        signal: controller.signal,
      },
    );
    const json = await response.json();
    if (!response.ok) {
      throw new Error(`Gemini 요청 실패 (HTTP ${response.status}): ${JSON.stringify(json.error ?? json).slice(0, 350)}`);
    }
    const text = json.candidates?.[0]?.content?.parts
      ?.map((part) => part.text ?? '').join('\n').trim();
    if (!text) throw new Error('Gemini가 운세 텍스트를 반환하지 않았습니다.');
    return text;
  } finally {
    clearTimeout(timeout);
  }
}

const date = kstDate();
const fortune = await generateFortune(date);
const numbers = drawLotto();
const title = `[오늘의 운세] ${date}`;
const body = `# 오늘의 운세 (${date})\n\n${fortune}\n\n## 오늘의 로또 번호\n\n**${numbers.join(' · ')}**\n\n> 운세와 번호는 재미를 위한 콘텐츠이며 당첨을 보장하지 않습니다.\n`;

const result = spawnSync('gh', ['issue', 'create', '--repo', GH_REPO, '--title', title, '--body-file', '-'], {
  input: body, encoding: 'utf8', env: process.env, timeout: 30000,
});
if (result.status !== 0) throw new Error(`GitHub 이슈 생성 실패: ${result.stderr || result.error?.message || '알 수 없는 오류'}`);
console.log(`생성 완료: ${result.stdout.trim()}`);
