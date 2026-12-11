import { Link } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../auth'
import { ErrorNote, Field } from '../components/ui'
import { useForm } from '../hooks'

export default function Login() {
  const { signIn } = useAuth()
  const form = useForm({ username: '', password: '' }, async (body) =>
    signIn(await api('/auth/login/', { method: 'POST', body, auth: false })),
  )
  return (
    <div className="standalone">
      <p className="brand">Dealership &amp; Workshop</p>
      <form className="panel" onSubmit={form.submit}>
        <h1>Log in</h1>
        <ErrorNote error={form.error} />
        <Field label="Username or email" autoComplete="username" required autoFocus {...form.bind('username')} />
        <Field
          label="Password"
          type="password"
          autoComplete="current-password"
          required
          {...form.bind('password')}
        />
        <button className="btn primary block" disabled={form.saving}>
          {form.saving ? 'Logging in…' : 'Log in'}
        </button>
      </form>
      <p>
        New here? <Link to="/register">Create an account</Link>
      </p>
    </div>
  )
}
