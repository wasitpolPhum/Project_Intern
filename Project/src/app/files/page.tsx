"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Download,
  FileSpreadsheet,
  FileText,
  Folder,
  History,
  Image as ImageIcon,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useWorkspace } from "@/context/WorkspaceContext";
import {
  downloadFromStorage,
  formatFileSize,
  inferWorkspaceFileType,
  uploadBinaryToStorageDetailed,
} from "@/lib/supabaseService";
import { WorkspaceFile } from "@/types/workspace";

export default function FilesPage() {
  const {
    files,
    departments,
    members,
    tasks,
    currentUser,
    uploadFile,
    uploadFileVersion,
    deleteFile,
  } = useWorkspace();

  const [deptFilter, setDeptFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [selectedFileId, setSelectedFileId] = useState<string | null>(null);
  const [showUploadModal, setShowUploadModal] = useState(false);

  // Upload New File modal state
  const [pickedFile, setPickedFile] = useState<File | null>(null);
  const [newName, setNewName] = useState("");
  const [newType, setNewType] = useState<WorkspaceFile["fileType"]>("pdf");
  const [newDeptId, setNewDeptId] = useState(departments[0]?.id ?? "");
  const [newDesc, setNewDesc] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Upload Version state
  const [versionFile, setVersionFile] = useState<File | null>(null);
  const [versionNote, setVersionNote] = useState("");
  const [uploadingVersion, setUploadingVersion] = useState(false);
  const [versionError, setVersionError] = useState<string | null>(null);
  const versionInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if ((!newDeptId || !departments.some((d) => d.id === newDeptId)) && departments[0]) {
      setNewDeptId(departments[0].id);
    }
  }, [departments, newDeptId]);

  const filtered = files.filter((f) => {
    if (deptFilter === "general") {
      if (f.departmentId) return false;
    } else if (deptFilter !== "all" && f.departmentId !== deptFilter) {
      return false;
    }
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      f.name.toLowerCase().includes(q) ||
      f.description.toLowerCase().includes(q) ||
      f.folder.toLowerCase().includes(q)
    );
  });

  const selectedFile = files.find((f) => f.id === selectedFileId) ?? null;

  const handleSelectFile = (f: File | null) => {
    setUploadError(null);
    setPickedFile(f);
    if (f) {
      if (!newName.trim()) setNewName(f.name);
      setNewType(inferWorkspaceFileType(f.name));
    }
  };

  const handleUploadNew = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploadError(null);
    const resolvedName = newName.trim() || pickedFile?.name || "";
    if (!resolvedName) {
      setUploadError("กรุณาเลือกไฟล์จากเครื่อง หรือระบุชื่อไฟล์");
      return;
    }

    setUploading(true);
    let storagePath: string | undefined;
    let sizeLabel: string | undefined;
    let resolvedType = newType;

    if (pickedFile) {
      const res = await uploadBinaryToStorageDetailed(
        pickedFile,
        newDeptId ? `groups/${newDeptId}` : "general"
      );
      if (!res.ok) {
        setUploadError(res.error);
        setUploading(false);
        return;
      }
      storagePath = res.storagePath;
      sizeLabel = res.sizeLabel;
      resolvedType = res.fileType;
    }

    const dept = departments.find((d) => d.id === newDeptId);
    uploadFile(
      resolvedName,
      dept?.name || "ไฟล์ทั่วไป",
      resolvedType,
      newDeptId || "",
      newDesc.trim() || (dept ? `เอกสารในทีม ${dept.name}` : "เอกสารทั่วไป"),
      undefined,
      { storagePath, sizeLabel }
    );
    setPickedFile(null);
    setNewName("");
    setNewDesc("");
    setUploading(false);
    setShowUploadModal(false);
  };

  const handleUploadVersion = async () => {
    if (!selectedFile) return;
    setVersionError(null);
    setUploadingVersion(true);

    let storagePath: string | undefined;
    let sizeLabel: string | undefined;

    if (versionFile) {
      const res = await uploadBinaryToStorageDetailed(
        versionFile,
        selectedFile.departmentId ? `groups/${selectedFile.departmentId}` : "general"
      );
      if (!res.ok) {
        setVersionError(res.error);
        setUploadingVersion(false);
        return;
      }
      storagePath = res.storagePath;
      sizeLabel = res.sizeLabel;
    }

    uploadFileVersion(
      selectedFile.id,
      versionNote.trim() ||
        (versionFile ? `อัปโหลดไฟล์ใหม่: ${versionFile.name}` : ""),
      { storagePath, sizeLabel }
    );
    setVersionFile(null);
    setVersionNote("");
    setUploadingVersion(false);
  };

  const renderTypeBadge = (ft: WorkspaceFile["fileType"]) => {
    switch (ft) {
      case "xlsx":
        return (
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-[#0D875A]">
            <FileSpreadsheet className="h-5 w-5" />
          </span>
        );
      case "png":
        return (
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
            <ImageIcon className="h-5 w-5" />
          </span>
        );
      case "pdf":
        return (
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600">
            <FileText className="h-5 w-5" />
          </span>
        );
      default:
        return (
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
            <FileText className="h-5 w-5" />
          </span>
        );
    }
  };

  return (
    <div className="mx-auto max-w-[1380px] space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">
            คลังไฟล์และเอกสารกลาง
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            อัปโหลดไฟล์จริงขึ้น Supabase Storage แยกตามทีม พร้อมเก็บประวัติเวอร์ชันและดาวน์โหลดได้ตลอดเวลา
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setUploadError(null);
            setPickedFile(null);
            setNewName("");
            setNewDesc("");
            setShowUploadModal(true);
          }}
          className="inline-flex items-center gap-2 self-start rounded-xl bg-[#109B68] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#0D875A]"
        >
          <Upload className="h-4 w-4" />
          <span>อัปโหลดไฟล์ใหม่</span>
        </button>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setDeptFilter("all")}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              deptFilter === "all"
                ? "bg-[#0B1C36] text-white"
                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            <Folder className="h-3.5 w-3.5" />
            ทั้งหมด ({files.length})
          </button>

          {departments.map((d) => {
            const count = files.filter((f) => f.departmentId === d.id).length;
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => setDeptFilter(d.id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  deptFilter === d.id
                    ? "bg-[#109B68] text-white"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                <span>{d.name}</span>
                <span className="opacity-75">({count})</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setDeptFilter("general")}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              deptFilter === "general"
                ? "bg-[#109B68] text-white"
                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            ไฟล์ทั่วไป ({files.filter((f) => !f.departmentId).length})
          </button>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ค้นหาชื่อไฟล์หรือคำอธิบาย..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs outline-none focus:border-[#109B68]"
          />
        </div>
      </div>

      {/* File Grid */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white py-14 text-center">
          <Upload className="h-9 w-9 text-slate-300" />
          <p className="mt-2 text-sm font-bold text-slate-700">
            ยังไม่มีไฟล์ในหมวดนี้
          </p>
          <p className="mt-1 text-xs text-slate-400">
            กดปุ่ม &ldquo;อัปโหลดไฟล์ใหม่&rdquo; เพื่อเลือกไฟล์ PDF, รูปภาพ, Word, Excel หรือ ZIP จากเครื่องของคุณ
          </p>
          <button
            type="button"
            onClick={() => setShowUploadModal(true)}
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#109B68] px-4 py-2 text-xs font-bold text-white hover:bg-[#0D875A]"
          >
            <Upload className="h-3.5 w-3.5" />
            เลือกไฟล์อัปโหลด
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((f) => {
            const uploader = members.find((m) => m.id === f.uploadedById);
            const dept = departments.find((d) => d.id === f.departmentId);
            const linkedTask = f.taskId
              ? tasks.find((t) => t.id === f.taskId)
              : null;
            const canDelete =
              currentUser.role === "Admin" || f.uploadedById === currentUser.id;

            return (
              <div
                key={f.id}
                onClick={() => {
                  setVersionError(null);
                  setVersionFile(null);
                  setSelectedFileId(f.id);
                }}
                className="flex cursor-pointer flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition hover:border-emerald-300"
              >
                <div>
                  <div className="flex items-start gap-3">
                    {renderTypeBadge(f.fileType)}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-slate-900">
                        {f.name}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
                        <span className="rounded bg-emerald-50 px-1.5 py-0.5 font-bold text-[#0D875A]">
                          V{f.currentVersion}
                        </span>
                        <span>{f.size}</span>
                        <span>· {dept?.name || f.folder || "ทั่วไป"}</span>
                      </div>
                    </div>
                  </div>
                  <p className="mt-2.5 line-clamp-2 text-xs text-slate-600">
                    {f.description}
                  </p>
                  {linkedTask && (
                    <p className="mt-2 text-[11px] font-semibold text-blue-700">
                      ผูกกับงาน: {linkedTask.code} · {linkedTask.title}
                    </p>
                  )}
                </div>

                <div
                  className="mt-3.5 flex items-center justify-between border-t border-slate-100 pt-3"
                  onClick={(e) => e.stopPropagation()}
                >
                  <span className="truncate text-[11px] text-slate-400">
                    โดย {uploader?.name ?? "สมาชิก"} · {f.uploadedAt}
                  </span>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {f.storagePath ? (
                      <button
                        type="button"
                        onClick={() => void downloadFromStorage(f.storagePath!, f.name)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#0B1C36] px-2.5 py-1.5 text-[11px] font-bold text-white transition hover:bg-[#109B68]"
                      >
                        <Download className="h-3 w-3" />
                        โหลด
                      </button>
                    ) : (
                      <span className="rounded-lg bg-slate-100 px-2 py-1 text-[10px] font-semibold text-slate-400">
                        เฉพาะข้อมูล
                      </span>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`ต้องการลบไฟล์ "${f.name}" ใช่หรือไม่?`)) {
                            deleteFile(f.id);
                            if (selectedFileId === f.id) setSelectedFileId(null);
                          }
                        }}
                        title="ลบไฟล์"
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Version History & Download Modal */}
      {selectedFile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#109B68]">
                  Version History · V{selectedFile.currentVersion}
                </p>
                <h3 className="truncate text-base font-extrabold text-slate-900">
                  {selectedFile.name}
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  {selectedFile.description}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedFileId(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {selectedFile.storagePath && (
              <div className="mt-4">
                <button
                  type="button"
                  onClick={() =>
                    void downloadFromStorage(selectedFile.storagePath!, selectedFile.name)
                  }
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B1C36] py-2.5 text-xs font-bold text-white transition hover:bg-[#109B68]"
                >
                  <Download className="h-4 w-4" />
                  ดาวน์โหลดไฟล์เวอร์ชันล่าสุด ({selectedFile.size})
                </button>
              </div>
            )}

            <div className="mt-4">
              <p className="mb-2 flex items-center gap-1.5 text-xs font-bold text-slate-500">
                <History className="h-3.5 w-3.5" />
                ประวัติการอัปเดตเวอร์ชัน
              </p>
              <div className="max-h-52 space-y-2 overflow-y-auto pr-1">
                {selectedFile.versions.map((ver) => {
                  const upUser = members.find((m) => m.id === ver.uploadedById);
                  return (
                    <div
                      key={ver.version}
                      className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs"
                    >
                      <div className="flex items-center justify-between font-bold text-slate-900">
                        <span>Version {ver.version}</span>
                        <span className="text-[11px] font-normal text-slate-400">
                          {ver.uploadedAt}
                        </span>
                      </div>
                      <p className="mt-1 text-slate-600">{ver.note}</p>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        อัปโหลดโดย {upUser?.name ?? "สมาชิก"} · {ver.size}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-4 space-y-2.5 border-t border-slate-100 pt-4">
              <label className="block text-xs font-bold text-slate-700">
                อัปโหลดเวอร์ชันใหม่ (V{selectedFile.currentVersion + 1})
              </label>

              {versionError && (
                <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{versionError}</span>
                </div>
              )}

              <input
                ref={versionInputRef}
                type="file"
                className="hidden"
                onChange={(e) => setVersionFile(e.target.files?.[0] ?? null)}
              />
              <button
                type="button"
                onClick={() => versionInputRef.current?.click()}
                className="flex w-full items-center justify-between rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-600 hover:border-[#109B68]"
              >
                <span className="truncate font-semibold">
                  {versionFile
                    ? `${versionFile.name} (${formatFileSize(versionFile.size)})`
                    : "เลือกไฟล์เวอร์ชันใหม่จากเครื่อง (ไม่บังคับ)"}
                </span>
                <Upload className="h-3.5 w-3.5 shrink-0 text-[#109B68]" />
              </button>

              <div className="flex gap-2">
                <input
                  value={versionNote}
                  onChange={(e) => setVersionNote(e.target.value)}
                  placeholder="ระบุสิ่งที่แก้ไขในเวอร์ชันนี้..."
                  className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#109B68]"
                />
                <button
                  type="button"
                  disabled={uploadingVersion}
                  onClick={() => void handleUploadVersion()}
                  className="inline-flex items-center gap-1 rounded-xl bg-[#109B68] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#0D875A] disabled:opacity-60"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>
                    {uploadingVersion
                      ? "กำลังอัปโหลด..."
                      : `อัปเดต V${selectedFile.currentVersion + 1}`}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Upload New Real File Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <form
            onSubmit={(e) => void handleUploadNew(e)}
            className="w-full max-w-md space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">
                อัปโหลดไฟล์เข้าคลังเอกสารกลาง
              </h3>
              <button
                type="button"
                onClick={() => setShowUploadModal(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {uploadError && (
              <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-semibold text-rose-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{uploadError}</span>
              </div>
            )}

            {/* Real File Dropzone */}
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              onChange={(e) => handleSelectFile(e.target.files?.[0] ?? null)}
            />
            <div
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const dropped = e.dataTransfer.files?.[0] ?? null;
                if (dropped) handleSelectFile(dropped);
              }}
              className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-5 text-center transition ${
                isDragging
                  ? "border-[#109B68] bg-emerald-50"
                  : pickedFile
                  ? "border-[#109B68] bg-emerald-50/40"
                  : "border-slate-200 bg-slate-50 hover:border-[#109B68]"
              }`}
            >
              <Upload className="h-7 w-7 text-[#109B68]" />
              {pickedFile ? (
                <>
                  <p className="mt-2 max-w-full truncate text-xs font-bold text-slate-900">
                    {pickedFile.name}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#0D875A]">
                    ขนาด {formatFileSize(pickedFile.size)} · กดเพื่อเปลี่ยนไฟล์
                  </p>
                </>
              ) : (
                <>
                  <p className="mt-2 text-xs font-bold text-slate-700">
                    คลิกเพื่อเลือกไฟล์จากเครื่อง หรือลากไฟล์มาวางที่นี่
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    รองรับ PDF, Word, Excel, PowerPoint, รูปภาพ, ZIP และไฟล์งานทั่วไป
                  </p>
                </>
              )}
            </div>

            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="ชื่อไฟล์ที่ต้องการแสดง (เติมอัตโนมัติเมื่อเลือกไฟล์)"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#109B68]"
            />

            <div className="grid grid-cols-2 gap-3">
              <select
                value={newDeptId}
                onChange={(e) => setNewDeptId(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold"
              >
                <option value="">ไฟล์ทั่วไป (ไม่ระบุทีม)</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    ทีม: {d.name}
                  </option>
                ))}
              </select>
              <select
                value={newType}
                onChange={(e) =>
                  setNewType(e.target.value as WorkspaceFile["fileType"])
                }
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold"
              >
                <option value="pdf">PDF</option>
                <option value="docx">Word (.docx)</option>
                <option value="xlsx">Excel (.xlsx)</option>
                <option value="pptx">PowerPoint (.pptx)</option>
                <option value="png">รูปภาพ (.png/.jpg)</option>
                <option value="fig">Design (.fig)</option>
              </select>
            </div>

            <textarea
              rows={2}
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="คำอธิบายไฟล์ (ไม่บังคับ)..."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#109B68]"
            />

            <button
              type="submit"
              disabled={uploading}
              className="w-full rounded-xl bg-[#109B68] py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#0D875A] disabled:opacity-60"
            >
              {uploading ? "กำลังอัปโหลดขึ้น Supabase Storage..." : "อัปโหลดและบันทึกไฟล์"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
