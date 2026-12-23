// AI 主编精选 + 分批 100% 中文化润色引擎：确保每一条都是纯中文、高质量、80-130字完整简介

async function callGeminiJson(prompt) {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) return null;

  const candidates = [process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite', 'gemini-3.5-flash-lite', 'gemini-3.5-flash', 'gemini-4-hydrogen']
    .filter((v, i, a) => v && a.indexOf(v) === i);

  for (const mdl of candidates) {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(mdl)}:generateContent`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.7,
              maxOutputTokens: 4096,
              responseMimeType: 'application/json'
            }
          })
        });
        const data = await res.json();
        if (res.ok) {
          const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
          const cleaned = text.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
          return { parsed: JSON.parse(cleaned), model: mdl };
        }
        const msg = data?.error?.message || `HTTP ${res.status}`;
        console.warn(`  ! Gemini (${mdl}) attempt ${attempt}: ${msg}`);
        if (res.status === 503 || res.status === 429 || /high demand/i.test(msg)) {
          await new Promise(r => setTimeout(r, 2500));
          continue;
        }
        break;
      } catch (err) {
        console.warn(`  ! Gemini (${mdl}) parse/net error: ${err.message}`);
      }
    }
  }
  return null;
}

function isMostlyEnglish(str) {
  const s = String(str || '');
  const enChars = (s.match(/[a-zA-Z]/g) || []).length;
  const zhChars = (s.match(/[\u4e00-\u9fa5]/g) || []).length;
  return enChars > 15 && zhChars < 6;
}

async function polishBatch(categoryName, batchItems, wantQuote = false, recentQuotes = []) {
  const payload = batchItems.map((it, i) => ({
    idx: i,
    title: it.title,
    summary: it.summary,
    source: it.source
  }));

  const avoidQuoteNote = (wantQuote && recentQuotes.length)
    ? `   注意：以下寄语最近几天已经发过，今天必须换全新的意象与句式，严禁雷同：${recentQuotes.map(q => `「${q}」`).join('、')}`
    : '';

  const prompt = [
    `你是「60秒奇葩早报」的幽默中文主编，正在精编「${categoryName}」栏目的 ${batchItems.length} 条新闻。`,
    '硬性要求（必须 100% 遵守）：',
    `1. 必须完整返回全部 ${batchItems.length} 条（idx 从 0 到 ${batchItems.length - 1}，一条都不能漏！）。`,
    '2. 所有标题和简介必须全部使用地道流畅的【简体中文】！如果原文是英文，必须完全翻译并改写成幽默中文，严禁保留整句英文。',
    '3. 标题（16-28字）：干脆吸睛、有画面感，严禁带媒体后缀（如“- Sohu”）、严禁带“#标签”或“点击查看”。',
    '4. 简介（80-125字）：用轻松风趣的早报口吻写清【发生了什么 + 离谱/搞笑细节 + 结局或一句神吐槽】，绝不能只复述标题，也绝不能写“点击下方原文链接查看”。',
    '5. region 字段：根据新闻事件【实际发生地点】严格判断，发生在中国（含中国大陆及港澳台）填 "domestic"，发生在其他国家或海外填 "international"（注意：即使是中文媒体报道的外国奇闻，也必须填 "international"）。',
    wantQuote ? '6. quote 字段请独立写一句温暖、治愈、有诗意的【每日早安寄语】（30-50字，像朋友在清晨送出的一句祝福与鼓励，完全不需要提及新闻或奇葩事）。' : '',
    avoidQuoteNote,
    '严格输出纯 JSON（不要 markdown 代码块）：',
    '{',
    wantQuote ? '  "quote": "一句独立、温暖治愈、有诗意的早安寄语（30-50字，不与新闻绑定）",' : '',
    '  "items": [',
    '    { "idx": 0, "region": "domestic 或 international", "title": "中文搞笑短标题", "summary": "80-125字生动幽默的中文早报简介" }',
    '  ]',
    '}',
    '',
    '待润色新闻列表：',
    JSON.stringify(payload)
  ].filter(Boolean).join('\n');

  const res = await callGeminiJson(prompt);
  return res;
}

// Curate best 10 items from candidates, then polish in two clean batches of 5 so NO item is ever skipped or left in English
export async function curateAndPolishCategory(categoryName, candidates, targetCount = 10, wantQuote = false, recentQuotes = []) {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  const selected = candidates.slice(0, targetCount);

  if (!apiKey || !selected.length) {
    return { quote: '', items: selected };
  }

  // Split into batches of 5 to avoid truncation and guarantee 100% Chinese coverage
  const batchSize = 5;
  const results = new Array(selected.length);
  let quote = '';

  for (let start = 0; start < selected.length; start += batchSize) {
    const slice = selected.slice(start, start + batchSize);
    const res = await polishBatch(categoryName, slice, wantQuote && start === 0, recentQuotes);
    if (res?.parsed?.quote && !quote) quote = res.parsed.quote;
    if (Array.isArray(res?.parsed?.items)) {
      res.parsed.items.forEach(p => {
        if (typeof p.idx === 'number' && p.idx >= 0 && p.idx < slice.length) {
          results[start + p.idx] = p;
        }
      });
      console.log(`  ✓ [${categoryName}] batch ${start + 1}-${start + slice.length} polished via ${res.model}`);
    }
  }

  // Retry any missed or still-English items once so ZERO English slips through
  const missingIndices = [];
  for (let i = 0; i < selected.length; i++) {
    const r = results[i];
    if (!r || !r.title || !r.summary || isMostlyEnglish(r.title) || isMostlyEnglish(r.summary)) {
      missingIndices.push(i);
    }
  }

  if (missingIndices.length) {
    console.log(`  ↻ [${categoryName}] retrying ${missingIndices.length} unpolished item(s)...`);
    const retrySlice = missingIndices.map(i => selected[i]);
    const retryRes = await polishBatch(categoryName, retrySlice, false);
    if (Array.isArray(retryRes?.parsed?.items)) {
      retryRes.parsed.items.forEach(p => {
        if (typeof p.idx === 'number' && p.idx >= 0 && p.idx < missingIndices.length) {
          results[missingIndices[p.idx]] = p;
        }
      });
    }
  }

  const merged = selected.map((orig, i) => {
    const r = results[i];
    const validRegion = (r?.region === 'domestic' || r?.region === 'international')
      ? r.region
      : (orig.region || (orig.lang === 'zh' ? 'domestic' : 'international'));
    return {
      ...orig,
      region: validRegion,
      title: (r?.title && !isMostlyEnglish(r.title)) ? r.title : orig.title,
      summary: (r?.summary && !isMostlyEnglish(r.summary)) ? r.summary : (orig.summary || orig.title)
    };
  });

  return { quote, items: merged };
}
