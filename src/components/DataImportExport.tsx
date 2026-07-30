"use client";

import { Person } from "@/types";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, CheckCircle2, Download, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { postgrestClient } from "@/lib/postgrest";
import PersonSelector from "./PersonSelector";

// ─── Types ────────────────────────────────────────────────────────────────────

interface PersonExport {
  id: string;
  full_name: string;
  gender: "male" | "female" | "other";
  birth_year: number | null;
  birth_month: number | null;
  birth_day: number | null;
  death_year: number | null;
  death_month: number | null;
  death_day: number | null;
  death_lunar_year: number | null;
  death_lunar_month: number | null;
  death_lunar_day: number | null;
  is_deceased: boolean;
  is_in_law: boolean;
  birth_order: number | null;
  generation: number | null;
  other_names: string | null;
  avatar_url: string | null;
  note: string | null;
  created_at?: string;
  updated_at?: string;
}

interface RelationshipExport {
  id?: string;
  type: string;
  person_a: string;
  person_b: string;
  note?: string | null;
  created_at?: string;
  updated_at?: string;
}

interface PersonDetailsPrivateExport {
  person_id: string;
  phone_number: string | null;
  occupation: string | null;
  current_residence: string | null;
}

interface CustomEventExport {
  id: string;
  name: string;
  content: string | null;
  event_date: string;
  location: string | null;
  created_by?: string | null;
}

interface BackupPayload {
  version: number;
  timestamp: string;
  persons: PersonExport[];
  relationships: RelationshipExport[];
  person_details_private?: PersonDetailsPrivateExport[];
  custom_events?: CustomEventExport[];
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function sanitizePerson(
  p: PersonExport,
): Omit<PersonExport, "created_at" | "updated_at"> {
  return {
    id: p.id,
    full_name: p.full_name,
    gender: p.gender,
    birth_year: p.birth_year ?? null,
    birth_month: p.birth_month ?? null,
    birth_day: p.birth_day ?? null,
    death_year: p.death_year ?? null,
    death_month: p.death_month ?? null,
    death_day: p.death_day ?? null,
    death_lunar_year: p.death_lunar_year ?? null,
    death_lunar_month: p.death_lunar_month ?? null,
    death_lunar_day: p.death_lunar_day ?? null,
    is_deceased: p.is_deceased ?? false,
    is_in_law: p.is_in_law ?? false,
    birth_order: p.birth_order ?? null,
    generation: p.generation ?? null,
    other_names: p.other_names ?? null,
    avatar_url: p.avatar_url ?? null,
    note: p.note ?? null,
  };
}

function sanitizeRelationship(
  r: RelationshipExport,
): Omit<RelationshipExport, "id" | "created_at" | "updated_at"> {
  return {
    type: r.type,
    person_a: r.person_a,
    person_b: r.person_b,
    note: r.note ?? null,
  };
}

function sanitizeCustomEvent(
  e: CustomEventExport,
): Omit<CustomEventExport, "created_by"> {
  return {
    id: e.id,
    name: e.name,
    content: e.content ?? null,
    event_date: e.event_date,
    location: e.location ?? null,
  };
}

export default function DataImportExport() {
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importStatus, setImportStatus] = useState<{
    type: "success" | "error";
    message: string | undefined;
  } | null>(null);
  const [showConfirm, setShowConfirm] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const [persons, setPersons] = useState<Person[]>([]);
  const [exportRootId, setExportRootId] = useState<string | null>(null);

  useEffect(() => {
    async function fetchPersons() {
      try {
        let allFetched: Person[] = [];
        let from = 0;
        const step = 1000;
        
        while (true) {
          const { data } = await postgrestClient
            .from("persons")
            .select("id, full_name, birth_year, gender, avatar_url, generation")
            .order("birth_year", { ascending: true, nullsFirst: false })
            .range(from, from + step - 1);
            
          if (!data || data.length === 0) break;
          allFetched = allFetched.concat(data as Person[]);
          if (data.length < step) break;
          from += step;
        }
        setPersons(allFetched);
      } catch (err) {
        console.error("Error fetching persons:", err);
      }
    }
    fetchPersons();
  }, []);

