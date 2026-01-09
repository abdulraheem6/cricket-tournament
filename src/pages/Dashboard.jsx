// import { useState, useEffect } from 'react'
// import { Link } from 'react-router-dom'
// import { useMatch } from '../context/MatchContext'
// //import { FaPlus, FaCricketBall, FaUsers, FaTrophy, FaChartLine } from 'react-icons/fa'
// import { FaPlus, FaBaseballBall, FaUsers, FaTrophy, FaChartLine } from 'react-icons/fa'

// import toast from 'react-hot-toast'

// const Dashboard = () => {
//   const { getActiveMatches, getTournaments } = useMatch()
//   const [activeMatches, setActiveMatches] = useState([])
//   const [tournaments, setTournaments] = useState([])
//   const [loading, setLoading] = useState(true)
//   const [stats, setStats] = useState({
//     totalMatches: 0,
//     liveMatches: 0,
//     totalTeams: 0,
//     upcomingMatches: 0
//   })

//   useEffect(() => {
//     loadData()
//   }, [])

//   const loadData = async () => {
//     try {
//       const [matches, tournamentsData] = await Promise.all([
//         getActiveMatches(),
//         getTournaments()
//       ])
      
//       setActiveMatches(matches)
//       setTournaments(tournamentsData)
      
//       // Calculate stats
//       const liveMatches = matches.filter(m => m.status === 'live').length
//       const totalMatches = tournamentsData.reduce((sum, t) => sum + (t.match_count || 0), 0)
//       const totalTeams = tournamentsData.reduce((sum, t) => sum + (t.team_count || 0), 0)
      
//       setStats({
//         totalMatches,
//         liveMatches,
//         totalTeams,
//         upcomingMatches: matches.filter(m => m.status === 'scheduled').length
//       })
//     } catch (error) {
//       toast.error('Failed to load dashboard data')
//     } finally {
//       setLoading(false)
//     }
//   }

//   if (loading) {
//     return (
//       <div className="flex justify-center items-center h-64">
//         <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
//       </div>
//     )
//   }

//   return (
//     <div>
//       {/* Stats Cards */}
//       <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
//         <div className="bg-white rounded-xl shadow-md p-6">
//           <div className="flex items-center justify-between">
//             <div>
//               <p className="text-gray-500 text-sm">Total Matches</p>
//               <p className="text-3xl font-bold mt-2">{stats.totalMatches}</p>
//             </div>
//                 <div className="bg-blue-100 p-3 rounded-lg">
//                 <FaBaseballBall className="text-blue-600 text-2xl" />
//                 </div>
//             </div>
//         </div>

//         <div className="bg-white rounded-xl shadow-md p-6">
//           <div className="flex items-center justify-between">
//             <div>
//               <p className="text-gray-500 text-sm">Live Matches</p>
//               <p className="text-3xl font-bold mt-2 text-green-600">{stats.liveMatches}</p>
//             </div>
//             <div className="bg-green-100 p-3 rounded-lg">
//               <FaChartLine className="text-green-600 text-2xl" />
//             </div>
//           </div>
//         </div>

//         <div className="bg-white rounded-xl shadow-md p-6">
//           <div className="flex items-center justify-between">
//             <div>
//               <p className="text-gray-500 text-sm">Total Teams</p>
//               <p className="text-3xl font-bold mt-2">{stats.totalTeams}</p>
//             </div>
//             <div className="bg-purple-100 p-3 rounded-lg">
//               <FaUsers className="text-purple-600 text-2xl" />
//             </div>
//           </div>
//         </div>

//         <div className="bg-white rounded-xl shadow-md p-6">
//           <div className="flex items-center justify-between">
//             <div>
//               <p className="text-gray-500 text-sm">Tournaments</p>
//               <p className="text-3xl font-bold mt-2">{tournaments.length}</p>
//             </div>
//             <div className="bg-yellow-100 p-3 rounded-lg">
//               <FaTrophy className="text-yellow-600 text-2xl" />
//             </div>
//           </div>
//         </div>
//       </div>

//       {/* Quick Actions */}
//       <div className="bg-white rounded-xl shadow-md p-6 mb-8">
//         <h2 className="text-xl font-bold mb-4">Quick Actions</h2>
//         <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
//           <Link
//             to="/tournaments"
//             className="flex items-center justify-center space-x-2 bg-blue-600 text-white px-6 py-4 rounded-lg hover:bg-blue-700 transition"
//           >
//             <FaPlus />
//             <span>Create Tournament</span>
//           </Link>
          
