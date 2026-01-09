import React, { createContext, useContext, useState, useCallback, useEffect } from 'react'
import toast from 'react-hot-toast'
import { FaBaseballBall } from 'react-icons/fa'

// Use relative URLs for Pages Functions
const API_BASE = import.meta.env.PROD ? '' : 'http://localhost:8788'

const MatchContext = createContext()

export const useMatch = () => useContext(MatchContext)

export const MatchProvider = ({ children }) => {
  const [matchData, setMatchData] = useState(null)
  const [lastUpdated, setLastUpdated] = useState(null)
  const [isLoading, setIsLoading] = useState(false)
  const [pollingIntervals, setPollingIntervals] = useState(new Map())

  // ==================== MATCH DATA OPERATIONS ====================

  const fetchMatchData = async (matchId) => {
    setIsLoading(true)
    try {
      const response = await fetch(`${API_BASE}/api/matches/${matchId}/score`)
      const data = await response.json()
      if (!data.error) {
        setMatchData(data)
        setLastUpdated(new Date())
        return data
      } else {
        toast.error(data.error || 'Failed to load match data')
      }
    } catch (error) {
      console.error('Error fetching match data:', error)
      toast.error('Failed to load match data')
    } finally {
      setIsLoading(false)
    }
    return null
  }

  const startPolling = useCallback((matchId, interval = 30000) => {
    // Stop any existing polling for this match
    stopPolling(matchId)

    const poll = async () => {
      try {
        await fetchMatchData(matchId)
      } catch (error) {
        console.error('Polling error:', error)
      }
    }

    // Initial poll
    poll()

    // Set up interval
    const intervalId = setInterval(poll, interval)
    
    // Store interval ID for cleanup
    setPollingIntervals(prev => new Map(prev).set(matchId, intervalId))

    // Return cleanup function
    return () => clearInterval(intervalId)
  }, [])

  const stopPolling = useCallback((matchId) => {
    const intervalId = pollingIntervals.get(matchId)
    if (intervalId) {
      clearInterval(intervalId)
      setPollingIntervals(prev => {
        const next = new Map(prev)
        next.delete(matchId)
        return next
      })
    }
  }, [pollingIntervals])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      pollingIntervals.forEach(intervalId => clearInterval(intervalId))
    }
  }, [pollingIntervals])

  // ==================== TOURNAMENT OPERATIONS ====================

  const getTournaments = async () => {
    try {
      const response = await fetch(`${API_BASE}/api/tournaments`)
      const data = await response.json()
      return data
    } catch (error) {
      console.error('Error fetching tournaments:', error)
      toast.error('Failed to load tournaments')
      return []
    }
  }

  const createTournament = async (tournamentData) => {
    try {
      const response = await fetch(`${API_BASE}/api/tournaments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(tournamentData)
      })
      
      const result = await response.json()
      if (result.success) {
        toast.success(`Tournament created: ${result.tournamentId}`)
        return result.tournamentId
      } else {
        toast.error(result.error || 'Failed to create tournament')
      }
    } catch (error) {
      console.error('Error creating tournament:', error)
      toast.error('Failed to create tournament')
    }
    return null
  }

  // ==================== TEAM OPERATIONS ====================

  const getTeams = async (tournamentId) => {
    try {
      const response = await fetch(`${API_BASE}/api/tournaments/${tournamentId}/teams`)
      const data = await response.json()
      return data
    } catch (error) {
      console.error('Error fetching teams:', error)
      toast.error('Failed to load teams')
      return []
    }
  }

  const createTeam = async (tournamentId, teamData) => {
    try {
      const response = await fetch(`${API_BASE}/api/tournaments/${tournamentId}/teams`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(teamData)
      })
      
      const result = await response.json()
      if (result.success) {
        toast.success('Team created successfully')
        return result.teamId
      } else {
        toast.error(result.error || 'Failed to create team')
      }
    } catch (error) {
      console.error('Error creating team:', error)
      toast.error('Failed to create team')
    }
    return null
  }

  const addPlayers = async (teamId, players) => {
    try {
      const response = await fetch(`${API_BASE}/api/teams/${teamId}/players`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(players)
      })
      
      const result = await response.json()
      if (result.success) {
        toast.success(result.message)
        return true
      } else {
        toast.error(result.error || 'Failed to add players')
      }
    } catch (error) {
      console.error('Error adding players:', error)
      toast.error('Failed to add players')
    }
    return false
  }

  // ==================== MATCH OPERATIONS ====================

  const getActiveMatches = async () => {
    try {
      const response = await fetch(`${API_BASE}/api/matches/active`)
      const data = await response.json()
      return data
    } catch (error) {
      console.error('Error fetching active matches:', error)
      toast.error('Failed to load active matches')
      return []
    }
  }

  const createMatch = async (tournamentId, matchData) => {
    try {
      const response = await fetch(`${API_BASE}/api/tournaments/${tournamentId}/matches`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(matchData)
      })
      
      const result = await response.json()
      if (result.success) {
        toast.success(`Match #${result.matchNumber} created`)
        return result.matchId
      } else {
        toast.error(result.error || 'Failed to create match')
      }
    } catch (error) {
      console.error('Error creating match:', error)
      toast.error('Failed to create match')
    }
    return null
  }

  const startMatch = async (matchId, tossData) => {
    try {
      const response = await fetch(`${API_BASE}/api/matches/${matchId}/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(tossData)
      })
      
      const result = await response.json()
      if (result.success) {
        toast.success('Match started!')
        return true
      } else {
        toast.error(result.error || 'Failed to start match')
      }
    } catch (error) {
      console.error('Error starting match:', error)
      toast.error('Failed to start match')
    }
    return false
  }

  const recordBall = async (matchId, ballData) => {
    try {
      const response = await fetch(`${API_BASE}/api/matches/${matchId}/ball`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(ballData)
      })
      
      const result = await response.json()
      if (result.success) {
        toast.success(
          <div className="flex items-center gap-2">
            <FaBaseballBall className="text-yellow-500" />
            <span>Ball recorded! {ballData.runs} run{ballData.runs !== 1 ? 's' : ''}</span>
          </div>,
          { duration: 3000 }
        )
        return true
      } else {
        toast.error(result.error || 'Failed to record ball')
      }
    } catch (error) {
      console.error('Error recording ball:', error)
      toast.error('Failed to record ball')
    }
    return false
  }

  const completeMatch = async (matchId, resultData) => {
    try {
      const response = await fetch(`${API_BASE}/api/matches/${matchId}/complete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(resultData)
      })
      
      const result = await response.json()
      if (result.success) {
        toast.success('Match completed!')
        return true
      } else {
        toast.error(result.error || 'Failed to complete match')
      }
    } catch (error) {
      console.error('Error completing match:', error)
      toast.error('Failed to complete match')
    }
    return false
  }

  // ==================== PLAYER OPERATIONS ====================

  const getPlayers = async (teamId) => {
    try {
      const response = await fetch(`${API_BASE}/api/teams/${teamId}`)
      const data = await response.json()
      if (data.players) {
        return data.players
      }
      return []
    } catch (error) {
      console.error('Error fetching players:', error)
      return []
    }
  }

  // ==================== HEALTH & STATS ====================

  const checkHealth = async () => {
    try {
      const response = await fetch(`${API_BASE}/api/health`)
      const data = await response.json()
      return data
    } catch (error) {
      console.error('Health check failed:', error)
      return { status: 'error', message: error.message }
    }
  }

  const getCacheStats = async () => {
    try {
      const response = await fetch(`${API_BASE}/api/cache-stats`)
      const data = await response.json()
      return data
    } catch (error) {
      console.error('Failed to get cache stats:', error)
      return null
    }
  }

  // ==================== UTILITY FUNCTIONS ====================

  const formatScore = (scoreData) => {
    if (!scoreData || !scoreData.innings) return '0/0 (0 ov)'
    
    const { innings } = scoreData
    return `${innings.total_runs || 0}/${innings.total_wickets || 0} (${innings.total_overs || 0} ov)`
  }

  const getRunRate = (scoreData) => {
    if (!scoreData || !scoreData.innings) return '0.00'
    
    const { innings } = scoreData
    if (!innings.total_overs || innings.total_overs === 0) return '0.00'
    
    return (innings.total_runs / innings.total_overs).toFixed(2)
  }

  const getRecentBalls = (scoreData, limit = 6) => {
    if (!scoreData || !scoreData.recentBalls) return []
    return scoreData.recentBalls.slice(0, limit)
  }

  // ==================== ERROR HANDLING ====================

  const handleApiError = (error, defaultMessage) => {
    console.error('API Error:', error)
    
    if (error.response) {
      // Server responded with error status
      switch (error.response.status) {
        case 429:
          toast.error('Too many requests. Please slow down.')
          break
        case 404:
          toast.error('Resource not found.')
          break
        case 500:
          toast.error('Server error. Please try again.')
          break
        default:
          toast.error(defaultMessage || 'An error occurred.')
      }
    } else if (error.request) {
      // Request made but no response
      toast.error('Network error. Please check your connection.')
    } else {
      // Something else happened
      toast.error(defaultMessage || 'An error occurred.')
    }
  }

  // ==================== CONTEXT VALUE ====================

  const value = {
    // State
    matchData,
    lastUpdated,
    isLoading,
    
    // Match operations
    fetchMatchData,
    startPolling,
    stopPolling,
    recordBall,
    startMatch,
    completeMatch,
    
    // Tournament operations
    getTournaments,
    createTournament,
    
    // Team operations
    getTeams,
    createTeam,
    addPlayers,
    
    // Player operations
    getPlayers,
    
    // Match listing
    getActiveMatches,
    createMatch,
    
    // Health & stats
    checkHealth,
    getCacheStats,
    
    // Utilities
    formatScore,
    getRunRate,
    getRecentBalls,
    
    // Error handling
    handleApiError,
  }

  return (
    <MatchContext.Provider value={value}>
      {children}
    </MatchContext.Provider>
  )
}