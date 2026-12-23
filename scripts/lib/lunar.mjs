// 精准公历 + 农历日期格式化工具（使用标准 Intl zh-CN-u-ca-chinese，零第三方依赖）
const CN_MONTHS = ['', '正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '冬月', '腊月'];
const CN_DAYS = [
  '', '初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
  '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
  '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十'
];
const WEEKDAYS = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];

export function getBeijingDateInfo(baseDate = new Date()) {
  const bj = new Date(baseDate.getTime() + 8 * 3600 * 1000);
  const year = bj.getUTCFullYear();
  const month = bj.getUTCMonth() + 1;
  const day = bj.getUTCDate();
  const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  const solarDisplay = `${year}年${month}月${day}日`;
  const weekday = WEEKDAYS[bj.getUTCDay()];
  const updatedAt = `${dateStr} ${String(bj.getUTCHours()).padStart(2, '0')}:${String(bj.getUTCMinutes()).padStart(2, '0')} (北京时间)`;

  // Format Chinese lunar date in Asia/Shanghai timezone
  let lunarDisplay = '';
  try {
    const parts = new Intl.DateTimeFormat('zh-CN-u-ca-chinese', {
      timeZone: 'Asia/Shanghai',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric'
    }).formatToParts(baseDate);

    const yearName = parts.find(p => p.type === 'yearName')?.value || '';
    const monthRaw = parts.find(p => p.type === 'month')?.value || '';
    const dayNum = Number(parts.find(p => p.type === 'day')?.value || 0);

    let monthLabel = monthRaw;
    const isLeap = /闰/.test(monthRaw);
    const monthNumMatch = monthRaw.match(/\d+/);
    if (monthNumMatch) {
      const mNum = Number(monthNumMatch[0]);
      monthLabel = (isLeap ? '闰' : '') + (CN_MONTHS[mNum] || `${mNum}月`);
    }
    const dayLabel = CN_DAYS[dayNum] || `${dayNum}日`;
    lunarDisplay = `农历${yearName ? yearName + '年' : ''}${monthLabel}${dayLabel}`;
  } catch (_) {
    lunarDisplay = '';
  }

  return { dateStr, solarDisplay, weekday, lunarDisplay, updatedAt };
}
