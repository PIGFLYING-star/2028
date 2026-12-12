/**
 * 主站静态内容引导脚本
 * GET /api/site-content.js
 *
 * 在页面 <head> 里同步加载，把相册和语录直接注入 window.__ZH_SITE_CONTENT，
 * 避免移动端浏览器对页面尾部脚本/异步 fetch 的兼容问题。
 */

const GROUPS = [
  { key: 'class-photo', title: '班级合影' },
  { key: 'classroom', title: '课堂学习' },
  { key: 'campus', title: '校园活动' },
  { key: 'training', title: '操场训练' },
  { key: 'group-activity', title: '集体活动' }
];

const STATIC_GROUPS = {
  'class-photo': ['class01.webp', 'class01-2.webp', 'class01-3.webp'],
  'classroom': ['class02.webp', 'class02-2.webp', 'class02-3.webp', 'class02-4.webp', 'class02-5.webp'],
  'campus': ['class03.webp', 'class03-2.webp', 'class03-3.webp', 'class03-4.webp', 'class03-5.webp', 'class03-6.webp'],
  'training': ['class04.webp', 'class04-2.webp', 'class04-3.webp', 'class04-4.webp'],
  'group-activity': ['class05.webp', 'class05-2.webp', 'class05-3.webp', 'class05-4.webp', 'class05-5.webp']
};

const STATIC_QUOTES = [
  '要动要扣要摸打报告！',
  '综合优秀，全班辉煌。',
  '人无我有，人有我优，人优我特。',
  '在高考前不要怕错，怕的是你不出错。',
  '哦吼吼，还是你们更厉害哟，嘎。',
  '我还能说什么呢，我已经无话可说。',
  '上课听了不等于听懂了；听懂了不等于学会了；学会了不等于能运用了。',
  '同学们，有些错是可以弥补的，但是有些错是弥补不了的。',
  '不要脱口而出，不要脱手而作。',
  '大胆质疑，小心求证。'
];

function fallbackGallery() {
  return GROUPS.map((group) => ({
    key: group.key,
    title: group.title,
    photos: STATIC_GROUPS[group.key].map((file, index) => ({
      id: `static-${group.key}-${index}`,
      slot: index,
      url: `/assets/img/${file}`,
      alt: `${group.title} · 第 ${index + 1} 张`
    }))
  }));
}

function photoUrl(row) {
  if (row.object_key) {
    return '/api/photo-image/' + String(row.object_key).split('/').map(encodeURIComponent).join('/');
  }
  return row.static_url || '';
}

async function readContent(env) {
  if (!env.DB) {
    return { gallery: fallbackGallery(), quotes: STATIC_QUOTES.map((content, index) => ({ id: `fallback-${index}`, content })) };
  }

  const [galleryResult, quotesResult] = await Promise.all([
    env.DB.prepare(`
      SELECT id, group_key, slot_index, static_url, object_key, alt
      FROM gallery_photos
      ORDER BY group_key ASC, slot_index ASC
    `).all(),
    env.DB.prepare(`
      SELECT id, content, sort_order
      FROM huang_quotes
      ORDER BY sort_order ASC, created_at ASC
    `).all()
  ]);

  const byGroup = new Map();
  (galleryResult.results || []).forEach((row) => {
    if (!byGroup.has(row.group_key)) byGroup.set(row.group_key, []);
    byGroup.get(row.group_key).push({
      id: row.id,
      slot: Number(row.slot_index),
      url: photoUrl(row),
      alt: row.alt || ''
    });
  });

  return {
    gallery: (galleryResult.results || []).length
      ? GROUPS.filter((group) => byGroup.has(group.key)).map((group) => ({
        key: group.key,
        title: group.title,
        photos: byGroup.get(group.key)
      }))
      : fallbackGallery(),
    quotes: (quotesResult.results || []).map((row) => ({
      id: row.id,
      content: row.content
    }))
  };
}

export async function onRequestGet({ env }) {
  let data;
  try {
    data = await readContent(env);
  } catch (error) {
    console.error('[SiteContent] read failed:', error);
    data = {
      gallery: fallbackGallery(),
      quotes: STATIC_QUOTES.map((content, index) => ({ id: `fallback-${index}`, content }))
    };
  }

  const safe = JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');

  return new Response(`window.__ZH_SITE_CONTENT = ${safe};`, {
    status: 200,
    headers: {
      'Content-Type': 'application/javascript; charset=UTF-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff'
    }
  });
}
