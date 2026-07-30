import type { ProblemDetails } from './types'

export class ApiError extends Error {
  status: number
  problem: ProblemDetails

  constructor(status: number, problem: ProblemDetails) {
    super(problem.detail ?? problem.title ?? 'The request could not be completed.')
    this.status = status
    this.problem = problem
  }
}

let csrfToken: string | null = null
let csrfRequest: Promise<string> | null = null

async function getCsrfToken() {
  if (csrfToken) return csrfToken
  csrfRequest ??= fetch('/api/auth/csrf', { credentials: 'include' })
    .then(async (response) => {
      if (!response.ok) throw new Error('Could not establish a secure session.')
      const data = await response.json() as { token: string }
      csrfToken = data.token
      return data.token
    })
    .finally(() => { csrfRequest = null })
  return csrfRequest
}

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const method = (init.method ?? 'GET').toUpperCase()
  const headers = new Headers(init.headers)
  if (init.body && !(init.body instanceof FormData)) headers.set('Content-Type', 'application/json')
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) headers.set('X-CSRF-TOKEN', await getCsrfToken())

  const response = await fetch(`/api${path}`, { ...init, headers, credentials: 'include' })
  if (response.status === 204) return undefined as T
  if (!response.ok) {
    let problem: ProblemDetails = { title: 'Request failed.' }
    try { problem = await response.json() as ProblemDetails } catch { /* non-JSON gateway error */ }
    throw new ApiError(response.status, problem)
  }
  return response.json() as Promise<T>
}

export const api = {
  get: <T>(path: string) => apiRequest<T>(path),
  post: <T>(path: string, body?: unknown, version?: number) => apiRequest<T>(path, {
    method: 'POST',
    body: body === undefined ? undefined : JSON.stringify(body),
    headers: version === undefined ? undefined : { 'If-Match': `"${version}"` },
  }),
  put: <T>(path: string, body: unknown, version?: number) => apiRequest<T>(path, {
    method: 'PUT',
    body: JSON.stringify(body),
    headers: version === undefined ? undefined : { 'If-Match': `"${version}"` },
  }),
  delete: <T>(path: string, version?: number) => apiRequest<T>(path, {
    method: 'DELETE',
    headers: version === undefined ? undefined : { 'If-Match': `"${version}"` },
  }),
}

export function resetCsrfToken() { csrfToken = null }
