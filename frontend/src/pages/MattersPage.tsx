import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { matterService, userService } from '../services/api'
import { Matter, MatterStatus, User } from '../types'
import { useAuthStore } from '../store/authStore'
import { Plus, Search, Trash2 } from 'lucide-react'

const statusOptions: Array<{ label: string; value: '' | MatterStatus }> = [
  { label: 'All statuses', value: '' },
  { label: 'Active', value: 'active' },
  { label: 'On hold', value: 'on_hold' },
  { label: 'Closed', value: 'closed' },
]

export default function MattersPage() {
  const user = useAuthStore((s) => s.user)
  const [matters, setMatters] = useState<Matter[]>([])
  const [clients, setClients] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [error, setError] = useState('')
  const [filters, setFilters] = useState({
    q: '',
    status: '' as '' | MatterStatus,
  })
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    client_id: '',
  })

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      fetchMatters(filters)
    }, 200)

    return () => window.clearTimeout(timeoutId)
  }, [filters.q, filters.status])

  useEffect(() => {
    if (user?.role === 'admin' || user?.role === 'attorney' || user?.role === 'paralegal') {
      fetchClients()
    }
  }, [])

  const fetchMatters = async (nextFilters = filters) => {
    try {
      setLoading(true)
      const response = await matterService.getAll(nextFilters)
      setMatters(response.data)
    } catch (error) {
      console.error('Error fetching matters:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchClients = async () => {
    try {
      const response = await userService.getClients()
      setClients(response.data)
    } catch (error) {
      console.error('Error fetching clients:', error)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await matterService.create(formData.title, formData.description, formData.client_id)
      setFormData({ title: '', description: '', client_id: '' })
      setShowForm(false)
      await fetchMatters()
    } catch (error: any) {
      console.error('Error creating matter:', error)
      setError(error.response?.data?.error || 'Could not create matter')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure?')) {
      try {
        await matterService.delete(id)
        fetchMatters()
      } catch (error) {
        console.error('Error deleting matter:', error)
      }
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-3xl font-bold">Matters</h1>
          <p className="mt-2 text-gray-600">Search, filter, and manage every matter from one view.</p>
        </div>
        {(user?.role === 'admin' || user?.role === 'attorney') && (
          <button
            onClick={() => setShowForm(!showForm)}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
          >
            <Plus className="h-5 w-5" />
            New Matter
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 rounded-lg bg-white p-4 shadow md:grid-cols-[1.3fr,0.7fr]">
        <label className="relative block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={filters.q}
            onChange={(e) => setFilters((current) => ({ ...current, q: e.target.value }))}
            placeholder="Search by title or description"
            className="w-full rounded-lg border border-gray-300 py-2 pl-10 pr-4 focus:ring-2 focus:ring-blue-500"
          />
        </label>
        <select
          value={filters.status}
          onChange={(e) =>
            setFilters((current) => ({ ...current, status: e.target.value as '' | MatterStatus }))
          }
          className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:ring-2 focus:ring-blue-500"
        >
          {statusOptions.map((option) => (
            <option key={option.label} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      {showForm && (
        <div className="rounded-lg bg-white p-6 shadow">
          <h2 className="mb-4 text-xl font-semibold">Create New Matter</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            )}
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">Matter Title</label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">Description</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:ring-2 focus:ring-blue-500"
                rows={3}
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">Client</label>
              <select
                value={formData.client_id}
                onChange={(e) => setFormData({ ...formData, client_id: e.target.value })}
                className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value="">Select a client</option>
                {clients.map((client) => (
                  <option key={client.id} value={client.id}>
                    {client.first_name} {client.last_name} ({client.email})
                  </option>
                ))}
              </select>
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
              >
                {submitting ? 'Creating...' : 'Create Matter'}
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-lg bg-gray-300 px-4 py-2 text-gray-700 hover:bg-gray-400"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <p className="text-gray-600">Loading...</p>
      ) : matters.length === 0 ? (
        <div className="rounded-lg bg-white p-8 text-center text-gray-600 shadow">
          No matters match the current filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {matters.map((matter) => (
            <Link
              key={matter.id}
              to={`/matters/${matter.id}`}
              className="cursor-pointer rounded-lg bg-white p-6 shadow transition hover:shadow-lg"
            >
              <h3 className="mb-2 text-lg font-semibold">{matter.title}</h3>
              <p className="mb-4 text-sm text-gray-600 line-clamp-3">
                {matter.description || 'No description'}
              </p>
              <div className="flex items-center justify-between">
                <span
                  className={`rounded-full px-3 py-1 text-xs font-medium ${
                    matter.status === 'active'
                      ? 'bg-green-100 text-green-800'
                      : matter.status === 'on_hold'
                      ? 'bg-yellow-100 text-yellow-800'
                      : 'bg-gray-100 text-gray-800'
                  }`}
                >
                  {matter.status}
                </span>
                {(user?.role === 'admin' || user?.role === 'attorney') && (
                  <button
                    onClick={(e) => {
                      e.preventDefault()
                      handleDelete(matter.id)
                    }}
                    className="text-red-600 hover:text-red-800"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
