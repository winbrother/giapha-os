"use client";

import { AlertCircle, X } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { createClient } from "@/utils/supabase/client";

interface DeleteMemberButtonProps {
  memberId: string;
  className?: string;
}

export default function DeleteMemberButton({
  memberId,
  className = "",
}: DeleteMemberButtonProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  const supabase = createClient();

  const handleDelete = async () => {
    if (
      !window.confirm(
        "Bạn có chắc chắn muốn xoá hồ sơ này không? Hành động này không thể hoàn tác.",
      )
    ) {
      return;
    }

    setIsDeleting(true);
    setError(null);
    try {
      // 1. Get current user profile
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setError("Vui lòng đăng nhập để thực hiện.");
        setIsDeleting(false);
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

      if (profile?.role !== "admin" && profile?.role !== "editor") {
        setError("Từ chối truy cập. Chỉ Admin hoặc Editor mới có quyền xoá hồ sơ.");
        setIsDeleting(false);
        return;
      }

      // 2. Check for existing relationships
      const { data: relationships, error: relationshipError } = await supabase
        .from("relationships")
        .select("id")
        .or(`person_a.eq.${memberId},person_b.eq.${memberId}`)
        .limit(1);

      if (relationshipError) {
        console.error("Error checking relationships:", relationshipError);
        setError("Lỗi kiểm tra mối quan hệ gia đình.");
        setIsDeleting(false);
        return;
      }

      if (relationships && relationships.length > 0) {
        setError(
          "Không thể xoá. Vui lòng xoá hết các mối quan hệ gia đình của người này trước."
        );
        setIsDeleting(false);
        return;
      }

      // 3. Delete the member
      const { error: deleteError } = await supabase
        .from("persons")
        .delete()
        .eq("id", memberId);

      if (deleteError) {
        console.error("Error deleting person:", deleteError);
        setError("Đã xảy ra lỗi khi xoá hồ sơ.");
        setIsDeleting(false);
        return;
      }

      // 4. Success -> Redirect
      navigate("/dashboard/members");
    } catch (err) {
      console.error("Delete failed:", err);
      setError(
        err instanceof Error ? err.message : "Đã xảy ra lỗi khi xoá hồ sơ."
      );
      setIsDeleting(false);
    }
  };

  return (
    <div className={`relative ${className}`}>
      <button
        onClick={handleDelete}
        disabled={isDeleting}
        className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-4 bg-red-100 text-red-800 rounded-xl hover:bg-red-200 font-medium text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:-translate-y-1 hover:shadow-soft-hover transition-all duration-300"
      >
        {isDeleting ? "Đang xoá..." : "Xoá hồ sơ"}
      </button>

      {error && (
        <div className="absolute right-0 top-full mt-2 w-72 p-3 bg-red-50 border border-red-200 rounded-lg shadow-lg z-50 animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="flex items-start gap-2 text-sm text-red-800">
            <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
            <div className="flex-1 pr-4">{error}</div>
            <button
              onClick={() => setError(null)}
              className="absolute top-2 right-2 text-red-400 hover:text-red-600 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
