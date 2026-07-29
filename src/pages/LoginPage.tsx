"use client";

import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

export default function LoginPage() {
  const navigate = useNavigate();

  useEffect(() => {
    navigate("/dashboard", { replace: true });
  }, [navigate]);

  return (
    <div className="flex h-screen w-screen items-center justify-center bg-stone-50">
      <div className="flex flex-col items-center gap-4">
        <div className="size-10 border-4 border-amber-600 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-stone-500 font-medium">Chuyển hướng đến bảng điều khiển...</p>
      </div>
    </div>
  );
}
