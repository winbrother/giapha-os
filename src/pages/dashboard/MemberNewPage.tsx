"use client";

import React from "react";
import MemberForm from "@/components/MemberForm";
import { useUser } from "@/components/UserProvider";
import { ArrowLeft } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

export default function MemberNewPage() {
  const navigate = useNavigate();
  const { isAdmin, isEditor, loading: authLoading } = useUser();

  const canEdit = isAdmin || isEditor;

  if (authLoading) {
    return (
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="flex flex-col items-center gap-4">
          <div className="size-10 border-4 border-amber-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-stone-500 font-medium">Đang tải biểu mẫu thêm thành viên...</p>
        </div>
      </div>
    );
  }

  if (!canEdit) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50">
        <div className="text-center card-feature max-w-sm mx-auto">
          <h1 className="text-2xl font-bold text-stone-800">Truy cập bị từ chối</h1>
          <p className="text-stone-600 mt-2">Bạn không có quyền thêm thành viên.</p>
          <button onClick={() => navigate("/dashboard/members")} className="btn-primary rounded-full mt-4">
            Quay lại phả hệ
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 w-full relative flex flex-col pb-8">
      <div className="w-full relative z-20 py-4 px-4 sm:px-6 lg:px-8 max-w-3xl mx-auto flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            to="/dashboard/members"
            className="p-2 -ml-2 text-stone-400 hover:text-stone-600 hover:bg-stone-100 rounded-full transition-colors"
            title="Quay lại danh sách"
          >
            <ArrowLeft className="size-5" />
          </Link>
          <h1 className="title">Thêm Thành Viên Mới</h1>
        </div>
        <Link
          to="/dashboard/members"
          className="px-4 py-2 bg-stone-100/80 text-stone-700 rounded-lg hover:bg-stone-200 hover:text-stone-900 font-medium text-sm transition-all shadow-sm"
        >
          Hủy
        </Link>
      </div>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 relative z-10 w-full flex-1">
        <MemberForm isAdmin={isAdmin} />
      </main>
    </div>
  );
}
