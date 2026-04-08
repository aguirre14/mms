import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { DollarSign, Timer } from 'lucide-react'
import { useAuthStore } from '../store/authStore'
import { matterService, timeEntryService } from '../services/api'
import { ActivityItem, BillingSummary, Matter } from '../types'

export default function DashboardPage() {
  const user = useAuthStore((s) => s.user)
  const [matters, setMatters] = useState<Matter[]>([])
  const [activity, setActivity] = useState<ActivityItem[]>([])
  const [billingSummary, setBillingSummary] = useState<BillingSummary>({
    entry_count: 0,
    total_hours: 0,
    total_value: 0,
  })
  const [loading, setLoading] = useState(true)
  const recentMatters = matters.slice(0, 5)

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [mattersResponse, activityResponse, billingResponse] = await Promise.all([
          matterService.getAll(),
          matterService.getRecentActivity(),
          timeEntryService.getSummary(),
        ])
        setMatters(mattersResponse.data)
        setActivity(activityResponse.data)
        setBillingSummary(billingResponse.data)
      } catch (error) {
        console.error('Error fetching dashboard data:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchDashboardData()
  }, [])

  return (
    <div className="space-y-8">
      <div>
        <h1 className="mb-2 text-3xl font-bold">Dashboard</h1>
        <p className="text-gray-600">Keep up with your matters, team activity, and open work.</p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3 xl:grid-cols-6">
        <div className="rounded-lg bg-white p-6 shadow">
          <p className="text-sm text-gray-600">Total Matters</p>
          <p className="text-3xl font-bold text-blue-600">{matters.length}</p>
        </div>
        <div className="rounded-lg bg-white p-6 shadow">
          <p className="text-sm text-gray-600">Active Matters</p>
          <p className="text-3xl font-bold text-green-600">
            {matters.filter((m) => m.status === 'active').length}
          </p>
        </div>
        <div className="rounded-lg bg-white p-6 shadow">
          <p className="text-sm text-gray-600">On Hold</p>
          <p className="text-3xl font-bold text-amber-600">
            {matters.filter((m) => m.status === 'on_hold').length}
          </p>
        </div>
        <div className="rounded-lg bg-white p-6 shadow">
          <p className="text-sm text-gray-600">Your Role</p>
          <p className="text-2xl font-bold capitalize text-gray-900">{user?.role}</p>
        </div>
        <div className="rounded-lg bg-white p-6 shadow">
          <div className="flex items-center gap-3">
            <div className="rounded-full bg-blue-100 p-3 text-blue-600">
              <Timer className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm text-gray-600">Logged Hours</p>
              <p className="text-2xl font-bold text-gray-900">
                {billingSummary.total_hours.toFixed(2)}
              </p>
            </div>
          </div>
        </div>
        <div className="rounded-lg bg-white p-6 shadow">
          <div className="flex items-center gap-3">
            <div className="rounded-full bg-emerald-100 p-3 text-emerald-600">
              <DollarSign className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm text-gray-600">Estimated Billables</p>
              <p className="text-2xl font-bold text-gray-900">
                ${billingSummary.total_value.toFixed(2)}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.3fr,0.9fr]">
        <div className="rounded-lg bg-white p-6 shadow">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-semibold">Recent Matters</h2>
            <Link to="/matters" className="text-sm font-medium text-blue-600 hover:text-blue-700">
              View all
            </Link>
          </div>
          {loading ? (
            <p className="text-gray-600">Loading...</p>
          ) : recentMatters.length === 0 ? (
            <p className="text-gray-600">No matters yet</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="border-b bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">Title</th>
                    <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">Status</th>
                    <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">Created</th>
                  </tr>
                </thead>
                <tbody>
                  {recentMatters.map((matter) => (
                    <tr key={matter.id} className="border-b hover:bg-gray-50">
                      <td className="px-4 py-3 text-sm text-gray-900">
                        <Link to={`/matters/${matter.id}`} className="font-medium hover:text-blue-600">
                          {matter.title}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-sm">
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
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        {new Date(matter.created_at).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="rounded-lg bg-white p-6 shadow">
          <h2 className="mb-4 text-xl font-semibold">Latest Activity</h2>
          {loading ? (
            <p className="text-gray-600">Loading...</p>
          ) : activity.length === 0 ? (
            <p className="text-gray-600">No recent activity yet</p>
          ) : (
            <div className="space-y-4">
              {activity.map((item) => (
                <div key={item.id} className="rounded-lg border border-gray-200 p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="font-medium text-gray-900">{item.title}</p>
                      {item.description && (
                        <p className="mt-1 text-sm text-gray-600">{item.description}</p>
                      )}
                      <div className="mt-2 flex flex-wrap gap-3 text-xs text-gray-500">
                        {item.actor_name && <span>{item.actor_name}</span>}
                        <span>{new Date(item.created_at).toLocaleString()}</span>
                      </div>
                    </div>
                    <Link
                      to={`/matters/${item.matter_id}`}
                      className="text-sm font-medium text-blue-600 hover:text-blue-700"
                    >
                      Open
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
