"use client";

import React, { useEffect, useState } from "react";
import {
  FileSpreadsheet,
  FileText,
  Folder,
  History,
  Plus,
  Search,
  Upload,
  X,
} from "lucide-react";
import { useWorkspace } from "@/context/WorkspaceContext";
import { WorkspaceFile } from "@/types/workspace";

const FOLDERS: Array<"All" | WorkspaceFile["folder"]> = [
  "All",
  "01. Organization",
  "02. Marketing",
  "03. Design",
  "04. Finance",
  "05. Operations",
  "06. Projects",
];

export default function FilesPage() {
  const { files, departments, members, tasks, uploadFile, uploadFileVersion } =
    useWorkspace();

  const [folder, setFolder] = useState<"All" | WorkspaceFile["folder"]>("All");
  const [search, setSearch] = useState("");
  const [selectedFileId, setSelectedFileId] = useState<string | null>(null);
  const [showUploadModal, setShowUploadModal] = useState(false);

  const [newName, setNewName] = useState("");
  const [newFolder, setNewFolder] =
    useState<WorkspaceFile["folder"]>("02. Marketing");
  const [newType, setNewType] = useState<WorkspaceFile["fileType"]>("pdf");
  const [newDeptId, setNewDeptId] = useState(departments[0]?.id ?? "");
  const [newDesc, setNewDesc] = useState("");
  const [versionNote, setVersionNote] = useState("");

  useEffect(() => {
    if ((!newDeptId || !departments.some((d) => d.id === newDeptId)) && departments[0]) {
      setNewDeptId(departments[0].id);
    }
  }, [departments, newDeptId]);

  const filtered = files.filter((f) => {
    if (folder !== "All" && f.folder !== folder) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      f.name.toLowerCase().includes(q) ||
      f.description.toLowerCase().includes(q)
    );
  });

  const selectedFile = files.find((f) => f.id === selectedFileId) ?? null;

  const handleUploadNew = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    uploadFile(newName, newFolder, newType, newDeptId, newDesc);
    setNewName("");
    setNewDesc("");
    setShowUploadModal(false);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
            Workspace / Central File Library
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-slate-900">
            คลังไฟล์และเอกสารส่วนกลาง (Files & Versions)
          </h1>
          <p className="text-sm text-slate-500">
            แยกเก็บเป็นหมวดหมู่ตามแผนก พร้อมประวัติเวอร์ชัน V1 / V2 และเชื่อมโยงกับงาน
          </p>
        </div>

        <button
          onClick={() => setShowUploadModal(true)}
          className="flex items-center gap-1.5 self-start rounded-xl bg-[#1E3A8A] px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-800"
        >
          <Upload className="h-4 w-4" />
          <span>อัปโหลดไฟล์ใหม่</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Folders Sidebar */}
        <div className="lg:col-span-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card">
            <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">
              โฟลเดอร์องค์กร
            </h2>
            <div className="space-y-1">
              {FOLDERS.map((fl) => {
                const count =
                  fl === "All"
                    ? files.length
                    : files.filter((f) => f.folder === fl).length;
                const active = folder === fl;
                return (
                  <button
                    key={fl}
                    onClick={() => setFolder(fl)}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold transition ${
                      active
                        ? "bg-[#1E3A8A] text-white"
                        : "text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Folder className="h-3.5 w-3.5" />
                      <span>{fl === "All" ? "ไฟล์ทั้งหมด" : fl}</span>
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] ${
                        active
                          ? "bg-white/20 text-white"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* File Table */}
        <div className="space-y-4 lg:col-span-9">
          <div className="relative">
            <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ค้นหาชื่อไฟล์ หรือคำอธิบายเอกสาร..."
              className="w-full rounded-2xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-xs shadow-card outline-none focus:border-blue-600"
            />
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-card">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-100 bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">ชื่อไฟล์</th>
                  <th className="px-4 py-3">แผนก / โฟลเดอร์</th>
                  <th className="px-4 py-3">งานที่เกี่ยวข้อง</th>
                  <th className="px-4 py-3">เวอร์ชัน</th>
                  <th className="px-4 py-3">ผู้อัปโหลด</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((file) => {
                  const dept = departments.find((d) => d.id === file.departmentId);
                  const owner = members.find((m) => m.id === file.uploadedById);
                  const task = tasks.find((t) => t.id === file.taskId);

                  return (
                    <tr
                      key={file.id}
                      onClick={() => setSelectedFileId(file.id)}
                      className="cursor-pointer transition hover:bg-blue-50/40"
                    >
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2.5">
                          {file.fileType === "xlsx" ? (
                            <FileSpreadsheet className="h-5 w-5 shrink-0 text-emerald-600" />
                          ) : (
                            <FileText className="h-5 w-5 shrink-0 text-blue-600" />
                          )}
                          <div>
                            <p className="font-bold text-slate-900">{file.name}</p>
                            <p className="text-[11px] text-slate-400">
                              {file.size} · {file.uploadedAt}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-slate-700">{dept?.name}</p>
                        <p className="text-[11px] text-slate-400">{file.folder}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        {task ? (
                          <span className="rounded-md bg-blue-50 px-2 py-0.5 font-mono text-[11px] font-bold text-blue-700">
                            {task.code}
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="rounded-full bg-slate-900 px-2.5 py-0.5 text-[11px] font-bold text-white">
                          V{file.currentVersion}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-medium text-slate-700">
                        {owner?.name}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* File Preview & Version History Modal */}
      {selectedFile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-blue-700">
                  {selectedFile.folder} · V{selectedFile.currentVersion}
                </span>
                <h3 className="mt-2 text-lg font-extrabold text-slate-900">
                  {selectedFile.name}
                </h3>
                <p className="mt-1 text-xs text-slate-600">
                  {selectedFile.description}
                </p>
              </div>
              <button
                onClick={() => setSelectedFileId(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5">
              <h4 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400">
                <History className="h-3.5 w-3.5" />
                ประวัติเวอร์ชัน (Version History)
              </h4>
              <div className="max-h-48 space-y-2 overflow-y-auto">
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
                        อัปโหลดโดย {upUser?.name} · {ver.size}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-4 border-t border-slate-100 pt-4">
              <label className="mb-1.5 block text-xs font-bold text-slate-700">
                อัปโหลดเวอร์ชันใหม่ (V{selectedFile.currentVersion + 1})
              </label>
              <div className="flex gap-2">
                <input
                  value={versionNote}
                  onChange={(e) => setVersionNote(e.target.value)}
                  placeholder="ระบุสิ่งที่แก้ไขในเวอร์ชันนี้..."
                  className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-blue-600"
                />
                <button
                  onClick={() => {
                    uploadFileVersion(selectedFile.id, versionNote);
                    setVersionNote("");
                  }}
                  className="flex items-center gap-1 rounded-xl bg-[#1E3A8A] px-3.5 py-2 text-xs font-bold text-white"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>อัปเดต V{selectedFile.currentVersion + 1}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Upload New File Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleUploadNew}
            className="w-full max-w-md space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">
                อัปโหลดไฟล์เข้าคลังเอกสารกลาง
              </h3>
              <button
                type="button"
                onClick={() => setShowUploadModal(false)}
                className="text-slate-400"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <input
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="ชื่อไฟล์ เช่น Q1_Marketing_Plan.pdf"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={newFolder}
                onChange={(e) =>
                  setNewFolder(e.target.value as WorkspaceFile["folder"])
                }
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
              >
                {FOLDERS.filter((f) => f !== "All").map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
              <select
                value={newType}
                onChange={(e) =>
                  setNewType(e.target.value as WorkspaceFile["fileType"])
                }
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
              >
                <option value="pdf">PDF</option>
                <option value="docx">Word (.docx)</option>
                <option value="xlsx">Excel (.xlsx)</option>
                <option value="pptx">PowerPoint (.pptx)</option>
                <option value="png">Image (.png)</option>
              </select>
            </div>
            <select
              value={newDeptId}
              onChange={(e) => setNewDeptId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
            >
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
            <textarea
              rows={2}
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="คำอธิบายไฟล์..."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none"
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-[#1E3A8A] py-2.5 text-xs font-bold text-white"
            >
              บันทึกเข้าคลังเอกสาร
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
