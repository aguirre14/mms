import { Link } from 'react-router-dom'
import { Briefcase, Home } from 'lucide-react'

export default function Sidebar() {
  return (
    <aside className="w-64 bg-gray-900 text-white">
      <div className="p-6">
        <h1 className="text-2xl font-bold">MMS</h1>
        <p className="text-gray-400 text-sm">Matter Management</p>
      </div>

      <nav className="mt-8 space-y-2 px-4">
        <Link
          to="/"
          className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-gray-800 transition text-gray-100"
        >
          <Home className="w-5 h-5" />
          Dashboard
        </Link>

        <Link
          to="/matters"
          className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-gray-800 transition text-gray-100"
        >
          <Briefcase className="w-5 h-5" />
          Matters
        </Link>

      </nav>
    </aside>
  )
}
