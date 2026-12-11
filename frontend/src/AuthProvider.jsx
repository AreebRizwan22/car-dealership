import { useCallback, useEffect, useMemo, useState } from 'react'
import { api, getToken, setSessionExpiredHandler, setToken } from './api'
import { AuthContext } from './auth'
import { ErrorNote, Loading } from './components/ui'

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [checking, setChecking] = useState(() => Boolean(getToken()))
  const [error, setError] = useState(null)

  const restore = useCallback(async () => {
    try {
      setUser(await api('/auth/me/'))
    } catch (err) {
      // A 401 is handled below (back to login); anything else is worth a retry.
      if (err.status !== 401) setError(err)
    } finally {
      setChecking(false)
    }
  }, [])

  useEffect(() => {
    setSessionExpiredHandler(() => {
      setToken(null)
      setUser(null)
    })
    if (getToken()) restore()
  }, [restore])

  const retry = () => {
    setChecking(true)
    setError(null)
    restore()
  }

  const value = useMemo(
    () => ({
      user,
      setUser,
      isAdmin: user?.role === 'admin',
      canEdit: user?.role === 'admin' || user?.role === 'staff',
      signIn({ token, user: nextUser }) {
        setToken(token)
        setUser(nextUser)
      },
      async signOut() {
        await api('/auth/logout/', { method: 'POST' }).catch(() => {})
        setToken(null)
        setUser(null)
      },
    }),
    [user],
  )

  if (checking) return <Loading />
  if (error) {
    return (
      <div className="standalone">
        <ErrorNote error={error} onRetry={retry} />
      </div>
    )
  }
  return <AuthContext value={value}>{children}</AuthContext>
}
