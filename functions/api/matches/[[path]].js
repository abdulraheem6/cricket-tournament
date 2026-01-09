import { getCache } from '../../utils/cache.js';
import { getMatchScore } from '../../utils/db.js';
import { CONFIG } from '../../config.js';

export async function onRequest(context) {
  const { request, env, params } = context;
  const { path = [] } = params;
  const url = new URL(request.url);
  
  // Initialize cache
  const cache = getCache(env);
  
  // Route: GET /api/matches/:matchId/score
  if (request.method === 'GET' && path[1] === 'score') {
    const matchId = path[0];
    
    try {
      // Use smart cache
      const data = await cache.get(matchId, () => getMatchScore(matchId, env.DB));
      
      return new Response(JSON.stringify(data), {
        headers: { 'Content-Type': 'application/json' }
      });
    } catch (error) {
      return new Response(
        JSON.stringify({ error: error.message }),
        { status: 404, headers: { 'Content-Type': 'application/json' } }
      );
    }
  }
  
  // Route: POST /api/matches/:matchId/ball
  if (request.method === 'POST' && path[1] === 'ball') {
    const matchId = path[0];
    const data = await request.json();
    
    // Record ball in database
    await env.DB.prepare(`
      INSERT INTO balls (...)
      VALUES (...)
    `).run();
    
    // Update innings
    await env.DB.prepare(`
      UPDATE innings 
      SET total_runs = total_runs + ?,
          total_wickets = total_wickets + ?,
          total_overs = total_overs + ?
      WHERE match_id = ? AND inning_number = ?
    `).bind(data.runs, data.isWicket ? 1 : 0, 0.1, matchId, 1).run();
    
    // Invalidate cache
    await cache.invalidate(matchId);
    
    return new Response(
      JSON.stringify({ success: true }),
      { headers: { 'Content-Type': 'application/json' } }
    );
  }
  
  // Other match routes...
  
  return new Response('Not found', { status: 404 });
}