//           <Link
//             to="/matches"
//             className="flex items-center justify-center space-x-2 bg-green-600 text-white px-6 py-4 rounded-lg hover:bg-green-700 transition"
//           >
//             <FaPlus />
//             <span>Schedule Match</span>
//           </Link>
          
//           <Link
//             to="/teams"
//             className="flex items-center justify-center space-x-2 bg-purple-600 text-white px-6 py-4 rounded-lg hover:bg-purple-700 transition"
//           >
//             <FaPlus />
//             <span>Add Team</span>
//           </Link>
//         </div>
//       </div>

//       {/* Active Matches */}
//       <div className="bg-white rounded-xl shadow-md p-6">
//         <div className="flex justify-between items-center mb-6">
//           <h2 className="text-xl font-bold">Live Matches</h2>
//           <button 
//             onClick={loadData}
//             className="text-blue-600 hover:text-blue-800 font-medium"
//           >
//             Refresh
//           </button>
//         </div>


//         {activeMatches.length === 0 ? (
//           <div className="text-center py-8 text-gray-500">
//             <FaBaseballBall className="text-4xl mx-auto mb-4 text-gray-300" />
//             <p>No live matches at the moment</p>
//             <Link to="/matches" className="text-blue-600 hover:underline mt-2 inline-block">
//               Schedule a match
//             </Link>
//           </div>
//         ) : (
//           <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
//             {activeMatches.map((match) => (
//               <div key={match.id} className="border rounded-lg p-4 hover:shadow-lg transition">
//                 <div className="flex justify-between items-start mb-3">
//                   <div>
//                     <h3 className="font-bold text-lg">
//                       {match.team1_code} vs {match.team2_code}
//                     </h3>
//                     <p className="text-gray-600 text-sm">Match #{match.match_number}</p>
//                   </div>
//                   <span className={`px-3 py-1 rounded-full text-xs font-medium ${
//                     match.status === 'live' 
//                       ? 'bg-green-100 text-green-800'
//                       : 'bg-yellow-100 text-yellow-800'
//                   }`}>
//                     {match.status === 'live' ? 'LIVE' : 'UPCOMING'}
//                   </span>
//                 </div>

//                 {match.status === 'live' && (
//                   <div className="mb-4">
//                     <div className="text-3xl font-bold">
//                       {match.total_runs || 0}<span className="text-red-600">/{match.total_wickets || 0}</span>
//                     </div>
//                     <p className="text-gray-600">
//                       {match.total_overs || 0} overs • RR: {match.total_runs ? (match.total_runs / (match.total_overs || 1)).toFixed(2) : '0.00'}
//                     </p>
//                   </div>
//                 )}

//                 <div className="flex justify-between">
//                   <Link
//                     to={`/match/${match.id}`}
//                     className="text-blue-600 hover:text-blue-800 font-medium"
//                   >
//                     View Score
//                   </Link>
//                   <Link
//                     to={`/scorer/${match.id}`}
//                     className="bg-green-600 text-white px-4 py-2 rounded text-sm hover:bg-green-700"
//                   >
//                     Update Score
//                   </Link>
//                 </div>
//               </div>
//             ))}
//           </div>
//         )}
//       </div>
//     </div>
//   )
// }

// export default Dashboard

// components/Dashboard.jsx
import React from 'react';
import { Link } from 'react-router-dom';
import { FaPlus, FaPlay, FaUserPlus } from 'react-icons/fa';

