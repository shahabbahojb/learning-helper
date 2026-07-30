/* oxlint-disable react/only-export-components -- provider and its scoped hook intentionally share one module */
import { createContext, useContext, type PropsWithChildren } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api, ApiError, resetCsrfToken } from '../lib/api'
import type { Owner } from '../lib/types'

interface AuthContextValue {
  owner: Owner | null
  setupRequired: boolean
  isLoading: boolean
  refresh: () => Promise<void>
  logout: () => Promise<void>
}
const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: PropsWithChildren) {
  const queryClient = useQueryClient()
  const setup = useQuery({ queryKey: ['setup-status'], queryFn: () => api.get<{ setupRequired: boolean }>('/auth/setup-status'), staleTime: 30_000 })
  const me = useQuery({
    queryKey: ['me'],
    queryFn: async () => {
      try { return await api.get<Owner>('/auth/me') }
      catch (error) { if (error instanceof ApiError && error.status === 401) return null; throw error }
    },
    retry: false,
    enabled: setup.data?.setupRequired === false,
  })

  return <AuthContext.Provider value={{
    owner: me.data ?? null,
    setupRequired: setup.data?.setupRequired ?? false,
    isLoading: setup.isLoading || (setup.data?.setupRequired === false && me.isLoading),
    refresh: async () => { await Promise.all([queryClient.invalidateQueries({ queryKey: ['setup-status'] }), queryClient.invalidateQueries({ queryKey: ['me'] })]) },
    logout: async () => {
      await api.post<void>('/auth/logout')
      resetCsrfToken()
      queryClient.clear()
      window.location.assign('/login')
    },
  }}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used inside AuthProvider')
  return value
}
