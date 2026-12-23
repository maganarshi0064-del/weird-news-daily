// 模块化 RSS 抓取与去噪引擎（纯文本极速版）：每类抓取 16 条候选，过滤水贴/广告/无关娱乐

const NOISE_PATTERN = /撒狗粮|单身狗|热狗|狗血|虐狗|comics beat|comic review|box office|trailer|episode recap|podcast|horoscope|wordle|crossword|astrology|星座|运势|电视剧|预告片|影评|剧透|推广|广告/i;

export const CATEGORIES = [
  {
    id: 'animals',
    name: '动物成精',
    emoji: '🐾',
    feeds: [
      {
        name: 'Google 国内动物趣闻',
        lang: 'zh',
        region: 'domestic',
        url: 'https://news.google.com/rss/search?q=(%E5%B0%8F%E7%8C%AB+OR+%E6%A9%98%E7%8C%AB+OR+%E7%8B%97%E7%8B%97+OR+%E5%A4%A7%E7%86%8A%E7%8C%AB+OR+%E5%8A%A8%E7%89%A9%E5%9B%AD)+(%E6%90%9E%E7%AC%91+OR+%E5%A5%87%E8%91%A9+OR+%E6%88%90%E7%B2%BE+OR+%E8%B6%A3%E9%97%BB+OR+%E8%B6%8A%E7%8B%B1)+when:14d&hl=zh-CN&gl=CN&ceid=CN:zh-Hans'
      },
      {
        name: 'Google 国内萌宠奇事',
        lang: 'zh',
        region: 'domestic',
        url: 'https://news.google.com/rss/search?q=(%E5%AE%A0%E7%89%A9+OR+%E7%8C%AB%E5%92%AA+OR+%E9%87%91%E6%AF%9B+OR+%E5%93%88%E5%A3%AB%E5%A5%87+OR+%E9%B9%A6%E9%B9%89+OR+%E7%8C%B4%E5%AD%90)+(%E7%88%86%E7%AC%91+OR+%E6%95%91%E6%8F%B4+OR+%E5%B7%A1%E9%80%BB+OR+%E8%B5%B0%E7%BA%A2+OR+%E7%A6%BB%E8%B0%B1)+when:14d&hl=zh-CN&gl=CN&ceid=CN:zh-Hans'
      },
      {
        name: 'UPI 奇闻专栏',
        lang: 'en',
        region: 'international',
        url: 'https://rss.upi.com/news/odd_news.rss',
        keywordFilter: /cat|dog|bear|bird|duck|owl|pig|deer|goat|monkey|animal|pet|squirrel|alligator|raccoon|fox|horse|cow|snake|seal|whale|penguin|goose|turkey/i
      },
      {
        name: 'Google 国际动物奇闻',
        lang: 'en',
        region: 'international',
        url: 'https://news.google.com/rss/search?q=(cat+OR+dog+OR+bear+OR+owl+OR+pig+OR+raccoon)+rescued+OR+steals+OR+escapes+OR+weird+when:14d&hl=en-US&gl=US&ceid=US:en'
      },
      {
        name: 'Google 国际萌宠趣事',
        lang: 'en',
        region: 'international',
        url: 'https://news.google.com/rss/search?q=(zoo+OR+parrot+OR+deer+OR+penguin+OR+seal+OR+squirrel)+(funny+OR+bizarre+OR+viral+OR+breaks+into)+when:14d&hl=en-US&gl=US&ceid=US:en'
      }
    ]
  },
  {
    id: 'humans',
    name: '人类迷惑',
    emoji: '🤯',
    feeds: [
      {
        name: 'Google 国内人类迷惑行为',
        lang: 'zh',
        region: 'domestic',
        url: 'https://news.google.com/rss/search?q=(%E7%94%B7%E5%AD%90+OR+%E5%A5%B3%E5%AD%90+OR+%E8%AD%A6%E6%96%B9+OR+%E4%BA%A4%E8%AD%A6)+(%E5%A5%87%E8%91%A9+OR+%E7%A6%BB%E8%B0%B1+OR+%E5%93%AD%E7%AC%91%E4%B8%8D%E5%BE%97+OR+%E4%B9%8C%E9%BE%99)+when:14d&hl=zh-CN&gl=CN&ceid=CN:zh-Hans'
      },
      {
        name: 'Google 国内沙雕趣闻',
        lang: 'zh',
        region: 'domestic',
        url: 'https://news.google.com/rss/search?q=(%E5%A4%A7%E7%88%B7+OR+%E5%A4%A7%E5%A6%88+OR+%E5%B0%8F%E4%BC%99+OR+%E6%B6%88%E9%98%B2+OR+%E5%8F%B8%E6%9C%BA)+(%E6%90%9E%E7%AC%91+OR+%E8%AF%AF%E4%BC%9A+OR+%E7%A5%9E%E6%93%8D%E4%BD%9C+OR+%E5%B0%B4%E5%B0%AC+OR+%E5%8F%8D%E8%BD%AC)+when:14d&hl=zh-CN&gl=CN&ceid=CN:zh-Hans'
      },
      {
        name: 'UPI 奇闻专栏',
        lang: 'en',
        region: 'international',
        url: 'https://rss.upi.com/news/odd_news.rss'
      },
      {
        name: 'Google 国际奇人奇事',
        lang: 'en',
        region: 'international',
        url: 'https://news.google.com/rss/search?q=(man+OR+woman+OR+police)+bizarre+OR+weird+OR+guinness+world+record+when:14d&hl=en-US&gl=US&ceid=US:en'
      },
      {
        name: 'Google 国际离谱乌龙',
        lang: 'en',
        region: 'international',
        url: 'https://news.google.com/rss/search?q=(driver+OR+passenger+OR+neighbor+OR+tourist)+(hilarious+OR+odd+OR+mistake+OR+unusual+OR+strange)+when:14d&hl=en-US&gl=US&ceid=US:en'
      }
    ]
  },
  {
    id: 'tech',
    name: '科技整活',
    emoji: '🤖',
    feeds: [
      {
        name: 'Google 国内科技奇闻',
        lang: 'zh',
        region: 'domestic',
        url: 'https://news.google.com/rss/search?q=(AI+OR+%E6%9C%BA%E5%99%A8%E4%BA%BA+OR+%E6%98%BE%E5%8D%A1+OR+%E6%97%A0%E4%BA%BA%E6%9C%BA+OR+%E6%99%BA%E8%83%BD%E6%89%8B%E6%9C%BA)+(%E5%A5%87%E8%91%A9+OR+%E7%A6%BB%E8%B0%B1+OR+%E6%95%B4%E6%B4%BB+OR+%E7%BF%BB%E8%BD%A6+OR+%E6%9C%89%E8%B6%A3)+when:14d&hl=zh-CN&gl=CN&ceid=CN:zh-Hans'
      },
      {
        name: 'Google 国内数码黑科技',
        lang: 'zh',
        region: 'domestic',
        url: 'https://news.google.com/rss/search?q=(%E6%99%BA%E8%83%BD%E5%AE%B6%E5%B1%85+OR+%E6%89%AB%E5%9C%B0%E6%9C%BA%E5%99%A8%E4%BA%BA+OR+%E7%94%B5%E5%8A%A8%E8%BD%A6+OR+%E7%A8%8B%E5%BA%8F%E5%91%98+OR+%E5%8F%91%E6%98%8E)+(%E6%90%9E%E7%AC%91+OR+%E8%84%91%E6%B4%9E+OR+%E7%A5%9E%E5%99%A8+OR+%E8%B5%B0%E7%BA%A2+OR+%E5%A5%87%E8%91%A9)+when:14d&hl=zh-CN&gl=CN&ceid=CN:zh-Hans'
      },
      {
        name: 'Google 国际科技整活',
        lang: 'en',
        region: 'international',
        url: 'https://news.google.com/rss/search?q=(robot+OR+AI+OR+drone+OR+scientist)+(weird+OR+funny+OR+bizarre+OR+quirky+OR+unexpected)+when:14d&hl=en-US&gl=US&ceid=US:en'
      },
      {
        name: 'Google 国际奇葩发明',
        lang: 'en',
        region: 'international',
        url: 'https://news.google.com/rss/search?q=(invention+OR+gadget+OR+chatbot+OR+self-driving+OR+space)+(hilarious+OR+strange+OR+odd+OR+glitch+OR+viral)+when:14d&hl=en-US&gl=US&ceid=US:en'
      }
    ]
  },
  {
    id: 'life',
    name: '生活吃货',
    emoji: '🍔',
    feeds: [
      {
        name: 'Google 国内生活美食趣闻',
        lang: 'zh',
        region: 'domestic',
        url: 'https://news.google.com/rss/search?q=(%E5%A4%96%E5%8D%96+OR+%E9%A4%90%E5%8E%85+OR+%E5%A5%B6%E8%8C%B6+OR+%E5%92%96%E5%95%A1+OR+%E8%B6%85%E5%B8%82+OR+%E5%BD%A9%E7%A5%A8)+(%E5%A5%87%E8%91%A9+OR+%E6%90%9E%E7%AC%91+OR+%E7%A6%BB%E8%B0%B1+OR+%E8%B6%A3%E9%97%BB+OR+%E6%84%8F%E5%A4%96)+when:14d&hl=zh-CN&gl=CN&ceid=CN:zh-Hans'
      },
      {
        name: 'Google 国内吃货奇葩事',
        lang: 'zh',
        region: 'domestic',
        url: 'https://news.google.com/rss/search?q=(%E7%81%AB%E9%94%85+OR+%E7%83%A7%E7%83%A4+OR+%E8%9B%8B%E7%B3%95+OR+%E5%BF%AB%E9%80%92+OR+%E8%8F%9C%E5%B8%82%E5%9C%BA+OR+%E5%B0%8F%E5%90%83)+(%E7%88%86%E7%AC%91+OR+%E5%88%9B%E6%84%8F+OR+%E4%B9%8C%E9%BE%99+OR+%E8%B5%B0%E7%BA%A2+OR+%E7%A6%BB%E8%B0%B1)+when:14d&hl=zh-CN&gl=CN&ceid=CN:zh-Hans'
      },
      {
        name: 'Google 国际美食与生活奇闻',
        lang: 'en',
        region: 'international',
        url: 'https://news.google.com/rss/search?q=(pizza+OR+coffee+OR+restaurant+OR+lottery+OR+bakery)+(weird+OR+funny+OR+record+OR+odd+OR+surprise)+when:14d&hl=en-US&gl=US&ceid=US:en'
      },
      {
        name: 'Google 国际超市与吃货奇事',
        lang: 'en',
        region: 'international',
        url: 'https://news.google.com/rss/search?q=(burger+OR+supermarket+OR+delivery+OR+chef+OR+cake)+(bizarre+OR+viral+OR+unusual+OR+giant+OR+hilarious)+when:14d&hl=en-US&gl=US&ceid=US:en'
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

function parseRss(xml, feed) {
  const items = [];
  const matches = xml.match(/<item[\s\S]*?<\/item>/gi) || [];
  for (const raw of matches.slice(0, 35)) {
    const rawTitle = decodeEntities(extractTag(raw, 'title'));
    const title = cleanHeadline(rawTitle);
    const link = decodeEntities(extractTag(raw, 'link'));
    const desc = decodeEntities(extractTag(raw, 'description'));
    const pubDate = decodeEntities(extractTag(raw, 'pubDate'));
    const sourceTag = decodeEntities(extractTag(raw, 'source'));
    if (!title || title.length < 6 || !link) continue;
    if (NOISE_PATTERN.test(`${rawTitle} ${desc}`)) continue;
    if (feed.keywordFilter && !feed.keywordFilter.test(`${rawTitle} ${desc}`)) continue;
    items.push({
      title,
      summary: desc.slice(0, 300),
      link,
      source: sourceTag || feed.name,
      lang: feed.lang,
      region: feed.region || (feed.lang === 'zh' ? 'domestic' : 'international'),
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
        'User-Agent': 'Mozilla/5.0 (compatible; WeirdNewsDailyBot/4.0)',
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

// Per category: fetch targetPerRegion domestic + targetPerRegion international (default 10 + 10 = 20 per category -> 40 + 40 = 80/day)
export async function fetchCategoryCandidates(category, targetPerRegion = 10, globalSeen = new Set(), recentSeen = new Set()) {
  console.log(`Fetching candidates for [${category.name}] (target ${targetPerRegion} 国内 + ${targetPerRegion} 国外)...`);
  const feedResults = await Promise.all(category.feeds.map(fetchFeed));

  const domesticFresh = [];
  const domesticRecycled = [];
  const intlFresh = [];
  const intlRecycled = [];

  const maxLen = Math.max(...feedResults.map(r => r.length), 0);
  for (let i = 0; i < maxLen; i++) {
    for (const list of feedResults) {
      const item = list[i];
      if (!item) continue;
      const titleKey = item.title.replace(/\s+/g, '').slice(0, 20).toLowerCase();
      if (globalSeen.has(titleKey)) continue;
      globalSeen.add(titleKey);
      const entry = { ...item, categoryId: category.id, tag: category.name };
      const isRecycled = recentSeen.has(item.link) || recentSeen.has(titleKey);
      if (entry.region === 'domestic') {
        (isRecycled ? domesticRecycled : domesticFresh).push(entry);
      } else {
        (isRecycled ? intlRecycled : intlFresh).push(entry);
      }
    }
  }

  const domesticPicked = [...domesticFresh, ...domesticRecycled].slice(0, targetPerRegion);
  const intlPicked = [...intlFresh, ...intlRecycled].slice(0, targetPerRegion);

  // Interleave domestic and international so overview/default order is nicely mixed
  const picked = [];
  const maxPair = Math.max(domesticPicked.length, intlPicked.length);
  for (let i = 0; i < maxPair; i++) {
    if (domesticPicked[i]) picked.push(domesticPicked[i]);
    if (intlPicked[i]) picked.push(intlPicked[i]);
  }

  console.log(`  => [${category.name}] ready: ${picked.length} items (国内 ${domesticPicked.length} / 国外 ${intlPicked.length})`);
  return picked;
}
