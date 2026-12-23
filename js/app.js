// 视图渲染与交互控制器：纯文本零裂图卡片、DocumentFragment 流畅渲染、单条/整期复制、防抖搜索
(function () {
  const CATEGORY_ORDER = [
    { id: 'overview', name: '总览', emoji: '🔥' },
    { id: 'animals', name: '动物成精', emoji: '🐾' },
    { id: 'humans', name: '人类迷惑', emoji: '🤯' },
    { id: 'tech', name: '科技整活', emoji: '🤖' },
    { id: 'life', name: '生活吃货', emoji: '🍔' }
  ];
  const SUB_CATEGORIES = CATEGORY_ORDER.filter(c => c.id !== 'overview');
  const OVERVIEW_PER_CAT = 5;

  let archive = [];
  let currentEdition = null;
  let activeCat = 'overview';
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

  async function copyToClipboard(text, successMsg) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(successMsg);
    } catch (_) {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      showToast(successMsg);
    }
  }

  function getOverviewItems(allItems) {
    const result = [];
    SUB_CATEGORIES.forEach(cat => {
      const picked = allItems
        .filter(it => it.categoryId === cat.id || it.tag === cat.name)
        .slice(0, OVERVIEW_PER_CAT);
      result.push(...picked);
    });
    return result;
  }

  function getFilteredItems() {
    if (!currentEdition || !Array.isArray(currentEdition.items)) return [];
    let items = activeCat === 'overview'
      ? getOverviewItems(currentEdition.items)
      : currentEdition.items.filter(it => {
          const catName = CATEGORY_ORDER.find(c => c.id === activeCat)?.name;
          return it.categoryId === activeCat || it.tag === catName;
        });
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
    const frag = document.createDocumentFragment();

    CATEGORY_ORDER.forEach(cat => {
      const count = cat.id === 'overview'
        ? getOverviewItems(items).length
        : items.filter(it => it.categoryId === cat.id || it.tag === cat.name).length;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.cat = cat.id;
      btn.className = 'chip' + (cat.id === activeCat ? ' active' : '');
      btn.innerHTML = `<span>${cat.emoji} ${cat.name}</span><span class="chip-count">${count}</span>`;
      frag.appendChild(btn);
    });

    box.innerHTML = '';
    box.appendChild(frag);
  }

  function renderCards() {
    const list = document.getElementById('newsList');
    const filtered = getFilteredItems();

    if (!filtered.length) {
      list.innerHTML = '<div class="empty">没有找到匹配的奇闻，换个分类或清空搜索词看看吧！</div>';
      return;
    }

    const frag = document.createDocumentFragment();
    filtered.forEach((item, idx) => {
      const num = String(idx + 1).padStart(2, '0');
      const catInfo = CATEGORY_ORDER.find(c => c.id === item.categoryId || c.name === item.tag);
      const emoji = item.emoji || catInfo?.emoji || '✨';

      const card = document.createElement('article');
      card.className = 'news-card';
      card.innerHTML = `
        <div class="card-meta">
          <div class="meta-left">
            <span class="num-badge">NO.${num}</span>
            <span class="tag-pill">${emoji} ${escapeHtml(item.tag || '奇闻')}</span>
          </div>
          <span class="source-label">${escapeHtml(item.source || '公开新闻')}</span>
        </div>
        <h2 class="card-title">
          <a href="${escapeHtml(item.link)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.title)}</a>
        </h2>
        <p class="card-summary">${escapeHtml(item.summary)}</p>
        <div class="card-footer">
          <button type="button" class="card-copy-btn" data-idx="${idx}">📋 复制这条</button>
          <a class="read-link" href="${escapeHtml(item.link)}" target="_blank" rel="noopener noreferrer">🔗 查看原文 ↗</a>
        </div>
      `;
      frag.appendChild(card);
    });

    list.innerHTML = '';
    list.appendChild(frag);
  }

  function renderEdition(ed) {
    currentEdition = ed;
    const todayFallback = window.LunarClock.getTodayDisplay();
    const solar = ed.solarDisplay || ed.date || todayFallback.solar;
    const weekday = ed.weekday || todayFallback.weekday;
    const lunar = ed.lunarDisplay || todayFallback.lunar;

    document.getElementById('solarDatePill').textContent = `📅 ${solar} ${weekday}`;
    document.getElementById('lunarDatePill').textContent = lunar ? `🌙 ${lunar}` : '🌙 农历';
    document.getElementById('editionMeta').textContent = `共 ${ed.items?.length || 0} 条 · ${ed.updatedAt ? `更新于 ${ed.updatedAt}` : '每日自动更新'}`;
    document.getElementById('dailyQuote').textContent = ed.quote || '愿你今天步履从容，眼里有光，心中有暖。早安！';

    renderTabs();
    renderCards();
  }

  function renderArchiveSelect() {
    const sel = document.getElementById('archiveSelect');
    const frag = document.createDocumentFragment();
    archive.forEach((ed, idx) => {
      const opt = document.createElement('option');
      opt.value = idx;
      opt.textContent = idx === 0 ? `今日早报 (${ed.date})` : `往期 (${ed.date})`;
      frag.appendChild(opt);
    });
    sel.innerHTML = '';
    sel.appendChild(frag);
    sel.classList.toggle('hidden', archive.length <= 1);
  }

  function buildPlainBrief() {
    if (!currentEdition) return '';
    const catInfo = CATEGORY_ORDER.find(c => c.id === activeCat);
    const items = getFilteredItems();
    const solar = currentEdition.solarDisplay || currentEdition.date;
    const lunar = currentEdition.lunarDisplay ? ` · ${currentEdition.lunarDisplay}` : '';
    const lines = [
      `📰【60秒奇葩早报 · ${catInfo?.name || '总览'}】`,
      `📅 ${solar} ${currentEdition.weekday || ''}${lunar}`,
      '————————————'
    ];
    items.forEach((it, i) => {
      lines.push(`${i + 1}. [${it.tag}] ${it.title}`);
      if (it.summary && it.summary !== it.title) lines.push(`   ${it.summary}`);
    });
    lines.push('————————————');
    lines.push(`☀️ 今日早安寄语：${currentEdition.quote || ''}`);
    return lines.join('\n');
  }

  // Theme setup (Day / Night)
  window.NewsStore.initTheme();
  function syncThemeSwitch() {
    const mode = window.NewsStore.isDarkTheme() ? 'dark' : 'light';
    document.querySelectorAll('#themeSwitch .theme-opt').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.theme === mode);
    });
  }
  syncThemeSwitch();
  document.getElementById('themeSwitch').addEventListener('click', e => {
    const btn = e.target.closest('button[data-theme]');
    if (!btn) return;
    window.NewsStore.setTheme(btn.dataset.theme);
    syncThemeSwitch();
    showToast(btn.dataset.theme === 'dark' ? '🌙 已切换至夜间护眼版' : '☀️ 已切换至日间蓝白版');
  });

  // Event delegation for category tabs
  document.getElementById('tagChips').addEventListener('click', e => {
    const btn = e.target.closest('button[data-cat]');
    if (!btn) return;
    activeCat = btn.dataset.cat;
    renderTabs();
    renderCards();
  });

  // Event delegation for single-item copy (pure text, no URLs)
  document.getElementById('newsList').addEventListener('click', e => {
    const btn = e.target.closest('button.card-copy-btn');
    if (!btn) return;
    const item = getFilteredItems()[Number(btn.dataset.idx)];
    if (!item) return;
    const text = item.summary && item.summary !== item.title
      ? `【${item.tag}】${item.title}\n${item.summary}`
      : `【${item.tag}】${item.title}`;
    copyToClipboard(text, '📋 已复制这条奇闻文案');
  });

  // Debounced search
  let searchTimer;
  document.getElementById('searchInput').addEventListener('input', e => {
    clearTimeout(searchTimer);
    const val = e.target.value;
    searchTimer = setTimeout(() => {
      searchQuery = val;
      renderCards();
    }, 120);
  });

  document.getElementById('archiveSelect').addEventListener('change', e => {
    const ed = archive[Number(e.target.value)];
    if (ed) renderEdition(ed);
  });

  document.getElementById('copyBriefBtn').addEventListener('click', () => {
    const text = buildPlainBrief();
    if (!text) return;
    const catName = CATEGORY_ORDER.find(c => c.id === activeCat)?.name || '今日';
    copyToClipboard(text, `📋 已复制「${catName}」早报，可直接发微信群！`);
  });

  // Back to top button
  const backTopBtn = document.getElementById('backTopBtn');
  window.addEventListener('scroll', () => {
    backTopBtn.classList.toggle('visible', window.scrollY > 360);
  }, { passive: true });
  backTopBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  async function init() {
    const today = window.LunarClock.getTodayDisplay();
    document.getElementById('solarDatePill').textContent = `📅 ${today.solar} ${today.weekday}`;
    document.getElementById('lunarDatePill').textContent = `🌙 ${today.lunar}`;

    // 1. Instant render from local cache if available
    const cached = window.NewsStore.loadCachedArchive();
    if (cached.length) {
      archive = cached;
      renderArchiveSelect();
      renderEdition(archive[0]);
    }

    // 2. Fetch fresh data in background and update smoothly
    try {
      const fresh = await window.NewsStore.fetchFreshArchive();
      if (fresh.length) {
        archive = fresh;
        renderArchiveSelect();
        renderEdition(archive[0]);
      }
    } catch (err) {
      if (!cached.length) {
        document.getElementById('newsList').innerHTML = `<div class="empty">${escapeHtml(err.message)}</div>`;
      }
    }
  }

  init();
})();
