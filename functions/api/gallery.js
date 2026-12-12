/**
 * 主站相册清单
 * GET /api/gallery
 *
 * D1 里维护相册顺序和图片地址；没有数据时回退到内置静态相册。
 * 照片评论仍然按「相册组 + 第几张」定位，因此新增照片只追加到末尾。
 */

const GROUP_META = [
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

const HEADERS = {
  'Content-Type': 'application/json; charset=UTF-8',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff'
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: HEADERS });
}

function imageUrl(row) {
  if (row.object_key) {
    return '/api/photo-image/' + String(row.object_key).split('/').map(encodeURIComponent).join('/');
  }
  return row.static_url || '';
}

function fallbackGroups() {
  return GROUP_META.map((group) => ({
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

export async function onRequestGet({ env }) {
  if (!env.DB) {
    return json({ groups: fallbackGroups() });
  }

  try {
    const { results = [] } = await env.DB.prepare(`
      SELECT id, group_key, slot_index, static_url, object_key, alt
      FROM gallery_photos
      ORDER BY group_key ASC, slot_index ASC
    `).all();

    if (!results.length) {
      return json({ groups: fallbackGroups() });
    }

    const byGroup = new Map();
    results.forEach((row) => {
      if (!byGroup.has(row.group_key)) byGroup.set(row.group_key, []);
      byGroup.get(row.group_key).push({
        id: row.id,
        slot: Number(row.slot_index),
        url: imageUrl(row),
        alt: row.alt || ''
      });
    });

    return json({
      groups: GROUP_META.filter((group) => byGroup.has(group.key)).map((group) => ({
        key: group.key,
        title: group.title,
        photos: byGroup.get(group.key)
      }))
    });
  } catch (error) {
    console.error('[Gallery] read failed:', error);
    return json({ groups: fallbackGroups() });
  }
}
