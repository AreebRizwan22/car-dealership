import { useCallback, useState } from 'react'
import { api, query } from '../api'
import { useAuth } from '../auth'
import { ConfirmDelete, ErrorNote, Field, FilterSelect, Loading, Modal, Pagination, SearchBox } from '../components/ui'
import { useApi, useFilters, useForm } from '../hooks'
import { ROLE, date } from '../labels'

const ACTIVE = { true: 'Active', false: 'Inactive' }

function UserForm({ account, isSelf, onClose, onSaved }) {
  const form = useForm(
    {
      first_name: account?.first_name ?? '',
      last_name: account?.last_name ?? '',
      username: account?.username ?? '',
      email: account?.email ?? '',
      phone: account?.phone ?? '',
      role: account?.role ?? 'customer',
      is_active: String(account?.is_active ?? true),
      password: '',
    },
    async (v) => {
      const body = { ...v, is_active: v.is_active === 'true' }
      if (!body.password) delete body.password
      onSaved(
        account
          ? await api(`/users/${account.id}/`, { method: 'PATCH', body })
          : await api('/users/', { method: 'POST', body }),
      )
    },
  )
  return (
    <Modal title={account ? `Edit ${account.full_name}` : 'Add user'} onClose={onClose}>
      <form onSubmit={form.submit}>
        <ErrorNote error={form.error} />
        <div className="form-grid">
          <Field label="First name" {...form.bind('first_name')} />
          <Field label="Last name" {...form.bind('last_name')} />
          <Field label="Username" autoComplete="off" required {...form.bind('username')} />
          <Field label="Email" type="email" required {...form.bind('email')} />
          <Field label="Phone" type="tel" {...form.bind('phone')} />
          <Field
            label={account ? 'New password' : 'Password'}
            type="password"
            autoComplete="new-password"
            required={!account}
            hint={account ? 'Leave empty to keep the current password.' : 'At least 8 characters, not only numbers.'}
            {...form.bind('password')}
          />
          <Field
            label="Role"
            options={ROLE}
            disabled={isSelf}
            hint={isSelf ? "You can't change your own role." : undefined}
            {...form.bind('role')}
          />
          <Field label="Account" options={ACTIVE} disabled={isSelf} {...form.bind('is_active')} />
        </div>
        <div className="form-actions">
          <button className="btn primary" disabled={form.saving}>
            {form.saving ? 'Saving…' : 'Save user'}
          </button>
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
        </div>
      </form>
    </Modal>
  )
}

export default function Users() {
  const { user: me, setUser } = useAuth()
  const { get, set } = useFilters()
  const page = Number(get('page')) || 1
  const filters = { search: get('search'), role: get('role'), is_active: get('is_active') }
  const { data, error, loading, reload } = useApi(`/users/${query({ ...filters, page })}`)
  const [dialog, setDialog] = useState(null) // { type: 'add' | 'edit' | 'delete', account? }
  const [actionError, setActionError] = useState(null)
  const [busyId, setBusyId] = useState(null)
  const onSearch = useCallback((v) => set('search', v), [set])
  const close = () => setDialog(null)

  // The row may leave the current filter; step back if it was the last one on its page.
  const refresh = () => {
    if (data.results.length === 1 && page > 1) set('page', String(page - 1))
    else reload()
  }

  const toggleActive = async (account) => {
    setActionError(null)
    setBusyId(account.id)
    try {
      await api(`/users/${account.id}/`, { method: 'PATCH', body: { is_active: !account.is_active } })
      refresh()
    } catch (err) {
      setActionError(err)
    } finally {
      setBusyId(null)
    }
  }

  return (
    <>
      <div className="page-head">
        <h1>Users</h1>
        <button type="button" className="btn primary" onClick={() => setDialog({ type: 'add' })}>
          Add user
        </button>
      </div>
      <div className="filters">
        <SearchBox label="Search name, username, email or phone" value={filters.search} onChange={onSearch} />
        <FilterSelect label="Role" options={ROLE} value={filters.role} onChange={(v) => set('role', v)} />
        <FilterSelect label="Account" options={ACTIVE} value={filters.is_active} onChange={(v) => set('is_active', v)} />
      </div>

      <ErrorNote error={actionError} />
      <ErrorNote error={error} onRetry={page > 1 ? () => set('page', '') : reload} />
      {!data && !error && <Loading />}
      {data?.count === 0 && <p className="empty">No users match these filters.</p>}
      {data?.count > 0 && (
        <div className="table-wrap" aria-busy={loading}>
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Contact</th>
                <th>Role</th>
                <th>Account</th>
                <th>Joined</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.results.map((u) => (
                <tr key={u.id}>
                  <td>
                    {u.full_name}
                    <span className="sub">{u.username}</span>
                  </td>
                  <td>
                    {u.email}
                    {u.phone && <span className="sub">{u.phone}</span>}
                  </td>
                  <td>{ROLE[u.role]}</td>
                  <td>
                    <span className={`badge ${u.is_active ? 'completed' : 'pending'}`}>{ACTIVE[u.is_active]}</span>
                  </td>
                  <td className="nowrap">{date(u.date_joined)}</td>
                  <td>
                    <div className="actions">
                      {u.id !== me.id && (
                        <button
                          type="button"
                          className={`btn small${u.is_active ? '' : ' primary'}`}
                          disabled={busyId === u.id}
                          onClick={() => toggleActive(u)}
                        >
                          {u.is_active ? 'Deactivate' : u.role === 'staff' ? 'Approve' : 'Activate'}
                        </button>
                      )}
                      <button type="button" className="btn small" onClick={() => setDialog({ type: 'edit', account: u })}>
                        Edit
                      </button>
                      {u.id !== me.id && (
                        <button
                          type="button"
                          className="btn small danger-text"
                          onClick={() => setDialog({ type: 'delete', account: u })}
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data && <Pagination count={data.count} page={page} onPage={(p) => set('page', String(p))} />}

      {(dialog?.type === 'add' || dialog?.type === 'edit') && (
        <UserForm
          account={dialog.account}
          isSelf={dialog.account?.id === me.id}
          onClose={close}
          onSaved={(saved) => {
            if (saved.id === me.id) setUser(saved)
            close()
            reload()
          }}
        />
      )}
      {dialog?.type === 'delete' && (
        <ConfirmDelete
          title={`Delete ${dialog.account.full_name}?`}
          onClose={close}
          onConfirm={async () => {
            await api(`/users/${dialog.account.id}/`, { method: 'DELETE' })
            close()
            refresh()
          }}
        >
          This permanently removes the account. Their vehicles and service records stay, but are no longer linked to
          them. To only block access, deactivate the account instead.
        </ConfirmDelete>
      )}
    </>
  )
}
