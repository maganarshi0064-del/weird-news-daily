// 模块化 RSS 抓取与去噪引擎：每类抓取 18-20 条候选，过滤水贴/广告/无关娱乐，交由 AI 主编精选 10 条

const NOISE_PATTERN = /撒狗粮|单身狗|热狗|狗血|虐狗|comics beat|comic review|box office|trailer|episode recap|podcast|horoscope|wordle|crossword|astrology|星座|运势|电视剧|预告片|影评|剧透|推广|广告/i;

export const CATEGORIES = [
  {
    id: 'animals',
    name: '动物成精',
    emoji: '🐾',
    feeds: [
      {
        name: 'UPI 奇闻专栏',
        lang: 'en',
        url: 'https://rss.upi.com/news/odd_news.rss',
        keywordFilter: /cat|dog|bear|bird|duck|owl|pig|deer|goat|monkey|animal|pet|squirrel|alligator|raccoon|fox|horse|cow|snake|seal|whale|penguin|goose|turkey/i
      },
      {
        name: 'Google 动物趣闻',
        lang: 'zh',
        url: 'https://news.google.com/rss/search?q=(%E5%B0%8F%E7%8C%AB+OR+%E6%A9%98%E7%8C%AB+OR+%E7%8B%97%E7%8B%97+OR+%E5%A4%A7%E7%86%8A%E7%8C%AB+OR+%E5%8A%A8%E7%89%A9%E5%9B%AD+OR+%E9%87%8E%E7%94%9F%E5%8A%A8%E7%89%A9)+(%E6%90%9E%E7%AC%91+OR+%E5%A5%87%E8%91%A9+OR+%E6%88%90%E7%B2%BE+OR+%E8%B6%A3%E9%97%BB+OR+%E8%B6%8A%E7%8B%B1+OR+%E6%95%91%E6%8F%B4)+when:14d&hl=zh-CN&gl=CN&ceid=CN:zh-Hans'
      },
      {
        name: 'Google 国际动物奇闻',
        lang: 'en',
        url: 'https://news.google.com/rss/search?q=(cat+OR+dog+OR+bear+OR+owl+OR+pig+OR+raccoon)+rescued+OR+steals+OR+escapes+OR+weird+when:14d&hl=en-US&gl=US&ceid=US:en'
      }
    ]
  },
  {
    id: 'humans',
    name: '人类迷惑',
    emoji: '🤯',
    feeds: [
      {
        name: 'UPI 奇闻专栏',
        lang: 'en',
        url: 'https://rss.upi.com/news/odd_news.rss'
      },
      {
        name: 'Google 人类迷惑行为',
        lang: 'zh',
        url: 'https://news.google.com/rss/search?q=(%E7%94%B7%E5%AD%90+OR+%E5%A5%B3%E5%AD%90+OR+%E8%AD%A6%E6%96%B9+OR+%E4%BA%A4%E8%AD%A6)+(%E5%A5%87%E8%91%A9+OR+%E7%A6%BB%E8%B0%B1+OR+%E5%93%AD%E7%AC%91%E4%B8%8D%E5%BE%97+OR+%E4%B9%8C%E9%BE%99)+when:14d&hl=zh-CN&gl=CN&ceid=CN:zh-Hans'
      },
      {
        name: 'Google 国际奇人奇事',
        lang: 'en',
        url: 'https://news.google.com/rss/search?q=(man+OR+woman+OR+police)+bizarre+OR+weird+OR+guinness+world+record+when:14d&hl=en-US&gl=US&ceid=US:en'
      }
    ]
  },
  {
    id: 'tech',
    name: '科技整活',
    emoji: '🤖',
    feeds: [
      {
        name: 'Google 科技奇闻',
        lang: 'zh',
        url: 'https://news.google.com/rss/search?q=(AI+OR+%E6%9C%BA%E5%99%A8%E4%BA%BA+OR+%E6%98%BE%E5%8D%A1+OR+%E6%97%A0%E4%BA%BA%E6%9C%BA+OR+%E6%99%BA%E8%83%BD%E6%89%8B%E6%9C%BA+OR+%E7%A7%91%E5%AD%A6%E5%AE%B6)+(%E5%A5%87%E8%91%A9+OR+%E7%A6%BB%E8%B0%B1+OR+%E6%95%B4%E6%B4%BB+OR+%E7%BF%BB%E8%BD%A6+OR+%E6%9C%89%E8%B6%A3)+when:14d&hl=zh-CN&gl=CN&ceid=CN:zh-Hans'
      },
      {
        name: 'Google 国际科技整活',
        lang: 'en',
        url: 'https://news.google.com/rss/search?q=(robot+OR+AI+OR+drone+OR+scientist)+(weird+OR+funny+OR+bizarre+OR+quirky+OR+unexpected)+when:14d&hl=en-US&gl=US&ceid=US:en'
      }
    ]
  },
  {
    id: 'life',
    name: '生活吃货',
    emoji: '🍔',
    feeds: [
      {
        name: 'Google 生活美食趣闻',
        lang: 'zh',
        url: 'https://news.google.com/rss/search?q=(%E5%A4%96%E5%8D%96+OR+%E9%A4%90%E5%8E%85+OR+%E5%A5%B6%E8%8C%B6+OR+%E5%92%96%E5%95%A1+OR+%E8%B6%85%E5%B8%82+OR+%E5%BD%A9%E7%A5%A8)+(%E5%A5%87%E8%91%A9+OR+%E6%90%9E%E7%AC%91+OR+%E7%A6%BB%E8%B0%B1+OR+%E8%B6%A3%E9%97%BB+OR+%E6%84%8F%E5%A4%96)+when:14d&hl=zh-CN&gl=CN&ceid=CN:zh-Hans'
      },
      {
        name: 'Google 国际美食与生活奇闻',
        lang: 'en',
        url: 'https://news.google.com/rss/search?q=(pizza+OR+coffee+OR+restaurant+OR+lottery+OR+bakery)+(weird+OR+funny+OR+record+OR+odd+OR+surprise)+when:14d&hl=en-US&gl=US&ceid=US:en'
      }
    ]
  }
];

