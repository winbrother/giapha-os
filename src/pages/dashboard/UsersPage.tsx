import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useUser } from '@/components/UserProvider'
import AdminUserList from '@/components/AdminUserList'
import { AdminUserData } from '@/types'

export default function UsersPage() {
  const { isAdmin, profile, supabase } = useUser()
  const [users, setUsers] = useState<AdminUserData[]>([])
  const [loadingData, setLoadingData] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!isAdmin) return

    async function fetchUsers() {
      try {
        const { data, error: fetchError } = await supabase.rpc('get_admin_users')
        if (fetchError) throw fetchError
        setUsers((data as AdminUserData[]) || [])
      } catch (err) {
        console.error('Error fetching admin users:', err)
        setError((err as Error).message || 'Có lỗi xảy ra khi tải danh sách người dùng.')
      } finally {
        setLoadingData(false)
      }
    }

    fetchUsers()
  }, [isAdmin, supabase])

  if (!isAdmin) {
    return <Navigate to="/dashboard" replace />
  }

  return (
    <main className="flex-1 overflow-auto bg-stone-50/50 flex flex-col pt-8 relative w-full">
      <div className="max-w-7xl mx-auto px-4 pb-8 sm:px-6 lg:px-8 w-full relative z-10">
        <div className="mb-8 flex flex-col sm:flex-row justify-between items-start sm:items-center">
          <div>
            <h1 className="title">Quản lý Người dùng</h1>
            <p className="text-stone-500 mt-2 text-sm sm:text-base">
              Danh sách các tài khoản đang tham gia vào hệ thống.
            </p>
          </div>
        </div>

        {loadingData ? (
          <div className="flex flex-col items-center justify-center py-12 gap-4">
            <div className="size-8 border-4 border-amber-600 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-stone-500 font-medium">Đang tải danh sách người dùng...</p>
          </div>
        ) : error ? (
          <div className="text-red-600 font-medium text-center py-6">{error}</div>
        ) : (
          <AdminUserList initialUsers={users} currentUserId={profile?.id || ''} />
        )}
      </div>
    </main>
  )
}
