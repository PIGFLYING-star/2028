/**
 * 主站黄氏语录
 * GET /api/quotes
 */

const FALLBACK_QUOTES = [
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

const HEADERS = {
  'Content-Type': 'application/json; charset=UTF-8',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff'
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: HEADERS });
}

function fallback() {
  return FALLBACK_QUOTES.map((content, index) => ({
    id: `fallback-${index}`,
    content
  }));
}

export async function onRequestGet({ env }) {
  if (!env.DB) {
    return json({ quotes: fallback() });
  }

  try {
    const { results = [] } = await env.DB.prepare(`
      SELECT id, content, sort_order
      FROM huang_quotes
      ORDER BY sort_order ASC, created_at ASC
    `).all();

    return json({
      quotes: results.map((row) => ({
        id: row.id,
        content: row.content
      }))
    });
  } catch (error) {
    console.error('[Quotes] read failed:', error);
    return json({ quotes: fallback() });
  }
}
