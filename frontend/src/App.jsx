import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useAuth } from './auth'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import Login from './pages/Login'
import Profile from './pages/Profile'
import Register from './pages/Register'
import Services from './pages/Services'
import Users from './pages/Users'
import VehicleDetail from './pages/VehicleDetail'
import VehicleForm from './pages/VehicleForm'
import Vehicles from './pages/Vehicles'

function NotFound() {
  return (
    <>
      <h1>Page not found</h1>
      <p>
        <Link to="/">Go to the dashboard</Link>
      </p>
    </>
  )
}

export default function App() {
  const { user, isAdmin, canEdit } = useAuth()
  const location = useLocation()

  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="*" element={<Navigate to="/login" replace state={{ from: location }} />} />
      </Routes>
    )
  }

  const back = location.state?.from
  const home = <Navigate to={back ? back.pathname + back.search : '/'} replace />
  return (
    <Routes>
      <Route path="/login" element={home} />
      <Route path="/register" element={home} />
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="vehicles" element={<Vehicles />} />
        {canEdit && <Route path="vehicles/new" element={<VehicleForm key="new" />} />}
        <Route path="vehicles/:id" element={<VehicleDetail />} />
        {canEdit && <Route path="vehicles/:id/edit" element={<VehicleForm key="edit" />} />}
        <Route path="services" element={<Services />} />
        {isAdmin && <Route path="users" element={<Users />} />}
        <Route path="profile" element={<Profile />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
