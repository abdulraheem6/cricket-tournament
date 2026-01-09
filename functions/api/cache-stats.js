import { CONFIG } from '../config.js';

export async function onRequest(context) {
  const { env } = context;
  
  // Get cache stats
  const kvUsage = await getKVUsage(env);
  const cacheStats = CONFIG.MONITORING.stats;
  const popularityStats = Array.from(CONFIG.CACHE.popularity.entries())
    .map(([matchId, stats]) => ({
      matchId,
      viewers: Math.round(stats.viewers),
      requests: stats.requests,
      lastUpdated: new Date(stats.lastUpdated).toISOString()
    }))
    .sort((a, b) => b.viewers - a.viewers)
    .slice(0, 10); // Top 10 popular matches
  
  const stats = {
    timestamp: new Date().toISOString(),
    requests: {
      total: cacheStats.totalRequests,
      rateLimited: cacheStats.rateLimited,
      rateLimitedPercentage: cacheStats.totalRequests > 0 
        ? ((cacheStats.rateLimited / cacheStats.totalRequests) * 100).toFixed(1) + '%'
        : '0%'
    },
    cache: {
      memoryHits: cacheStats.cacheHits.memory,
      kvHits: cacheStats.cacheHits.kv,
      misses: cacheStats.cacheMisses,
      hitRate: (cacheStats.cacheHits.memory + cacheStats.cacheHits.kv) > 0
        ? (((cacheStats.cacheHits.memory + cacheStats.cacheHits.kv) / 
            (cacheStats.cacheHits.memory + cacheStats.cacheHits.kv + cacheStats.cacheMisses)) * 100).toFixed(1) + '%'
        : '0%'
    },
    kvUsage,
    popularMatches: popularityStats,
    config: {
      memoryTTL: CONFIG.CACHE.MEMORY_TTL,
      kvTTL: CONFIG.CACHE.KV_TTL,
      popularThreshold: CONFIG.CACHE.POPULAR_THRESHOLD,
      rateLimitWindow: CONFIG.RATE_LIMIT.WINDOW,
      rateLimitMax: CONFIG.RATE_LIMIT.MAX_REQUESTS
    }
  };
  
  return new Response(JSON.stringify(stats, null, 2), {
    headers: { 
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store'
    }
  });
}

async function getKVUsage(env) {
  try {
    // Note: Cloudflare doesn't provide KV usage via API
    // You'd need to track it manually in your code
    return {
      note: 'KV usage tracking requires manual implementation',
      estimatedOps: 'Tracked in cache.js stats'
    };
  } catch (error) {
    return { error: error.message };
  }
}