  const clientExportData = async (exportRootId?: string): Promise<BackupPayload | { error: string }> => {
    const fetchAll = async (table: string, selectCols: string, orderBy: string) => {
      let allData: any[] = [];
      let from = 0;
      const step = 1000;
      while (true) {
        const { data, error } = await postgrestClient
          .from(table)
          .select(selectCols)
          .order(orderBy, { ascending: true })
          .range(from, from + step - 1);
        if (error) throw error;
        if (!data || data.length === 0) break;
        allData = allData.concat(data);
        if (data.length < step) break;
        from += step;
      }
      return allData;
    };

    let allPersons, allRels, allPrivateDetails, allCustomEvents;

    try {
      allPersons = await fetchAll(
        "persons",
        "id, full_name, gender, birth_year, birth_month, birth_day, death_year, death_month, death_day, death_lunar_year, death_lunar_month, death_lunar_day, is_deceased, is_in_law, birth_order, generation, other_names, avatar_url, note, created_at, updated_at",
        "created_at"
      );
      allRels = await fetchAll(
        "relationships",
        "id, type, person_a, person_b, note, created_at, updated_at",
        "created_at"
      );
      allPrivateDetails = await fetchAll(
        "person_details_private",
        "person_id, phone_number, occupation, current_residence",
        "person_id"
      );
      allCustomEvents = await fetchAll(
        "custom_events",
        "id, name, content, event_date, location, created_by",
        "event_date"
      );
    } catch (error: any) {
      return { error: "Lỗi tải dữ liệu: " + error.message };
    }

    let exportPersons = (allPersons ?? []) as PersonExport[];
    let exportRels = (allRels ?? []) as RelationshipExport[];
    let exportPrivateDetails = (allPrivateDetails ?? []) as PersonDetailsPrivateExport[];
    const exportCustomEvents = (allCustomEvents ?? []) as CustomEventExport[];

    if (exportRootId && exportPersons.some((p) => p.id === exportRootId)) {
      const includedPersonIds = new Set<string>([exportRootId]);
      const childrenMap = new Map<string, string[]>();
      const spouseMap = new Map<string, string[]>();

      exportRels.forEach((r) => {
        if (r.type === "biological_child" || r.type === "adopted_child") {
          if (!childrenMap.has(r.person_a)) childrenMap.set(r.person_a, []);
          childrenMap.get(r.person_a)!.push(r.person_b);
        } else if (r.type === "marriage") {
          if (!spouseMap.has(r.person_a)) spouseMap.set(r.person_a, []);
          if (!spouseMap.has(r.person_b)) spouseMap.set(r.person_b, []);
          spouseMap.get(r.person_a)!.push(r.person_b);
          spouseMap.get(r.person_b)!.push(r.person_a);
        }
      });

      const findDescendants = (parentId: string) => {
        const children = childrenMap.get(parentId) || [];
        children.forEach((childId) => {
          if (!includedPersonIds.has(childId)) {
            includedPersonIds.add(childId);
            findDescendants(childId);
          }
        });
      };
      findDescendants(exportRootId);

      const descendantsArray = Array.from(includedPersonIds);
      descendantsArray.forEach((personId) => {
        const spouses = spouseMap.get(personId) || [];
        spouses.forEach((spouseId) => {
          includedPersonIds.add(spouseId);
        });
      });

      exportPersons = exportPersons.filter((p) => includedPersonIds.has(p.id));
      exportRels = exportRels.filter(
        (r) => includedPersonIds.has(r.person_a) && includedPersonIds.has(r.person_b)
      );
      exportPrivateDetails = exportPrivateDetails.filter((d) =>
        includedPersonIds.has(d.person_id),
      );
    }

    return {
      version: 3,
      timestamp: new Date().toISOString(),
      persons: exportPersons,
      relationships: exportRels,
      person_details_private: exportPrivateDetails,
      custom_events: exportCustomEvents,
    };
  };

