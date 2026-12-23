import fs from 'fs';
import path from 'path';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const LATEST_FILE = path.join(DATA_DIR, 'latest.json');
const ARCHIVE_FILE = path.join(DATA_DIR, 'archive.json');

const FEEDS = [
  {
    name: 'UPI 奇闻专栏',
    lang: 'en',
    url: 'https://rss.upi.com/news/odd_news.rss'
  },
  {
    name: 'Google 趣味新闻',
    lang: 'zh',
    url: 'https://news.google.com/rss/search?q=%E5%A5%87%E8%91%A9+OR+%E6%90%9E%E7%AC%91+OR+%E8%B6%A3%E9%97%BB+OR+%E7%A6%BB%E8%B0%B1+when:5d&hl=zh-CN&gl=CN&ceid=CN:zh-Hans'
  },
  {
    name: 'HuffPost Weird',
    lang: 'en',
    url: 'https://www.huffpost.com/section/weird-news/feed'
  }
];

function decodeEntities(str) {
  return String(str || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractTag(xml, tag) {
  const re = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i');
  const m = xml.match(re);
  return m ? m[1].trim() : '';
}

function extractImage(itemXml) {
  const mediaMatch = itemXml.match(/<media:(?:content|thumbnail)[^>]+url=["']([^"']+)["']/i);
  if (mediaMatch) return mediaMatch[1];
  const encMatch = itemXml.match(/<enclosure[^>]+url=["']([^"']+)["'][^>]*type=["']image/i)
    || itemXml.match(/<enclosure[^>]+type=["']image[^>]+url=["']([^"']+)["']/i);
  if (encMatch) return encMatch[1];
  const imgMatch = itemXml.match(/<img[^>]+src=["']([^"']+)["']/i);
  if (imgMatch) return imgMatch[1];
  return '';
}

function parseRss(xml, source) {
  const items = [];
  const matches = xml.match(/<item[\s\S]*?<\/item>/gi) || [];
  for (const raw of matches.slice(0, 12)) {
    const title = decodeEntities(extractTag(raw, 'title'));
    const link = decodeEntities(extractTag(raw, 'link'));
    const desc = decodeEntities(extractTag(raw, 'description'));
    const pubDate = decodeEntities(extractTag(raw, 'pubDate'));
    const image = extractImage(raw);
    if (!title || !link) continue;
    items.push({
      title,
      summary: desc.slice(0, 180),
      link,
      image,
      source: source.name,
      lang: source.lang,
      pubDate
    });
  }
  return items;
}

async function fetchFeed(source) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(source.url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; WeirdNewsDailyBot/1.0)',
        'Accept': 'application/rss+xml, application/xml, text/xml, */*'
      }
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const xml = await res.text();
    const parsed = parseRss(xml, source);
    console.log(`✓ [${source.name}] fetched ${parsed.length} items`);
    return parsed;
  } catch (err) {
    console.warn(`! [${source.name}] failed: ${err.message}`);
    return [];
  } finally {
    clearTimeout(timer);
  }
}

async function tryFetchOgImage(url) {
  if (!url || /news\.google\.com/i.test(url)) return '';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; WeirdNewsDailyBot/1.0)' }
    });
    if (!res.ok) return '';
    const html = (await res.text()).slice(0, 40000);
    const m = html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i)
      || html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i);
    return m ? m[1].replace(/&amp;/g, '&') : '';
  } catch (_) {
    return '';
  } finally {
    clearTimeout(timer);
  }
}

function classifyTag(text) {
  const t = String(text || '').toLowerCase();
  if (/猫|狗|熊|鸟|鸭|猪|鱼|动物|宠物|cat|dog|bear|bird|duck|animal|goat|monkey|alligator|deer/i.test(t)) return '动物成精';
  if (/警察|偷|抢|逃|抓|罚|police|arrest|thief|steal|rob|jail|court/i.test(t)) return '离谱现场';
  if (/机器人|ai|手机|科技|太空|无人机|robot|drone|space|tech|car|tesla/i.test(t)) return '科技整活';
  if (/吃|喝|披萨|咖啡|汉堡|蛋糕|酒|pizza|coffee|beer|burger|food|restaurant/i.test(t)) return '吃货奇闻';
  return '人类迷惑';
}