export function decodeEntities(str) {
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

export function cleanHeadline(title) {
  return String(title || '')
    .replace(/^(Watch|Look|LOOK|WATCH):\s*/i, '')
    .replace(/\s*[-–—|]\s*[^-–—|]{2,25}$/u, '')
    .replace(/#\S+/g, '')
    .replace(/[（(]来源[：:][^）)]+[）)]/g, '')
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

function parseRss(xml, feed) {
  const items = [];
  const matches = xml.match(/<item[\s\S]*?<\/item>/gi) || [];
  for (const raw of matches.slice(0, 30)) {
    const rawTitle = decodeEntities(extractTag(raw, 'title'));
    const title = cleanHeadline(rawTitle);
    const link = decodeEntities(extractTag(raw, 'link'));
    const desc = decodeEntities(extractTag(raw, 'description'));
    const pubDate = decodeEntities(extractTag(raw, 'pubDate'));
    const sourceTag = decodeEntities(extractTag(raw, 'source'));
    const image = extractImage(raw);
    if (!title || title.length < 6 || !link) continue;
    if (NOISE_PATTERN.test(`${rawTitle} ${desc}`)) continue;
    if (feed.keywordFilter && !feed.keywordFilter.test(`${rawTitle} ${desc}`)) continue;
    items.push({
      title,
      summary: desc.slice(0, 300),
      link,
      image,
      source: sourceTag || feed.name,
      lang: feed.lang,
      pubDate
    });
  }
  return items;
}

const feedCache = new Map();

async function fetchFeed(feed) {
  if (feedCache.has(feed.url)) {
    return parseRss(feedCache.get(feed.url), feed);
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(feed.url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; WeirdNewsDailyBot/2.1)',
        'Accept': 'application/rss+xml, application/xml, text/xml, */*'
      }
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const xml = await res.text();
    feedCache.set(feed.url, xml);
    const parsed = parseRss(xml, feed);
    console.log(`  ✓ [${feed.name}] ${parsed.length} clean items`);
    return parsed;
  } catch (err) {
    console.warn(`  ! [${feed.name}] failed: ${err.message}`);
    return [];
  } finally {
    clearTimeout(timer);
  }
}

export async function tryFetchOgImage(url) {
  if (!url || /news\.google\.com/i.test(url)) return '';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; WeirdNewsDailyBot/2.1)' }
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

// Fetch a larger pool of candidates (e.g. 16) prioritizing items with images, so AI can curate the best 10
export async function fetchCategoryCandidates(category, poolSize = 16, globalSeen = new Set()) {
  console.log(`Fetching candidates for [${category.name}] (pool ${poolSize})...`);
  const feedResults = await Promise.all(category.feeds.map(fetchFeed));
  const picked = [];

  const maxLen = Math.max(...feedResults.map(r => r.length), 0);
  for (let i = 0; i < maxLen && picked.length < poolSize; i++) {
    for (const list of feedResults) {
      const item = list[i];
      if (!item) continue;
      const key = item.title.replace(/\s+/g, '').slice(0, 20).toLowerCase();
      if (globalSeen.has(key)) continue;
      globalSeen.add(key);
      picked.push({ ...item, categoryId: category.id, tag: category.name });
      if (picked.length >= poolSize) break;
    }
  }

  // Sort items with real images slightly higher so top 10 have more photos
  picked.sort((a, b) => (b.image ? 1 : 0) - (a.image ? 1 : 0));

  await Promise.all(picked.slice(0, 12).map(async item => {
    if (!item.image) {
      item.image = await tryFetchOgImage(item.link);
    }
  }));

  console.log(`  => [${category.name}] pool ready: ${picked.length} items (${picked.filter(x => x.image).length} with images)`);
  return picked;
}
