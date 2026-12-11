import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '../api'
import { ErrorNote, Field, Loading } from '../components/ui'
import { useApi, useForm } from '../hooks'
import { FUEL, TRANSMISSION, VEHICLE_STATUS, carName } from '../labels'

const MAX_YEAR = new Date().getFullYear() + 1 // same limit as the backend

export default function VehicleForm() {
  const { id } = useParams()
  const vehicle = useApi(id ? `/vehicles/${id}/` : null)
  const customers = useApi('/customers/')
  const error = vehicle.error || customers.error

  if (error) {
    return (
      <ErrorNote
        error={error}
        onRetry={() => {
          vehicle.reload()
          customers.reload()
        }}
      />
    )
  }
  if ((id && (!vehicle.data || vehicle.loading)) || !customers.data) return <Loading />
  return <Editor key={id} vehicle={vehicle.data} customers={customers.data} />
}

function Editor({ vehicle: v, customers }) {
  const navigate = useNavigate()
  const form = useForm(
    {
      registration_number: v?.registration_number ?? '',
      chassis_number: v?.chassis_number ?? '',
      engine_number: v?.engine_number ?? '',
      make: v?.make ?? '',
      model: v?.model ?? '',
      variant: v?.variant ?? '',
      year: v?.year ?? '',
      color: v?.color ?? '',
      fuel_type: v?.fuel_type ?? 'petrol',
      transmission: v?.transmission ?? 'manual',
      mileage: v?.mileage ?? '',
      price: v?.price ?? '',
      status: v?.status ?? 'in_stock',
      owner: v?.owner ?? '',
      owner_name: v?.owner_name ?? '',
      owner_phone: v?.owner_phone ?? '',
      notes: v?.notes ?? '',
    },
    async (values) => {
      const body = {
        ...values,
        mileage: values.mileage === '' ? 0 : values.mileage,
        price: values.price === '' ? null : values.price,
        owner: values.owner || null,
        // Name and phone are only for walk-ins without an account.
        ...(values.owner ? { owner_name: '', owner_phone: '' } : {}),
      }
      const saved = v
        ? await api(`/vehicles/${v.id}/`, { method: 'PATCH', body })
        : await api('/vehicles/', { method: 'POST', body })
      navigate(`/vehicles/${saved.id}`, { replace: true })
    },
  )

  const owners = customers.map((c) => [c.id, c.phone ? `${c.full_name} (${c.phone})` : c.full_name])
  // Keep the current owner selectable even if that account is now inactive.
  if (v?.owner_detail && !owners.some(([id]) => id === v.owner_detail.id)) {
    owners.push([v.owner_detail.id, v.owner_detail.name])
  }

  return (
    <>
      <h1>{v ? `Edit ${carName(v)}` : 'Add vehicle'}</h1>
      <form className="sheet" onSubmit={form.submit}>
        <ErrorNote error={form.error} />
        <fieldset>
          <legend>Identification</legend>
          <div className="form-grid">
            <Field
              label="Chassis number"
              required
              hint="VIN or import chassis number, e.g. NZE141-1234567"
              {...form.bind('chassis_number')}
            />
            <Field
              label="Registration number"
              hint="Leave empty if not registered yet."
              {...form.bind('registration_number')}
            />
            <Field label="Engine number" {...form.bind('engine_number')} />
          </div>
        </fieldset>
        <fieldset>
          <legend>Vehicle</legend>
          <div className="form-grid">
            <Field label="Make" required {...form.bind('make')} />
            <Field label="Model" required {...form.bind('model')} />
            <Field label="Variant" {...form.bind('variant')} />
            <Field
              label="Year"
              type="number"
              required
              min="1950"
              max={MAX_YEAR}
              {...form.bind('year')}
            />
            <Field label="Colour" {...form.bind('color')} />
            <Field label="Mileage (km)" type="number" min="0" {...form.bind('mileage')} />
            <Field label="Fuel" options={FUEL} {...form.bind('fuel_type')} />
            <Field label="Transmission" options={TRANSMISSION} {...form.bind('transmission')} />
          </div>
        </fieldset>
        <fieldset>
          <legend>Status and owner</legend>
          <div className="form-grid">
            <Field label="Status" options={VEHICLE_STATUS} {...form.bind('status')} />
            <Field label="Price (Rs)" type="number" min="0" step="0.01" {...form.bind('price')} />
            <Field
              label="Customer account"
              options={owners}
              placeholder="None or walk-in"
              hint="The customer will see this vehicle when they log in."
              {...form.bind('owner')}
            />
            {!form.values.owner && (
              <>
                <Field label="Walk-in owner name" {...form.bind('owner_name')} />
                <Field label="Walk-in owner phone" type="tel" {...form.bind('owner_phone')} />
              </>
            )}
            <Field label="Notes" multiline wide hint="A linked customer can read these." {...form.bind('notes')} />
          </div>
        </fieldset>
        <div className="form-actions">
          <button className="btn primary" disabled={form.saving}>
            {form.saving ? 'Saving…' : v ? 'Save changes' : 'Add vehicle'}
          </button>
          <Link className="btn" to={v ? `/vehicles/${v.id}` : '/vehicles'}>
            Cancel
          </Link>
        </div>
      </form>
    </>
  )
}
