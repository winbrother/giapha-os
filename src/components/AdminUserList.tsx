"use client";

import { ShieldCheck } from "lucide-react";

export default function AdminUserList() {
  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="bg-stone-50 border border-stone-200 rounded-2xl p-8 text-center shadow-sm">
        <div className="size-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4">
          <ShieldCheck className="size-8" />
        </div>
        <h2 className="text-xl font-bold text-stone-900 mb-2">
          Bảo mật & Quản lý truy cập
        </h2>
        <p className="text-stone-600 max-w-lg mx-auto text-sm leading-relaxed mb-6">
          Hệ thống đang hoạt động ở chế độ phân quyền trực tiếp qua NGINX Proxy Manager (Reverse Proxy). Tính năng đăng nhập và quản lý tài khoản trên ứng dụng web đã được tối ưu loại bỏ.
        </p>
        <div className="inline-flex items-center px-4 py-2 bg-stone-900 text-stone-100 rounded-xl text-xs font-medium">
          Trạng thái: Bảo vệ bởi NGINX Proxy Manager
        </div>
      </div>
    </div>
  );
}
