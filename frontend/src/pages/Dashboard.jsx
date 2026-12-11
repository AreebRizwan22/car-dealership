import { Link } from 'react-router-dom'
import { useAuth } from '../auth'
import { Badge, ErrorNote, Loading, Plate } from '../components/ui'
import { useApi } from '../hooks'
import { SERVICE_STATUS, SERVICE_TYPE, carName, date, km, money } from '../labels'

function Stat({ label, value, note }) {
  return (
    <div className="stat">
      <dt>{label}</dt>
      <dd>{value}</dd>
      {note && <dd className="note">{note}</dd>}
    </div>
  )
}

export default function Dashboard() {
  const { user, canEdit } = useAuth()
  const { data, error, reload } = useApi('/dashboard/stats/')

  if (error) return <ErrorNote error={error} onRetry={reload} />
  if (!data) return <Loading />

  const cars = data.vehicles_by_status
  const jobs = data.services_by_status
  const busiest = Math.max(1, ...data.services_by_type.map((t) => t.count))

  return (
    <>
      <div className="page-head">
        <h1>{canEdit ? 'Dashboard' : `Welcome, ${user.first_name || user.username}`}</h1>
        {canEdit && (
          <Link className="btn primary" to="/vehicles/new">
            Add vehicle
          </Link>
        )}
      </div>

      {data.pending_approvals > 0 && (
        <p className="notice">
          {data.pending_approvals === 1
            ? '1 staff account is inactive and may need approval.'
            : `${data.pending_approvals} staff accounts are inactive and may need approval.`}{' '}
          <Link to="/users?role=staff&is_active=false">Review</Link>
        </p>
      )}

      <dl className="stats">
        <Stat
          label={canEdit ? 'Vehicles' : 'My vehicles'}
          value={data.vehicles_total}
          note={canEdit ? `${cars.in_stock ?? 0} in stock, ${cars.sold ?? 0} sold` : undefined}
        />
        <Stat label="In the workshop" value={cars.in_service ?? 0} />
        <Stat
          label="Open jobs"
          value={(jobs.pending ?? 0) + (jobs.in_progress ?? 0)}
          note={`${jobs.completed ?? 0} completed`}
        />
        <Stat label={canEdit ? 'Service revenue' : 'Total spent'} value={money(data.revenue)} note="Completed jobs" />
        {data.users_total != null && (
          <Stat label="Users" value={data.users_total} note={`Customers: ${data.users_by_role.customer ?? 0}`} />
        )}
      </dl>

      <section>
        <h2>Service due in the next 30 days</h2>
        {data.upcoming_due.length === 0 ? (
          <p className="empty">Nothing due in the next 30 days.</p>
        ) : (
          <ul className="rows">
            {data.upcoming_due.map((s) => (
              <li key={s.id}>
                <Plate number={s.vehicle_detail.registration_number} />
                <Link to={`/vehicles/${s.vehicle}`}>{carName(s.vehicle_detail)}</Link>
                <span className="end">
                  {date(s.next_service_date)}
                  {s.next_service_km != null && ` or ${km(s.next_service_km)}`}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="split">
        <section>
          <h2>Latest service records</h2>
          {data.recent_services.length === 0 ? (
            <p className="empty">No service records yet.</p>
          ) : (
            <ul className="rows">
              {data.recent_services.map((s) => (
                <li key={s.id}>
                  <span className="muted">{date(s.service_date)}</span>
                  <span>
                    {SERVICE_TYPE[s.service_type]},{' '}
                    <Link to={`/vehicles/${s.vehicle}`}>{carName(s.vehicle_detail)}</Link>
                  </span>
                  <span className="end">
                    <Badge value={s.status} labels={SERVICE_STATUS} />
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
        {data.services_by_type.length > 0 && (
          <section>
            <h2>Jobs by type</h2>
            <ul className="bars">
              {data.services_by_type.map((t) => (
                <li key={t.service_type}>
                  <span>{SERVICE_TYPE[t.service_type]}</span>
                  <span className="bar" aria-hidden="true">
                    <i style={{ width: `${(t.count / busiest) * 100}%` }} />
                  </span>
                  <span className="num">{t.count}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </>
  )
}
