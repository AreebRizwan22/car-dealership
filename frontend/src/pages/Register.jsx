import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../auth'
import { ErrorNote, Field } from '../components/ui'
import { useForm } from '../hooks'

export default function Register() {
  const { signIn } = useAuth()
  const [awaiting, setAwaiting] = useState(false)
  const form = useForm(
    {
      first_name: '',
      last_name: '',
      username: '',
      email: '',
      phone: '',
      role: 'customer',
      password: '',
      confirm_password: '',
    },
    async (body) => {
      const res = await api('/auth/register/', { method: 'POST', body, auth: false })
      if (res.token) signIn(res)
      else setAwaiting(true) // staff accounts need approval first
    },
  )

  if (awaiting) {
    return (
      <div className="standalone">
        <p className="brand">Dealership &amp; Workshop</p>
        <div className="panel">
          <h1>Waiting for approval</h1>
          <p>
            Your staff account has been created. An admin needs to approve it before you can log in as{' '}
            <strong>{form.values.username}</strong>.
          </p>
          <Link className="btn block" to="/login">
            Back to log in
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="standalone broad">
      <p className="brand">Dealership &amp; Workshop</p>
      <form className="panel" onSubmit={form.submit}>
        <h1>Create an account</h1>
        <ErrorNote error={form.error} />
        <div className="form-grid">
          <Field
            label="I am a"
            wide
            options={{ customer: 'Customer', staff: 'Workshop or dealership staff member' }}
            hint={form.values.role === 'staff' ? 'An admin must approve staff accounts.' : undefined}
            {...form.bind('role')}
          />
          <Field label="First name" autoComplete="given-name" required {...form.bind('first_name')} />
          <Field label="Last name" autoComplete="family-name" {...form.bind('last_name')} />
          <Field label="Username" autoComplete="username" required {...form.bind('username')} />
          <Field label="Email" type="email" autoComplete="email" required {...form.bind('email')} />
          <Field label="Phone" type="tel" autoComplete="tel" wide {...form.bind('phone')} />
          <Field
            label="Password"
            type="password"
            autoComplete="new-password"
            required
            hint="At least 8 characters, not only numbers."
            {...form.bind('password')}
          />
          <Field
            label="Confirm password"
            type="password"
            autoComplete="new-password"
            required
            {...form.bind('confirm_password')}
          />
        </div>
        <button className="btn primary block" disabled={form.saving}>
          {form.saving ? 'Creating account…' : 'Create account'}
        </button>
      </form>
      <p>
        Already have an account? <Link to="/login">Log in</Link>
      </p>
    </div>
  )
}
