import { Outlet } from 'react-router-dom'
import DashboardHeader from "@/components/DashboardHeader";
import Footer from "@/components/Footer";

export default function DashboardLayout() {
  return (
    <div className="min-h-screen bg-neutral text-primary flex flex-col font-sans">
      <DashboardHeader />
      <Outlet />
      <Footer
        className="mt-auto bg-white border-t border-stone-200"
        showDisclaimer={true}
      />
    </div>
  )
}
