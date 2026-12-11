import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { api } from './api'

/** Load a GET endpoint. Pass null to skip. Old data stays visible while new data loads. */
export function useApi(path) {
  const [state, setState] = useState({ path: null, data: null, error: null })
  const [version, setVersion] = useState(0)

  useEffect(() => {
    if (!path) return
    const controller = new AbortController()
    api(path, { signal: controller.signal })
      .then((data) => setState({ path, data, error: null }))
      .catch((error) => {
        if (error.name !== 'AbortError') setState({ path, data: null, error })
      })
    return () => controller.abort()
  }, [path, version])

  const reload = useCallback(() => setVersion((v) => v + 1), [])
  return { data: state.data, error: state.error, loading: Boolean(path) && state.path !== path, reload }
}

/** List filters kept in the URL, so refresh, back and shared links work. */
export function useFilters() {
  const [params, setParams] = useSearchParams()
  const get = (name) => params.get(name) || ''
  const set = useCallback(
    (name, value) =>
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          if (value) next.set(name, value)
          else next.delete(name)
          if (name !== 'page') next.delete('page')
          return next
        },
        { replace: true },
      ),
    [setParams],
  )
  return { get, set }
}

/** Form state + submit handling with per-field server errors. */
export function useForm(initial, onSubmit) {
  const [values, setValues] = useState(initial)
  const [error, setError] = useState(null)
  const [saving, setSaving] = useState(false)

  const change = (name, value) => setValues((v) => ({ ...v, [name]: value }))
  const bind = (name) => ({
    name,
    value: values[name],
    onChange: (e) => change(name, e.target.value),
    error: error?.fields?.[name],
  })
  const submit = async (e) => {
    e.preventDefault()
    if (saving) return
    setSaving(true)
    setError(null)
    try {
      await onSubmit(values, { reset: () => setValues(initial) })
    } catch (err) {
      setError(err)
    } finally {
      setSaving(false)
    }
  }
  return { values, change, bind, submit, saving, error }
}
