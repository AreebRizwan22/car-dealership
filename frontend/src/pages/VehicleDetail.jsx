import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../auth'
import ServiceForm from '../components/ServiceForm'
import { Badge, ConfirmDelete, ErrorNote, Loading, Plate } from '../components/ui'
import { useApi } from '../hooks'
import { FUEL, SERVICE_STATUS, SERVICE_TYPE, TRANSMISSION, VEHICLE_STATUS, carName, date, km, money } from '../labels'

export default function VehicleDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { canEdit, isAdmin } = useAuth()
  const { data: v, error, loading, reload } = useApi(`/vehicles/${id}/`)
  // { type: 'add' | 'edit' | 'delete-record' | 'delete-vehicle', record? }
  const [dialog, setDialog] = useState(null)
  const close = () => setDialog(null)
  const closeAndReload = () => {
    close()
    reload()
  }

  if (error) {
    return error.status === 404 ? (
      <>
        <h1>Vehicle not found</h1>
        <p>
          It may have been deleted, or it isn't linked to your account. <Link to="/vehicles">Back to vehicles</Link>
        </p>
      </>
    ) : (
      <ErrorNote error={error} onRetry={reload} />
    )
  }
  if (!v || loading) return <Loading />

  const facts = [
    ['Chassis number', v.chassis_number],
    ['Engine number', v.engine_number],
    ['Variant', v.variant],
    ['Colour', v.color],
    ['Fuel', FUEL[v.fuel_type]],
    ['Transmission', TRANSMISSION[v.transmission]],
    ['Mileage', km(v.mileage)],
    ['Price', v.price && money(v.price)],
    ['Owner', v.owner_detail?.name || v.owner_name],
    ['Owner phone', v.owner_detail?.phone || v.owner_phone],
  ].filter(([, value]) => value)

  return (
    <>
      <p className="crumb">
        <Link to="/vehicles">{canEdit ? 'Vehicles' : 'My vehicles'}</Link>
      </p>
      <div className="page-head">
        <div className="car-title">
          <Plate number={v.registration_number} />
          <h1>{carName(v)}</h1>
          <Badge value={v.status} labels={VEHICLE_STATUS} />
        </div>
        <div className="actions">
          {canEdit && (
            <Link className="btn" to={`/vehicles/${v.id}/edit`}>
              Edit vehicle
            </Link>
          )}
          {isAdmin && (
            <button type="button" className="btn danger-text" onClick={() => setDialog({ type: 'delete-vehicle' })}>
              Delete
            </button>
          )}
        </div>
      </div>

      <dl className="facts">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      {v.notes && <p className="pre notes">{v.notes}</p>}

      <section>
        <div className="section-head">
          <h2>Service history</h2>
          {canEdit && (
            <button type="button" className="btn primary" onClick={() => setDialog({ type: 'add' })}>
              Add service record
            </button>
          )}
        </div>
        {v.service_records.length === 0 && <p className="empty">No service records for this vehicle yet.</p>}
        <ol className="history">
          {v.service_records.map((s) => (
            <li key={s.id}>
              <div className="when">
                <strong>{date(s.service_date)}</strong>
                {s.odometer_km != null && <span>{km(s.odometer_km)}</span>}
              </div>
              <div className="what">
                <h3>
                  {SERVICE_TYPE[s.service_type]} <Badge value={s.status} labels={SERVICE_STATUS} />
                </h3>
                <p className="pre">{s.description}</p>
                {s.parts_used && <p className="pre muted">Parts: {s.parts_used}</p>}
                {s.notes && <p className="pre muted">Notes: {s.notes}</p>}
                {s.technician_detail && <p className="muted">Technician: {s.technician_detail.name}</p>}
                {(s.next_service_date || s.next_service_km != null) && (
                  <p className="muted">
                    Next service:{' '}
                    {[s.next_service_date && date(s.next_service_date), s.next_service_km != null && km(s.next_service_km)]
                      .filter(Boolean)
                      .join(' or ')}
                  </p>
                )}
              </div>
              <div className="cost">
                <strong>{money(s.cost)}</strong>
                {canEdit && (
                  <div className="actions">
                    <button type="button" className="btn small" onClick={() => setDialog({ type: 'edit', record: s })}>
                      Edit
                    </button>
                    {isAdmin && (
                      <button
                        type="button"
                        className="btn small danger-text"
                        onClick={() => setDialog({ type: 'delete-record', record: s })}
                      >
                        Delete
                      </button>
                    )}
                  </div>
                )}
              </div>
            </li>
          ))}
        </ol>
      </section>

      {(dialog?.type === 'add' || dialog?.type === 'edit') && (
        <ServiceForm vehicle={v} record={dialog.record} onClose={close} onSaved={closeAndReload} />
      )}
      {dialog?.type === 'delete-record' && (
        <ConfirmDelete
          title="Delete this service record?"
          onClose={close}
          onConfirm={async () => {
            await api(`/service-records/${dialog.record.id}/`, { method: 'DELETE' })
            closeAndReload()
          }}
        >
          {SERVICE_TYPE[dialog.record.service_type]} on {date(dialog.record.service_date)} will be permanently removed.
        </ConfirmDelete>
      )}
      {dialog?.type === 'delete-vehicle' && (
        <ConfirmDelete
          title="Delete this vehicle?"
          onClose={close}
          onConfirm={async () => {
            await api(`/vehicles/${v.id}/`, { method: 'DELETE' })
            navigate('/vehicles', { replace: true })
          }}
        >
          {carName(v)} and its service history ({v.service_records.length}{' '}
          {v.service_records.length === 1 ? 'record' : 'records'}) will be permanently removed.
        </ConfirmDelete>
      )}
    </>
  )
}
