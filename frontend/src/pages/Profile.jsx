import { useState } from 'react'
import { ApiError, api, setToken } from '../api'
import { useAuth } from '../auth'
import { ErrorNote, Field } from '../components/ui'
import { useForm } from '../hooks'
import { ROLE } from '../labels'

const EMPTY = { old_password: '', new_password: '', confirm: '' }

export default function Profile() {
  const { user, setUser } = useAuth()
  const [saved, setSaved] = useState('') // 'profile' | 'password'

  const profile = useForm(
    { first_name: user.first_name, last_name: user.last_name, email: user.email, phone: user.phone },
    async (body) => {
      setSaved('')
      setUser(await api('/auth/me/', { method: 'PATCH', body }))
      setSaved('profile')
    },
  )
  const password = useForm(EMPTY, async ({ confirm, ...body }, { reset }) => {
    setSaved('')
    if (confirm !== body.new_password) {
      throw new ApiError('The new passwords do not match.', 400, { confirm: 'Passwords do not match.' })
    }
    const { token } = await api('/auth/change-password/', { method: 'POST', body })
    setToken(token) // the old token stops working
    reset()
    setSaved('password')
  })

  return (
    <>
      <h1>My account</h1>
      <p className="muted">
        Logged in as {user.username} ({ROLE[user.role]})
      </p>
      <form className="sheet" onSubmit={profile.submit}>
        <fieldset>
          <legend>Contact details</legend>
          <ErrorNote error={profile.error} />
          <div className="form-grid">
            <Field label="First name" {...profile.bind('first_name')} />
            <Field label="Last name" {...profile.bind('last_name')} />
            <Field label="Email" type="email" required {...profile.bind('email')} />
            <Field label="Phone" type="tel" {...profile.bind('phone')} />
          </div>
          <div className="form-actions">
            <button className="btn primary" disabled={profile.saving}>
              Save details
            </button>
            <span role="status">{saved === 'profile' && 'Details saved.'}</span>
          </div>
        </fieldset>
      </form>
      <form className="sheet" onSubmit={password.submit}>
        <fieldset>
          <legend>Change password</legend>
          <ErrorNote error={password.error} />
          <div className="form-grid">
            <Field
              label="Current password"
              type="password"
              autoComplete="current-password"
              required
              wide
              {...password.bind('old_password')}
            />
            <Field
              label="New password"
              type="password"
              autoComplete="new-password"
              required
              {...password.bind('new_password')}
            />
            <Field
              label="Confirm new password"
              type="password"
              autoComplete="new-password"
              required
              {...password.bind('confirm')}
            />
          </div>
          <div className="form-actions">
            <button className="btn primary" disabled={password.saving}>
              Change password
            </button>
            <span role="status">{saved === 'password' && 'Password changed.'}</span>
          </div>
        </fieldset>
      </form>
    </>
  )
}
