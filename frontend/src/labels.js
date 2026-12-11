// Choice values must match the backend models.
export const VEHICLE_STATUS = { in_stock: 'In stock', sold: 'Sold', in_service: 'In service' }
export const FUEL = { petrol: 'Petrol', diesel: 'Diesel', hybrid: 'Hybrid', electric: 'Electric', cng: 'CNG' }
export const TRANSMISSION = { manual: 'Manual', automatic: 'Automatic' }
export const SERVICE_STATUS = { pending: 'Pending', in_progress: 'In progress', completed: 'Completed' }
export const SERVICE_TYPE = {
  oil_change: 'Oil change',
  general: 'General service',
  inspection: 'Inspection',
  brakes: 'Brakes',
  tyres: 'Tyres / alignment',
  battery: 'Battery / electrical',
  ac: 'AC service',
  engine: 'Engine repair',
  transmission: 'Transmission',
  bodywork: 'Bodywork / paint',
  other: 'Other',
}
export const ROLE = { admin: 'Admin', staff: 'Workshop staff', customer: 'Customer' }

const number = new Intl.NumberFormat('en-PK')
const rupees = new Intl.NumberFormat('en-PK', { minimumFractionDigits: 2, trailingZeroDisplay: 'stripIfInteger' })
const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

export const money = (v) => (v == null || v === '' ? '–' : `Rs ${rupees.format(v)}`)
export const km = (v) => (v == null ? '–' : `${number.format(v)} km`)
// Plain dates ("2026-01-31") are read as local time so the day never shifts.
export const date = (v) => (v ? day.format(new Date(v.length === 10 ? `${v}T00:00` : v)) : '–')

export const today = () => {
  const d = new Date()
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}

export const carName = (v) => `${v.year} ${v.make} ${v.model}`
