import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, query } from '../api'
import { useAuth } from '../auth'
import ServiceForm from '../components/ServiceForm'
import { Badge, ConfirmDelete, ErrorNote, FilterSelect, Loading, Pagination, Plate, SearchBox } from '../components/ui'
import { useApi, useFilters } from '../hooks'
import { SERVICE_STATUS, SERVICE_TYPE, carName, date, money } from '../labels'

export default function Services() {
  const { canEdit, isAdmin } = useAuth()
  const { get, set } = useFilters()
  const page = Number(get('page')) || 1
  const filters = { search: get('search'), status: get('status'), service_type: get('service_type') }
  const { data, error, loading, reload } = useApi(`/service-records/${query({ ...filters, page })}`)
  const [dialog, setDialog] = useState(null) // { type: 'add' | 'edit' | 'delete', record? }
  const onSearch = useCallback((v) => set('search', v), [set])
  const close = () => setDialog(null)

  return (
    <>
      <div className="page-head">
        <h1>{canEdit ? 'Service records' : 'Service history'}</h1>
        {canEdit && (
          <button type="button" className="btn primary" onClick={() => setDialog({ type: 'add' })}>
            Add service record
          </button>
        )}
      </div>
      <div className="filters">
        <SearchBox label="Search plate, chassis, work or parts" value={filters.search} onChange={onSearch} />
        <FilterSelect label="Status" options={SERVICE_STATUS} value={filters.status} onChange={(v) => set('status', v)} />
        <FilterSelect
          label="Type"
          options={SERVICE_TYPE}
          value={filters.service_type}
          onChange={(v) => set('service_type', v)}
        />
      </div>

      <ErrorNote error={error} onRetry={page > 1 ? () => set('page', '') : reload} />
      {!data && !error && <Loading />}
      {data?.count === 0 && (
        <p className="empty">
          {Object.values(filters).some(Boolean) ? 'No service records match these filters.' : 'No service records yet.'}
        </p>
      )}
      {data?.count > 0 && (
        <div className="table-wrap" aria-busy={loading}>
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Registration</th>
                <th>Vehicle</th>
                <th>Work</th>
                <th>Technician</th>
                <th>Status</th>
                <th className="num">Cost</th>
                {canEdit && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {data.results.map((s) => (
                <tr key={s.id}>
                  <td className="nowrap">{date(s.service_date)}</td>
                  <td>
                    <Plate number={s.vehicle_detail.registration_number} />
                  </td>
                  <td>
                    <Link to={`/vehicles/${s.vehicle}`}>{carName(s.vehicle_detail)}</Link>
                  </td>
                  <td className="work">
                    {SERVICE_TYPE[s.service_type]}
                    <span className="sub">{s.description}</span>
                  </td>
                  <td>{s.technician_detail?.name ?? '–'}</td>
                  <td>
                    <Badge value={s.status} labels={SERVICE_STATUS} />
                  </td>
                  <td className="num">{money(s.cost)}</td>
                  {canEdit && (
                    <td>
                      <div className="actions">
                        <button type="button" className="btn small" onClick={() => setDialog({ type: 'edit', record: s })}>
                          Edit
                        </button>
                        {isAdmin && (
                          <button
                            type="button"
                            className="btn small danger-text"
                            onClick={() => setDialog({ type: 'delete', record: s })}
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data && <Pagination count={data.count} page={page} onPage={(p) => set('page', String(p))} />}

      {(dialog?.type === 'add' || dialog?.type === 'edit') && (
        <ServiceForm
          record={dialog.record}
          onClose={close}
          onSaved={() => {
            close()
            reload()
          }}
        />
      )}
      {dialog?.type === 'delete' && (
        <ConfirmDelete
          title="Delete this service record?"
          onClose={close}
          onConfirm={async () => {
            await api(`/service-records/${dialog.record.id}/`, { method: 'DELETE' })
            close()
            // Deleting the last row of a page would leave that page missing.
            if (data.results.length === 1 && page > 1) set('page', String(page - 1))
            else reload()
          }}
        >
          {SERVICE_TYPE[dialog.record.service_type]} for {carName(dialog.record.vehicle_detail)} on{' '}
          {date(dialog.record.service_date)} will be permanently removed.
        </ConfirmDelete>
      )}
    </>
  )
}