const Dashboard = () => {
  // Mock data - replace with actual data from your context/API
  const stats = {
    totalMatches: 12,
    liveMatches: 2,
    totalTeams: 8,
    tournaments: 3
  };

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-800">Dashboard</h1>
        <div className="flex space-x-2">
          <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-medium">
            Last updated: Just now
          </span>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          title="Total Matches" 
          value={stats.totalMatches}
          color="blue"
          icon="🏏"
        />
        <StatCard 
          title="Live Matches" 
          value={stats.liveMatches}
          color="green"
          icon="🔥"
          isLive={true}
        />
        <StatCard 
          title="Total Teams" 
          value={stats.totalTeams}
          color="purple"
          icon="👥"
        />
        <StatCard 
          title="Tournaments" 
          value={stats.tournaments}
          color="orange"
          icon="🏆"
        />
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-xl shadow-md p-6">
        <h2 className="text-xl font-bold text-gray-800 mb-4">Quick Actions</h2>
        <div className="flex flex-wrap gap-4">
          <ActionButton 
            icon={<FaPlus />}
            label="Create Tournament"
            color="blue"
            to="/tournaments/new"
          />
          <ActionButton 
            icon={<FaPlay />}
            label="Schedule Match"
            color="green"
            to="/matches/"
          />
          <ActionButton 
            icon={<FaUserPlus />}
            label="Add Team"
            color="purple"
            to="/teams"
          />
        </div>
      </div>

      {/* Live Matches Section */}
      <div className="bg-white rounded-xl shadow-md p-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-gray-800">Live Matches</h2>
          <Link 
            to="/matches" 
            className="text-blue-600 hover:text-blue-800 font-medium"
          >
            View all →
          </Link>
        </div>
        
        {stats.liveMatches > 0 ? (
          <div className="space-y-4">
            {/* Example live match card */}
            <LiveMatchCard 
              team1="Team A"
              team2="Team B"
              score1="145/3"
              score2="120/7"
              overs1="15.2"
              overs2="18.0"
              status="2nd Innings"
            />
          </div>
        ) : (
          <div className="text-center py-8">
            <div className="text-gray-400 text-5xl mb-4">🏏</div>
            <h3 className="text-lg font-medium text-gray-600 mb-2">No Live Matches</h3>
            <p className="text-gray-500">Start a match to see live scores here</p>
          </div>
        )}
      </div>
    </div>
  );
};

// Stat Card Component
const StatCard = ({ title, value, color, icon, isLive = false }) => {
  const colorClasses = {
    blue: 'bg-blue-50 border-blue-200 text-blue-800',
    green: 'bg-green-50 border-green-200 text-green-800',
    purple: 'bg-purple-50 border-purple-200 text-purple-800',
    orange: 'bg-orange-50 border-orange-200 text-orange-800'
  };

  return (
    <div className={`rounded-xl border-2 p-6 ${colorClasses[color]}`}>
      <div className="flex justify-between items-start">
        <div>
          <p className="text-sm font-medium opacity-75">{title}</p>
          <p className="text-4xl font-bold mt-2">{value}</p>
        </div>
        <span className="text-3xl">{icon}</span>
      </div>
      {isLive && (
        <div className="mt-4 flex items-center space-x-2">
          <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
          <span className="text-sm font-medium">Live Updates</span>
        </div>
      )}
    </div>
  );
};

// Action Button Component
const ActionButton = ({ icon, label, color, to }) => {
  const colorClasses = {
    blue: 'bg-blue-600 hover:bg-blue-700',
    green: 'bg-green-600 hover:bg-green-700',
    purple: 'bg-purple-600 hover:bg-purple-700'
  };

  return (
    <Link
      to={to}
      className={`flex items-center space-x-3 ${colorClasses[color]} text-white px-6 py-4 rounded-lg transition-all transform hover:scale-105 shadow-md hover:shadow-lg`}
    >
      {icon}
      <span className="font-medium text-lg">{label}</span>
    </Link>
  );
};

// Live Match Card Component
const LiveMatchCard = ({ team1, team2, score1, score2, overs1, overs2, status }) => {
  return (
    <div className="border-2 border-green-200 bg-green-50 rounded-xl p-5">
      <div className="flex justify-between items-center mb-4">
        <div className="flex items-center space-x-2">
          <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
          <span className="font-bold text-green-700">LIVE</span>
        </div>
        <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-medium">
          {status}
        </span>
      </div>
      
      <div className="grid grid-cols-3 gap-4 text-center">
        <div>
          <h3 className="font-bold text-lg">{team1}</h3>
          <p className="text-2xl font-bold mt-2">{score1}</p>
          <p className="text-sm text-gray-600 mt-1">{overs1} overs</p>
        </div>
        
        <div className="flex items-center justify-center">
          <div className="text-3xl font-bold text-gray-400">VS</div>
        </div>
        
        <div>
          <h3 className="font-bold text-lg">{team2}</h3>
          <p className="text-2xl font-bold mt-2">{score2}</p>
          <p className="text-sm text-gray-600 mt-1">{overs2} overs</p>
        </div>
      </div>
      
      <div className="mt-6 text-center">
        <Link 
          to="{`/match/${match.id}/live`}" 
          className="inline-flex items-center space-x-2 bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700 transition"
        >
          <span>View Live Score</span>
          <span>→</span>
        </Link>
      </div>
    </div>
  );
};

export default Dashboard;