  const clientImportData = async (payload: {
    persons: PersonExport[];
    relationships: RelationshipExport[];
    person_details_private?: PersonDetailsPrivateExport[];
    custom_events?: CustomEventExport[];
  }) => {
    if (!payload?.persons || !payload?.relationships) {
      return { error: "Dữ liệu không hợp lệ. Vui lòng kiểm tra lại file." };
    }

    if (payload.persons.length === 0) {
      return { error: "File backup trống — không có thành viên nào để phục hồi." };
    }

    const { error: delEventsError } = await postgrestClient
      .from("custom_events")
      .delete()
      .neq("id", "00000000-0000-0000-0000-000000000000");

    if (delEventsError) return { error: "Lỗi khi xoá custom_events cũ: " + delEventsError.message };

    const { error: delRelError } = await postgrestClient
      .from("relationships")
      .delete()
      .neq("id", "00000000-0000-0000-0000-000000000000");

    if (delRelError) return { error: "Lỗi khi xoá relationships cũ: " + delRelError.message };

    const { error: delPrivateError } = await postgrestClient
      .from("person_details_private")
      .delete()
      .neq("person_id", "00000000-0000-0000-0000-000000000000");

    if (delPrivateError) return { error: "Lỗi khi xoá person_details_private cũ: " + delPrivateError.message };

    const { error: delPersonsError } = await postgrestClient
      .from("persons")
      .delete()
      .neq("id", "00000000-0000-0000-0000-000000000000");

    if (delPersonsError) return { error: "Lỗi khi xoá persons cũ: " + delPersonsError.message };

    const CHUNK = 200;
    const personsToInsert = payload.persons.map(sanitizePerson);

    for (let i = 0; i < personsToInsert.length; i += CHUNK) {
      const chunk = personsToInsert.slice(i, i + CHUNK);
      const { error } = await postgrestClient.from("persons").insert(chunk);
      if (error) return { error: `Lỗi khi import persons (chunk ${i / CHUNK + 1}): ${error.message}` };
    }

    const relationshipsToInsert = payload.relationships
      .filter((r) => r.person_a !== r.person_b)
      .map(sanitizeRelationship);

    for (let i = 0; i < relationshipsToInsert.length; i += CHUNK) {
      const chunk = relationshipsToInsert.slice(i, i + CHUNK);
      const { error } = await postgrestClient.from("relationships").insert(chunk);
      if (error) return { error: `Lỗi khi import relationships (chunk ${i / CHUNK + 1}): ${error.message}` };
    }

    let privateDetailsCount = 0;
    const privateDetails = payload.person_details_private ?? [];
    if (privateDetails.length > 0) {
      for (let i = 0; i < privateDetails.length; i += CHUNK) {
        const chunk = privateDetails.slice(i, i + CHUNK);
        const { error } = await postgrestClient.from("person_details_private").insert(chunk);
        if (error) return { error: `Lỗi khi import person_details_private (chunk ${i / CHUNK + 1}): ${error.message}` };
      }
      privateDetailsCount = privateDetails.length;
    }

    let customEventsCount = 0;
    const customEvents = (payload.custom_events ?? []).map(sanitizeCustomEvent);
    if (customEvents.length > 0) {
      for (let i = 0; i < customEvents.length; i += CHUNK) {
        const chunk = customEvents.slice(i, i + CHUNK);
        const { error } = await postgrestClient.from("custom_events").insert(chunk);
        if (error) return { error: `Lỗi khi import custom_events (chunk ${i / CHUNK + 1}): ${error.message}` };
      }
      customEventsCount = customEvents.length;
    }

    return {
      success: true,
      imported: {
        persons: personsToInsert.length,
        relationships: relationshipsToInsert.length,
        person_details_private: privateDetailsCount,
        custom_events: customEventsCount,
      },
    };
  };

