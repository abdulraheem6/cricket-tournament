import { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { useMatch } from '../context/MatchContext'
import { FaPlus, FaEdit, FaTrash, FaUserPlus, FaUsers } from 'react-icons/fa'
import toast from 'react-hot-toast'

const Teams = () => {
  const { id: tournamentId } = useParams()
  const { getTeams, createTeam, addPlayers } = useMatch()
  const [teams, setTeams] = useState([])
  const [loading, setLoading] = useState(true)
  const [showCreateTeam, setShowCreateTeam] = useState(false)
  const [showAddPlayers, setShowAddPlayers] = useState(null)
  const [selectedTournament, setSelectedTournament] = useState(null)
  
  const [newTeam, setNewTeam] = useState({
    name: '',
    shortCode: '',
    tournamentId: tournamentId || ''
  })
  
  const [newPlayers, setNewPlayers] = useState([
    { name: '', jerseyNumber: '', role: 'batsman', isCaptain: false }
  ])

  useEffect(() => {
    if (tournamentId) {
      loadTeams(tournamentId)
    }
  }, [tournamentId])

  const loadTeams = async (id) => {
    try {
      const data = await getTeams(id)
      setTeams(data)
    } catch (error) {
      toast.error('Failed to load teams')
    } finally {
      setLoading(false)
    }
  }

  const handleCreateTeam = async (e) => {
    e.preventDefault()
    
    if (!newTeam.name) {
      toast.error('Team name is required')
      return
    }
    
    const teamId = await createTeam(newTeam.tournamentId || tournamentId, newTeam)
    if (teamId) {
      setShowCreateTeam(false)
      setNewTeam({ name: '', shortCode: '', tournamentId: tournamentId || '' })
      loadTeams(newTeam.tournamentId || tournamentId)
      setShowAddPlayers(teamId)
    }
  }

  const handleAddPlayer = (index, field, value) => {
    const updated = [...newPlayers]
    updated[index] = { ...updated[index], [field]: value }
    setNewPlayers(updated)
  }

  const addPlayerField = () => {
    setNewPlayers([...newPlayers, { name: '', jerseyNumber: '', role: 'batsman', isCaptain: false }])
  }

  const removePlayerField = (index) => {
    if (newPlayers.length > 1) {
      const updated = newPlayers.filter((_, i) => i !== index)
      setNewPlayers(updated)
    }
  }

  const handleSubmitPlayers = async (teamId) => {
    // Filter out empty players
    const playersToAdd = newPlayers.filter(p => p.name.trim() !== '')
    
    if (playersToAdd.length === 0) {
      toast.error('Add at least one player')
      return
    }
    
    const success = await addPlayers(teamId, playersToAdd)
    if (success) {
      setShowAddPlayers(null)
      setNewPlayers([{ name: '', jerseyNumber: '', role: 'batsman', isCaptain: false }])
      loadTeams(tournamentId)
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
          <h1 className="text-3xl font-bold text-gray-800">Teams</h1>
          <p className="text-gray-600">Manage teams and players</p>
        </div>
        
        <button
          onClick={() => setShowCreateTeam(true)}
          className="flex items-center space-x-2 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition"
        >
          <FaPlus />
          <span>New Team</span>
        </button>
      </div>

      {/* Tournament Selector (if no tournament in URL) */}
      {!tournamentId && (
        <div className="bg-white rounded-xl shadow-md p-6 mb-8">
          <h2 className="text-xl font-bold mb-4">Select Tournament</h2>
          <p className="text-gray-600 mb-4">Please select a tournament to view teams</p>
          <button
            onClick={() => window.location.href = '/tournaments'}
            className="text-blue-600 hover:text-blue-800 font-medium"
          >
            Go to Tournaments →
          </button>
        </div>
      )}

      {/* Create Team Modal */}
      {showCreateTeam && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold">Create Team</h2>
                <button
                  onClick={() => setShowCreateTeam(false)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleCreateTeam}>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Team Name *
                    </label>
                    <input
                      type="text"
                      value={newTeam.name}
                      onChange={(e) => setNewTeam({...newTeam, name: e.target.value})}
                      className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                      placeholder="e.g., Mumbai Indians"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Short Code
                    </label>
                    <input
                      type="text"
                      value={newTeam.shortCode}
                      onChange={(e) => setNewTeam({...newTeam, shortCode: e.target.value.toUpperCase()})}
                      className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                      placeholder="e.g., MI"
                      maxLength="3"
                    />
                  </div>
                </div>

                <div className="flex justify-end space-x-3 mt-8 pt-6 border-t">
                  <button
                    type="button"
                    onClick={() => setShowCreateTeam(false)}
                    className="px-6 py-2 border rounded-lg hover:bg-gray-50 transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
                  >
                    Create Team
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Add Players Modal */}
      {showAddPlayers && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold">Add Players to Team</h2>
                <button
                  onClick={() => {
                    setShowAddPlayers(null)
                    setNewPlayers([{ name: '', jerseyNumber: '', role: 'batsman', isCaptain: false }])
                  }}
                  className="text-gray-500 hover:text-gray-700"
                >
                  ✕
                </button>
              </div>

              <div className="mb-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-semibold">Players List</h3>
                  <button
                    type="button"
                    onClick={addPlayerField}
                    className="flex items-center space-x-2 text-blue-600 hover:text-blue-800"
                  >
                    <FaUserPlus />
                    <span>Add Player</span>
                  </button>
                </div>

                <div className="space-y-4">
                  {newPlayers.map((player, index) => (
                    <div key={index} className="grid grid-cols-1 md:grid-cols-12 gap-4 p-4 border rounded-lg">
                      <div className="md:col-span-4">
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Player Name *
                        </label>
                        <input
                          type="text"
                          value={player.name}
                          onChange={(e) => handleAddPlayer(index, 'name', e.target.value)}
                          className="w-full px-3 py-2 border rounded"
                          placeholder="Full name"
                          required
                        />
                      </div>
                      
                      <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Jersey #
                        </label>
                        <input
                          type="number"
                          value={player.jerseyNumber}
                          onChange={(e) => handleAddPlayer(index, 'jerseyNumber', e.target.value)}
                          className="w-full px-3 py-2 border rounded"
                          placeholder="99"
                        />
                      </div>
                      
                      <div className="md:col-span-3">
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Role
                        </label>
                        <select
                          value={player.role}
                          onChange={(e) => handleAddPlayer(index, 'role', e.target.value)}
                          className="w-full px-3 py-2 border rounded"
                        >
                          <option value="batsman">Batsman</option>
                          <option value="bowler">Bowler</option>
                          <option value="all-rounder">All-Rounder</option>
                          <option value="wicket-keeper">Wicket Keeper</option>
                        </select>
                      </div>
                      
                      <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Captain?
                        </label>
                        <div className="flex items-center h-full">
                          <input
                            type="checkbox"
                            checked={player.isCaptain}
                            onChange={(e) => handleAddPlayer(index, 'isCaptain', e.target.checked)}
                            className="h-5 w-5"
                          />
                        </div>
                      </div>
                      
                      <div className="md:col-span-1 flex items-center">
                        {newPlayers.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removePlayerField(index)}
                            className="text-red-600 hover:text-red-800"
                          >
                            <FaTrash />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end space-x-3 pt-6 border-t">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddPlayers(null)
                    setNewPlayers([{ name: '', jerseyNumber: '', role: 'batsman', isCaptain: false }])
                  }}
                  className="px-6 py-2 border rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => handleSubmitPlayers(showAddPlayers)}
                  className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                >
                  Add Players
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Teams Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {teams.map((team) => (
          <div key={team.id} className="bg-white rounded-xl shadow-md overflow-hidden hover:shadow-lg transition">
            <div className="p-6">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-xl font-bold text-gray-800">{team.name}</h3>
                  {team.short_code && (
                    <p className="text-gray-600">Code: {team.short_code}</p>
                  )}
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={() => setShowAddPlayers(team.id)}
                    className="text-blue-600 hover:text-blue-800"
                    title="Add Players"
                  >
                    <FaUserPlus />
                  </button>
                  <button className="text-gray-600 hover:text-gray-800" title="Edit">
                    <FaEdit />
                  </button>
                </div>
              </div>

              <div className="mb-4">
                <div className="flex items-center space-x-2 text-gray-600 mb-2">
                  <FaUsers />
                  <span className="font-medium">{team.players?.length || 0} Players</span>
                </div>
                
                {team.players && team.players.length > 0 && (
                  <div className="max-h-48 overflow-y-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b">
                          <th className="text-left py-2">Name</th>
                          <th className="text-left py-2">#</th>
                          <th className="text-left py-2">Role</th>
                        </tr>
                      </thead>
                      <tbody>
                        {team.players.slice(0, 5).map((player) => (
                          <tr key={player.id} className="border-b">
                            <td className="py-2">
                              {player.name}
                              {player.isCaptain && (
                                <span className="ml-2 text-xs bg-yellow-100 text-yellow-800 px-2 py-1 rounded">
                                  C
                                </span>
                              )}
                            </td>
                            <td className="py-2">{player.jerseyNumber || '-'}</td>
                            <td className="py-2">
                              <span className="px-2 py-1 text-xs rounded bg-gray-100">
                                {player.role}
                              </span>
                            </td>
                          </tr>
                        ))}
                        {team.players.length > 5 && (
                          <tr>
                            <td colSpan="3" className="py-2 text-center text-gray-500 text-sm">
                              +{team.players.length - 5} more players
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {(!team.players || team.players.length === 0) && (
                <button
                  onClick={() => setShowAddPlayers(team.id)}
                  className="w-full py-2 border-2 border-dashed border-gray-300 rounded-lg text-gray-500 hover:text-gray-700 hover:border-gray-400 transition"
                >
                  <FaUserPlus className="inline mr-2" />
                  Add Players
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {teams.length === 0 && tournamentId && (
        <div className="text-center py-12 bg-white rounded-xl shadow">
          <FaUsers className="text-5xl text-gray-300 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-700 mb-2">No teams yet</h3>
          <p className="text-gray-500 mb-6">Create your first team to get started</p>
          <button
            onClick={() => setShowCreateTeam(true)}
            className="inline-flex items-center space-x-2 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition"
          >
            <FaPlus />
            <span>Create Team</span>
          </button>
        </div>
      )}
    </div>
  )
}

export default Teams