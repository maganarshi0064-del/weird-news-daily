// 模块化 RSS 抓取与图文解析引擎：支持 4 大类独立抓取管道，每类稳定输出 10 条新闻

export const CATEGORIES = [
  {
    id: 'animals',
    name: '动物成精',
    emoji: '🐾',
    feeds: [
      {
        name: 'Google 动物趣闻',
        lang: 'zh',
        url: 'https://news.google.com/rss/search?q=(%E7%8C%AB+OR+%E7%8B%97+OR+%E7%86%8A%E7%8C%AB+OR+%E5%8A%A8%E7%89%A9+OR+%E5%AE%A0%E7%89%A9)+(%E6%90%9E%E7%AC%91+OR+%E5%A5%87%E8%91%A9+OR+%E6%88%90%E7%B2%BE+OR+%E8%B6%A3%E9%97%BB+OR+%E7%A6%BB%E8%B0%B1)+when:14d&hl=zh-CN&gl=CN&ceid=CN:zh-Hans'
      },
      {
        name: 'UPI 奇闻专栏',
        lang: 'en',
        url: 'https://rss.upi.com/news/odd_news.rss',
        keywordFilter: /cat|dog|bear|bird|duck|owl|pig|deer|goat|monkey|animal|pet|squirrel|alligator|raccoon|fox|horse|cow|snake/i
      },
      {
        name: 'Google 国际动物奇闻',
        lang: 'en',
        url: 'https://news.google.com/rss/search?q=(cat+OR+dog+OR+bear+OR+owl+OR+pig)+funny+OR+weird+OR+odd+when:14d&hl=en-US&gl=US&ceid=US:en'
      }
    ]
  },
  {
    id: 'humans',
    name: '人类迷惑',
    emoji: '🤯',
    feeds: [
      {
        name: 'Google 人类迷惑行为',
        lang: 'zh',
        url: 'https://news.google.com/rss/search?q=(%E5%A5%87%E8%91%A9+OR+%E7%A6%BB%E8%B0%B1+OR+%E8%BF%B7%E6%83%91%E8%A1%8C%E4%B8%BA+OR+%E5%93%AD%E7%AC%91%E4%B8%8D%E5%BE%97)+when:10d&hl=zh-CN&gl=CN&ceid=CN:zh-Hans'
      },
      {
        name: 'UPI 奇闻专栏',
        lang: 'en',
        url: 'https://rss.upi.com/news/odd_news.rss'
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
        url: 'https://news.google.com/rss/search?q=(AI+OR+%E6%9C%BA%E5%99%A8%E4%BA%BA+OR+%E6%89%8B%E6%9C%BA+OR+%E6%98%BE%E5%8D%A1+OR+%E6%97%A0%E4%BA%BA%E6%9C%BA+OR+%E6%99%BA%E8%83%BD)+(%E5%A5%87%E8%91%A9+OR+%E7%A6%BB%E8%B0%B1+OR+%E6%90%9E%E7%AC%91+OR+%E6%95%B4%E6%B4%BB+OR+%E7%BF%BB%E8%BD%A6)+when:14d&hl=zh-CN&gl=CN&ceid=CN:zh-Hans'
      },
      {
        name: 'Google 国际科技整活',
        lang: 'en',
        url: 'https://news.google.com/rss/search?q=(robot+OR+AI+OR+drone+OR+gadget)+(weird+OR+funny+OR+bizarre+OR+quirky)+when:14d&hl=en-US&gl=US&ceid=US:en'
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
        url: 'https://news.google.com/rss/search?q=(%E7%BE%8E%E9%A3%9F+OR+%E5%A4%96%E5%8D%96+OR+%E5%A5%B6%E8%8C%B6+OR+%E5%92%96%E5%95%A1+OR+%E9%A4%90%E5%8E%85+OR+%E6%97%85%E6%B8%B8)+(%E5%A5%87%E8%91%A9+OR+%E6%90%9E%E7%AC%91+OR+%E7%A6%BB%E8%B0%B1+OR+%E8%B6%A3%E9%97%BB)+when:14d&hl=zh-CN&gl=CN&ceid=CN:zh-Hans'
      },
      {
        name: 'Google 国际美食奇闻',
        lang: 'en',
        url: 'https://news.google.com/rss/search?q=(pizza+OR+coffee+OR+restaurant+OR+food+OR+lottery)+(weird+OR+funny+OR+record+OR+odd)+when:14d&hl=en-US&gl=US&ceid=US:en'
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
  for (const raw of matches.slice(0, 25)) {
    const title = decodeEntities(extractTag(raw, 'title'));
    const link = decodeEntities(extractTag(raw, 'link'));
    const desc = decodeEntities(extractTag(raw, 'description'));
    const pubDate = decodeEntities(extractTag(raw, 'pubDate'));
    const sourceTag = decodeEntities(extractTag(raw, 'source'));
    const image = extractImage(raw);
    if (!title || !link) continue;
    if (feed.keywordFilter && !feed.keywordFilter.test(`${title} ${desc}`)) continue;
    items.push({
      title,
      summary: desc.slice(0, 260),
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
        'User-Agent': 'Mozilla/5.0 (compatible; WeirdNewsDailyBot/2.0)',
        'Accept': 'application/rss+xml, application/xml, text/xml, */*'
      }
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const xml = await res.text();
    feedCache.set(feed.url, xml);
    const parsed = parseRss(xml, feed);
    console.log(`  ✓ [${feed.name}] ${parsed.length} items`);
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
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; WeirdNewsDailyBot/2.0)' }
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

export async function fetchCategoryItems(category, targetCount = 10, globalSeen = new Set()) {
  console.log(`Fetching category [${category.name}] (target ${targetCount})...`);
  const feedResults = await Promise.all(category.feeds.map(fetchFeed));
  const picked = [];

  const maxLen = Math.max(...feedResults.map(r => r.length), 0);
  for (let i = 0; i < maxLen && picked.length < targetCount; i++) {
    for (const list of feedResults) {
      const item = list[i];
      if (!item) continue;
      const key = item.title.replace(/\s+/g, '').slice(0, 22).toLowerCase();
      if (globalSeen.has(key)) continue;
      globalSeen.add(key);
      picked.push({ ...item, categoryId: category.id, tag: category.name });
      if (picked.length >= targetCount) break;
    }
  }

  // Enrich missing images via og:image (non-Google-News direct links)
  await Promise.all(picked.map(async item => {
    if (!item.image) {
      item.image = await tryFetchOgImage(item.link);
    }
  }));

  console.log(`  => [${category.name}] collected ${picked.length} items (${picked.filter(x => x.image).length} with images)`);
  return picked;
}
