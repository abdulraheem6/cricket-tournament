export const CONFIG = {
  // Cache configurations
  CACHE: {
    MEMORY_TTL: 5000,           // 5 seconds in-memory cache
    KV_TTL: 120,                // 120 seconds KV cache
    KV_TTL_POPULAR: 300,        // 300 seconds for popular matches
    POPULAR_THRESHOLD: 100,     // Min viewers to be "popular"
    
    // Match popularity tracking (in-memory)
    popularity: new Map(),      // matchId -> { viewers: number, lastUpdated: timestamp }
    
    // Update popularity every minute
    updateInterval: 60000,
  },
  
  // Rate limiting
  RATE_LIMIT: {
    WINDOW: 10,                 // 10-second window
    MAX_REQUESTS: 3,            // Max 3 requests per window
    BAN_DURATION: 300,          // 5-minute ban for violators
    
    // Store in memory (reset on cold start)
    limits: new Map(),          // ip -> { count: number, resetAt: timestamp }
    banned: new Map(),          // ip -> bannedUntil timestamp
  },
  
  // Performance monitoring
  MONITORING: {
    enabled: true,
    logInterval: 60000,         // Log stats every minute
    stats: {
      totalRequests: 0,
      cacheHits: { memory: 0, kv: 0 },
      cacheMisses: 0,
      rateLimited: 0,
    },
  },
};