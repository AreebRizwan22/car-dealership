# Car Dealership & Workshop Dashboard

React + Django REST Framework + SQLite.

## Roles

| Role | Can do |
|------|--------|
| **Admin** | Everything: manage users (add / edit role / deactivate / remove), approve staff sign-ups, delete vehicles and service records |
| **Staff** (workshop / dealer) | Add and edit vehicles and service records |
| **Customer** | View their own vehicles and full service history (read-only) |

Customers sign up and can log in immediately. **Staff sign-ups stay inactive until an admin approves them.**

## Backend setup (Step 1)

```bash
cd backend
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt

python manage.py makemigrations accounts dealership
python manage.py migrate
python manage.py seed_demo       # optional demo users + vehicles
python manage.py runserver       # http://127.0.0.1:8000
```

Demo logins (from `seed_demo`, development only):
`admin / Admin@12345`, `mechanic1 / Staff@12345`, `customer1 / Customer@12345`

## Frontend setup (Step 2)

Keep the backend running, then in a second terminal:

```bash
cd frontend
npm install
npm run dev                      # http://localhost:5173
```

In development, Vite forwards `/api` to `http://127.0.0.1:8000` (set `BACKEND_URL` to change it).
For a production build hosted separately from the API, set `VITE_API_URL` (e.g.
`https://api.example.com/api`) before `npm run build`, and add the site's address to
`CORS_ALLOWED_ORIGINS` in `backend/config/settings.py`.

## API

All endpoints are under `/api/`. Authenticated calls send `Authorization: Token <token>`.

| Method | Endpoint | Who |
|--------|----------|-----|
| POST | `/auth/register/` | public (role: `customer` or `staff`) |
| POST | `/auth/login/` | public (username or email + password) |
| POST | `/auth/logout/` | logged in |
| GET / PATCH | `/auth/me/` | logged in |
| POST | `/auth/change-password/` | logged in |
| CRUD | `/users/` | admin |
| CRUD | `/vehicles/` | read: all (customers see own); write: staff/admin; delete: admin |
| CRUD | `/service-records/` | read: all (customers see own); write: staff/admin; delete: admin |
| GET | `/dashboard/stats/` | logged in (scoped by role) |
| GET | `/technicians/`, `/customers/` | staff/admin (dropdown data) |

List endpoints support `?search=`, `?ordering=`, `?page=`, `?page_size=`, plus filters such as
`/vehicles/?status=in_service` and `/service-records/?vehicle=3`.

## Notes

- **Chassis number** is required and unique. It is not forced to 17 characters, because Japanese-import chassis numbers (e.g. `NZE141-1234567`) are shorter than a full VIN.
- **Registration number** is optional (new or unregistered cars), but unique when provided.
- Adding a service record with a higher odometer reading updates the vehicle's mileage automatically.
