import { CONFIG } from '../config.js';

// Multi-level cache system
export class SmartCache {
  constructor(env) {
    this.env = env;
    this.memoryCache = new Map();
    this.stats = {
      memoryHits: 0,
      kvHits: 0,
      misses: 0,
      kvWrites: 0,
      kvReads: 0
    };
    
    // Periodic cleanup
    setInterval(() => this.cleanupMemoryCache(), 30000);
    setInterval(() => this.logStats(), 60000);
  }
  
  // Main cache getter with smart logic
  async get(matchId, fetchFresh) {
    CONFIG.MONITORING.stats.totalRequests++;
    
    // 1. Check memory cache (fastest, free)
    const memoryData = this.getFromMemory(matchId);
    if (memoryData) {
      CONFIG.MONITORING.stats.cacheHits.memory++;
      this.stats.memoryHits++;
      return memoryData;
    }
    
    // 2. Check if match is popular enough for KV cache
    const isPopular = this.isMatchPopular(matchId);
    
    if (isPopular) {
      // 3. Check KV cache (cheap reads)
      const kvData = await this.getFromKV(matchId);
      if (kvData) {
        CONFIG.MONITORING.stats.cacheHits.kv++;
        this.stats.kvHits++;
        
        // Update memory cache
        this.setMemory(matchId, kvData, CONFIG.CACHE.MEMORY_TTL);
        return kvData;
      }
    }
    
    // 4. Cache miss - fetch fresh data
    CONFIG.MONITORING.stats.cacheMisses++;
    this.stats.misses++;
    
    const freshData = await fetchFresh(matchId, this.env.DB);
    
    // 5. Determine caching strategy based on popularity
    if (isPopular) {
      // Popular match: cache in both memory and KV
      this.setMemory(matchId, freshData, CONFIG.CACHE.MEMORY_TTL);
      
      const ttl = this.getTTLForMatch(matchId);
      await this.setKV(matchId, freshData, ttl);
    } else {
      // Less popular: only cache in memory
      this.setMemory(matchId, freshData, CONFIG.CACHE.MEMORY_TTL);
      
      // Consider KV cache if it's becoming popular
      if (this.shouldPromoteToKV(matchId)) {
        const ttl = CONFIG.CACHE.KV_TTL;
        await this.setKV(matchId, freshData, ttl);
      }
    }
    
    return freshData;
  }
  
  // Invalidate cache when score updates
  async invalidate(matchId) {
    // Remove from memory
    this.memoryCache.delete(matchId);
    
    // Check if still popular enough for KV
    if (this.isMatchPopular(matchId)) {
      // Delete from KV
      await this.env.KV.delete(`match:${matchId}`);
      this.stats.kvReads++; // Deletes count as reads
      
      // Pre-warm with fresh data if very popular
      if (this.isVeryPopular(matchId)) {
        const freshData = await fetchFresh(matchId, this.env.DB);
        const ttl = this.getTTLForMatch(matchId);
        await this.setKV(matchId, freshData, ttl);
      }
    }
  }
  
  // Memory cache methods
  getFromMemory(matchId) {
    const entry = this.memoryCache.get(matchId);
    if (!entry) return null;
    
    if (Date.now() > entry.expiresAt) {
      this.memoryCache.delete(matchId);
      return null;
    }
    
    return entry.data;
  }
  
  setMemory(matchId, data, ttl) {
    this.memoryCache.set(matchId, {
      data,
      expiresAt: Date.now() + (ttl * 1000)
    });
  }
  
  // KV cache methods
  async getFromKV(matchId) {
    try {
      this.stats.kvReads++;
      const data = await this.env.KV.get(`match:${matchId}`, { type: 'json' });
      return data;
    } catch (error) {
      console.error('KV read error:', error);
      return null;
    }
  }
  
  async setKV(matchId, data, ttl) {
    try {
      this.stats.kvWrites++;
      await this.env.KV.put(
        `match:${matchId}`,
        JSON.stringify(data),
        { expirationTtl: ttl }
      );
    } catch (error) {
      console.error('KV write error:', error);
    }
  }
  
  // Popularity-based logic
  isMatchPopular(matchId) {
    const stats = CONFIG.CACHE.popularity.get(matchId);
    if (!stats) return false;
    
    // Consider recent viewer count and request rate
    const viewerScore = stats.viewers;
    const requestRate = stats.requests / ((Date.now() - stats.lastUpdated) / 1000 || 1);
    
    return viewerScore > CONFIG.CACHE.POPULAR_THRESHOLD || requestRate > 1;
  }
  
  isVeryPopular(matchId) {
    const stats = CONFIG.CACHE.popularity.get(matchId);
    if (!stats) return false;
    
    return stats.viewers > (CONFIG.CACHE.POPULAR_THRESHOLD * 5);
  }
  
  shouldPromoteToKV(matchId) {
    const stats = CONFIG.CACHE.popularity.get(matchId);
    if (!stats) return false;
    
    // Promote if viewer count is growing fast
    const growthRate = stats.viewers / ((Date.now() - stats.lastUpdated) / 1000 || 1);
    return growthRate > 0.5; // 0.5 new viewers per second
  }
  
  getTTLForMatch(matchId) {
    if (this.isVeryPopular(matchId)) {
      return CONFIG.CACHE.KV_TTL_POPULAR; // Longer TTL for very popular
    }
    return CONFIG.CACHE.KV_TTL;
  }
  
  // Utility methods
  cleanupMemoryCache() {
    const now = Date.now();
    for (const [key, entry] of this.memoryCache.entries()) {
      if (now > entry.expiresAt) {
        this.memoryCache.delete(key);
      }
    }
  }
  
  logStats() {
    if (CONFIG.MONITORING.enabled) {
      const totalHits = this.stats.memoryHits + this.stats.kvHits;
      const totalRequests = totalHits + this.stats.misses;
      const hitRate = totalRequests > 0 ? (totalHits / totalRequests * 100).toFixed(1) : '0.0';
      
      console.log('📊 Cache Stats:', {
        memoryHits: this.stats.memoryHits,
        kvHits: this.stats.kvHits,
        misses: this.stats.misses,
        hitRate: `${hitRate}%`,
        kvReads: this.stats.kvReads,
        kvWrites: this.stats.kvWrites,
        memorySize: this.memoryCache.size,
        popularMatches: CONFIG.CACHE.popularity.size
      });
      
      // Reset counters
      this.stats.memoryHits = 0;
      this.stats.kvHits = 0;
      this.stats.misses = 0;
    }
  }
}

// Global cache instance
let globalCache = null;

export function getCache(env) {
  if (!globalCache) {
    globalCache = new SmartCache(env);
  }
  return globalCache;
}