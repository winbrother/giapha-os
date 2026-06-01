"use client";

import React, { useEffect, useState } from "react";
import FamilyStats from "@/components/FamilyStats";
import { useUser } from "@/components/UserProvider";
import { Person, Relationship } from "@/types";

export default function StatsPage() {
  const { supabase } = useUser();
  const [persons, setPersons] = useState<Person[]>([]);
  const [relationships, setRelationships] = useState<Relationship[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [personsRes, relsRes] = await Promise.all([
          supabase.from("persons").select("*"),
          supabase.from("relationships").select("*"),
        ]);
        setPersons(personsRes.data || []);
        setRelationships(relsRes.data || []);
      } catch (error) {
        console.error("Error fetching stats data:", error);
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
          <p className="text-stone-500 font-medium">Đang tải thống kê...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 w-full relative flex flex-col pb-12">
      <div className="w-full relative z-20 py-6 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto">
        <h1 className="title">Thống kê gia phả</h1>
        <p className="text-stone-500 mt-1 text-sm">
          Tổng quan số liệu về các thành viên trong dòng họ
        </p>
      </div>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 w-full flex-1">
        <FamilyStats
          persons={persons}
          relationships={relationships}
        />
      </main>
    </div>
  );
}
