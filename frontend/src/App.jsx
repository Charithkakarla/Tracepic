import { useState } from 'react'
import Sidebar from './components/layout/Sidebar'
import TopBar from './components/layout/TopBar'
import Dashboard from './pages/Dashboard'
import Analysis from './pages/Analysis'
import Reports from './pages/Reports'

/**
 * GeoTrace Intelligence - Main Application
 * 
 * Routes between Dashboard, Analysis, and Reports views.
 * Uses a sidebar layout with dark intelligence theme.
 */
export default function App() {
  const [currentPage, setCurrentPage] = useState('dashboard')
  const [analysisData, setAnalysisData] = useState(null)

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return <Dashboard onAnalysisComplete={setAnalysisData} />
      case 'analysis':
        return <Analysis data={analysisData} />
      case 'reports':
        return <Reports />
      default:
        return <Dashboard onAnalysisComplete={setAnalysisData} />
    }
  }

  return (
    <div className="flex h-screen bg-gray-950">
      {/* Sidebar Navigation */}
      <Sidebar currentPage={currentPage} onNavigate={setCurrentPage} />

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <TopBar />
        <main className="flex-1 overflow-y-auto p-6">
          {renderPage()}
        </main>
      </div>
    </div>
  )
}
