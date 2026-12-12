/**
 * 相册图片读取：GET /api/photo-image/gallery/<group>/<file>
 *
 * 图片存放在 Cloudflare KV（PHOTOS），只允许读取 gallery/ 前缀。
 * KV 的免费额度足够班级相册；图片由后台上传并压缩为 WebP。
 */

function getKey(params) {
  let parts = params && params.path;
  if (Array.isArray(parts)) return parts.join('/');
  return String(parts || '');
}

export async function onRequestGet({ params, env }) {
  if (!env.PHOTOS) {
    return new Response('Photo storage is not configured.', { status: 500 });
  }

  const key = getKey(params);
  if (!key || key.indexOf('gallery/') !== 0 || key.indexOf('..') !== -1 || key.length > 300) {
    return new Response('Not found.', { status: 404 });
  }

  try {
    const result = await env.PHOTOS.getWithMetadata(key, { type: 'arrayBuffer' });
    if (!result || !result.value) {
      return new Response('Not found.', { status: 404 });
    }

    const contentType = (result.metadata && result.metadata.contentType) || 'image/webp';
    return new Response(result.value, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Content-Length': String(result.value.byteLength),
        'Cache-Control': 'public, max-age=31536000, immutable',
        'X-Content-Type-Options': 'nosniff'
      }
    });
  } catch (error) {
    console.error('[Photo] read failed:', error);
    return new Response('Photo temporarily unavailable.', { status: 500 });
  }
}