async function polishWithGemini(items) {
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
    '你是「60秒奇葩早报」的幽默主编。请把下面这批奇葩/搞笑新闻整理成中文 60 秒早报格式，严格输出纯 JSON（不要 markdown 代码块）：',
    '{',
    '  "quote": "一句幽默轻松的早安微语（25-45字，带点冷幽默或治愈感）",',
    '  "items": [',
    '    {',
    '      "idx": 0,',
    '      "title": "吸引眼球又不失真实的中文搞笑短标题（16-28字）",',
    '      "summary": "用轻松俏皮的早报口吻一句话讲清来龙去脉（35-65字）",',
    '      "tag": "从以下5个标签中选1个：人类迷惑 / 动物成精 / 离谱现场 / 科技整活 / 吃货奇闻"',
    '    }',
    '  ]',
    '}',
    '',
    '新闻列表：',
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
            generationConfig: { temperature: 0.7, responseMimeType: 'application/json' }
          })
        });
        const data = await res.json();
        if (res.ok) {
          const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
          const cleaned = text.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
          const parsed = JSON.parse(cleaned);
          console.log(`✓ Polished ${parsed?.items?.length || 0} items with ${mdl}`);
          return parsed;
        }
        if (res.status === 503 || res.status === 429) {
          await new Promise(r => setTimeout(r, 2500));
          continue;
        }
        break;
      } catch (err) {
        console.warn(`! Gemini polish (${mdl}) attempt ${attempt}: ${err.message}`);
      }
    }
  }
  return null;
}

async function main() {
  fs.mkdirSync(DATA_DIR, { recursive: true });

  const results = await Promise.all(FEEDS.map(fetchFeed));
  const combined = [];
  const seen = new Set();

  // Interleave sources so we get a fun mix of Chinese + international weird news
  const maxLen = Math.max(...results.map(r => r.length), 0);
  for (let i = 0; i < maxLen; i++) {
    for (const list of results) {
      const item = list[i];
      if (!item) continue;
      const key = item.title.slice(0, 24).toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      combined.push(item);
      if (combined.length >= 12) break;
    }
    if (combined.length >= 12) break;
  }

  if (!combined.length) {
    console.error('No news items fetched from any RSS source.');
    process.exit(1);
  }

  // Try fetching og:image for items missing images (in parallel, bounded)
  await Promise.all(combined.map(async item => {
    if (!item.image) {
      item.image = await tryFetchOgImage(item.link);
    }
  }));

  // Optional Gemini 60-second brief polishing
  const polished = await polishWithGemini(combined);
  const polishedMap = new Map();
  if (polished?.items) {
    polished.items.forEach(p => polishedMap.set(p.idx, p));
  }

  // Compute Beijing date string (UTC+8)
  const now = new Date();
  const bj = new Date(now.getTime() + 8 * 3600 * 1000);
  const dateStr = bj.toISOString().slice(0, 10);
  const weekdays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
  const weekday = weekdays[bj.getUTCDay()];

  const finalItems = combined.map((it, idx) => {
    const p = polishedMap.get(idx);
    return {
      id: `${dateStr}-${idx + 1}`,
      title: p?.title || it.title,
      summary: p?.summary || it.summary || it.title,
      tag: p?.tag || classifyTag(`${it.title} ${it.summary}`),
      image: it.image || '',
      link: it.link,
      source: it.source,
      pubDate: it.pubDate || ''
    };
  });

  const edition = {
    date: dateStr,
    weekday,
    updatedAt: bj.toISOString().replace('T', ' ').slice(0, 16) + ' (北京时间)',
    quote: polished?.quote || '世界每天都在一本正经地发生离谱事，花 60 秒笑一笑，开启轻松的一天！',
    count: finalItems.length,
    items: finalItems
  };

  fs.writeFileSync(LATEST_FILE, JSON.stringify(edition, null, 2) + '\n', 'utf8');

  // Update 7-day archive
  let archive = [];
  try {
    if (fs.existsSync(ARCHIVE_FILE)) {
      archive = JSON.parse(fs.readFileSync(ARCHIVE_FILE, 'utf8'));
    }
  } catch (_) {}
  archive = [edition, ...archive.filter(e => e.date !== edition.date)].slice(0, 7);
  fs.writeFileSync(ARCHIVE_FILE, JSON.stringify(archive, null, 2) + '\n', 'utf8');

  console.log(`Saved ${finalItems.length} items for ${dateStr} (${finalItems.filter(i => i.image).length} with images).`);
}

main();
