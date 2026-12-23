(function () {
  const CATEGORY_ORDER = [
    { id: 'all', name: '全部', emoji: '🔥' },
    { id: 'animals', name: '动物成精', emoji: '🐾' },
    { id: 'humans', name: '人类迷惑', emoji: '🤯' },
    { id: 'tech', name: '科技整活', emoji: '🤖' },
    { id: 'life', name: '生活吃货', emoji: '🍔' }
  ];

  let archive = [];
  let currentEdition = null;
  let activeCat = 'animals';
  let searchQuery = '';

  function escapeHtml(s) {
    return String(s || '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  }

  let toastTimer;
  function showToast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2000);
  }

  function getFilteredItems() {
    if (!currentEdition || !Array.isArray(currentEdition.items)) return [];
    let items = currentEdition.items;
    if (activeCat !== 'all') {
      items = items.filter(it => it.categoryId === activeCat || it.tag === CATEGORY_ORDER.find(c => c.id === activeCat)?.name);
    }
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      items = items.filter(it =>
        `${it.title} ${it.summary} ${it.source} ${it.tag}`.toLowerCase().includes(q)
      );
    }
    return items;
  }

  function renderTabs() {
    if (!currentEdition) return;
    const items = currentEdition.items || [];
    const box = document.getElementById('tagChips');
    box.innerHTML = '';

    CATEGORY_ORDER.forEach(cat => {
      const count = cat.id === 'all'
        ? items.length
        : items.filter(it => it.categoryId === cat.id || it.tag === cat.name).length;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chip' + (cat.id === activeCat ? ' active' : '');
      btn.innerHTML = `<span>${cat.emoji} ${cat.name}</span><span class="chip-count">${count}</span>`;
      btn.addEventListener('click', () => {
        activeCat = cat.id;
        renderTabs();
        renderCards();
      });
      box.appendChild(btn);
    });
  }

  function renderCards() {
    const list = document.getElementById('newsList');
    const filtered = getFilteredItems();

    if (!filtered.length) {
      list.innerHTML = '<div class="empty">没有找到匹配的奇闻，换个分类或清空搜索词看看吧！</div>';
      return;
    }

    list.innerHTML = '';
    filtered.forEach((item, idx) => {
      const num = String(idx + 1).padStart(2, '0');
      const card = document.createElement('article');
      const hasImg = Boolean(item.image);
      card.className = 'news-card' + (hasImg ? ' has-img' : '');

      const mediaHtml = hasImg
        ? `<div class="card-media"><img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}" loading="lazy" referrerpolicy="no-referrer" /></div>`
        : '';

      const catInfo = CATEGORY_ORDER.find(c => c.id === item.categoryId || c.name === item.tag);
      const emoji = item.emoji || catInfo?.emoji || '✨';

      card.innerHTML = `
        ${mediaHtml}
        <div class="card-body">
          <div style="display:flex; flex-direction:column; gap:8px;">
            <div class="card-meta">
              <span class="num-badge">NO.${num}</span>
              <span class="tag-pill">${emoji} ${escapeHtml(item.tag || '奇闻')}</span>
            </div>
            <h2 class="card-title">
              <a href="${escapeHtml(item.link)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.title)}</a>
            </h2>
            <p class="card-summary">${escapeHtml(item.summary)}</p>
          </div>
          <div class="card-footer">
            <span>来源：${escapeHtml(item.source || '公开新闻')}</span>
            <a class="read-link" href="${escapeHtml(item.link)}" target="_blank" rel="noopener noreferrer">🔗 查看原文 ↗</a>
          </div>
        </div>
      `;

      const imgEl = card.querySelector('.card-media img');
      if (imgEl) {
        imgEl.addEventListener('error', () => {
          card.classList.remove('has-img');
          imgEl.closest('.card-media')?.remove();
        });
      }
      list.appendChild(card);
    });
  }

  function renderEdition(ed) {
    currentEdition = ed;
    const todayFallback = window.LunarClock.getTodayDisplay();
    const solar = ed.solarDisplay || ed.date || todayFallback.solar;
    const weekday = ed.weekday || todayFallback.weekday;
    const lunar = ed.lunarDisplay || todayFallback.lunar;

    document.getElementById('solarDatePill').textContent = `📅 ${solar} ${weekday}`;
    document.getElementById('lunarDatePill').textContent = lunar ? `🌙 ${lunar}` : '🌙 农历';
    document.getElementById('editionMeta').textContent = `共 ${ed.items?.length || 0} 条 · ${ed.updatedAt ? `更新于 ${ed.updatedAt}` : '每日自动抓取'}`;
    document.getElementById('dailyQuote').textContent = ed.quote || '今天也要开心！';

    renderTabs();
    renderCards();
  }

  function renderArchiveSelect() {
    const sel = document.getElementById('archiveSelect');
    sel.innerHTML = '';
    archive.forEach((ed, idx) => {
      const opt = document.createElement('option');
      opt.value = idx;
      opt.textContent = idx === 0 ? `今日早报 (${ed.date})` : `往期 (${ed.date})`;
      sel.appendChild(opt);
    });
    sel.classList.toggle('hidden', archive.length <= 1);
  }

  function buildPlainBrief() {
    if (!currentEdition) return '';
    const catInfo = CATEGORY_ORDER.find(c => c.id === activeCat);
    const items = getFilteredItems();
    const solar = currentEdition.solarDisplay || currentEdition.date;
    const lunar = currentEdition.lunarDisplay ? ` · ${currentEdition.lunarDisplay}` : '';
    const lines = [
      `📰【60秒奇葩早报 · ${catInfo?.name || '全部'}】`,
      `📅 ${solar} ${currentEdition.weekday || ''}${lunar}`,
      '————————————'
    ];
    items.forEach((it, i) => {
      lines.push(`${i + 1}. [${it.tag}] ${it.title}`);
      if (it.summary && it.summary !== it.title) {
        lines.push(`   ${it.summary}`);
      }
      lines.push(`   原文：${it.link}`);
    });
    lines.push('————————————');
    lines.push(`☀️ 今日微语：${currentEdition.quote || ''}`);
    return lines.join('\n');
  }

  // Theme
  function syncTheme() {
    const dark = document.documentElement.classList.contains('dark');
    document.getElementById('themeBtn').textContent = dark ? '☀️ 浅色' : '🌙 深色';
  }
  try {
    const saved = localStorage.getItem('weird_news_theme');
    if (saved === 'dark' || (!saved && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      document.documentElement.classList.add('dark');
    }
  } catch (_) {}
  syncTheme();
  document.getElementById('themeBtn').addEventListener('click', () => {
    document.documentElement.classList.toggle('dark');
    try { localStorage.setItem('weird_news_theme', document.documentElement.classList.contains('dark') ? 'dark' : 'light'); } catch (_) {}
    syncTheme();
  });

  document.getElementById('archiveSelect').addEventListener('change', e => {
    const ed = archive[Number(e.target.value)];
    if (ed) renderEdition(ed);
  });

  document.getElementById('searchInput').addEventListener('input', e => {
    searchQuery = e.target.value;
    renderCards();
  });

  document.getElementById('copyBriefBtn').addEventListener('click', async () => {
    const text = buildPlainBrief();
    if (!text) return;
    const catName = CATEGORY_ORDER.find(c => c.id === activeCat)?.name || '今日';
    try {
      await navigator.clipboard.writeText(text);
      showToast(`📋 已复制「${catName}」早报，可直接发微信群！`);
    } catch (_) {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      showToast(`📋 已复制「${catName}」早报！`);
    }
  });

  async function init() {
    // Immediately paint today's solar + lunar date before fetch finishes
    const today = window.LunarClock.getTodayDisplay();
    document.getElementById('solarDatePill').textContent = `📅 ${today.solar} ${today.weekday}`;
    document.getElementById('lunarDatePill').textContent = `🌙 ${today.lunar}`;

    try {
      const [archResp, latestResp] = await Promise.all([
        fetch(`./data/archive.json?t=${Date.now()}`, { cache: 'no-cache' }),
        fetch(`./data/latest.json?t=${Date.now()}`, { cache: 'no-cache' })
      ]);
      if (archResp.ok) {
        const data = await archResp.json();
        if (Array.isArray(data) && data.length) archive = data;
      }
      if (!archive.length && latestResp.ok) {
        const latest = await latestResp.json();
        archive = [latest];
      }
      if (archive.length) {
        renderArchiveSelect();
        renderEdition(archive[0]);
      } else {
        document.getElementById('newsList').innerHTML = '<div class="empty">暂无早报数据。</div>';
      }
    } catch (err) {
      document.getElementById('newsList').innerHTML = `<div class="empty">加载早报失败：${escapeHtml(err.message)}</div>`;
    }
  }

  init();
})();
