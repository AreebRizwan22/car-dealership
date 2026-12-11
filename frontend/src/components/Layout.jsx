import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth'
import { ROLE } from '../labels'

export default function Layout() {
  const { user, isAdmin, canEdit, signOut } = useAuth()
  const navigate = useNavigate()
  const logOut = () => {
    navigate('/') // so the next person to log in starts at the dashboard
    signOut()
  }
  return (
    <div className="shell">
      <aside className="sidebar">
        <p className="brand">Dealership &amp; Workshop</p>
        <nav aria-label="Main">
          <NavLink to="/" end>
            Dashboard
          </NavLink>
          <NavLink to="/vehicles">{canEdit ? 'Vehicles' : 'My vehicles'}</NavLink>
          <NavLink to="/services">{canEdit ? 'Service records' : 'Service history'}</NavLink>
          {isAdmin && <NavLink to="/users">Users</NavLink>}
          <NavLink to="/profile">My account</NavLink>
        </nav>
        <div className="whoami">
          <div>
            <strong>{user.full_name}</strong>
            <span>{ROLE[user.role]}</span>
          </div>
          <button type="button" onClick={logOut}>
            Log out
          </button>
        </div>
      </aside>
      <main>
        <Outlet />
      </main>
    </div>
  )
}
