import { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { useMatch } from '../context/MatchContext'
import { FaPlus, FaEdit, FaTrash, FaUsers, FaTrophy, FaCalendarAlt } from 'react-icons/fa'
import toast from 'react-hot-toast'

const Tournaments = () => {
  const { id } = useParams()
  const { createTournament, getTournaments, getTeams } = useMatch()
  const [tournaments, setTournaments] = useState([])
  const [teams, setTeams] = useState([])
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [loading, setLoading] = useState(true)
  
  const [newTournament, setNewTournament] = useState({
    name: '',
    description: '',
    format: 'league',
    startDate: '',
    endDate: '',
    createdBy: 'admin'
  })

  useEffect(() => {
    loadTournaments()
    if (id) {
      loadTeams(id)
    }
  }, [id])

  const loadTournaments = async () => {
    try {
      const data = await getTournaments()
      setTournaments(data)
    } catch (error) {
      toast.error('Failed to load tournaments')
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

  const handleCreateTournament = async (e) => {
    e.preventDefault()
    
    if (!newTournament.name || !newTournament.startDate || !newTournament.endDate) {
      toast.error('Please fill all required fields')
      return
    }
    
    const tournamentId = await createTournament(newTournament)
    if (tournamentId) {
      setShowCreateForm(false)
      setNewTournament({
        name: '',
        description: '',
        format: 'league',
        startDate: '',
        endDate: '',
        createdBy: 'admin'
      })
      loadTournaments()
    }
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
          <h1 className="text-3xl font-bold text-gray-800">Tournaments</h1>
          <p className="text-gray-600">Manage cricket tournaments and leagues</p>
        </div>
        
        <button
          onClick={() => setShowCreateForm(true)}
          className="flex items-center space-x-2 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition"
        >
          <FaPlus />
          <span>New Tournament</span>
        </button>
      </div>

      {/* Create Tournament Modal */}
      {showCreateForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold">Create Tournament</h2>
                <button
                  onClick={() => setShowCreateForm(false)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleCreateTournament}>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Tournament Name *
                    </label>
                    <input
                      type="text"
                      value={newTournament.name}
                      onChange={(e) => setNewTournament({...newTournament, name: e.target.value})}
                      className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="e.g., Premier League 2024"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Description
                    </label>
                    <textarea
                      value={newTournament.description}
                      onChange={(e) => setNewTournament({...newTournament, description: e.target.value})}
                      className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      rows="3"
                      placeholder="Tournament details..."
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Format *
                      </label>
                      <select
                        value={newTournament.format}
                        onChange={(e) => setNewTournament({...newTournament, format: e.target.value})}
                        className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      >
                        <option value="league">League</option>
                        <option value="knockout">Knockout</option>
                        <option value="group_stage">Group Stage + Playoffs</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Organizer
                      </label>
                      <input
                        type="text"
                        value={newTournament.createdBy}
                        onChange={(e) => setNewTournament({...newTournament, createdBy: e.target.value})}
                        className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        placeholder="Your name or organization"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Start Date *
                      </label>
                      <input
                        type="date"
                        value={newTournament.startDate}
                        onChange={(e) => setNewTournament({...newTournament, startDate: e.target.value})}
                        className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        End Date *
                      </label>
                      <input
                        type="date"
                        value={newTournament.endDate}
                        onChange={(e) => setNewTournament({...newTournament, endDate: e.target.value})}
                        className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        required
                      />
                    </div>
                  </div>
                </div>

                <div className="flex justify-end space-x-3 mt-8 pt-6 border-t">
                  <button
                    type="button"
                    onClick={() => setShowCreateForm(false)}
                    className="px-6 py-2 border rounded-lg hover:bg-gray-50 transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
                  >
                    Create Tournament
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Tournaments Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {tournaments.map((tournament) => (
          <div key={tournament.id} className="bg-white rounded-xl shadow-md overflow-hidden hover:shadow-lg transition">
            <div className="p-6">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-xl font-bold text-gray-800">{tournament.name}</h3>
                  <p className="text-gray-600 text-sm mt-1">{tournament.description}</p>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                  tournament.status === 'ongoing' 
                    ? 'bg-green-100 text-green-800'
                    : tournament.status === 'completed'
                    ? 'bg-gray-100 text-gray-800'
                    : 'bg-blue-100 text-blue-800'
                }`}>
                  {tournament.status?.toUpperCase()}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-600">{tournament.team_count || 0}</div>
                  <div className="text-sm text-gray-600">Teams</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-600">{tournament.match_count || 0}</div>
                  <div className="text-sm text-gray-600">Matches</div>
                </div>
              </div>

              <div className="space-y-2 text-sm text-gray-600">
                <div className="flex items-center space-x-2">
                  <FaCalendarAlt className="text-gray-400" />
                  <span>{tournament.start_date} to {tournament.end_date}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <FaUsers className="text-gray-400" />
                  <span>Format: {tournament.format}</span>
                </div>
              </div>

              <div className="flex justify-between mt-6 pt-4 border-t">
                <button className="flex items-center space-x-2 text-blue-600 hover:text-blue-800">
                  <FaEdit />
                  <span>Edit</span>
                </button>
                <button className="flex items-center space-x-2 text-red-600 hover:text-red-800">
                  <FaTrash />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {tournaments.length === 0 && !showCreateForm && (
        <div className="text-center py-12 bg-white rounded-xl shadow">
          <FaTrophy className="text-5xl text-gray-300 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-700 mb-2">No tournaments yet</h3>
          <p className="text-gray-500 mb-6">Create your first tournament to get started</p>
          <button
            onClick={() => setShowCreateForm(true)}
            className="inline-flex items-center space-x-2 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition"
          >
            <FaPlus />
            <span>Create Tournament</span>
          </button>
        </div>
      )}
    </div>
  )
}

export default Tournaments