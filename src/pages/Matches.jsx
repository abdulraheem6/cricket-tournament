import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useMatch } from '../context/MatchContext'
//import { FaPlus, FaPlay, FaEye, FaCalendarAlt, FaUsers, FaCricketBall } from 'react-icons/fa'
import { FaPlus, FaPlay, FaEye, FaCalendarAlt, FaUsers, FaBaseballBall } from 'react-icons/fa'
import toast from 'react-hot-toast'

const Matches = () => {
  const { getActiveMatches, getTournaments, getTeams, createMatch } = useMatch()
  const [matches, setMatches] = useState([])
  const [tournaments, setTournaments] = useState([])
  const [teams, setTeams] = useState([])
  const [loading, setLoading] = useState(true)
  const [showCreateMatch, setShowCreateMatch] = useState(false)
  const [selectedTournament, setSelectedTournament] = useState('')
  
  const [newMatch, setNewMatch] = useState({
    tournamentId: '',
    team1Id: '',
    team2Id: '',
    venue: '',
    matchDate: '',
    startTime: '14:00',
    matchType: 't20',
    overs: 20
  })

  useEffect(() => {
    loadData()
  }, [])

  useEffect(() => {
    if (selectedTournament) {
      loadTeams(selectedTournament)
    }
  }, [selectedTournament])

  const loadData = async () => {
    try {
      const [matchesData, tournamentsData] = await Promise.all([
        getActiveMatches(),
        getTournaments()
      ])
      setMatches(matchesData)
      setTournaments(tournamentsData)
    } catch (error) {
      toast.error('Failed to load data')
    } finally {
      setLoading(false)
    }
  }

  const loadTeams = async (tournamentId) => {
    try {
      const data = await getTeams(tournamentId)
      setTeams(data)
    } catch (error) {
      console.error('Failed to load teams')
    }
  }

  const handleCreateMatch = async (e) => {
    e.preventDefault()
    
    if (!newMatch.tournamentId || !newMatch.team1Id || !newMatch.team2Id || !newMatch.matchDate) {
      toast.error('Please fill all required fields')
      return
    }
    
    if (newMatch.team1Id === newMatch.team2Id) {
      toast.error('Team 1 and Team 2 cannot be the same')
      return
    }
    
    const matchId = await createMatch(newMatch.tournamentId, newMatch)
    if (matchId) {
      setShowCreateMatch(false)
      setNewMatch({
        tournamentId: '',
        team1Id: '',
        team2Id: '',
        venue: '',
        matchDate: '',
        startTime: '14:00',
        matchType: 't20',
        overs: 20
      })
      setSelectedTournament('')
      loadData()
    }
  }

  const handleTournamentChange = (tournamentId) => {
    setSelectedTournament(tournamentId)
    setNewMatch(prev => ({ ...prev, tournamentId }))
    setTeams([])
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div>
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Matches</h1>
          <p className="text-gray-600">Schedule and manage cricket matches</p>
        </div>
        
        <button
          onClick={() => setShowCreateMatch(true)}
          className="flex items-center space-x-2 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition"
        >
          <FaPlus />
          <span>Schedule Match</span>
        </button>
      </div>

      {/* Create Match Modal */}
      {showCreateMatch && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold">Schedule New Match</h2>
                <button
                  onClick={() => setShowCreateMatch(false)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleCreateMatch}>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Tournament *
                    </label>
                    <select
                      value={selectedTournament}
                      onChange={(e) => handleTournamentChange(e.target.value)}
                      className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                      required
                    >
                      <option value="">Select Tournament</option>
                      {tournaments.map(tournament => (
                        <option key={tournament.id} value={tournament.id}>
                          {tournament.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Team 1 *
                      </label>
                      <select
                        value={newMatch.team1Id}
                        onChange={(e) => setNewMatch({...newMatch, team1Id: e.target.value})}
                        className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                        required
                        disabled={!selectedTournament}
                      >
                        <option value="">Select Team 1</option>
                        {teams.map(team => (
                          <option key={team.id} value={team.id}>
                            {team.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Team 2 *
                      </label>
                      <select
                        value={newMatch.team2Id}
                        onChange={(e) => setNewMatch({...newMatch, team2Id: e.target.value})}
                        className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                        required
                        disabled={!selectedTournament}
                      >
                        <option value="">Select Team 2</option>
                        {teams.map(team => (
                          <option key={team.id} value={team.id}>
                            {team.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Venue
                    </label>
                    <input
                      type="text"
                      value={newMatch.venue}
                      onChange={(e) => setNewMatch({...newMatch, venue: e.target.value})}
                      className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                      placeholder="e.g., Wankhede Stadium"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Match Date *
                      </label>
                      <input
                        type="date"
                        value={newMatch.matchDate}
                        onChange={(e) => setNewMatch({...newMatch, matchDate: e.target.value})}
                        className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Start Time
                      </label>
                      <input
                        type="time"
                        value={newMatch.startTime}
                        onChange={(e) => setNewMatch({...newMatch, startTime: e.target.value})}
                        className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Match Type
                      </label>
                      <select
                        value={newMatch.matchType}
                        onChange={(e) => setNewMatch({...newMatch, matchType: e.target.value})}
                        className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="t20">T20</option>
                        <option value="odi">ODI</option>
                        <option value="test">Test</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Overs per Innings
                      </label>
                      <input
                        type="number"
                        value={newMatch.overs}
                        onChange={(e) => setNewMatch({...newMatch, overs: parseInt(e.target.value) || 20})}
                        className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                        min="1"
                        max="50"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex justify-end space-x-3 mt-8 pt-6 border-t">
                  <button
                    type="button"
                    onClick={() => setShowCreateMatch(false)}
                    className="px-6 py-2 border rounded-lg hover:bg-gray-50 transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
                  >
                    Schedule Match
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Matches Tabs */}
      <div className="mb-6">
        <div className="flex space-x-1 border-b">
          <button className="px-4 py-3 font-medium border-b-2 border-blue-600 text-blue-600">
            All Matches ({matches.length})
          </button>
          <button className="px-4 py-3 font-medium text-gray-600 hover:text-blue-600">
            Live ({matches.filter(m => m.status === 'live').length})
          </button>
          <button className="px-4 py-3 font-medium text-gray-600 hover:text-blue-600">
            Upcoming ({matches.filter(m => m.status === 'scheduled').length})
          </button>
          <button className="px-4 py-3 font-medium text-gray-600 hover:text-blue-600">
            Completed ({matches.filter(m => m.status === 'completed').length})
          </button>
        </div>
      </div>

      {/* Matches List */}
      {matches.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-xl shadow">
          <FaCalendarAlt className="text-5xl text-gray-300 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-700 mb-2">No matches scheduled</h3>
          <p className="text-gray-500 mb-6">Schedule your first match to get started</p>
          <button
            onClick={() => setShowCreateMatch(true)}
            className="inline-flex items-center space-x-2 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition"
          >
            <FaPlus />
            <span>Schedule Match</span>
          </button>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-md overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Match
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Tournament
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Date & Time
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Score
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {matches.map((match) => (
                <tr key={match.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="font-medium text-gray-900">
                        {match.team1_name} vs {match.team2_name}
                      </div>
                      <div className="text-sm text-gray-500">
                        #{match.match_number} • {match.venue}
                      </div>
                    </div>
                  </td>
                  
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <FaTrophy className="text-yellow-500 mr-2" />
                      <span className="text-sm text-gray-900">
                        {match.tournament_id ? 'Tournament Match' : 'Friendly'}
                      </span>
                    </div>
                  </td>
                  
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{match.match_date}</div>
                    <div className="text-sm text-gray-500">{match.start_time}</div>
                  </td>
                  
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${
                      match.status === 'live' 
                        ? 'bg-green-100 text-green-800'
                        : match.status === 'completed'
                        ? 'bg-gray-100 text-gray-800'
                        : 'bg-yellow-100 text-yellow-800'
                    }`}>
                      {match.status.toUpperCase()}
                    </span>
                  </td>
                  
                  <td className="px-6 py-4 whitespace-nowrap">
                    {match.status === 'live' ? (
                      <div className="text-lg font-bold">
                        {match.total_runs || 0}<span className="text-red-600">/{match.total_wickets || 0}</span>
                        <div className="text-xs text-gray-500">
                          {match.total_overs || 0} overs
                        </div>
                      </div>
                    ) : match.status === 'completed' ? (
                      <div className="text-sm">
                        {match.winning_team === match.team1_id ? match.team1_name : match.team2_name} won
                      </div>
                    ) : (
                      <div className="text-sm text-gray-500">Not started</div>
                    )}
                  </td>
                  
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex space-x-2">
                      {match.status === 'scheduled' && (
                        <Link
                          to={`/scorer/${match.id}`}
                          className="inline-flex items-center px-3 py-1 bg-green-600 text-white rounded text-sm hover:bg-green-700"
                        >
                          <FaPlay className="mr-1" size={12} />
                          Start
                        </Link>
                      )}
                      
                      {match.status === 'live' && (
                        <>
                          <Link
                            to={`/scorer/${match.id}`}
                            className="inline-flex items-center px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700"
                          >
                            <FaBaseballBall className="mr-1" size={12} />
                            Score
                          </Link>
                          <Link
                            to={`/match/${match.id}`}
                            className="inline-flex items-center px-3 py-1 border border-gray-300 rounded text-sm hover:bg-gray-50"
                          >
                            <FaEye className="mr-1" size={12} />
                            View
                          </Link>
                        </>
                      )}
                      
                      {match.status === 'completed' && (
                        <Link
                          to={`/match/${match.id}`}
                          className="inline-flex items-center px-3 py-1 border border-gray-300 rounded text-sm hover:bg-gray-50"
                        >
                          <FaEye className="mr-1" size={12} />
                          View
                        </Link>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export default Matches