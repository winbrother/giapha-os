import AdminUserList from "@/components/AdminUserList";

export default function UsersPage() {
  return (
    <main className="flex-1 overflow-auto bg-stone-50/50 flex flex-col pt-8 relative w-full">
      <div className="max-w-7xl mx-auto px-4 pb-8 sm:px-6 lg:px-8 w-full relative z-10">
        <div className="mb-8 flex flex-col sm:flex-row justify-between items-start sm:items-center">
          <div>
            <h1 className="title">Quản lý Người dùng & Phân quyền</h1>
            <p className="text-stone-500 mt-2 text-sm sm:text-base">
              Thông tin bảo mật và truy cập hệ thống.
            </p>
          </div>
        </div>

        <AdminUserList />
      </div>
    </main>
  );
}
