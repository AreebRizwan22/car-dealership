import { useCallback } from 'react'
import { Link } from 'react-router-dom'
import { query } from '../api'
import { useAuth } from '../auth'
import { Badge, ErrorNote, FilterSelect, Loading, Pagination, Plate, SearchBox } from '../components/ui'
import { useApi, useFilters } from '../hooks'
import { FUEL, VEHICLE_STATUS, carName, date, km, money } from '../labels'

const SORT = {
  '-year': 'Newest model year',
  year: 'Oldest model year',
  mileage: 'Lowest mileage',
  '-price': 'Highest price',
  price: 'Lowest price',
}

export default function Vehicles() {
  const { canEdit } = useAuth()
  const { get, set } = useFilters()
  const page = Number(get('page')) || 1
  const filters = { search: get('search'), status: get('status'), fuel_type: get('fuel_type') }
  const { data, error, loading, reload } = useApi(
    `/vehicles/${query({ ...filters, ordering: get('ordering'), page })}`,
  )
  const filtered = Object.values(filters).some(Boolean)
  const onSearch = useCallback((v) => set('search', v), [set])

  return (
    <>
      <div className="page-head">
        <h1>{canEdit ? 'Vehicles' : 'My vehicles'}</h1>
        {canEdit && (
          <Link className="btn primary" to="/vehicles/new">
            Add vehicle
          </Link>
        )}
      </div>
      <div className="filters">
        <SearchBox label="Search plate, chassis, make or owner" value={filters.search} onChange={onSearch} />
        <FilterSelect label="Status" options={VEHICLE_STATUS} value={filters.status} onChange={(v) => set('status', v)} />
        <FilterSelect label="Fuel" options={FUEL} value={filters.fuel_type} onChange={(v) => set('fuel_type', v)} />
        <select aria-label="Sort by" value={get('ordering')} onChange={(e) => set('ordering', e.target.value)}>
          <option value="">Recently added</option>
          {Object.entries(SORT).map(([v, text]) => (
            <option key={v} value={v}>
              {text}
            </option>
          ))}
        </select>
      </div>

      <ErrorNote error={error} onRetry={page > 1 ? () => set('page', '') : reload} />
      {!data && !error && <Loading />}
      {data?.count === 0 && (
        <p className="empty">
          {filtered
            ? 'No vehicles match these filters.'
            : canEdit
              ? 'No vehicles yet. Add the first one to get started.'
              : 'No vehicles are linked to your account yet. Ask the workshop to link yours.'}
        </p>
      )}
      {data?.count > 0 && (
        <div className="table-wrap" aria-busy={loading}>
          <table>
            <thead>
              <tr>
                <th>Registration</th>
                <th>Vehicle</th>
                <th>Chassis number</th>
                <th>Status</th>
                <th className="num">Mileage</th>
                {canEdit && <th className="num">Price</th>}
                {canEdit && <th>Owner</th>}
                <th>Last service</th>
              </tr>
            </thead>
            <tbody>
              {data.results.map((v) => (
                <tr key={v.id}>
                  <td>
                    <Plate number={v.registration_number} />
                  </td>
                  <td>
                    <Link to={`/vehicles/${v.id}`}>{carName(v)}</Link>
                    {v.variant && <span className="sub">{v.variant}</span>}
                  </td>
                  <td className="code">{v.chassis_number}</td>
                  <td>
                    <Badge value={v.status} labels={VEHICLE_STATUS} />
                  </td>
                  <td className="num">{km(v.mileage)}</td>
                  {canEdit && <td className="num">{money(v.price)}</td>}
                  {canEdit && <td>{v.owner_detail?.name || v.owner_name || '–'}</td>}
                  <td>{date(v.last_service_date)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data && <Pagination count={data.count} page={page} onPage={(p) => set('page', String(p))} />}
    </>
  )
}
