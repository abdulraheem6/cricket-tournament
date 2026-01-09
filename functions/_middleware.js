import { CONFIG } from './config.js';
import { initDB } from './utils/db.js';

// Memory cache for request tracking
const requestCache = new Map();

export async function onRequest(context) {
  const { request, env, next } = context;
  const url = new URL(request.url);
  
  // Skip rate limiting for API routes that don't need it
  if (shouldSkipRateLimit(url.pathname)) {
    return await handleRequest(context);
  }
  
  // Get client IP
  const clientIP = request.headers.get('CF-Connecting-IP') || 
                   request.headers.get('X-Forwarded-For') || 
                   'unknown';
  
  // Check if banned
  if (CONFIG.RATE_LIMIT.banned.has(clientIP)) {
    const bannedUntil = CONFIG.RATE_LIMIT.banned.get(clientIP);
    if (Date.now() < bannedUntil) {
      CONFIG.MONITORING.stats.rateLimited++;
      return new Response(
        JSON.stringify({ 
          error: 'Rate limit exceeded. Please try again later.',
          retryAfter: Math.ceil((bannedUntil - Date.now()) / 1000)
        }),
        { 
          status: 429,
          headers: { 'Content-Type': 'application/json' }
        }
      );
    } else {
      CONFIG.RATE_LIMIT.banned.delete(clientIP);
    }
  }
  
  // Apply rate limiting
  const rateLimitResult = await checkRateLimit(clientIP, url.pathname);
  
  if (!rateLimitResult.allowed) {
    CONFIG.MONITORING.stats.rateLimited++;
    
    // Ban if consistently violating
    if (rateLimitResult.violations > 5) {
      const banUntil = Date.now() + (CONFIG.RATE_LIMIT.BAN_DURATION * 1000);
      CONFIG.RATE_LIMIT.banned.set(clientIP, banUntil);
    }
    
    return new Response(
      JSON.stringify({ 
        error: 'Too many requests. Please slow down.',
        retryAfter: rateLimitResult.retryAfter,
        remaining: rateLimitResult.remaining
      }),
      { 
        status: 429,
        headers: { 
          'Content-Type': 'application/json',
          'Retry-After': rateLimitResult.retryAfter.toString(),
          'X-RateLimit-Limit': CONFIG.RATE_LIMIT.MAX_REQUESTS.toString(),
          'X-RateLimit-Remaining': rateLimitResult.remaining.toString(),
          'X-RateLimit-Reset': Math.ceil(rateLimitResult.resetAt / 1000).toString()
        }
      }
    );
  }
  
  // Initialize database on first request
  if (env.DB && !env._dbInitialized) {
    await initDB(env.DB);
    env._dbInitialized = true;
  }
  
  // Track request for popularity
  if (url.pathname.startsWith('/api/matches/')) {
    const matchId = extractMatchId(url.pathname);
    if (matchId) {
      updateMatchPopularity(matchId);
    }
  }
  
  // Process the request
  const response = await handleRequest(context);
  
  // Add CORS headers
  response.headers.set('Access-Control-Allow-Origin', '*');
  response.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  
  // Add rate limit headers
  response.headers.set('X-RateLimit-Limit', CONFIG.RATE_LIMIT.MAX_REQUESTS.toString());
  response.headers.set('X-RateLimit-Remaining', rateLimitResult.remaining.toString());
  response.headers.set('X-RateLimit-Reset', Math.ceil(rateLimitResult.resetAt / 1000).toString());
  
  // Update monitoring stats
  CONFIG.MONITORING.stats.totalRequests++;
  
  return response;
}

async function handleRequest(context) {
  try {
    return await next();
  } catch (error) {
    console.error('Request error:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}

function shouldSkipRateLimit(pathname) {
  const skipPaths = [
    '/api/health',
    '/api/cache-stats',
    '/api/tournaments',  // POST/PUT might need limiting
  ];
  
  // Skip health checks and stats
  if (skipPaths.includes(pathname)) return true;
  
  // Skip OPTIONS requests (CORS preflight)
  return false;
}

function checkRateLimit(clientIP, pathname) {
  const now = Date.now();
  const windowKey = `${clientIP}:${pathname}`;
  const windowSize = CONFIG.RATE_LIMIT.WINDOW * 1000;
  
  // Get or create window
  let window = requestCache.get(windowKey);
  
  if (!window || (now - window.start) > windowSize) {
    // New time window
    window = {
      start: now,
      count: 1,
      violations: 0
    };
    requestCache.set(windowKey, window);
    
    return {
      allowed: true,
      remaining: CONFIG.RATE_LIMIT.MAX_REQUESTS - 1,
      resetAt: now + windowSize,
      violations: 0
    };
  }
  
  // Check if within limit
  if (window.count < CONFIG.RATE_LIMIT.MAX_REQUESTS) {
    window.count++;
    
    return {
      allowed: true,
      remaining: CONFIG.RATE_LIMIT.MAX_REQUESTS - window.count,
      resetAt: window.start + windowSize,
      violations: window.violations
    };
  }
  
  // Rate limit exceeded
  window.violations++;
  
  return {
    allowed: false,
    remaining: 0,
    retryAfter: Math.ceil((window.start + windowSize - now) / 1000),
    resetAt: window.start + windowSize,
    violations: window.violations
  };
}

function extractMatchId(pathname) {
  const match = pathname.match(/\/api\/matches\/([^\/]+)/);
  return match ? match[1] : null;
}

function updateMatchPopularity(matchId) {
  const now = Date.now();
  let stats = CONFIG.CACHE.popularity.get(matchId);
  
  if (!stats) {
    stats = { viewers: 0, lastUpdated: now, requests: 0 };
    CONFIG.CACHE.popularity.set(matchId, stats);
  }
  
  // Increment viewer count (with decay over time)
  const timeSinceUpdate = (now - stats.lastUpdated) / 1000;
  const decayFactor = Math.exp(-timeSinceUpdate / 300); // 5-minute half-life
  
  stats.viewers = (stats.viewers * decayFactor) + 1;
  stats.lastUpdated = now;
  stats.requests = (stats.requests || 0) + 1;
  
  // Clean up old entries periodically
  if (Math.random() < 0.001) { // 0.1% chance on each request
    for (const [id, entry] of CONFIG.CACHE.popularity.entries()) {
      if (now - entry.lastUpdated > 3600000) { // 1 hour
        CONFIG.CACHE.popularity.delete(id);
      }
    }
  }
}