export async function onRequest(context) {
  const { request, env, params } = context;
  const { path = [] } = params;
  
  // GET /api/players/:playerId
  if (path.length === 1 && request.method === 'GET') {
    const playerId = path[0];
    
    const player = await env.DB.prepare(`
      SELECT p.*, t.name as team_name
      FROM players p
      LEFT JOIN teams t ON p.team_id = t.id
      WHERE p.id = ?
    `).bind(playerId).first();
    
    if (!player) {
      return new Response(
        JSON.stringify({ error: 'Player not found' }),
        { status: 404 }
      );
    }
    
    return new Response(JSON.stringify(player), {
      headers: { 'Content-Type': 'application/json' }
    });
  }
  
  return new Response('Not found', { status: 404 });
}