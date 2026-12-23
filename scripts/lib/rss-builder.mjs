// 标准 RSS 2.0 静态订阅源生成器：自动输出 4 份订阅文件（整期早报 / 全部单条 / 仅国内 / 仅国外）
import fs from 'fs';
import path from 'path';

export const SITE_URL = 'https://news.solarixkivon.cc.cd';
const SUB_CATEGORIES = ['animals', 'humans', 'tech', 'life'];
const OVERVIEW_PER_CAT = 5;

function escapeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function wrapCdata(html) {
  return `<![CDATA[${String(html || '').replace(/\]\]>/g, ']]]]><![CDATA[>')}]]>`;
}

function toRfc822(dateStr, fallbackEditionDate) {
  if (dateStr) {
    const d = new Date(dateStr);
    if (!Number.isNaN(d.getTime())) return d.toUTCString();
  }
  if (fallbackEditionDate && /^\d{4}-\d{2}-\d{2}$/.test(fallbackEditionDate)) {
    const d = new Date(`${fallbackEditionDate}T07:30:00+08:00`);
    if (!Number.isNaN(d.getTime())) return d.toUTCString();
  }
  return new Date().toUTCString();
}

function getItemRegion(item) {
  if (item?.region === 'domestic' || item?.region === 'international') return item.region;
  return /Google.*国际|UPI|BBC|CNN|Reuters|AP|Guardian|NYT/i.test(item?.source || '') ? 'international' : 'domestic';
}

function buildChannelXml({ filename, title, description, itemsXml }) {
  const now = new Date().toUTCString();
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    '  <channel>',
    `    <title>${escapeXml(title)}</title>`,
    `    <link>${SITE_URL}/</link>`,
    `    <description>${escapeXml(description)}</description>`,
    '    <language>zh-CN</language>',
    `    <lastBuildDate>${now}</lastBuildDate>`,
    '    <ttl>360</ttl>',
    `    <atom:link href="${SITE_URL}/${filename}" rel="self" type="application/rss+xml" />`,
    itemsXml,
    '  </channel>',
    '</rss>',
    ''
  ].join('\n');
}

function buildDigestItemsXml(archive) {
  return archive.slice(0, 7).map(ed => {
    const allItems = ed.items || [];
    const overview = [];
    SUB_CATEGORIES.forEach(catId => {
      overview.push(...allItems.filter(it => it.categoryId === catId).slice(0, OVERVIEW_PER_CAT));
    });
    const list = overview.length ? overview : allItems.slice(0, 20);
    const solar = ed.solarDisplay || ed.date;
    const lunar = ed.lunarDisplay ? ` · ${ed.lunarDisplay}` : '';
    const title = `60秒奇葩早报 · ${solar} ${ed.weekday || ''}${lunar}`.trim();

    const rowsHtml = list.map((it, idx) => {
      const regLabel = getItemRegion(it) === 'domestic' ? '国内' : '国外';
      return `<p><strong>${idx + 1}. [${escapeXml(regLabel)}·${escapeXml(it.tag)}] ${escapeXml(it.title)}</strong><br/>${escapeXml(it.summary)} <a href="${escapeXml(it.link)}">查看原文 ↗</a></p>`;
    }).join('\n');

    const quoteHtml = ed.quote
      ? `<hr/><p><strong>☀️ 今日早安寄语：</strong>${escapeXml(ed.quote)}</p>`
      : '';

    const bodyHtml = `<p>今日精选 <strong>${list.length}</strong> 条总览奇闻（完整版共 ${allItems.length} 条，可访问 <a href="${SITE_URL}/">60秒奇葩早报网页版</a> 查看）。</p>${rowsHtml}${quoteHtml}`;

    return [
      '    <item>',
      `      <title>${escapeXml(title)}</title>`,
      `      <link>${SITE_URL}/?date=${encodeURIComponent(ed.date || '')}</link>`,
      `      <guid isPermaLink="false">weird-news-digest-${escapeXml(ed.date)}</guid>`,
      `      <pubDate>${toRfc822('', ed.date)}</pubDate>`,
      '      <category>每日整期早报</category>',
      `      <description>${wrapCdata(bodyHtml)}</description>`,
      '    </item>'
    ].join('\n');
  }).join('\n');
}

function buildStreamItemsXml(archive, regionFilter = 'all', maxItems = 120) {
  const flat = [];
  for (const ed of archive.slice(0, 7)) {
    for (const it of (ed.items || [])) {
      const reg = getItemRegion(it);
      if (regionFilter !== 'all' && reg !== regionFilter) continue;
      flat.push({ ...it, _editionDate: ed.date, _region: reg });
      if (flat.length >= maxItems) break;
    }
    if (flat.length >= maxItems) break;
  }

  return flat.map(it => {
    const regLabel = it._region === 'domestic' ? '国内' : '国外';
    const title = `[${regLabel}·${it.tag}] ${it.title}`;
    const descHtml = `<p>${escapeXml(it.summary)}</p><p><small>分类：${escapeXml(it.tag)} · 地区：${regLabel} · 来源：${escapeXml(it.source || '公开新闻')} · <a href="${escapeXml(it.link)}">查看原文 ↗</a></small></p>`;
    return [
      '    <item>',
      `      <title>${escapeXml(title)}</title>`,
      `      <link>${escapeXml(it.link)}</link>`,
      `      <guid isPermaLink="false">${escapeXml(it.id || `${it._editionDate}-${it.link}`)}</guid>`,
      `      <pubDate>${toRfc822(it.pubDate, it._editionDate)}</pubDate>`,
      `      <category>${escapeXml(it.tag)}</category>`,
      `      <category>${regLabel}</category>`,
      `      <description>${wrapCdata(descHtml)}</description>`,
      '    </item>'
    ].join('\n');
  }).join('\n');
}

export function generateRssFeeds(archive, outDir) {
  const feeds = [
    {
      filename: 'rss-digest.xml',
      title: '60秒奇葩早报 · 每日整期版',
      description: '每天北京时间 07:30 推送 1 篇精选总览早报（20 条纯中文奇闻 + 每日早安寄语），不刷屏。',
      itemsXml: buildDigestItemsXml(archive)
    },
    {
      filename: 'rss.xml',
      title: '60秒奇葩早报 · 全部奇闻流',
      description: '每天 80 条纯中文搞笑与奇葩趣闻（涵盖动物成精、人类迷惑、科技整活、生活吃货四大分类）。',
      itemsXml: buildStreamItemsXml(archive, 'all', 120)
    },
    {
      filename: 'rss-domestic.xml',
      title: '60秒奇葩早报 · 国内奇闻',
      description: '每日精选国内沙雕搞笑与奇葩趣闻，纯中文早报简报。',
      itemsXml: buildStreamItemsXml(archive, 'domestic', 100)
    },
    {
      filename: 'rss-international.xml',
      title: '60秒奇葩早报 · 国外奇闻',
      description: '每日精选海外奇人奇事与搞笑趣闻，AI 全中文润色简报。',
      itemsXml: buildStreamItemsXml(archive, 'international', 100)
    }
  ];

  feeds.forEach(feed => {
    const xml = buildChannelXml(feed);
    fs.writeFileSync(path.join(outDir, feed.filename), xml, 'utf8');
  });

  console.log(`  ✓ Generated ${feeds.length} RSS 2.0 feeds: ${feeds.map(f => f.filename).join(', ')}`);
}
