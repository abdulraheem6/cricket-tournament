import { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { useMatch } from '../context/MatchContext'
//import { FaCricketBall, FaSync, FaUsers, FaTrophy, FaChartLine } from 'react-icons/fa'
import { FaBaseballBall, FaSync, FaUsers, FaTrophy, FaChartLine } from 'react-icons/fa'
import toast from 'react-hot-toast'

const LiveViewer = () => {
  const { matchId } = useParams()
  const { connectWebSocket, fetchMatchData, matchData, recentUpdate } = useMatch()
  const [loading, setLoading] = useState(true)
  const [autoRefresh, setAutoRefresh] = useState(false)
  const [lastUpdated, setLastUpdated] = useState(null)

  useEffect(() => {
    if (matchId) {
      loadMatchData()
      connectWebSocket(matchId)
    }
  }, [matchId])

  useEffect(() => {
    if (recentUpdate) {
      loadMatchData()
    }
  }, [recentUpdate])

  useEffect(() => {
    let interval
    if (autoRefresh) {
      interval = setInterval(loadMatchData, 10000) // Refresh every 10 seconds
    }
    return () => clearInterval(interval)
  }, [autoRefresh])

  const loadMatchData = async () => {
    try {
      await fetchMatchData(matchId)
      setLastUpdated(new Date())
    } catch (error) {
      toast.error('Failed to load match data')
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (!matchData || !matchData.match) {
    return (
      <div className="text-center py-12">
        <h2 className="text-2xl font-bold text-gray-700 mb-4">Match not found</h2>
        <button
          onClick={() => window.history.back()}
          className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700"
        >
          Go Back
        </button>
      </div>
    )
  }

  const { match, innings, battingStats, bowlingStats, recentBalls } = matchData

  return (
    <div className="max-w-7xl mx-auto">
      {/* Match Header */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl shadow-lg text-white p-6 mb-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center">
          <div>
            <h1 className="text-3xl font-bold mb-2">
              {match.team1_name} vs {match.team2_name}
            </h1>
            <div className="flex flex-wrap items-center gap-4 text-sm">
              <span className="bg-white/20 px-3 py-1 rounded-full">
                Match #{match.match_number}
              </span>
              <span>{match.venue}</span>
              <span>{match.match_date} {match.start_time}</span>
              {match.toss_winner && (
                <span className="bg-white/20 px-3 py-1 rounded-full">
                  Toss: {match.toss_winner === match.team1_id ? match.team1_name : match.team2_name} won, chose to {match.toss_decision}
                </span>
              )}
            </div>
          </div>
          
          <div className="mt-4 md:mt-0 text-center">
            <div className="text-5xl font-bold mb-1">
              {innings?.total_runs || 0}<span className="text-red-300">/{innings?.total_wickets || 0}</span>
            </div>
            <div className="text-lg">
              {innings?.total_overs || 0} overs • RR: {innings?.total_runs ? (innings.total_runs / (innings.total_overs || 1)).toFixed(2) : '0.00'}
            </div>
          </div>
        </div>
        
        {/* Status Badge */}
        <div className="mt-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <span className={`px-4 py-2 rounded-full font-bold ${
              match.status === 'live' 
                ? 'bg-green-500'
                : match.status === 'completed'
                ? 'bg-gray-500'
                : 'bg-yellow-500'
            }`}>
              {match.status.toUpperCase()}
            </span>
            {match.status === 'live' && (
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                <span className="text-sm">LIVE</span>
              </div>
            )}
          </div>
          
          <div className="flex items-center gap-4">
            <button
              onClick={loadMatchData}
              className="flex items-center gap-2 bg-white/20 px-4 py-2 rounded-lg hover:bg-white/30"
            >
              <FaSync />
              Refresh
            </button>
            
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={autoRefresh}
                onChange={(e) => setAutoRefresh(e.target.checked)}
                className="rounded"
              />
              <span className="text-sm">Auto-refresh (10s)</span>
            </label>
          </div>
        </div>
      </div>

      {lastUpdated && (
        <div className="text-sm text-gray-500 mb-4 text-right">
          Last updated: {lastUpdated.toLocaleTimeString()}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Score Panel */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-xl shadow-md p-6 mb-6">
            {/* Inning Info */}
            <div className="mb-8">
              <div className="flex justify-between items-center mb-4">
                    <h2 className="text-2xl font-bold flex items-center gap-2">
                    <FaBaseballBall className="text-yellow-500" />
                    {innings?.batting_team_name} - {innings?.inning_number === 2 ? '2nd' : '1st'} Innings
                    </h2>
                <div className="text-right">
                  <div className="text-2xl font-bold">
                    {innings?.total_runs || 0}/{innings?.total_wickets || 0}
                  </div>
                  <div className="text-gray-600">
                    {innings?.total_overs || 0} overs
                  </div>
                </div>
              </div>
              
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-blue-50 p-4 rounded-lg">
                  <div className="text-sm text-gray-600">Run Rate</div>
                  <div className="text-2xl font-bold">
                    {innings?.total_runs ? (innings.total_runs / (innings.total_overs || 1)).toFixed(2) : '0.00'}
                  </div>
                </div>
                <div className="bg-green-50 p-4 rounded-lg">
                  <div className="text-sm text-gray-600">Required Rate</div>
                  <div className="text-2xl font-bold">-</div>
                </div>
                <div className="bg-yellow-50 p-4 rounded-lg">
                  <div className="text-sm text-gray-600">Extras</div>
                  <div className="text-2xl font-bold">
                    {innings?.extras ? Object.values(JSON.parse(innings.extras)).reduce((a, b) => a + b, 0) : 0}
                  </div>
                </div>
                <div className="bg-red-50 p-4 rounded-lg">
                  <div className="text-sm text-gray-600">Balls Remaining</div>
                  <div className="text-2xl font-bold">
                    {match.overs_per_innings ? Math.max(0, match.overs_per_innings * 6 - (innings?.total_overs || 0) * 10) : 0}
                  </div>
                </div>
              </div>
            </div>

            {/* Batting Stats */}
            <div className="mb-8">
              <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                <FaUsers />
                Batting
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left">Batter</th>
                      <th className="px-4 py-3 text-left">R</th>
                      <th className="px-4 py-3 text-left">B</th>
                      <th className="px-4 py-3 text-left">4s</th>
                      <th className="px-4 py-3 text-left">6s</th>
                      <th className="px-4 py-3 text-left">SR</th>
                      <th className="px-4 py-3 text-left">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {battingStats?.map((player, index) => (
                      <tr key={index} className="hover:bg-gray-50">
                        <td className="px-4 py-3">
                          <div className="font-medium">{player.name}</div>
                          <div className="text-sm text-gray-500">#{player.jersey_number}</div>
                        </td>
                        <td className="px-4 py-3 font-bold">{player.runs || 0}</td>
                        <td className="px-4 py-3">{player.balls_faced || 0}</td>
                        <td className="px-4 py-3">-</td>
                        <td className="px-4 py-3">-</td>
                        <td className="px-4 py-3">
                          {player.balls_faced ? ((player.runs / player.balls_faced) * 100).toFixed(1) : '0.0'}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-1 text-xs rounded-full ${
                            player.out 
                              ? 'bg-red-100 text-red-800'
                              : 'bg-green-100 text-green-800'
                          }`}>
                            {player.out ? 'Out' : 'Batting'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Bowling Stats */}
            <div>
              <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                <FaChartLine />
                Bowling
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left">Bowler</th>
                      <th className="px-4 py-3 text-left">O</th>
                      <th className="px-4 py-3 text-left">M</th>
                      <th className="px-4 py-3 text-left">R</th>
                      <th className="px-4 py-3 text-left">W</th>
                      <th className="px-4 py-3 text-left">ER</th>
                      <th className="px-4 py-3 text-left">WD</th>
                      <th className="px-4 py-3 text-left">NB</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {bowlingStats?.map((bowler, index) => (
                      <tr key={index} className="hover:bg-gray-50">
                        <td className="px-4 py-3">
                          <div className="font-medium">{bowler.name}</div>
                          <div className="text-sm text-gray-500">#{bowler.jersey_number}</div>
                        </td>
                        <td className="px-4 py-3">{(bowler.balls_bowled / 6).toFixed(1)}</td>
                        <td className="px-4 py-3">0</td>
                        <td className="px-4 py-3">{bowler.runs_given || 0}</td>
                        <td className="px-4 py-3 font-bold">{bowler.wickets || 0}</td>
                        <td className="px-4 py-3">
                          {bowler.balls_bowled ? ((bowler.runs_given / bowler.balls_bowled) * 6).toFixed(2) : '0.00'}
                        </td>
                        <td className="px-4 py-3">{bowler.wides || 0}</td>
                        <td className="px-4 py-3">{bowler.no_balls || 0}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        {/* Side Panel */}
        <div>
          {/* Recent Balls */}
          <div className="bg-white rounded-xl shadow-md p-6 mb-6">
            <h3 className="text-xl font-bold mb-4">Recent Balls</h3>
            <div className="space-y-3">
              {recentBalls?.map((ball, index) => (
                <div key={index} className="flex items-center justify-between py-2 border-b last:border-0">
                  <div className="flex items-center gap-4">
                    <div className="font-mono bg-gray-100 px-3 py-1 rounded">
                      {ball.over_number}.{Math.floor(ball.ball_number)}
                    </div>
                    <div className="text-sm text-gray-600">
                      {ball.batter_name} to {ball.bowler_name}
                    </div>
                  </div>
                  <div className={`px-3 py-1 rounded-lg font-bold ${
                    ball.wicket && JSON.parse(ball.wicket).type
                      ? 'bg-red-100 text-red-800'
                      : ball.runs >= 4
                      ? 'bg-green-100 text-green-800'
                      : ball.runs > 0
                      ? 'bg-blue-100 text-blue-800'
                      : 'bg-gray-100 text-gray-800'
                  }`}>
                    {ball.wicket && JSON.parse(ball.wicket).type ? 'W' : ball.runs}
                    {ball.extras && JSON.parse(ball.extras).type && (
                      <sup className="text-xs ml-1">
                        {JSON.parse(ball.extras).type[0].toUpperCase()}
                      </sup>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Match Info */}
          <div className="bg-white rounded-xl shadow-md p-6 mb-6">
            <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
              <FaTrophy />
              Match Info
            </h3>
            <div className="space-y-3">
              <div>
                <p className="text-sm text-gray-600">Format</p>
                <p className="font-medium">{match.match_type?.toUpperCase()} • {match.overs_per_innings} overs</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Venue</p>
                <p className="font-medium">{match.venue}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Date & Time</p>
                <p className="font-medium">{match.match_date} {match.start_time}</p>
              </div>
              {match.toss_winner && (
                <div>
                  <p className="text-sm text-gray-600">Toss</p>
                  <p className="font-medium">
                    {match.toss_winner === match.team1_id ? match.team1_name : match.team2_name} won, chose to {match.toss_decision}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Share Match */}
          <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl shadow p-6">
            <h3 className="text-lg font-bold mb-2">Share This Match</h3>
            <p className="text-gray-600 text-sm mb-4">
              Share the match link with others to watch live
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                readOnly
                value={window.location.href}
                className="flex-1 px-3 py-2 border rounded text-sm"
              />
              <button
                onClick={() => {
                  navigator.clipboard.writeText(window.location.href)
                  toast.success('Link copied!')
                }}
                className="bg-blue-600 text-white px-4 py-2 rounded text-sm hover:bg-blue-700"
              >
                Copy
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Live Commentary (if any) */}
      {recentUpdate && (
        <div className="mt-6 bg-white rounded-xl shadow-md p-6">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
            <h3 className="text-lg font-bold">Live Update</h3>
          </div>
          <div className="flex items-center gap-4 p-4 bg-blue-50 rounded-lg">
            <div className="text-2xl font-bold">
              Over {recentUpdate.over}.{recentUpdate.ball}
            </div>
            <div className="text-lg">
              {recentUpdate.runs} {recentUpdate.runs === 1 ? 'run' : 'runs'}
              {recentUpdate.wicket && ` & wicket!`}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default LiveViewer