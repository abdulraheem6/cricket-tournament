// [[path]].js
import { generateId } from '../../utils/db.js';

export async function onRequest(context) {
  const { request, env, params } = context;
  const url = new URL(request.url);
  
  // POST /api/tournaments
  if (request.method === 'POST') {
    const data = await request.json();
    const tournamentId = generateId('tournament');
    
    await env.DB.prepare(`
      INSERT INTO tournaments (id, name, description, format, start_date, end_date, created_by)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).bind(
      tournamentId,
      data.name,
      data.description || '',
      data.format || 'league',
      data.startDate,
      data.endDate,
      data.createdBy || 'admin'
    ).run();
    
    return new Response(JSON.stringify({ 
      success: true, 
      tournamentId 
    }), { 
      headers: { 'Content-Type': 'application/json' } 
    });
  }
  
  // GET /api/tournaments
  if (request.method === 'GET') {
    const tournaments = await env.DB.prepare(`
      SELECT * FROM tournaments ORDER BY created_at DESC
    `).all();
    
    return new Response(JSON.stringify(tournaments.results), {
      headers: { 'Content-Type': 'application/json' }
    });
  }
  
  return new Response('Method not allowed', { status: 405 });
}