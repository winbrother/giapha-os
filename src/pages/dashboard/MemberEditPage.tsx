"use client";

import React, { useEffect, useState } from "react";
import MemberForm from "@/components/MemberForm";
import { useUser } from "@/components/UserProvider";
import { postgrestClient } from "@/lib/postgrest";
import { ArrowLeft } from "lucide-react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { Person } from "@/types";

export default function MemberEditPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isAdmin, isEditor, loading: authLoading } = useUser();
  
  const [initialData, setInitialData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const canEdit = isAdmin || isEditor;

  useEffect(() => {
    if (authLoading) return;
    if (!canEdit) {
      setLoading(false);
      return;
    }
    if (!id) return;

    const fetchData = async () => {
      setLoading(true);
      setError(null);
      try {
        // Fetch Public Data
        const { data: person, error: personError } = await postgrestClient
          .from("persons")
          .select("*")
          .eq("id", id)
          .single();

        if (personError || !person) {
          throw new Error("Không tìm thấy thành viên.");
        }

        // Fetch Private Data if Admin
        let privateData = null;
        if (isAdmin) {
          const { data: privData } = await postgrestClient
            .from("person_details_private")
            .select("*")
            .eq("person_id", id)
            .single();
          privateData = privData || null;
        }

        const mergedData = isAdmin ? { ...person, ...privateData } : { ...person };
        setInitialData(mergedData);
      } catch (err: any) {
        console.error("Error fetching member edit data:", err);
        setError(err.message || "Đã xảy ra lỗi.");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [id, isAdmin, isEditor, authLoading, canEdit]);

  if (authLoading || loading) {
    return (
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="flex flex-col items-center gap-4">
          <div className="size-10 border-4 border-amber-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-stone-500 font-medium">Đang tải biểu mẫu chỉnh sửa...</p>
        </div>
      </div>
    );
  }

  if (!canEdit) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50">
        <div className="text-center card-feature max-w-sm mx-auto">
          <h1 className="text-2xl font-bold text-stone-800">Truy cập bị từ chối</h1>
          <p className="text-stone-600 mt-2">Bạn không có quyền chỉnh sửa thành viên.</p>
          <button onClick={() => navigate("/dashboard/members")} className="btn-primary rounded-full mt-4">
            Quay lại phả hệ
          </button>
        </div>
      </div>
    );
  }

  if (error || !initialData) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
        <div className="max-w-md w-full card-feature">
          <h2 className="text-2xl font-serif font-bold text-red-600 mb-2">Đã xảy ra lỗi</h2>
          <p className="text-stone-600 mb-4">{error || "Không tìm thấy hồ sơ thành viên."}</p>
          <button onClick={() => navigate("/dashboard/members")} className="btn-primary rounded-full">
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
            to={`/dashboard/members/${id}`}
            className="p-2 -ml-2 text-stone-400 hover:text-stone-600 hover:bg-stone-100 rounded-full transition-colors"
            title="Quay lại chi tiết"
          >
            <ArrowLeft className="size-5" />
          </Link>
          <h1 className="title">Chỉnh Sửa Thành Viên</h1>
        </div>
      </div>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 relative z-10 w-full flex-1">
        <MemberForm initialData={initialData} isEditing={true} isAdmin={isAdmin} />
      </main>
    </div>
  );
}