  const handleExport = async (format: "json" | "gedcom" | "csv") => {
    try {
      setIsExporting(true);
      const rootParam = exportRootId || undefined;
      const data = await clientExportData(rootParam);

      if ("error" in data) {
        setExportError(data.error);
        setTimeout(() => setExportError(null), 5000);
        return;
      }

      if (format === "csv") {
        const { exportToCsvZip } = await import("@/utils/csv");
        // @ts-expect-error: BackupPayload relationships type mismatch with Partial<Relationship>
        const zipBlob = await exportToCsvZip(data);
        const url = URL.createObjectURL(zipBlob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `giapha-export-${new Date().toISOString().split("T")[0]}.zip`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        return;
      }

      let content = "";
      let type = "";
      let extension = "";

      if (format === "json") {
        content = JSON.stringify(data, null, 2);
        type = "application/json";
        extension = "json";
      } else {
        const { exportToGedcom } = await import("@/utils/gedcom");
        content = exportToGedcom(data);
        type = "text/plain";
        extension = "ged";
      }

      const blob = new Blob([content], { type });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `giapha-export-${new Date().toISOString().split("T")[0]}.${extension}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error: unknown) {
      setExportError(
        error instanceof Error ? error.message : "Tải xuống thất bại.",
      );
      setTimeout(() => setExportError(null), 5000);
    } finally {
      setIsExporting(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const fileName = file.name.toLowerCase();
      if (fileName.endsWith(".csv")) {
        setImportStatus({
          type: "error",
          message:
            "Vui lòng phục hồi bằng file .zip được tạo ra từ chức năng Xuất CSV.",
        });
        return;
      }

      if (
        !fileName.endsWith(".json") &&
        !fileName.endsWith(".ged") &&
        !fileName.endsWith(".zip")
      ) {
        setImportStatus({
          type: "error",
          message: "Vui lòng chọn file .json, .ged, hoặc .zip hợp lệ.",
        });
        return;
      }
      setSelectedFile(file);
      setShowConfirm(true);
      setImportStatus(null);
    }
  };

  const handleConfirmImport = async () => {
    if (!selectedFile) return;

    try {
      setIsImporting(true);
      setImportStatus(null);

      const fileText = await selectedFile.text();
      let payload;

      if (selectedFile.name.toLowerCase().endsWith(".ged")) {
        const { parseGedcom } = await import("@/utils/gedcom");
        payload = parseGedcom(fileText);
      } else if (selectedFile.name.toLowerCase().endsWith(".zip")) {
        const { parseCsvZip } = await import("@/utils/csv");
        payload = await parseCsvZip(selectedFile);
      } else {
        payload = JSON.parse(fileText);
      }

      if (!payload.persons || !payload.relationships) {
        throw new Error(
          "File không chứa cấu trúc dữ liệu hợp lệ (thiếu persons hoặc relationships).",
        );
      }

      const result = await clientImportData({
        persons: payload.persons,
        relationships: payload.relationships,
        person_details_private: payload.person_details_private,
        custom_events: payload.custom_events,
      });

      if ("error" in result) {
        setImportStatus({
          type: "error",
          message: result.error,
        });
        setShowConfirm(false);
        setSelectedFile(null);
        if (fileInputRef.current) fileInputRef.current.value = "";
        return;
      }

      const parts = [
        `${result.imported?.persons} thành viên`,
        `${result.imported?.relationships} quan hệ`,
      ];
      if (result.imported?.person_details_private) {
        parts.push(
          `${result.imported.person_details_private} thông tin riêng tư`,
        );
      }
      if (result.imported?.custom_events) {
        parts.push(`${result.imported.custom_events} sự kiện`);
      }

      setImportStatus({
        type: "success",
        message: `Phục hồi thành công! Đã nhập ${parts.join(", ")}.`,
      });
      setShowConfirm(false);
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch (error: unknown) {
      setImportStatus({
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "Quá trình phục hồi đã xảy ra lỗi.",
      });
      setShowConfirm(false);
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Export Card */}
        <div className="bg-white/80 border border-stone-200/60 rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow relative group">
          {/* Background Decor */}
          <div className="absolute inset-0 overflow-hidden rounded-2xl pointer-events-none">
            <div className="absolute top-0 right-0 w-32 h-32 bg-amber-200/20 rounded-full blur-2xl -mr-16 -mt-16 group-hover:bg-amber-300/30 transition-colors" />
          </div>

          <div className="flex items-start gap-4 mb-4 relative z-10">
            <div className="p-3 bg-stone-100 rounded-xl text-stone-600">
              <Download className="size-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-stone-800">
                Sao lưu dữ liệu
              </h3>
              <p className="text-sm text-stone-500 mt-1">
                Tải xuống định dạng file JSON, GEDCOM hoặc CSV (Zip). Chọn một
                điểm gốc bên dưới để chỉ sao lưu nhánh gia đình đó, hoặc chọn
                &quot;Toàn bộ&quot; để xuất toàn bộ cây.
              </p>
            </div>
          </div>

          <div className="mb-4">
            <PersonSelector
              persons={persons}
              selectedId={exportRootId}
              onSelect={setExportRootId}
              label="Điểm gốc (Root) để xuất dữ liệu"
              className="w-full sm:w-80"
              showAllOption={true}
              allOptionLabel="Toàn bộ dữ liệu"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <button
              onClick={() => handleExport("json")}
              disabled={isExporting}
              className="btn-primary w-full"
            >
              {isExporting ? "Đang xử lý..." : "Xuất JSON"}
            </button>
            <button
              onClick={() => handleExport("gedcom")}
              disabled={isExporting}
              className="btn w-full bg-stone-100 hover:bg-stone-200 text-stone-700 font-medium"
            >
              {isExporting ? "Đang xử lý..." : "Xuất GEDCOM"}
            </button>
            <button
              onClick={() => handleExport("csv")}
              disabled={isExporting}
              className="btn w-full bg-stone-100 hover:bg-stone-200 text-stone-700 font-medium sm:col-span-2 lg:col-span-1"
            >
              {isExporting ? "Đang xử lý..." : "Xuất CSV (Zip)"}
            </button>
          </div>

          <AnimatePresence>
            {exportError && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="mt-4"
              >
                <div className="text-sm text-red-600 bg-red-50 p-3 rounded-lg border border-red-100 flex items-center gap-2 text-left">
                  <AlertTriangle className="w-5 h-5 shrink-0 text-red-500" />
                  <span>{exportError}</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Import Card */}
        <div className="bg-white/80 border border-stone-200/60 rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow relative group">
          {/* Background Decor */}
          <div className="absolute inset-0 overflow-hidden rounded-2xl pointer-events-none">
            <div className="absolute top-0 right-0 w-32 h-32 bg-rose-200/20 rounded-full blur-2xl -mr-16 -mt-16 group-hover:bg-rose-300/30 transition-colors" />
          </div>

          <div className="flex items-start gap-4 mb-4 relative z-10">
            <div className="p-3 bg-rose-50 rounded-xl text-rose-600">
              <Upload className="size-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-stone-800">
                Phục hồi dữ liệu
              </h3>
              <p className="text-sm text-stone-500 mt-1">
                Khôi phục cây gia phả từ file đã sao lưu (.json, .ged, hoặc
                .zip).
                <span className="font-semibold text-rose-600 ml-1">
                  Cảnh báo: Tác vụ này sẽ xoá toàn bộ dữ liệu hiện tại!
                </span>
              </p>
            </div>
          </div>

          <input
            type="file"
            accept=".json,.ged,.zip,.csv"
            className="hidden"
            ref={fileInputRef}
            onChange={handleFileChange}
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={isImporting}
            className="btn w-full"
          >
            {isImporting ? "Đang xử lý..." : "Chọn file phục hồi"}
          </button>
        </div>
      </div>

      {/* Confirmation Modal */}
      <AnimatePresence>
        {showConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-stone-900/40 backdrop-blur-sm cursor-pointer"
              onClick={() => setShowConfirm(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="bg-white rounded-2xl shadow-xl border border-stone-200/60 p-6 w-full max-w-md relative z-10"
            >
              <div className="flex items-start gap-4 mb-5">
                <div className="p-3 bg-rose-100/50 rounded-full text-rose-600 shrink-0 mt-1">
                  <AlertTriangle className="size-6" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-stone-800">
                    Xác nhận phục hồi
                  </h3>
                  <p className="text-sm text-stone-600 mt-2 leading-relaxed">
                    Hệ thống sẽ xoá{" "}
                    <b>toàn bộ dữ liệu thành viên, mối quan hệ, thông tin riêng tư và sự kiện hiện tại</b> để
                    thay thế bằng dữ liệu từ file{" "}
                    <span className="font-mono text-xs bg-stone-100 px-1 rounded">
                      {selectedFile?.name}
                    </span>
                    .
                  </p>
                  <p className="text-sm text-rose-600 font-semibold mt-2">
                    Hành động này không thể hoàn tác. Bạn đã chắc chắn?
                  </p>
                </div>
              </div>

              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={() => setShowConfirm(false)}
                  disabled={isImporting}
                  className="px-4 py-2 text-sm font-medium text-stone-600 hover:text-stone-900 bg-stone-100 hover:bg-stone-200 rounded-xl transition-colors"
                >
                  Huỷ bỏ
                </button>
                <button
                  onClick={handleConfirmImport}
                  disabled={isImporting}
                  className="px-4 py-2 text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-xl transition-colors shadow-sm disabled:opacity-50"
                >
                  {isImporting ? "Đang phục hồi..." : "Vẫn tiếp tục"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Status messages */}
      <AnimatePresence>
        {importStatus && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className={`p-4 rounded-xl flex items-center gap-3 border ${
              importStatus.type === "success"
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-rose-50 border-rose-200 text-rose-800"
            }`}
          >
            {importStatus.type === "success" ? (
              <CheckCircle2 className="size-5 shrink-0" />
            ) : (
              <AlertTriangle className="size-5 shrink-0" />
            )}
            <p className="text-sm font-medium">{importStatus.message}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
