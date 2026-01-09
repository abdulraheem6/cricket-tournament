import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import Tournaments from './pages/Tournaments'
import Teams from './pages/Teams'
import Matches from './pages/Matches'
import LiveScorer from './pages/LiveScorer'
import LiveViewer from './pages/LiveViewer'
import { MatchProvider } from './context/MatchContext'

function App() {
  return (
    <MatchProvider>
      <Layout>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/tournaments" element={<Tournaments />} />
          <Route path="/tournaments/:id" element={<Tournaments />} />
          <Route path="/teams" element={<Teams />} />
          <Route path="/matches" element={<Matches />} />
          <Route path="/scorer/:matchId" element={<LiveScorer />} />
          <Route path="/match/:matchId" element={<LiveViewer />} />
        </Routes>
      </Layout>
    </MatchProvider>
  )
}

export default App