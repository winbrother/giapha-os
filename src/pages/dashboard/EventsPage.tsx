"use client";

import React, { useEffect, useState } from "react";
import { MemberListProvider } from "@/context/MemberListContext";
import EventsList from "@/components/EventsList";
import MemberDetailModal from "@/components/modal/MemberDetailModal";
import { useUser } from "@/components/UserProvider";
import { CustomEventRecord } from "@/utils/eventHelpers";

export default function EventsPage() {
  const { supabase } = useUser();
  const [persons, setPersons] = useState<any[]>([]);
  const [customEvents, setCustomEvents] = useState<CustomEventRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      const [personsRes, customEventsRes] = await Promise.all([
        supabase
          .from("persons")
          .select(
            "id, full_name, birth_year, birth_month, birth_day, death_year, death_month, death_day, death_lunar_year, death_lunar_month, death_lunar_day, is_deceased, avatar_url",
          ),
        supabase
          .from("custom_events")
          .select("id, name, content, event_date, location, created_by"),
      ]);

      setPersons(personsRes.data || []);
      setCustomEvents(customEventsRes.data || []);
    } catch (error) {
      console.error("Error fetching events:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [supabase]);

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="flex flex-col items-center gap-4">
          <div className="size-10 border-4 border-amber-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-stone-500 font-medium">Đang tải sự kiện...</p>
        </div>
      </div>
    );
  }

  return (
    <MemberListProvider>
      <div className="flex-1 w-full relative flex flex-col pb-12">
        <div className="w-full relative z-20 py-6 px-4 sm:px-6 lg:px-8 max-w-3xl mx-auto">
          <h1 className="title">Sự kiện gia phả</h1>
          <p className="text-stone-500 mt-1 text-sm">
            Sinh nhật, ngày giỗ (âm lịch) và các sự kiện tuỳ chỉnh
          </p>
        </div>

        <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 w-full flex-1">
          <EventsList
            persons={persons}
            customEvents={customEvents}
            onRefresh={fetchData}
          />
        </main>
      </div>

      {/* Modal for member details when clicking an event card */}
      <MemberDetailModal />
    </MemberListProvider>
  );
}
