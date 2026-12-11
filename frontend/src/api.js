// Set VITE_API_URL when the API is hosted on a different address than the app.
const BASE = import.meta.env.VITE_API_URL || '/api'
const TOKEN_KEY = 'dealership_token'

export const getToken = () => localStorage.getItem(TOKEN_KEY)
export const setToken = (token) =>
  token ? localStorage.setItem(TOKEN_KEY, token) : localStorage.removeItem(TOKEN_KEY)

// AuthProvider registers here so an expired session returns to the login page.
let onSessionExpired = () => {}
export const setSessionExpiredHandler = (fn) => {
  onSessionExpired = fn
}

export class ApiError extends Error {
  constructor(message, status, fields = {}) {
    super(message)
    this.status = status
    this.fields = fields // { field_name: "message" }
  }
}

const firstMessage = (value) => (Array.isArray(value) ? value.join(' ') : String(value))

function toApiError(status, body) {
  if (!body || typeof body !== 'object') {
    return new ApiError('The server could not be reached. Check that the backend is running.', status)
  }
  if (body.detail) return new ApiError(firstMessage(body.detail), status)
  const { non_field_errors: general, ...rest } = body
  const fields = Object.fromEntries(Object.entries(rest).map(([k, v]) => [k, firstMessage(v)]))
  return new ApiError(
    general ? firstMessage(general) : 'Some fields need attention. Check the messages below.',
    status,
    fields,
  )
}

/** api('/vehicles/', { method: 'POST', body: {...} }) -> parsed JSON (null for 204) */
export async function api(path, { method = 'GET', body, signal, auth = true } = {}) {
  const token = auth ? getToken() : null
  const headers = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Token ${token}`

  let res
  try {
    res = await fetch(BASE + path, {
      method,
      headers,
      signal,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch (err) {
    if (err.name === 'AbortError') throw err
    throw toApiError(0, null)
  }

  if (res.status === 204) return null
  const data = await res.json().catch(() => null)
  if (!res.ok || data === null) {
    // Ignore a late 401 from a token that has already been replaced.
    if (res.status === 401 && token && token === getToken()) onSessionExpired()
    throw toApiError(res.status, data)
  }
  return data
}

/** Build a query string, skipping empty values. */
export function query(params) {
  const entries = Object.entries(params).filter(([, v]) => v !== '' && v != null)
  return entries.length ? `?${new URLSearchParams(entries)}` : ''
}
