import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useMatch } from '../context/MatchContext'
//import { FaCricketBall, FaUndo, FaSave, FaPlay } from 'react-icons/fa'
import { FaBaseballBall, FaUndo, FaSave, FaPlay } from 'react-icons/fa'
import toast from 'react-hot-toast'

const LiveScorer = () => {
  const { matchId } = useParams()
  const navigate = useNavigate()
  const { 
    connectWebSocket, 
    fetchMatchData, 
    recordBall, 
    startMatch,
    completeMatch 
  } = useMatch()
  
  const [match, setMatch] = useState(null)
  const [loading, setLoading] = useState(true)
  const [showTossModal, setShowTossModal] = useState(false)
  const [showCompleteModal, setShowCompleteModal] = useState(false)
  
  // Ball recording state
  const [ballData, setBallData] = useState({
    over: 0,
    ball: 1,
    batterId: '',
    nonStrikerId: '',
    bowlerId: '',
    runs: 0,
    extras: {},
    wicket: {},
    commentary: ''
  })
  
  const [players, setPlayers] = useState({
    team1: [],
    team2: []
  })
  
  const [tossData, setTossData] = useState({
    tossWinner: '',
    tossDecision: 'bat',
    battingTeamId: '',
    bowlingTeamId: ''
  })
  
  const [resultData, setResultData] = useState({
    winningTeamId: '',
    winningMargin: '',
    playerOfMatchId: ''
  })

  useEffect(() => {
    if (matchId) {
      loadMatchData()
      connectWebSocket(matchId)
    }
  }, [matchId])

  const loadMatchData = async () => {
    try {
      const data = await fetchMatchData(matchId)
      if (data && !data.error) {
        setMatch(data.match)
        
        // If match is scheduled, show toss modal
        if (data.match.status === 'scheduled') {
          setShowTossModal(true)
        }
        
        // Load players (in real app, fetch from API)
        // This is simplified - you'd fetch actual players from teams
        setPlayers({
          team1: [
            { id: 'player_1', name: 'Player 1', role: 'batsman' },
            { id: 'player_2', name: 'Player 2', role: 'batsman' }
          ],
          team2: [
            { id: 'player_3', name: 'Player 3', role: 'bowler' },
            { id: 'player_4', name: 'Player 4', role: 'bowler' }
          ]
        })
      }
    } catch (error) {
      toast.error('Failed to load match data')
    } finally {
      setLoading(false)
    }
  }

  const handleStartMatch = async () => {
    if (!tossData.tossWinner || !tossData.battingTeamId || !tossData.bowlingTeamId) {
      toast.error('Please select toss winner and teams')
      return
    }
    
    const success = await startMatch(matchId, tossData)
    if (success) {
      setShowTossModal(false)
      loadMatchData()
    }
  }

  const handleRecordBall = async () => {
    if (!ballData.batterId || !ballData.bowlerId) {
      toast.error('Please select batter and bowler')
      return
    }
    
    const success = await recordBall(matchId, ballData)
    if (success) {
      // Reset for next ball
      if (ballData.ball === 6) {
        setBallData(prev => ({
          ...prev,
          over: prev.over + 1,
          ball: 1,
          runs: 0,
          extras: {},
          wicket: {}
        }))
      } else {
        setBallData(prev => ({
          ...prev,
          ball: prev.ball + 1,
          runs: 0,
          extras: {},
          wicket: {}
        }))
      }
      
      // Refresh match data
      setTimeout(loadMatchData, 500)
    }
  }

  const handleCompleteMatch = async () => {
    if (!resultData.winningTeamId) {
      toast.error('Please select winning team')
      return
    }
    
    const success = await completeMatch(matchId, resultData)
    if (success) {
      setShowCompleteModal(false)
      toast.success('Match completed!')
      navigate('/matches')
    }
  }

  const handleRunsClick = (runs) => {
    setBallData(prev => ({ ...prev, runs }))
  }

  const handleExtraClick = (type) => {
    setBallData(prev => ({
      ...prev,
      extras: { type, runs: type === 'wide' || type === 'noball' ? 1 : 0 }
    }))
  }

  const handleWicketClick = (type) => {
    setBallData(prev => ({
      ...prev,
      wicket: { type }
    }))
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (!match) {
    return (
      <div className="text-center py-12">
        <h2 className="text-2xl font-bold text-gray-700 mb-4">Match not found</h2>
        <button
          onClick={() => navigate('/matches')}
          className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700"
        >
          Back to Matches
        </button>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto">
      {/* Match Header */}
      <div className="bg-white rounded-xl shadow-md p-6 mb-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-800">
              {match.team1_name} vs {match.team2_name}
            </h1>
            <p className="text-gray-600">
              Match #{match.match_number} • {match.venue} • {match.match_date}
            </p>
          </div>
          
          <div className="text-right">
            <div className="text-4xl font-bold">
              {match.total_runs || 0}<span className="text-red-600">/{match.total_wickets || 0}</span>
            </div>
            <p className="text-gray-600">
              {match.total_overs || 0} overs • RR: {match.total_runs ? (match.total_runs / (match.total_overs || 1)).toFixed(2) : '0.00'}
            </p>
          </div>
        </div>
        
        <div className="mt-4 flex justify-between items-center">
          <div>
            <span className={`px-4 py-2 rounded-full font-medium ${
              match.status === 'live' 
                ? 'bg-green-100 text-green-800'
                : match.status === 'completed'
                ? 'bg-gray-100 text-gray-800'
                : 'bg-yellow-100 text-yellow-800'
            }`}>
              {match.status.toUpperCase()}
            </span>
          </div>
          
          {match.status === 'live' && (
            <button
              onClick={() => setShowCompleteModal(true)}
              className="bg-red-600 text-white px-6 py-2 rounded-lg hover:bg-red-700"
            >
              Complete Match
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Scorer Panel */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-xl shadow-md p-6">
            <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold flex items-center gap-2">
                <FaBaseballBall className="text-yellow-500" />
                Score Ball
                </h2>
              <div className="text-xl font-mono bg-gray-100 px-4 py-2 rounded">
                {ballData.over}.{ballData.ball}
              </div>
            </div>

            {/* Player Selection */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Batter
                </label>
                <select
                  value={ballData.batterId}
                  onChange={(e) => setBallData({...ballData, batterId: e.target.value})}
                  className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select Batter</option>
                  {players.team1.concat(players.team2).map(player => (
                    <option key={player.id} value={player.id}>
                      {player.name} ({player.role})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Bowler
                </label>
                <select
                  value={ballData.bowlerId}
                  onChange={(e) => setBallData({...ballData, bowlerId: e.target.value})}
                  className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select Bowler</option>
                  {players.team1.concat(players.team2).map(player => (
                    <option key={player.id} value={player.id}>
                      {player.name} ({player.role})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Runs Selection */}
            <div className="mb-8">
              <label className="block text-sm font-medium text-gray-700 mb-4">
                Runs
              </label>
              <div className="grid grid-cols-4 md:grid-cols-7 gap-3">
                {[0, 1, 2, 3, 4, 5, 6].map(runs => (
                  <button
                    key={runs}
                    onClick={() => handleRunsClick(runs)}
                    className={`py-4 text-xl font-bold rounded-lg transition ${
                      ballData.runs === runs
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-100 hover:bg-gray-200'
                    }`}
                  >
                    {runs}
                  </button>
                ))}
              </div>
            </div>

            {/* Extras & Wickets */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-4">
                  Extras
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {['wide', 'noball', 'bye', 'legbye'].map(type => (
                    <button
                      key={type}
                      onClick={() => handleExtraClick(type)}
                      className={`py-3 rounded-lg font-medium ${
                        ballData.extras.type === type
                          ? 'bg-yellow-600 text-white'
                          : 'bg-yellow-100 hover:bg-yellow-200'
                      }`}
                    >
                      {type.charAt(0).toUpperCase() + type.slice(1)}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-4">
                  Wicket
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {['bowled', 'caught', 'lbw', 'runout', 'stumped'].map(type => (
                    <button
                      key={type}
                      onClick={() => handleWicketClick(type)}
                      className={`py-3 rounded-lg font-medium ${
                        ballData.wicket.type === type
                          ? 'bg-red-600 text-white'
                          : 'bg-red-100 hover:bg-red-200'
                      }`}
                    >
                      {type.charAt(0).toUpperCase() + type.slice(1)}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Commentary */}
            <div className="mb-8">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Commentary (Optional)
              </label>
              <input
                type="text"
                value={ballData.commentary}
                onChange={(e) => setBallData({...ballData, commentary: e.target.value})}
                className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="e.g., Great shot! or Clean bowled!"
              />
            </div>

            {/* Action Buttons */}
            <div className="flex justify-between">
              <button
                onClick={() => setBallData({
                  ...ballData,
                  runs: 0,
                  extras: {},
                  wicket: {}
                })}
                className="flex items-center gap-2 px-6 py-3 bg-gray-100 rounded-lg hover:bg-gray-200"
              >
                <FaUndo />
                Clear
              </button>
              
              <button
                onClick={handleRecordBall}
                className="flex items-center gap-2 px-8 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 text-lg font-semibold"
              >
                <FaSave />
                Record Ball
              </button>
            </div>
          </div>
        </div>

        {/* Recent Balls Panel */}
        <div>
          <div className="bg-white rounded-xl shadow-md p-6 mb-6">
            <h3 className="text-lg font-bold mb-4">Recent Balls</h3>
            <div className="space-y-2">
              {match.recentBalls?.map((ball, index) => (
                <div key={index} className="flex justify-between items-center py-2 border-b">
                  <div className="font-mono">
                    {ball.over_number}.{Math.floor(ball.ball_number)}
                  </div>
                  <div className={`px-3 py-1 rounded ${
                    ball.wicket && Object.keys(ball.wicket).length > 0
                      ? 'bg-red-100 text-red-800'
                      : ball.runs >= 4
                      ? 'bg-green-100 text-green-800'
                      : ball.runs > 0
                      ? 'bg-blue-100 text-blue-800'
                      : 'bg-gray-100 text-gray-800'
                  }`}>
                    {ball.wicket ? 'W' : ball.runs}
                  </div>
                  <div className="text-sm text-gray-600">
                    {ball.batter_name} to {ball.bowler_name}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Match Info */}
          <div className="bg-white rounded-xl shadow-md p-6">
            <h3 className="text-lg font-bold mb-4">Match Info</h3>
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
        </div>
      </div>

      {/* Toss Modal */}
      {showTossModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl">
            <div className="p-8">
              <h2 className="text-2xl font-bold mb-2">Start Match</h2>
              <p className="text-gray-600 mb-6">Enter toss details to begin the match</p>

              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Toss Winner
                  </label>
                  <div className="grid grid-cols-2 gap-4">
                    <button
                      onClick={() => {
                        setTossData({
                          ...tossData,
                          tossWinner: match.team1_id,
                          battingTeamId: tossData.tossDecision === 'bat' ? match.team1_id : match.team2_id,
                          bowlingTeamId: tossData.tossDecision === 'bat' ? match.team2_id : match.team1_id
                        })
                      }}
                      className={`py-3 rounded-lg border-2 ${
                        tossData.tossWinner === match.team1_id
                          ? 'border-blue-600 bg-blue-50'
                          : 'border-gray-300 hover:border-blue-400'
                      }`}
                    >
                      {match.team1_name}
                    </button>
                    <button
                      onClick={() => {
                        setTossData({
                          ...tossData,
                          tossWinner: match.team2_id,
                          battingTeamId: tossData.tossDecision === 'bat' ? match.team2_id : match.team1_id,
                          bowlingTeamId: tossData.tossDecision === 'bat' ? match.team1_id : match.team2_id
                        })
                      }}
                      className={`py-3 rounded-lg border-2 ${
                        tossData.tossWinner === match.team2_id
                          ? 'border-blue-600 bg-blue-50'
                          : 'border-gray-300 hover:border-blue-400'
                      }`}
                    >
                      {match.team2_name}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Decision
                  </label>
                  <div className="grid grid-cols-2 gap-4">
                    <button
                      onClick={() => {
                        const battingId = tossData.tossWinner || match.team1_id
                        const bowlingId = battingId === match.team1_id ? match.team2_id : match.team1_id
                        setTossData({
                          ...tossData,
                          tossDecision: 'bat',
                          battingTeamId: battingId,
                          bowlingTeamId: bowlingId
                        })
                      }}
                      className={`py-3 rounded-lg border-2 ${
                        tossData.tossDecision === 'bat'
                          ? 'border-green-600 bg-green-50'
                          : 'border-gray-300 hover:border-green-400'
                      }`}
                    >
                      Bat First
                    </button>
                    <button
                      onClick={() => {
                        const bowlingId = tossData.tossWinner || match.team1_id
                        const battingId = bowlingId === match.team1_id ? match.team2_id : match.team1_id
                        setTossData({
                          ...tossData,
                          tossDecision: 'field',
                          battingTeamId: battingId,
                          bowlingTeamId: bowlingId
                        })
                      }}
                      className={`py-3 rounded-lg border-2 ${
                        tossData.tossDecision === 'field'
                          ? 'border-green-600 bg-green-50'
                          : 'border-gray-300 hover:border-green-400'
                      }`}
                    >
                      Field First
                    </button>
                  </div>
                </div>

                {tossData.battingTeamId && (
                  <div className="bg-blue-50 p-4 rounded-lg">
                    <p className="font-medium">
                      {tossData.battingTeamId === match.team1_id ? match.team1_name : match.team2_name} will bat first
                    </p>
                    <p className="text-sm text-gray-600 mt-1">
                      {tossData.bowlingTeamId === match.team1_id ? match.team1_name : match.team2_name} will bowl first
                    </p>
                  </div>
                )}
              </div>

              <div className="flex justify-end space-x-3 mt-8 pt-6 border-t">
                <button
                  onClick={() => navigate('/matches')}
                  className="px-6 py-2 border rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleStartMatch}
                  disabled={!tossData.tossWinner}
                  className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <FaPlay className="inline mr-2" />
                  Start Match
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Complete Match Modal */}
      {showCompleteModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl">
            <div className="p-8">
              <h2 className="text-2xl font-bold mb-2">Complete Match</h2>
              <p className="text-gray-600 mb-6">Enter match result details</p>

              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Winning Team
                  </label>
                  <div className="grid grid-cols-2 gap-4">
                    <button
                      onClick={() => setResultData({...resultData, winningTeamId: match.team1_id})}
                      className={`py-3 rounded-lg border-2 ${
                        resultData.winningTeamId === match.team1_id
                          ? 'border-green-600 bg-green-50'
                          : 'border-gray-300 hover:border-green-400'
                      }`}
                    >
                      {match.team1_name}
                    </button>
                    <button
                      onClick={() => setResultData({...resultData, winningTeamId: match.team2_id})}
                      className={`py-3 rounded-lg border-2 ${
                        resultData.winningTeamId === match.team2_id
                          ? 'border-green-600 bg-green-50'
                          : 'border-gray-300 hover:border-green-400'
                      }`}
                    >
                      {match.team2_name}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Winning Margin
                  </label>
                  <input
                    type="text"
                    value={resultData.winningMargin}
                    onChange={(e) => setResultData({...resultData, winningMargin: e.target.value})}
                    className="w-full px-4 py-3 border rounded-lg"
                    placeholder="e.g., 5 wickets, 24 runs"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Player of the Match
                  </label>
                  <select
                    value={resultData.playerOfMatchId}
                    onChange={(e) => setResultData({...resultData, playerOfMatchId: e.target.value})}
                    className="w-full px-4 py-3 border rounded-lg"
                  >
                    <option value="">Select Player</option>
                    {players.team1.concat(players.team2).map(player => (
                      <option key={player.id} value={player.id}>
                        {player.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex justify-end space-x-3 mt-8 pt-6 border-t">
                <button
                  onClick={() => setShowCompleteModal(false)}
                  className="px-6 py-2 border rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCompleteMatch}
                  className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
                >
                  Complete Match
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default LiveScorer