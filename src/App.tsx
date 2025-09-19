import React, { useState } from 'react'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { AuthForm } from './components/AuthForm'
import { Navbar } from './components/Navbar'
import { AdminProducts } from './components/AdminProducts'
import { Marketplace } from './components/Marketplace'
import { OrderManagement } from './components/OrderManagement'

const AppContent: React.FC = () => {
  const { user, loading } = useAuth()
  const [currentView, setCurrentView] = useState('marketplace')

  // Set default view based on user role - must be called before any conditional returns
  React.useEffect(() => {
    if (user?.role === 'admin' && currentView === 'marketplace') {
      setCurrentView('products')
    } else if (user?.role === 'student' && currentView === 'products') {
      setCurrentView('marketplace')
    }
  }, [user?.role, currentView])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="text-center">
          <div className="relative">
            <div className="w-20 h-20 border-4 border-blue-200 rounded-full animate-spin mx-auto">
              <div className="w-4 h-4 bg-blue-600 rounded-full absolute top-0 left-1/2 transform -translate-x-1/2"></div>
            </div>
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">CC</span>
              </div>
            </div>
          </div>
          <div className="mt-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-2">CampusCart</h2>
            <p className="text-gray-600">Loading your marketplace...</p>
          </div>
        </div>
      </div>
    )
  }

  if (!user) {
    return <AuthForm />
  }

  const renderView = () => {
    if (user.role === 'admin') {
      switch (currentView) {
        case 'products':
          return <AdminProducts />
        case 'orders':
          return <OrderManagement />
        default:
          return <AdminProducts />
      }
    } else {
      switch (currentView) {
        case 'marketplace':
          return <Marketplace />
        case 'orders':
          return <OrderManagement />
        default:
          return <Marketplace />
      }
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar currentView={currentView} onViewChange={setCurrentView} />
      <main className="pb-safe">
        {renderView()}
      </main>
    </div>
  )
}

const App: React.FC = () => {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  )
}

export default App