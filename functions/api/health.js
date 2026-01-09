import { CONFIG } from '../config.js';

export async function onRequest(context) {
  const { env } = context;
  
  // Check database connectivity
  let dbStatus = 'unknown';
  try {
    const result = await env.DB.prepare('SELECT 1 as test').first();
    dbStatus = result?.test === 1 ? 'healthy' : 'unhealthy';
  } catch (error) {
    dbStatus = 'error: ' + error.message;
  }
  
  // Check KV connectivity
  let kvStatus = 'unknown';
  try {
    await env.KV.put('health-check', Date.now().toString(), { expirationTtl: 10 });
    const value = await env.KV.get('health-check');
    kvStatus = value ? 'healthy' : 'unhealthy';
  } catch (error) {
    kvStatus = 'error: ' + error.message;
  }
  
  const health = {
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'cricket-scorebook-api',
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    config: {
      cacheEnabled: true,
      rateLimiting: true,
      memoryCacheSize: CONFIG.CACHE.popularity.size
    },
    dependencies: {
      database: dbStatus,
      kv: kvStatus
    },
    stats: {
      totalRequests: CONFIG.MONITORING.stats.totalRequests,
      rateLimitedRequests: CONFIG.MONITORING.stats.rateLimited
    }
  };
  
  return new Response(JSON.stringify(health, null, 2), {
    headers: { 
      'Content-Type': 'application/json',
      'Cache-Control': 'no-cache'
    }
  });
}