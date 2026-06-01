"use client";

import React, { useEffect, useState } from "react";
import { MemberListProvider } from "@/context/MemberListContext";
import MembersViews from "@/components/MembersViews";
import MemberDetailModal from "@/components/modal/MemberDetailModal";
import ViewToggle from "@/components/ViewToggle";
import { useUser } from "@/components/UserProvider";
import { useSearchParams } from "react-router-dom";
import { Person, Relationship } from "@/types";
import { ViewMode } from "@/components/ViewToggle";

export default function MembersPage() {
  const { profile, supabase } = useUser();
  const [searchParams] = useSearchParams();
  const [persons, setPersons] = useState<Person[]>([]);
  const [relationships, setRelationships] = useState<Relationship[]>([]);
  const [loading, setLoading] = useState(true);

  const canEdit = profile?.role === "admin" || profile?.role === "editor";

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [personsRes, relsRes] = await Promise.all([
          supabase
            .from("persons")
            .select("*")
            .order("birth_year", { ascending: true, nullsFirst: false }),
          supabase.from("relationships").select("*"),
        ]);

        setPersons(personsRes.data || []);
        setRelationships(relsRes.data || []);
      } catch (error) {
        console.error("Error fetching members data:", error);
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
          <p className="text-stone-500 font-medium">Đang tải danh sách thành viên...</p>
        </div>
      </div>
    );
  }

  const view = searchParams.get("view");
  const rootId = searchParams.get("rootId");
  const avatar = searchParams.get("avatar");

  const initialView = view as ViewMode | undefined;
  const initialShowAvatar = avatar !== "hide";

  // Prepare map and roots for tree views
  const personsMap = new Map();
  persons.forEach((p) => personsMap.set(p.id, p));

  const childIds = new Set(
    relationships
      .filter(
        (r) => r.type === "biological_child" || r.type === "adopted_child",
      )
      .map((r) => r.person_b),
  );

  let finalRootId = rootId;

  // If no rootId is provided, fallback to the earliest created person
  if (!finalRootId || !personsMap.has(finalRootId)) {
    const rootsFallback = persons.filter((p) => !childIds.has(p.id));
    if (rootsFallback.length > 0) {
      finalRootId = rootsFallback[0].id;
    } else if (persons.length > 0) {
      finalRootId = persons[0].id; // ultimate fallback
    }
  }

  return (
    <MemberListProvider
      initialView={initialView}
      initialRootId={finalRootId}
      initialShowAvatar={initialShowAvatar}
    >
      <ViewToggle />
      <MembersViews
        persons={persons}
        relationships={relationships}
        canEdit={canEdit}
      />

      <MemberDetailModal />
    </MemberListProvider>
  );
}
