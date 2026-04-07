import { useAuthStore } from '../store/authStore'
import { LogOut } from 'lucide-react'

export default function Navbar() {
  const { user, logout } = useAuthStore()

  const handleLogout = () => {
    logout()
  }

  return (
    <nav className="bg-white border-b border-gray-200 px-8 py-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-gray-600 text-sm">Welcome back,</p>
          <p className="text-lg font-semibold text-gray-900">
            {user?.first_name} {user?.last_name}
          </p>
        </div>
        <button
          onClick={handleLogout}
          className="flex items-center gap-2 px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition"
        >
          <LogOut className="w-5 h-5" />
          Logout
        </button>
      </div>
    </nav>
  )
}
