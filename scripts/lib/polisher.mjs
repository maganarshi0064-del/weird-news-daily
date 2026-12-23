// AI 60秒早报润色模块：按分类逐批润色（每批 10 条），输出更丰富有趣的 80-130 字早报简介与每日微语

export async function polishCategoryWithGemini(categoryName, items) {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey || !items.length) return null;

  const candidates = [process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite', 'gemini-3.5-flash-lite', 'gemini-3.5-flash', 'gemini-4-hydrogen']
    .filter((v, i, a) => v && a.indexOf(v) === i);

  const payload = items.map((it, idx) => ({
    idx,
    title: it.title,
    summary: it.summary,
    source: it.source
  }));

  const prompt = [
    `你是「60秒奇葩早报」的幽默主编，正在编辑「${categoryName}」专栏。`,
    '请把下面这批奇葩/搞笑新闻整理成高质量中文早报卡片，严格输出纯 JSON（不要 markdown 代码块）：',
    '{',
    '  "quote": "一句幽默轻松的今日早安微语（25-45字，带冷幽默或治愈感）",',
    '  "items": [',
    '    {',
    '      "idx": 0,',
    '      "title": "吸睛且真实的中文搞笑短标题（16-28字，去除末尾媒体名）",',
    '      "summary": "内容更丰富饱满的早报简介（80-130字）：用轻松幽默的口吻说清【事情起因 + 离谱/搞笑细节 + 结局或一句神吐槽】，不要干瘪复述标题，也不要编造原新闻没有的关键事实。"',
    '    }',
    '  ]',
    '}',
    '',
    '新闻素材：',
    JSON.stringify(payload)
  ].join('\n');

  for (const mdl of candidates) {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(mdl)}:generateContent`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.75, responseMimeType: 'application/json' }
          })
        });
        const data = await res.json();
        if (res.ok) {
          const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
          const cleaned = text.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
          const parsed = JSON.parse(cleaned);
          console.log(`  ✓ Polished [${categoryName}] (${parsed?.items?.length || 0} items) via ${mdl}`);
          return parsed;
        }
        const msg = data?.error?.message || `HTTP ${res.status}`;
        console.warn(`  ! Polish [${categoryName}] on ${mdl} attempt ${attempt}: ${msg}`);
        if (res.status === 503 || res.status === 429 || /high demand/i.test(msg)) {
          await new Promise(r => setTimeout(r, 2500));
          continue;
        }
        break;
      } catch (err) {
        console.warn(`  ! Polish [${categoryName}] (${mdl}) error: ${err.message}`);
      }
    }
  }
  return null;
}
