/**
 * 公开访问统计上报接口
 *
 * POST /api/visit
 *   Body: {"site":"main|print|claw|camera|skyfocus","path":"/","referrer":""}
 *
 * 由 5 个站点上的 track.js 用 sendBeacon / fetch(text/plain) 上报。
 * 数据写入主站与后台共用的 D1 表 site_visits；后台 /api/visits 只对管理员开放。
 * 同时记录 Cloudflare 提供的城市级经纬度、ASN 与运营商，供后台「访客画像」地图使用。
 */

const SITE_ORIGINS = {
  main: 'https://zhenhui.pages.dev',
  print: 'https://zhenhui-to-print-spring.pages.dev',
  claw: 'https://zhenhui-zhuawawa.pages.dev',
  camera: 'https://zhenhui-to-take-photos.pages.dev',
  skyfocus: 'https://zhenhui-new-page.pages.dev'
};

const ALLOWED_ORIGINS = new Set(Object.values(SITE_ORIGINS));
const MAX_BODY_BYTES = 8 * 1024;
const MAX_PATH = 512;
const MAX_REFERRER = 1024;

function clean(value, max) {
  return Array.from(String(value == null ? '' : value).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim())
    .slice(0, max)
    .join('');
}

function coordinate(value, min, max) {
  const number = Number(value);
  return Number.isFinite(number) && number >= min && number <= max ? number : null;
}

function corsHeaders(origin) {
  if (!ALLOWED_ORIGINS.has(origin)) return {};
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin'
  };
}

function json(data, status, origin) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=UTF-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...corsHeaders(origin)
    }
  });
}

function originOf(request) {
  const direct = request.headers.get('Origin') || '';
  if (direct) return direct;
  const referrer = request.headers.get('Referer') || '';
  if (!referrer) return '';
  try {
    return new URL(referrer).origin;
  } catch (error) {
    return '';
  }
}

function userAgentInfo(value) {
  const ua = String(value || '');
  const bot = /bot|crawler|spider|slurp|bingpreview|facebookexternalhit|headlesschrome|curl|python|wget/i.test(ua);
  const tablet = /ipad|tablet|playbook|silk/i.test(ua);
  const mobile = /mobi|android|iphone|ipod|windows phone/i.test(ua);

  let device = 'desktop';
  if (bot) device = 'bot';
  else if (tablet) device = 'tablet';
  else if (mobile) device = 'mobile';

  let browser = '其他';
  if (/edg\//i.test(ua)) browser = 'Edge';
  else if (/opr\//i.test(ua)) browser = 'Opera';
  else if (/chrome\/|crios\//i.test(ua)) browser = 'Chrome';
  else if (/firefox\/|fxios\//i.test(ua)) browser = 'Firefox';
  else if (/safari\//i.test(ua)) browser = 'Safari';
  else if (/msie|trident/i.test(ua)) browser = 'IE';
  else if (bot) browser = 'Bot';

  let os = '其他';
  if (/windows nt/i.test(ua)) os = 'Windows';
  else if (/android/i.test(ua)) os = 'Android';
  else if (/iphone|ipad|ipod/i.test(ua)) os = 'iOS';
  else if (/mac os x|macintosh/i.test(ua)) os = 'macOS';
  else if (/cros/i.test(ua)) os = 'ChromeOS';
  else if (/linux/i.test(ua)) os = 'Linux';

  return { device, browser, os };
}

export async function onRequestOptions({ request }) {
  const origin = request.headers.get('Origin') || '';
  if (!ALLOWED_ORIGINS.has(origin)) return new Response(null, { status: 403 });
  return new Response(null, { status: 204, headers: corsHeaders(origin) });
}

export async function onRequestGet({ request }) {
  return json({ error: 'Method not allowed' }, 405, request.headers.get('Origin') || '');
}

export async function onRequestPost({ request, env }) {
  const origin = originOf(request);
  if (!ALLOWED_ORIGINS.has(origin)) {
    return json({ error: '来源站点不在允许列表内' }, 403, origin);
  }
  if (!env.DB) {
    return json({ error: '数据库未绑定' }, 500, origin);
  }

  let raw;
  try {
    raw = await request.text();
  } catch (error) {
    return json({ error: '读取请求失败' }, 400, origin);
  }
  if (!raw || raw.length > MAX_BODY_BYTES) {
    return json({ error: '请求内容无效' }, 400, origin);
  }

  let payload;
  try {
    payload = JSON.parse(raw);
  } catch (error) {
    return json({ error: '请求格式无效' }, 400, origin);
  }

  const site = clean(payload && payload.site, 32);
  if (!SITE_ORIGINS[site]) {
    return json({ error: '站点标识无效' }, 400, origin);
  }
  if (SITE_ORIGINS[site] !== origin) {
    return json({ error: '来源站点与站点标识不一致' }, 403, origin);
  }

  let path = clean(payload && payload.path, MAX_PATH);
  if (!path || path.charAt(0) !== '/') path = '/';
  const referrer = clean(payload && payload.referrer, MAX_REFERRER);

  const headers = request.headers;
  const cf = request.cf || {};
  const ip = clean(headers.get('CF-Connecting-IP') || headers.get('X-Forwarded-For')?.split(',')[0] || '', 64);
  const country = clean(cf.country || headers.get('CF-IPCountry') || '', 8);
  const city = clean(cf.city || '', 80);
  const region = clean(cf.region || '', 80);
  const latitude = coordinate(cf.latitude, -90, 90);
  const longitude = coordinate(cf.longitude, -180, 180);
  const asn = clean(cf.asn == null ? '' : String(cf.asn), 32);
  const asOrganization = clean(cf.asOrganization || '', 120);
  const userAgent = clean(headers.get('User-Agent') || '', 512);
  const { device, browser, os } = userAgentInfo(userAgent);
  const createdAt = new Date().toISOString();

  try {
    await env.DB.prepare(`
      INSERT INTO site_visits
        (site, path, ip, country, city, region, latitude, longitude, asn, as_organization,
         referrer, user_agent, device, browser, os, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(site, path, ip, country, city, region, latitude, longitude, asn, asOrganization,
      referrer, userAgent, device, browser, os, createdAt).run();
    return json({ ok: true }, 202, origin);
  } catch (error) {
    console.error('[Visit] insert failed:', error);
    return json({ error: '访问记录保存失败' }, 500, origin);
  }
}
