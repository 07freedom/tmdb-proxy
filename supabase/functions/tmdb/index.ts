const corsHeaders: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, HEAD, POST, OPTIONS',
  'Access-Control-Allow-Headers': '*',
};

const cache = new Map<string, { data: unknown; expiry: number }>();
const CACHE_DURATION = 10 * 60 * 1000;
const MAX_CACHE_SIZE = 1000;

function cleanExpiredCache() {
  const now = Date.now();
  for (const [key, value] of cache.entries()) {
    if (now > value.expiry) cache.delete(key);
  }
}

function checkCacheSize() {
  if (cache.size > MAX_CACHE_SIZE) {
    const entries = Array.from(cache.entries());
    entries.sort((a, b) => a[1].expiry - b[1].expiry);
    const deleteCount = cache.size - MAX_CACHE_SIZE;
    entries.slice(0, deleteCount).forEach(([key]) => cache.delete(key));
  }
}

function jsonResponse(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);

    // 提取 API 路径：去掉前缀
    // Supabase 可能传入 /functions/v1/tmdb/... 或仅 /tmdb/...
    let apiPath = url.pathname;
    const prefixMatch = apiPath.match(/^(?:\/functions\/v1)?\/tmdb(\/.*)?$/);
    if (prefixMatch) {
      apiPath = prefixMatch[1] || '/';
    }

    // 图片代理
    if (apiPath.startsWith('/image/')) {
      const imagePath = apiPath.replace('/image', '');
      const imageResp = await fetch(`https://image.tmdb.org${imagePath}`);
      if (!imageResp.ok) {
        return jsonResponse({ error: 'Image not found' }, imageResp.status);
      }
      const body = await imageResp.arrayBuffer();
      return new Response(body, {
        status: imageResp.status,
        headers: {
          'Content-Type': imageResp.headers.get('content-type') || 'image/jpeg',
          'Cache-Control': 'public, max-age=86400',
          ...corsHeaders,
        },
      });
    }

    // API 代理：优先使用请求中的 api_key，否则回退到环境变量
    const apiKey = url.searchParams.get('api_key') || Deno.env.get('TMDB_API_KEY');
    if (!apiKey) {
      return jsonResponse({ error: 'TMDB API key required: pass api_key parameter or configure TMDB_API_KEY secret' }, 400);
    }

    const searchParams = new URLSearchParams(url.searchParams);
    searchParams.delete('debug');
    searchParams.set('api_key', apiKey);

    const tmdbUrl = `https://api.themoviedb.org/3${apiPath}?${searchParams}`;
    console.log('Fetching:', tmdbUrl.replace(/api_key=[^&]+/, 'api_key=***'));

    // debug=1 时直接返回将要请求的 URL（方便排查路径问题）
    if (url.searchParams.get('debug') === '1') {
      return jsonResponse({ debug_tmdb_url: tmdbUrl.replace(/api_key=[^&]+/, 'api_key=***'), api_path: apiPath });
    }

    const cacheKey = `${apiPath}?${url.searchParams}`;

    // 检查缓存
    if (cache.has(cacheKey)) {
      const cached = cache.get(cacheKey)!;
      if (Date.now() < cached.expiry) {
        console.log('Cache hit:', cacheKey);
        return jsonResponse(cached.data);
      }
      cache.delete(cacheKey);
    }

    const response = await fetch(tmdbUrl, {
      method: req.method,
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
    });

    const text = await response.text();
    let data: unknown;
    try {
      data = JSON.parse(text);
    } catch {
      console.error('Non-JSON from TMDB:', response.status, text.slice(0, 300));
      return jsonResponse(
        { error: 'TMDB returned non-JSON', status: response.status, body: text.slice(0, 500) },
        502,
      );
    }

    if (response.status === 200) {
      cleanExpiredCache();
      checkCacheSize();
      cache.set(cacheKey, { data, expiry: Date.now() + CACHE_DURATION });
      console.log('Cached:', cacheKey);
    }

    return jsonResponse(data, response.status);
  } catch (error) {
    console.error('Proxy error:', error);
    return jsonResponse({ error: (error as Error).message }, 500);
  }
});
