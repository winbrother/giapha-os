"use client";

import React, { useEffect, useState } from "react";
import DeleteMemberButton from "@/components/DeleteMemberButton";
import MemberDetailContent from "@/context/MemberDetailContent";
import { useUser } from "@/components/UserProvider";
import { postgrestClient } from "@/lib/postgrest";
import { ArrowLeft } from "lucide-react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { Person } from "@/types";

export default function MemberDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isAdmin, isEditor: canEdit } = useUser();
  
  const [person, setPerson] = useState<Person | null>(null);
  const [privateData, setPrivateData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;

    const fetchData = async () => {
      setLoading(true);
      setError(null);
      try {
        // Fetch Person Public Data
        const { data: personData, error: personError } = await postgrestClient
          .from("persons")
          .select("*")
          .eq("id", id)
          .single();

        if (personError || !personData) {
          throw new Error("Không tìm thấy thành viên.");
        }
        setPerson(personData);

        // Fetch Private Data if Admin
        if (isAdmin) {
          const { data: privData } = await postgrestClient
            .from("person_details_private")
            .select("*")
            .eq("person_id", id)
            .single();
          setPrivateData(privData || null);
        }
      } catch (err: any) {
        console.error("Error fetching member details:", err);
        setError(err.message || "Đã xảy ra lỗi.");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [id, isAdmin]);

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="flex flex-col items-center gap-4">
          <div className="size-10 border-4 border-amber-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-stone-500 font-medium">Đang tải chi tiết thành viên...</p>
        </div>
      </div>
    );
  }

  if (error || !person) {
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
      <div className="w-full relative z-20 py-4 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            to="/dashboard/members"
            className="p-2 -ml-2 text-stone-400 hover:text-stone-600 hover:bg-stone-100 rounded-full transition-colors"
            title="Quay lại danh sách"
          >
            <ArrowLeft className="size-5" />
          </Link>
          <h1 className="title">Chi Tiết Thành Viên</h1>
        </div>
        {canEdit && (
          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <Link
              to={`/dashboard/members/${id}/edit`}
              className="btn flex-1 sm:flex-none w-full sm:w-auto text-center"
            >
              Chỉnh sửa
            </Link>
            <DeleteMemberButton memberId={id!} className="flex-1 sm:flex-none" />
          </div>
        )}
      </div>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 relative z-10 w-full flex-1">
        <div className="bg-white/60 rounded-2xl shadow-sm border border-stone-200/60 overflow-hidden hover:shadow-md transition-shadow duration-300">
          <MemberDetailContent
            person={person}
            privateData={privateData}
            isAdmin={isAdmin}
            canEdit={canEdit}
            onRefresh={() => window.location.reload()}
          />
        </div>
      </main>
    </div>
  );
}
