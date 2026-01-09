// functions/utils/db.js

// ==================== ID GENERATION ====================

export function generateId(prefix) {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substr(2, 9);
  return `${prefix}_${timestamp}_${random}`;
}

// ==================== DATABASE INITIALIZATION ====================

export async function initDB(db) {
  try {
    const tables = [
      // Tournaments table
      `CREATE TABLE IF NOT EXISTS tournaments (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT,
        format TEXT DEFAULT 'league',
        status TEXT DEFAULT 'upcoming',
        start_date DATE,
        end_date DATE,
        created_by TEXT DEFAULT 'admin',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        settings TEXT DEFAULT '{}'
      )`,

      // Teams table
      `CREATE TABLE IF NOT EXISTS teams (
        id TEXT PRIMARY KEY,
        tournament_id TEXT,
        name TEXT NOT NULL,
        short_code TEXT,
        logo_url TEXT,
        captain_id TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (tournament_id) REFERENCES tournaments(id) ON DELETE CASCADE
      )`,

      // Players table
      `CREATE TABLE IF NOT EXISTS players (
        id TEXT PRIMARY KEY,
        team_id TEXT,
        name TEXT NOT NULL,
        jersey_number INTEGER DEFAULT 0,
        role TEXT DEFAULT 'batsman',
        batting_style TEXT,
        bowling_style TEXT,
        is_captain INTEGER DEFAULT 0,
        is_active INTEGER DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE CASCADE
      )`,

      // Matches table
      `CREATE TABLE IF NOT EXISTS matches (
        id TEXT PRIMARY KEY,
        tournament_id TEXT,
        match_number INTEGER DEFAULT 1,
        team1_id TEXT,
        team2_id TEXT,
        venue TEXT DEFAULT 'Ground',
        match_date DATE,
        start_time TIME DEFAULT '14:00:00',
        toss_winner TEXT,
        toss_decision TEXT,
        status TEXT DEFAULT 'scheduled',
        current_inning INTEGER DEFAULT 1,
        match_type TEXT DEFAULT 't20',
        overs_per_innings INTEGER DEFAULT 20,
        winning_team TEXT,
        winning_margin TEXT,
        player_of_match TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        completed_at DATETIME,
        FOREIGN KEY (tournament_id) REFERENCES tournaments(id) ON DELETE CASCADE,
        FOREIGN KEY (team1_id) REFERENCES teams(id),
        FOREIGN KEY (team2_id) REFERENCES teams(id)
      )`,

      // Innings table
      `CREATE TABLE IF NOT EXISTS innings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        match_id TEXT,
        inning_number INTEGER,
        batting_team_id TEXT,
        bowling_team_id TEXT,
        total_runs INTEGER DEFAULT 0,
        total_wickets INTEGER DEFAULT 0,
        total_overs DECIMAL(4,1) DEFAULT 0,
        extras TEXT DEFAULT '{}',
        declared INTEGER DEFAULT 0,
        is_completed INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (match_id) REFERENCES matches(id) ON DELETE CASCADE,
        FOREIGN KEY (batting_team_id) REFERENCES teams(id),
        FOREIGN KEY (bowling_team_id) REFERENCES teams(id)
      )`,

      // Balls table
      `CREATE TABLE IF NOT EXISTS balls (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        match_id TEXT,
        inning_number INTEGER,
        over_number INTEGER,
        ball_number DECIMAL(3,1),
        batter_id TEXT,
        non_striker_id TEXT,
        bowler_id TEXT,
        runs INTEGER DEFAULT 0,
        extras TEXT DEFAULT '{}',
        wicket TEXT DEFAULT '{}',
        commentary TEXT,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (match_id) REFERENCES matches(id) ON DELETE CASCADE,
        FOREIGN KEY (batter_id) REFERENCES players(id),
        FOREIGN KEY (bowler_id) REFERENCES players(id)
      )`,

      // Match squad table
      `CREATE TABLE IF NOT EXISTS match_squad (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        match_id TEXT,
        team_id TEXT,
        player_id TEXT,
        batting_order INTEGER DEFAULT 0,
        is_playing INTEGER DEFAULT 1,
        FOREIGN KEY (match_id) REFERENCES matches(id) ON DELETE CASCADE,
        FOREIGN KEY (player_id) REFERENCES players(id)
      )`,

      // Indexes for performance
      `CREATE INDEX IF NOT EXISTS idx_matches_tournament ON matches(tournament_id)`,
      `CREATE INDEX IF NOT EXISTS idx_matches_status ON matches(status)`,
      `CREATE INDEX IF NOT EXISTS idx_balls_match ON balls(match_id, inning_number)`,
      `CREATE INDEX IF NOT EXISTS idx_innings_match ON innings(match_id)`,
      `CREATE INDEX IF NOT EXISTS idx_players_team ON players(team_id)`,
      `CREATE INDEX IF NOT EXISTS idx_teams_tournament ON teams(tournament_id)`,
      
      // Cache table (optional - for D1-based caching)
      `CREATE TABLE IF NOT EXISTS cache (
        key TEXT PRIMARY KEY,
        data TEXT,
        expires_at DATETIME,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,
      `CREATE INDEX IF NOT EXISTS idx_cache_expires ON cache(expires_at)`
    ];

    // Execute all table creation statements
    for (const sql of tables) {
      try {
        await db.exec(sql);
      } catch (error) {
        console.warn(`Table creation warning (${sql.substring(0, 50)}...):`, error.message);
      }
    }

    console.log('✅ Database initialized successfully');
  } catch (error) {
    console.error('❌ Database initialization failed:', error);
    throw error;
  }
}

// ==================== TOURNAMENT OPERATIONS ====================

export async function createTournament(db, tournamentData) {
  const tournamentId = generateId('tournament');
  
  await db.prepare(`
    INSERT INTO tournaments (id, name, description, format, start_date, end_date, created_by, settings)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).bind(
    tournamentId,
    tournamentData.name,
    tournamentData.description || '',
    tournamentData.format || 'league',
    tournamentData.startDate,
    tournamentData.endDate,
    tournamentData.createdBy || 'admin',
    JSON.stringify(tournamentData.settings || {})
  ).run();
  
  return tournamentId;
}

export async function getTournaments(db, filters = {}) {
  let query = `
    SELECT t.*, 
           COUNT(DISTINCT m.id) as match_count,
           COUNT(DISTINCT tm.id) as team_count
    FROM tournaments t
    LEFT JOIN matches m ON t.id = m.tournament_id
    LEFT JOIN teams tm ON t.id = tm.tournament_id
  `;
  
  const conditions = [];
  const bindings = [];
  
  if (filters.status) {
    conditions.push('t.status = ?');
    bindings.push(filters.status);
  }
  
  if (filters.createdBy) {
    conditions.push('t.created_by = ?');
    bindings.push(filters.createdBy);
  }
  
  if (conditions.length > 0) {
    query += ' WHERE ' + conditions.join(' AND ');
  }
  
  query += ' GROUP BY t.id ORDER BY t.created_at DESC';
  
  const result = await db.prepare(query).bind(...bindings).all();
  return result.results;
}

export async function getTournamentById(db, tournamentId) {
  const tournament = await db.prepare(`
    SELECT t.*,
           COUNT(DISTINCT m.id) as match_count,
           COUNT(DISTINCT tm.id) as team_count
    FROM tournaments t
    LEFT JOIN matches m ON t.id = m.tournament_id
    LEFT JOIN teams tm ON t.id = tm.tournament_id
    WHERE t.id = ?
    GROUP BY t.id
  `).bind(tournamentId).first();
  
  return tournament;
}

// ==================== TEAM OPERATIONS ====================

export async function createTeam(db, tournamentId, teamData) {
  const teamId = generateId('team');
  const shortCode = teamData.shortCode || teamData.name.substring(0, 3).toUpperCase();
  
  await db.prepare(`
    INSERT INTO teams (id, tournament_id, name, short_code, logo_url)
    VALUES (?, ?, ?, ?, ?)
  `).bind(
    teamId,
    tournamentId,
    teamData.name,
    shortCode,
    teamData.logoUrl || ''
  ).run();
  
  return teamId;
}

export async function getTeamsByTournament(db, tournamentId) {
  const teams = await db.prepare(`
    SELECT t.*, 
           json_group_array(
             json_object(
               'id', p.id,
               'name', p.name,
               'jerseyNumber', p.jersey_number,
               'role', p.role,
               'battingStyle', p.batting_style,
               'bowlingStyle', p.bowling_style,
               'isCaptain', p.is_captain,
               'isActive', p.is_active
             )
           ) as players
    FROM teams t
    LEFT JOIN players p ON t.id = p.team_id
    WHERE t.tournament_id = ?
    GROUP BY t.id
    ORDER BY t.created_at DESC
  `).bind(tournamentId).all();
  
  // Parse JSON players
  return teams.results.map(team => ({
    ...team,
    players: team.players ? JSON.parse(team.players).filter(p => p.id) : []
  }));
}

export async function getTeamById(db, teamId) {
  const team = await db.prepare(`
    SELECT t.*,
           json_group_array(
             json_object(
               'id', p.id,
               'name', p.name,
               'jerseyNumber', p.jersey_number,
               'role', p.role,
               'battingStyle', p.batting_style,
               'bowlingStyle', p.bowling_style,
               'isCaptain', p.is_captain,
               'isActive', p.is_active
             )
           ) as players
    FROM teams t
    LEFT JOIN players p ON t.id = p.team_id
    WHERE t.id = ?
    GROUP BY t.id
  `).bind(teamId).first();
  
  if (!team) return null;
  
  return {
    ...team,
    players: team.players ? JSON.parse(team.players).filter(p => p.id) : []
  };
}

// ==================== PLAYER OPERATIONS ====================

export async function addPlayers(db, teamId, players) {
  const stmt = db.prepare(`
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
  
  await db.batch(batch);
  return players.length;
}

export async function getPlayersByTeam(db, teamId) {
  const players = await db.prepare(`
    SELECT * FROM players 
    WHERE team_id = ? AND is_active = 1
    ORDER BY jersey_number, name
  `).bind(teamId).all();
  
  return players.results;
}

// ==================== MATCH OPERATIONS ====================

export async function createMatch(db, tournamentId, matchData) {
  // Get next match number
  const lastMatch = await db.prepare(`
    SELECT MAX(match_number) as last_num FROM matches WHERE tournament_id = ?
  `).bind(tournamentId).first();
  
  const matchNumber = (lastMatch?.last_num || 0) + 1;
  const matchId = generateId('match');
  
  await db.prepare(`
    INSERT INTO matches (
      id, tournament_id, match_number, team1_id, team2_id, 
      venue, match_date, start_time, match_type, overs_per_innings
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).bind(
    matchId,
    tournamentId,
    matchNumber,
    matchData.team1Id,
    matchData.team2Id,
    matchData.venue || 'Ground',
    matchData.matchDate,
    matchData.startTime || '14:00:00',
    matchData.matchType || 't20',
    matchData.overs || 20
  ).run();
  
  return { matchId, matchNumber };
}

export async function getActiveMatches(db) {
  const matches = await db.prepare(`
    SELECT m.*, 
           t1.name as team1_name, t1.short_code as team1_code,
           t2.name as team2_name, t2.short_code as team2_code,
           i.total_runs, i.total_wickets, i.total_overs
    FROM matches m
    LEFT JOIN teams t1 ON m.team1_id = t1.id
    LEFT JOIN teams t2 ON m.team2_id = t2.id
    LEFT JOIN innings i ON m.id = i.match_id AND i.inning_number = m.current_inning
    WHERE m.status = 'live'
    ORDER BY m.created_at DESC
    LIMIT 50
  `).all();
  
  return matches.results;
}

export async function getMatchById(db, matchId) {
  const match = await db.prepare(`
    SELECT m.*, 
           t1.name as team1_name, t1.short_code as team1_code,
           t2.name as team2_name, t2.short_code as team2_code
    FROM matches m
    LEFT JOIN teams t1 ON m.team1_id = t1.id
    LEFT JOIN teams t2 ON m.team2_id = t2.id
    WHERE m.id = ?
  `).bind(matchId).first();
  
  return match;
}

export async function startMatch(db, matchId, tossData) {
  const { tossWinner, tossDecision, battingTeamId, bowlingTeamId } = tossData;
  
  // Update match status
  await db.prepare(`
    UPDATE matches 
    SET status = 'live', 
        toss_winner = ?, 
        toss_decision = ?,
        current_inning = 1
    WHERE id = ?
  `).bind(tossWinner, tossDecision, matchId).run();
  
  // Create first innings
  await db.prepare(`
    INSERT INTO innings (match_id, inning_number, batting_team_id, bowling_team_id)
    VALUES (?, 1, ?, ?)
  `).bind(matchId, battingTeamId, bowlingTeamId).run();
  
  return { success: true };
}

// ==================== SCORE OPERATIONS ====================

export async function getMatchScore(db, matchId) {
  // Get match info
  const match = await getMatchById(db, matchId);
  
  if (!match) {
    throw new Error('Match not found');
  }
  
  // Get current innings
  const innings = await db.prepare(`
    SELECT i.*, 
           bt.name as batting_team_name, bt.short_code as batting_team_code,
           wt.name as bowling_team_name, wt.short_code as bowling_team_code
    FROM innings i
    LEFT JOIN teams bt ON i.batting_team_id = bt.id
    LEFT JOIN teams wt ON i.bowling_team_id = wt.id
    WHERE i.match_id = ? AND i.inning_number = ?
  `).bind(matchId, match.current_inning || 1).first();
  
  // Get batting stats
  const battingStats = await db.prepare(`
    SELECT p.id, p.name, p.jersey_number, 
           SUM(b.runs) as runs,
           COUNT(*) as balls_faced,
           MAX(CASE WHEN json_extract(b.wicket, '$.type') IS NOT NULL THEN 1 ELSE 0 END) as is_out
    FROM balls b
    LEFT JOIN players p ON b.batter_id = p.id
    WHERE b.match_id = ? AND b.inning_number = ?
    GROUP BY b.batter_id, p.id, p.name, p.jersey_number
    ORDER BY MAX(b.timestamp)
  `).bind(matchId, match.current_inning || 1).all();
  
  // Get bowling stats
  const bowlingStats = await db.prepare(`
    SELECT p.id, p.name, p.jersey_number,
           SUM(b.runs) as runs_given,
           COUNT(*) as balls_bowled,
           SUM(CASE WHEN json_extract(b.wicket, '$.type') IS NOT NULL THEN 1 ELSE 0 END) as wickets,
           SUM(CASE WHEN json_extract(b.extras, '$.type') = 'wide' THEN 1 ELSE 0 END) as wides,
           SUM(CASE WHEN json_extract(b.extras, '$.type') = 'noball' THEN 1 ELSE 0 END) as no_balls
    FROM balls b
    LEFT JOIN players p ON b.bowler_id = p.id
    WHERE b.match_id = ? AND b.inning_number = ? AND b.bowler_id IS NOT NULL
    GROUP BY b.bowler_id, p.id, p.name, p.jersey_number
    ORDER BY balls_bowled DESC
  `).bind(matchId, match.current_inning || 1).all();
  
  // Get recent balls (last 12)
  const recentBalls = await db.prepare(`
    SELECT b.*, 
           batter.name as batter_name,
           bowler.name as bowler_name
    FROM balls b
    LEFT JOIN players batter ON b.batter_id = batter.id
    LEFT JOIN players bowler ON b.bowler_id = bowler.id
    WHERE b.match_id = ? AND b.inning_number = ?
    ORDER BY b.timestamp DESC
    LIMIT 12
  `).bind(matchId, match.current_inning || 1).all();
  
  return {
    match,
    innings,
    battingStats: battingStats.results,
    bowlingStats: bowlingStats.results,
    recentBalls: recentBalls.results.reverse(),
    timestamp: new Date().toISOString()
  };
}

// ==================== BALL RECORDING ====================

export async function recordBall(db, matchId, ballData) {
  const match = await db.prepare(`
    SELECT current_inning FROM matches WHERE id = ?
  `).bind(matchId).first();
  
  if (!match) {
    throw new Error('Match not found');
  }
  
  const { over, ball, batterId, bowlerId, runs, extras, wicket, commentary, nonStrikerId } = ballData;
  
  // Calculate ball number (handle extras)
  const isExtra = extras && Object.keys(extras).length > 0;
  const actualBallNumber = isExtra ? over + 0.1 : ball;
  
  // Insert ball
  await db.prepare(`
    INSERT INTO balls (
      match_id, inning_number, over_number, ball_number,
      batter_id, non_striker_id, bowler_id, 
      runs, extras, wicket, commentary
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).bind(
    matchId,
    match.current_inning,
    over,
    actualBallNumber,
    batterId,
    nonStrikerId || batterId, // Default to same batter if not specified
    bowlerId,
    runs || 0,
    JSON.stringify(extras || {}),
    JSON.stringify(wicket || {}),
    commentary || ''
  ).run();
  
  // Update innings totals
  const runsToAdd = runs || 0;
  const isWicket = wicket && Object.keys(wicket).length > 0;
  const ballsToAdd = isExtra ? 0 : 0.1;
  
  await db.prepare(`
    UPDATE innings 
    SET total_runs = total_runs + ?,
        total_wickets = total_wickets + ?,
        total_overs = total_overs + ?
    WHERE match_id = ? AND inning_number = ?
  `).bind(
    runsToAdd,
    isWicket ? 1 : 0,
    ballsToAdd,
    matchId,
    match.current_inning
  ).run();
  
  return { success: true, ballId: Date.now() };
}

// ==================== MATCH COMPLETION ====================

export async function completeMatch(db, matchId, resultData) {
  const { winningTeamId, winningMargin, playerOfMatchId } = resultData;
  
  await db.prepare(`
    UPDATE matches 
    SET status = 'completed',
        winning_team = ?,
        winning_margin = ?,
        player_of_match = ?,
        completed_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).bind(winningTeamId, winningMargin, playerOfMatchId, matchId).run();
  
  return { success: true };
}

// ==================== STATISTICS ====================

export async function getPlayerStats(db, playerId) {
  const stats = await db.prepare(`
    SELECT 
      p.name,
      p.role,
      t.name as team_name,
      COUNT(DISTINCT b.match_id) as matches_played,
      SUM(CASE WHEN b.batter_id = ? THEN 1 ELSE 0 END) as innings_batted,
      SUM(CASE WHEN b.batter_id = ? THEN b.runs ELSE 0 END) as total_runs,
      SUM(CASE WHEN b.batter_id = ? AND json_extract(b.wicket, '$.type') IS NOT NULL THEN 1 ELSE 0 END) as times_out,
      SUM(CASE WHEN b.bowler_id = ? THEN 1 ELSE 0 END) as balls_bowled,
      SUM(CASE WHEN b.bowler_id = ? THEN b.runs ELSE 0 END) as runs_conceded,
      SUM(CASE WHEN b.bowler_id = ? AND json_extract(b.wicket, '$.type') IS NOT NULL THEN 1 ELSE 0 END) as wickets_taken
    FROM players p
    LEFT JOIN teams t ON p.team_id = t.id
    LEFT JOIN balls b ON p.id IN (b.batter_id, b.bowler_id)
    WHERE p.id = ?
    GROUP BY p.id, p.name, p.role, t.name
  `).bind(playerId, playerId, playerId, playerId, playerId, playerId, playerId).first();
  
  return stats;
}

export async function getTeamStats(db, teamId) {
  const stats = await db.prepare(`
    SELECT 
      t.name,
      COUNT(DISTINCT m.id) as matches_played,
      SUM(CASE WHEN m.winning_team = ? THEN 1 ELSE 0 END) as matches_won,
      SUM(CASE WHEN m.winning_team != ? AND m.status = 'completed' THEN 1 ELSE 0 END) as matches_lost,
      SUM(CASE WHEN m.winning_team IS NULL AND m.status = 'completed' THEN 1 ELSE 0 END) as matches_drawn
    FROM teams t
    LEFT JOIN matches m ON t.id IN (m.team1_id, m.team2_id)
    WHERE t.id = ?
    GROUP BY t.id, t.name
  `).bind(teamId, teamId, teamId).first();
  
  return stats;
}

// ==================== CACHE OPERATIONS (D1-based) ====================

export async function getCachedData(db, key) {
  const cached = await db.prepare(`
    SELECT data FROM cache 
    WHERE key = ? AND expires_at > datetime('now')
  `).bind(key).first();
  
  return cached ? JSON.parse(cached.data) : null;
}

export async function setCachedData(db, key, data, ttlSeconds = 60) {
  await db.prepare(`
    INSERT OR REPLACE INTO cache (key, data, expires_at)
    VALUES (?, ?, datetime('now', ?))
  `).bind(key, JSON.stringify(data), `+${ttlSeconds} seconds`).run();
  
  return true;
}

export async function deleteCachedData(db, key) {
  await db.prepare(`DELETE FROM cache WHERE key = ?`).bind(key).run();
  return true;
}

export async function cleanupExpiredCache(db) {
  await db.prepare(`DELETE FROM cache WHERE expires_at <= datetime('now')`).run();
  return true;
}

// ==================== UTILITY FUNCTIONS ====================

export function calculateRunRate(runs, overs) {
  if (!overs || overs === 0) return 0;
  return parseFloat((runs / overs).toFixed(2));
}

export function calculateStrikeRate(runs, balls) {
  if (!balls || balls === 0) return 0;
  return parseFloat(((runs / balls) * 100).toFixed(1));
}

export function calculateEconomyRate(runs, overs) {
  if (!overs || overs === 0) return 0;
  return parseFloat((runs / overs).toFixed(2));
}

export function formatExtras(extrasJson) {
  if (!extrasJson) return 0;
  const extras = typeof extrasJson === 'string' ? JSON.parse(extrasJson) : extrasJson;
  return Object.values(extras).reduce((sum, value) => sum + (parseInt(value) || 0), 0);
}

export function formatScoreString(runs, wickets, overs) {
  return `${runs}/${wickets} (${overs} ov)`;
}

// ==================== EXPORT ALL FUNCTIONS ====================

export default {
  // ID Generation
  generateId,
  
  // Database Initialization
  initDB,
  
  // Tournament Operations
  createTournament,
  getTournaments,
  getTournamentById,
  
  // Team Operations
  createTeam,
  getTeamsByTournament,
  getTeamById,
  
  // Player Operations
  addPlayers,
  getPlayersByTeam,
  
  // Match Operations
  createMatch,
  getActiveMatches,
  getMatchById,
  startMatch,
  completeMatch,
  
  // Score Operations
  getMatchScore,
  recordBall,
  
  // Statistics
  getPlayerStats,
  getTeamStats,
  
  // Cache Operations
  getCachedData,
  setCachedData,
  deleteCachedData,
  cleanupExpiredCache,
  
  // Utility Functions
  calculateRunRate,
  calculateStrikeRate,
  calculateEconomyRate,
  formatExtras,
  formatScoreString
};