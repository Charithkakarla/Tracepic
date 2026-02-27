import { createContext, useContext, useState, useCallback, useRef } from 'react'

/**
 * NotificationContext — Global live notification system for GeoTrace Intelligence
 *
 * Any component can push notifications via useNotifications().push(...)
 * TopBar consumes this context to render the notification dropdown.
 * Toasts are auto-dismissed popup notifications shown on screen.
 */

const NotificationContext = createContext(null)

let _nextId = 1

export function NotificationProvider({ children }) {
  const [notifications, setNotifications] = useState([
    // Seed with system-started notification
    {
      id: _nextId++,
      type: 'info',
      title: 'System Started',
      message: 'GeoTrace Intelligence v1.0.0 initialized',
      time: new Date(),
      read: true,
    },
  ])

  const [toasts, setToasts] = useState([])
  const toastTimers = useRef({})

  const dismissToast = useCallback((id) => {
    if (toastTimers.current[id]) {
      clearTimeout(toastTimers.current[id])
      delete toastTimers.current[id]
    }
    setToasts(prev => prev.filter(t => t.id !== id))
  }, [])

  const push = useCallback(({ type = 'info', title, message, duration = 4000 }) => {
    const notif = {
      id: _nextId++,
      type,
      title,
      message,
      time: new Date(),
      read: false,
    }
    // Add to notification list
    setNotifications(prev => [notif, ...prev])
    // Also show as toast popup
    setToasts(prev => [...prev, notif].slice(-5)) // max 5 toasts visible
    // Auto-dismiss toast after duration
    toastTimers.current[notif.id] = setTimeout(() => {
      dismissToast(notif.id)
    }, duration)
    return notif.id
  }, [dismissToast])

  const markAllRead = useCallback(() => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })))
  }, [])

  const dismiss = useCallback((id) => {
    setNotifications(prev => prev.filter(n => n.id !== id))
  }, [])

  const clearAll = useCallback(() => {
    setNotifications([])
  }, [])

  return (
    <NotificationContext.Provider value={{ notifications, push, markAllRead, dismiss, clearAll, toasts, dismissToast }}>
      {children}
    </NotificationContext.Provider>
  )
}

export function useNotifications() {
  const ctx = useContext(NotificationContext)
  if (!ctx) throw new Error('useNotifications must be used within NotificationProvider')
  return ctx
}
