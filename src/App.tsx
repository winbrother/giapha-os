import React from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { UserProvider, useUser } from '@/components/UserProvider'

// Lazy load all pages
const LandingPage = React.lazy(() => import('@/pages/LandingPage'))
const LoginPage = React.lazy(() => import('@/pages/LoginPage'))
const AboutPage = React.lazy(() => import('@/pages/AboutPage'))
const SetupPage = React.lazy(() => import('@/pages/SetupPage'))
const MissingDbConfigPage = React.lazy(() => import('@/pages/MissingDbConfigPage'))

// Dashboard layout and pages
const DashboardLayout = React.lazy(() => import('@/pages/dashboard/DashboardLayout'))
const DashboardPage = React.lazy(() => import('@/pages/dashboard/DashboardPage'))
const MembersPage = React.lazy(() => import('@/pages/dashboard/MembersPage'))
const MemberDetailPage = React.lazy(() => import('@/pages/dashboard/MemberDetailPage'))
const MemberEditPage = React.lazy(() => import('@/pages/dashboard/MemberEditPage'))
const MemberNewPage = React.lazy(() => import('@/pages/dashboard/MemberNewPage'))
const GalleryPage = React.lazy(() => import('@/pages/dashboard/GalleryPage'))
const StatsPage = React.lazy(() => import('@/pages/dashboard/StatsPage'))
const EventsPage = React.lazy(() => import('@/pages/dashboard/EventsPage'))
const KinshipPage = React.lazy(() => import('@/pages/dashboard/KinshipPage'))
const LineagePage = React.lazy(() => import('@/pages/dashboard/LineagePage'))
const UsersPage = React.lazy(() => import('@/pages/dashboard/UsersPage'))
const DataPage = React.lazy(() => import('@/pages/dashboard/DataPage'))

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useUser()

  if (loading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-neutral">
        <div className="flex flex-col items-center gap-4">
          <div className="size-10 border-4 border-amber-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-stone-500 font-medium">Đang tải...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  return <>{children}</>
}

export default function App() {
  return (
    <BrowserRouter>
      <UserProvider>
        <React.Suspense
          fallback={
            <div className="flex h-screen w-screen items-center justify-center bg-neutral">
              <div className="flex flex-col items-center gap-4">
                <div className="size-10 border-4 border-amber-600 border-t-transparent rounded-full animate-spin"></div>
                <p className="text-stone-500 font-medium">Đang tải...</p>
              </div>
            </div>
          }
        >
          <Routes>
            {/* Public routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/setup" element={<SetupPage />} />
            <Route path="/missing-db-config" element={<MissingDbConfigPage />} />

            {/* Protected dashboard routes */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<DashboardPage />} />
              <Route path="members" element={<MembersPage />} />
              <Route path="members/new" element={<MemberNewPage />} />
              <Route path="members/:id" element={<MemberDetailPage />} />
              <Route path="members/:id/edit" element={<MemberEditPage />} />
              <Route path="gallery" element={<GalleryPage />} />
              <Route path="stats" element={<StatsPage />} />
              <Route path="events" element={<EventsPage />} />
              <Route path="kinship" element={<KinshipPage />} />
              <Route path="lineage" element={<LineagePage />} />
              <Route path="users" element={<UsersPage />} />
              <Route path="data" element={<DataPage />} />
            </Route>

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </React.Suspense>
      </UserProvider>
    </BrowserRouter>
  )
}
