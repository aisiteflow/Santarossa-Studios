"use client";

import React, { useRef, useState } from "react";
import {
  FileAudio,
  FileImage,
  FileVideo,
  FolderOpen,
  Link2,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { formatFileSize } from "@/lib/format";

export type StagedAssetCategory =
  | "photos"
  | "videos"
  | "logo"
  | "voice"
  | "reference";

export interface StagedUploadFile {
  id: string;
  category: StagedAssetCategory;
  file: File;
  previewUrl?: string;
}

const CATEGORIES: { id: StagedAssetCategory; label: string; hint: string }[] = [
  { id: "photos", label: "Photos", hint: "Product, property, or team photos" },
  { id: "videos", label: "Videos", hint: "Raw clips or B-roll footage" },
  { id: "logo", label: "Business Logo", hint: "PNG or crisp brand mark" },
  { id: "voice", label: "Voice Recording", hint: "Voice memo or narration" },
  { id: "reference", label: "Reference Material", hint: "Moodboards or inspiration" },
];

const ACCEPTED_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp", ".mp4", ".mov", ".mp3", ".wav"];
const MAX_FILE_BYTES = 100 * 1024 * 1024; // 100 MB per file

interface AssetUploaderProps {
  files: StagedUploadFile[];
  referenceLink: string;
  onChangeFiles: (next: StagedUploadFile[]) => void;
  onChangeReferenceLink: (next: string) => void;
}

export function AssetUploader({
  files,
  referenceLink,
  onChangeFiles,
  onChangeReferenceLink,
}: AssetUploaderProps) {
  const [activeCategory, setActiveCategory] = useState<StagedAssetCategory>("photos");
  const [dragActive, setDragActive] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setErrorMsg(null);

    const added: StagedUploadFile[] = [];
    const rejected: string[] = [];

    Array.from(fileList).forEach((file) => {
      const lower = file.name.toLowerCase();
      const validExt = ACCEPTED_EXTENSIONS.some((ext) => lower.endsWith(ext));
      if (!validExt || file.size > MAX_FILE_BYTES) {
        rejected.push(file.name);
        return;
      }
      const previewUrl =
        file.type.startsWith("image/") ||
        file.type.startsWith("video/") ||
        file.type.startsWith("audio/")
          ? URL.createObjectURL(file)
          : undefined;
      added.push({
        id: `file-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        category: activeCategory,
        file,
        previewUrl,
      });
    });

    if (rejected.length > 0) {
      setErrorMsg(
        `Skipped unsupported or >100MB files (${rejected.join(", ")}). Accepted: JPG, PNG, WEBP, MP4, MOV, MP3, WAV.`
      );
    }

    if (added.length > 0) {
      onChangeFiles([...files, ...added]);
    }
  };

  const removeFile = (id: string) => {
    const found = files.find((f) => f.id === id);
    if (found?.previewUrl) URL.revokeObjectURL(found.previewUrl);
    onChangeFiles(files.filter((f) => f.id !== id));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => {
          const count = files.filter((f) => f.category === cat.id).length;
          const active = activeCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategory(cat.id)}
              className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                active
                  ? "border-[#111214] bg-[#111214] text-white"
                  : "border-black/10 bg-white text-zinc-700 hover:border-black/30"
              }`}
            >
              <span>{cat.label}</span>
              {count > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                    active ? "bg-white/20 text-white" : "bg-zinc-100 text-zinc-700"
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          handleFiles(e.dataTransfer.files);
        }}
        className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-colors ${
          dragActive
            ? "border-[#D6B98C] bg-[#FBF6EC]"
            : "border-zinc-300 bg-white hover:border-zinc-400"
        }`}
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-zinc-100 text-zinc-800">
          <UploadCloud className="h-5 w-5" />
        </div>
        <p className="mt-3 text-sm font-medium text-[#111214]">
          Drop {CATEGORIES.find((c) => c.id === activeCategory)?.label.toLowerCase()} here, or browse
        </p>
        <p className="mt-1 text-xs text-zinc-500">
          {CATEGORIES.find((c) => c.id === activeCategory)?.hint} · Max 100 MB per file
        </p>

        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".jpg,.jpeg,.png,.webp,.mp4,.mov,.mp3,.wav"
          onChange={(e) => {
            handleFiles(e.target.files);
            e.target.value = "";
          }}
          className="sr-only"
        />

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="mt-4 inline-flex items-center gap-2 rounded-full border border-black/15 bg-[#F7F7F5] px-4 py-2 text-xs font-medium text-[#111214] hover:bg-zinc-200/70 cursor-pointer"
        >
          <FolderOpen className="h-3.5 w-3.5" />
          Browse Files
        </button>
      </div>

      {errorMsg && (
        <p className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
          {errorMsg}
        </p>
      )}

      {files.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
            Ready to Upload ({files.length})
          </h3>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {files.map((item) => {
              const isImage = item.file.type.startsWith("image/");
              const isVideo = item.file.type.startsWith("video/");
              const isAudio = item.file.type.startsWith("audio/");

              return (
                <div
                  key={item.id}
                  className="flex items-center gap-3 rounded-xl border border-black/10 bg-white p-3"
                >
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-zinc-100 text-zinc-500">
                    {isImage && item.previewUrl ? (
                      <img
                        src={item.previewUrl}
                        alt={item.file.name}
                        className="h-full w-full object-cover"
                      />
                    ) : isVideo && item.previewUrl ? (
                      <video
                        src={item.previewUrl}
                        muted
                        playsInline
                        className="h-full w-full object-cover"
                      />
                    ) : isAudio ? (
                      <FileAudio className="h-5 w-5" />
                    ) : isVideo ? (
                      <FileVideo className="h-5 w-5" />
                    ) : (
                      <FileImage className="h-5 w-5" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-[#111214]">
                      {item.file.name}
                    </p>
                    <p className="mt-0.5 text-[11px] text-zinc-500">
                      {CATEGORIES.find((c) => c.id === item.category)?.label} ·{" "}
                      {formatFileSize(item.file.size)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeFile(item.id)}
                    aria-label={`Remove ${item.file.name}`}
                    className="rounded p-1.5 text-zinc-500 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="rounded-xl border border-black/10 bg-white p-4">
        <label
          htmlFor="reference-link"
          className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-700"
        >
          <Link2 className="h-3.5 w-3.5 text-zinc-500" />
          Reference Link (Optional)
        </label>
        <input
          id="reference-link"
          type="url"
          value={referenceLink}
          onChange={(e) => onChangeReferenceLink(e.target.value)}
          placeholder="https://drive.google.com/... or social link"
          className="mt-2 w-full rounded-lg border border-black/10 bg-[#F7F7F5] px-3.5 py-2.5 text-sm text-[#111214] placeholder:text-zinc-400 focus:border-[#111214] focus:outline-none"
        />
      </div>
    </div>
  );
}
