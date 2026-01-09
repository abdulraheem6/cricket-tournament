import { Link, useLocation } from 'react-router-dom'
import { useMatch } from '../context/MatchContext'
import { FaHome, FaTrophy, FaUsers, FaCalendarAlt, FaBroadcastTower, FaSignInAlt } from 'react-icons/fa'

const Layout = ({ children }) => {
  const location = useLocation()
  const { isConnected } = useMatch()
  
  const navItems = [
    { path: '/', label: 'Dashboard', icon: <FaHome /> },
    { path: '/tournaments', label: 'Tournaments', icon: <FaTrophy /> },
    { path: '/teams', label: 'Teams', icon: <FaUsers /> },
    { path: '/matches', label: 'Matches', icon: <FaCalendarAlt /> },
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      {/* Header */}
      <header className="bg-white shadow-md">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-2">
              <div className="bg-green-500 p-2 rounded-lg">
                <FaTrophy className="text-white text-xl" />
              </div>
              <h1 className="text-2xl font-bold text-gray-800">
                Cricket Tournament Manager
              </h1>
            </div>
            
            <div className="flex items-center space-x-4">
              {isConnected && (
                <div className="flex items-center space-x-2 bg-green-100 text-green-800 px-3 py-1 rounded-full">
                  <FaBroadcastTower className="animate-pulse" />
                  <span className="font-medium">LIVE</span>
                </div>
              )}
              <button className="flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition">
                <FaSignInAlt />
                <span>Admin Login</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Navigation */}
      <nav className="bg-white border-b">
        <div className="container mx-auto px-4">
          <div className="flex space-x-1">
            {navItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center space-x-2 px-4 py-3 font-medium transition-colors ${
                  location.pathname === item.path
                    ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50'
                    : 'text-gray-600 hover:text-blue-600 hover:bg-gray-50'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </Link>
            ))}
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-6">
        {children}
      </main>

      {/* Footer */}
      <footer className="bg-gray-800 text-white py-6 mt-12">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <div>
              <h3 className="text-xl font-bold mb-2">Cricket Scorebook</h3>
              <p className="text-gray-400">Complete tournament management system</p>
            </div>
            <div className="mt-4 md:mt-0">
              <p className="text-gray-400">
                Powered by Cloudflare Workers • Zero billing when idle • Auto-archive after 30 days
              </p>
            </div>
          </div>
          <div className="border-t border-gray-700 mt-6 pt-4 text-center text-gray-500 text-sm">
            <p>© 2024 Cricket Tournament Manager. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default Layout