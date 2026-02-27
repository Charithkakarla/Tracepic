import { useState, useEffect } from 'react'
import Sidebar from './components/layout/Sidebar'
import TopBar from './components/layout/TopBar'
import Dashboard from './pages/Dashboard'
import Analysis from './pages/Analysis'
import Reports from './pages/Reports'
import Chat from './pages/Chat'
import { DEMO_RESULTS } from './data/demoData'
import { NotificationProvider } from './context/NotificationContext'
import ToastContainer from './components/layout/ToastContainer'

/**
 * GeoTrace Intelligence - Main Application
 */
export default function App() {
  const [currentPage, setCurrentPage] = useState('dashboard')
  const [analysisData, setAnalysisData] = useState(DEMO_RESULTS[0])

  // Ensure demo session ID is available for RAG chatbot
  useEffect(() => {
    if (!localStorage.getItem('geotrace_session_id')) {
      localStorage.setItem('geotrace_session_id', '807ad057-9ea6-4304-8ffa-29ecf277c45d')
    }
  }, [])

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return <Dashboard onAnalysisComplete={setAnalysisData} />
      case 'analysis':
        return <Analysis data={analysisData} />
      case 'reports':
        return <Reports />
      case 'chat':
        return <Chat />
      default:
        return <Dashboard onAnalysisComplete={setAnalysisData} />
    }
  }

  return (
    <NotificationProvider>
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

        {/* Toast Popups */}
        <ToastContainer />
      </div>
    </NotificationProvider>
  )
}
