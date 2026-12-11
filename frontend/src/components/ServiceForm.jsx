import { useState } from 'react'
import { api, query } from '../api'
import { useApi, useForm } from '../hooks'
import { SERVICE_STATUS, SERVICE_TYPE, carName, today } from '../labels'
import { ErrorNote, Field, Modal, SearchBox } from './ui'

const vehicleLabel = (v) => `${carName(v)} · ${v.registration_number || v.chassis_number}`

/** Add or edit a service record. `vehicle` fixes the vehicle; without it the user picks one. */
export default function ServiceForm({ record, vehicle, onClose, onSaved }) {
  const [search, setSearch] = useState('')
  const picking = !record && !vehicle
  const vehicles = useApi(picking ? `/vehicles/${query({ search, page_size: 50 })}` : null)
  const technicians = useApi('/technicians/')

  const form = useForm(
    {
      vehicle: record?.vehicle ?? vehicle?.id ?? '',
      service_date: record?.service_date ?? today(),
      service_type: record?.service_type ?? 'general',
      status: record?.status ?? 'pending',
      description: record?.description ?? '',
      parts_used: record?.parts_used ?? '',
      odometer_km: record?.odometer_km ?? '',
      cost: record?.cost ?? '',
      technician: record?.technician ?? '',
      next_service_date: record?.next_service_date ?? '',
      next_service_km: record?.next_service_km ?? '',
      notes: record?.notes ?? '',
    },
    async (v) => {
      const body = {
        ...v,
        odometer_km: v.odometer_km === '' ? null : v.odometer_km,
        cost: v.cost === '' ? 0 : v.cost,
        technician: v.technician || null,
        next_service_date: v.next_service_date || null,
        next_service_km: v.next_service_km === '' ? null : v.next_service_km,
      }
      if (record) {
        delete body.vehicle
        await api(`/service-records/${record.id}/`, { method: 'PATCH', body })
      } else {
        await api('/service-records/', { method: 'POST', body })
      }
      onSaved()
    },
  )

  // Keep the saved technician selectable even if that account is now inactive.
  const techOptions = (technicians.data ?? []).map((t) => [t.id, t.full_name])
  const saved = record?.technician_detail
  if (saved && !techOptions.some(([id]) => id === saved.id)) techOptions.push([saved.id, saved.name])

  return (
    <Modal title={record ? 'Edit service record' : 'Add service record'} onClose={onClose}>
      <form onSubmit={form.submit}>
        <ErrorNote error={form.error || technicians.error || vehicles.error} />
        <div className="form-grid">
          {picking && (
            <div className="wide picker">
              <SearchBox
                label="Find vehicle by plate, chassis, make or owner"
                value={search}
                onChange={(text) => {
                  setSearch(text)
                  form.change('vehicle', '')
                }}
              />
              <Field
                label="Vehicle"
                required
                options={(vehicles.data?.results ?? []).map((v) => [v.id, vehicleLabel(v)])}
                placeholder={vehicles.data?.count === 0 ? 'No matching vehicles' : 'Choose a vehicle'}
                {...form.bind('vehicle')}
              />
            </div>
          )}
          {!picking && <p className="wide form-context">{vehicleLabel(vehicle ?? record.vehicle_detail)}</p>}
          <Field label="Service date" type="date" required {...form.bind('service_date')} />
          <Field label="Type" options={SERVICE_TYPE} {...form.bind('service_type')} />
          <Field label="Status" options={SERVICE_STATUS} {...form.bind('status')} />
          <Field label="Technician" options={techOptions} placeholder="Not assigned" {...form.bind('technician')} />
          <Field label="Work carried out or complaint" multiline required wide {...form.bind('description')} />
          <Field label="Parts used" multiline wide {...form.bind('parts_used')} />
          <Field
            label="Odometer (km)"
            type="number"
            min="0"
            hint="A higher reading updates the vehicle's mileage."
            {...form.bind('odometer_km')}
          />
          <Field label="Cost (Rs)" type="number" min="0" step="0.01" {...form.bind('cost')} />
          <Field
            label="Next service date"
            type="date"
            min={form.values.service_date}
            {...form.bind('next_service_date')}
          />
          <Field label="Next service (km)" type="number" min="0" {...form.bind('next_service_km')} />
          <Field label="Notes" multiline wide hint="The customer can read these." {...form.bind('notes')} />
        </div>
        <div className="form-actions">
          <button className="btn primary" disabled={form.saving}>
            {form.saving ? 'Saving…' : 'Save record'}
          </button>
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
        </div>
      </form>
    </Modal>
  )
}
