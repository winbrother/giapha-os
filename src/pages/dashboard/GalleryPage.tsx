"use client";

import React, { useEffect, useState } from "react";
import GalleryClient from "@/components/GalleryClient";
import { useUser } from "@/components/UserProvider";
import { postgrestClient } from "@/lib/postgrest";
import { GalleryItem } from "@/types";

export default function GalleryPage() {
  const { isAdmin } = useUser();
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchItems = async () => {
    try {
      const { data } = await postgrestClient
        .from("gallery_items")
        .select("*")
        .order("event_date", { ascending: false, nullsFirst: false });
      setItems(data || []);
    } catch (error) {
      console.error("Error fetching gallery items:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItems();
  }, []);

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="flex flex-col items-center gap-4">
          <div className="size-10 border-4 border-amber-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-stone-500 font-medium">Đang tải phòng trưng bày...</p>
        </div>
      </div>
    );
  }

  return (
    <main className="flex-1 flex flex-col p-4 sm:p-8 max-w-7xl mx-auto w-full">
      <GalleryClient initialItems={items} isAdmin={isAdmin} onRefresh={fetchItems} />
    </main>
  );
}
