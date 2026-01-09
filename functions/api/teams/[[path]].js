import { generateId } from '../../utils/db.js';

export async function onRequest(context) {
  const { request, env, params } = context;
  const { path = [] } = params;
  const url = new URL(request.url);
  
  // Route: GET /api/tournaments/:tournamentId/teams
  // Route: POST /api/tournaments/:tournamentId/teams
  if (path.length === 2 && path[1] === 'teams') {
    const tournamentId = path[0];
    
    // GET - List teams for tournament
    if (request.method === 'GET') {
      try {
        const teams = await env.DB.prepare(`
          SELECT t.*, 
                 json_group_array(
                   json_object(
                     'id', p.id,
                     'name', p.name,
                     'jerseyNumber', p.jersey_number,
                     'role', p.role,
                     'isCaptain', p.is_captain
                   )
                 ) as players
          FROM teams t
          LEFT JOIN players p ON t.id = p.team_id
          WHERE t.tournament_id = ?
          GROUP BY t.id
          ORDER BY t.created_at DESC
        `).bind(tournamentId).all();
        
        // Parse JSON players
        const teamsWithPlayers = teams.results.map(team => ({
          ...team,
          players: team.players ? JSON.parse(team.players).filter(p => p.id) : []
        }));
        
        return new Response(JSON.stringify(teamsWithPlayers), {
          headers: { 'Content-Type': 'application/json' }
        });
      } catch (error) {
        console.error('Error fetching teams:', error);
        return new Response(
          JSON.stringify({ error: 'Failed to fetch teams' }),
          { status: 500, headers: { 'Content-Type': 'application/json' } }
        );
      }
    }
    
    // POST - Create new team
    if (request.method === 'POST') {
      try {
        const data = await request.json();
        
        if (!data.name) {
          return new Response(
            JSON.stringify({ error: 'Team name is required' }),
            { status: 400, headers: { 'Content-Type': 'application/json' } }
          );
        }
        
        const teamId = generateId('team');
        const shortCode = data.shortCode || data.name.substring(0, 3).toUpperCase();
        
        await env.DB.prepare(`
          INSERT INTO teams (id, tournament_id, name, short_code, logo_url)
          VALUES (?, ?, ?, ?, ?)
        `).bind(
          teamId,
          tournamentId,
          data.name,
          shortCode,
          data.logoUrl || ''
        ).run();
        
        return new Response(
          JSON.stringify({ 
            success: true, 
            teamId,
            message: 'Team created successfully'
          }),
          { headers: { 'Content-Type': 'application/json' } }
        );
      } catch (error) {
        console.error('Error creating team:', error);
        return new Response(
          JSON.stringify({ error: 'Failed to create team' }),
          { status: 500, headers: { 'Content-Type': 'application/json' } }
        );
      }
    }
  }
  
  // Route: POST /api/teams/:teamId/players
  if (path.length === 2 && path[1] === 'players') {
    const teamId = path[0];
    
    if (request.method === 'POST') {
      try {
        const players = await request.json();
        
        if (!Array.isArray(players) || players.length === 0) {
          return new Response(
            JSON.stringify({ error: 'Players array is required' }),
            { status: 400, headers: { 'Content-Type': 'application/json' } }
          );
        }
        
        const stmt = env.DB.prepare(`
          INSERT INTO players (id, team_id, name, jersey_number, role, batting_style, bowling_style, is_captain)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `);
        
        const batch = players.map(player => 
          stmt.bind(
            generateId('player'),
            teamId,
            player.name,
            player.jerseyNumber || 0,
            player.role || 'batsman',
            player.battingStyle || '',
            player.bowlingStyle || '',
            player.isCaptain ? 1 : 0
          )
        );
        
        await env.DB.batch(batch);
        
        return new Response(
          JSON.stringify({ 
            success: true, 
            message: `${players.length} players added successfully`
          }),
          { headers: { 'Content-Type': 'application/json' } }
        );
      } catch (error) {
        console.error('Error adding players:', error);
        return new Response(
          JSON.stringify({ error: 'Failed to add players' }),
          { status: 500, headers: { 'Content-Type': 'application/json' } }
        );
      }
    }
  }
  
  // Route: GET /api/teams/:teamId
  if (path.length === 1) {
    const teamId = path[0];
    
    if (request.method === 'GET') {
      try {
        const team = await env.DB.prepare(`
          SELECT t.*,
                 json_group_array(
                   json_object(
                     'id', p.id,
                     'name', p.name,
                     'jerseyNumber', p.jersey_number,
                     'role', p.role,
                     'battingStyle', p.batting_style,
                     'bowlingStyle', p.bowling_style,
                     'isCaptain', p.is_captain
                   )
                 ) as players
          FROM teams t
          LEFT JOIN players p ON t.id = p.team_id
          WHERE t.id = ?
          GROUP BY t.id
        `).bind(teamId).first();
        
        if (!team) {
          return new Response(
            JSON.stringify({ error: 'Team not found' }),
            { status: 404, headers: { 'Content-Type': 'application/json' } }
          );
        }
        
        const teamWithPlayers = {
          ...team,
          players: team.players ? JSON.parse(team.players).filter(p => p.id) : []
        };
        
        return new Response(JSON.stringify(teamWithPlayers), {
          headers: { 'Content-Type': 'application/json' }
        });
      } catch (error) {
        console.error('Error fetching team:', error);
        return new Response(
          JSON.stringify({ error: 'Failed to fetch team' }),
          { status: 500, headers: { 'Content-Type': 'application/json' } }
        );
      }
    }
    
    // PUT /api/teams/:teamId - Update team
    if (request.method === 'PUT') {
      try {
        const data = await request.json();
        
        await env.DB.prepare(`
          UPDATE teams 
          SET name = ?, short_code = ?, logo_url = ?
          WHERE id = ?
        `).bind(
          data.name,
          data.shortCode,
          data.logoUrl || '',
          teamId
        ).run();
        
        return new Response(
          JSON.stringify({ success: true, message: 'Team updated' }),
          { headers: { 'Content-Type': 'application/json' } }
        );
      } catch (error) {
        console.error('Error updating team:', error);
        return new Response(
          JSON.stringify({ error: 'Failed to update team' }),
          { status: 500, headers: { 'Content-Type': 'application/json' } }
        );
      }
    }
    
    // DELETE /api/teams/:teamId - Delete team
    if (request.method === 'DELETE') {
      try {
        // First delete players (foreign key constraint)
        await env.DB.prepare(`
          DELETE FROM players WHERE team_id = ?
        `).bind(teamId).run();
        
        // Then delete team
        await env.DB.prepare(`
          DELETE FROM teams WHERE id = ?
        `).bind(teamId).run();
        
        return new Response(
          JSON.stringify({ success: true, message: 'Team deleted' }),
          { headers: { 'Content-Type': 'application/json' } }
        );
      } catch (error) {
        console.error('Error deleting team:', error);
        return new Response(
          JSON.stringify({ error: 'Failed to delete team' }),
          { status: 500, headers: { 'Content-Type': 'application/json' } }
        );
      }
    }
  }
  
  return new Response('Not found', { status: 404 });
}