"use client";

import React, { useEffect, useState } from "react";
import KinshipFinder from "@/components/KinshipFinder";
import { useUser } from "@/components/UserProvider";

export default function KinshipPage() {
  const { supabase } = useUser();
  const [persons, setPersons] = useState<any[]>([]);
  const [relationships, setRelationships] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [personsRes, relsRes] = await Promise.all([
          supabase
            .from("persons")
            .select(
              "id, full_name, gender, birth_year, birth_order, generation, is_in_law, avatar_url",
            )
            .order("birth_year", { ascending: true, nullsFirst: false }),
          supabase
            .from("relationships")
            .select("type, person_a, person_b"),
        ]);

        setPersons(personsRes.data || []);
        setRelationships(relsRes.data || []);
      } catch (error) {
        console.error("Error fetching kinship data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [supabase]);

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="flex flex-col items-center gap-4">
          <div className="size-10 border-4 border-amber-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-stone-500 font-medium">Đang tải công cụ tra cứu...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 w-full relative flex flex-col pb-12">
      <div className="w-full relative z-20 py-6 px-4 sm:px-6 lg:px-8 max-w-3xl mx-auto">
        <h1 className="title">Tra cứu danh xưng</h1>
        <p className="text-stone-500 mt-1 text-sm">
          Chọn hai thành viên để tự động tính cách gọi theo quan hệ gia phả
        </p>
      </div>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 w-full flex-1">
        <KinshipFinder
          persons={persons}
          relationships={relationships}
        />
      </main>
    </div>
  );
}
