"use client";

import React, { useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  FileAudio,
  FileImage,
  FileVideo,
  FolderOpen,
  Link2,
  RefreshCw,
  Trash2,
  UploadCloud,
} from "lucide-react";
import {
  formatFileSize,
  getSessionFileUrl,
  registerSessionFile,
  revokeSessionFile,
} from "@/services/storage.service";
import type { AssetCategory, ProjectAsset } from "@/types/platform";

const CATEGORIES: { id: AssetCategory; label: string; hint: string }[] = [
  { id: "photos", label: "Photos", hint: "Product, property, or team photos" },
  { id: "videos", label: "Videos", hint: "Raw clips or B-roll footage" },
  { id: "logo", label: "Business Logo", hint: "PNG or crisp brand mark" },
  { id: "voice", label: "Voice Recording", hint: "Voice memo or narration" },
  { id: "reference", label: "Reference Material", hint: "Moodboards or visual inspiration" },
];

const ACCEPTED_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp", ".mp4", ".mov", ".mp3", ".wav"];

interface AssetUploaderProps {
  assets: ProjectAsset[];
  referenceLink: string;
  onChangeAssets: (next: ProjectAsset[]) => void;
  onChangeReferenceLink: (next: string) => void;
}

export function AssetUploader({
  assets,
  referenceLink,
  onChangeAssets,
  onChangeReferenceLink,
}: AssetUploaderProps) {
  const [activeCategory, setActiveCategory] = useState<AssetCategory>("photos");
  const [dragActive, setDragActive] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [replaceTargetId, setReplaceTargetId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setErrorMsg(null);

    const validFiles: File[] = [];
    const rejected: string[] = [];

    Array.from(fileList).forEach((file) => {
      const lower = file.name.toLowerCase();
      const ok = ACCEPTED_EXTENSIONS.some((ext) => lower.endsWith(ext));
      if (ok) {
        validFiles.push(file);
      } else {
        rejected.push(file.name);
      }
    });

    if (rejected.length > 0) {
      setErrorMsg(
        `Unsupported file format (${rejected.join(", ")}). Accepted: JPG, PNG, WEBP, MP4, MOV, MP3, WAV.`
      );
    }

    if (validFiles.length === 0) return;

    if (replaceTargetId) {
      const replaceId = replaceTargetId;
      setReplaceTargetId(null);
      const replacement = validFiles[0];
      const sessionKey = registerSessionFile(replacement);

      onChangeAssets(
        assets.map((item) => {
          if (item.id !== replaceId) return item;
          revokeSessionFile(item.sessionKey);
          return {
            ...item,
            name: replacement.name,
            sizeBytes: replacement.size,
            mimeType: replacement.type || "application/octet-stream",
            sessionKey,
            staticPreviewUrl: undefined,
            isDemoSample: false,
            addedAt: new Date().toISOString(),
          };
        })
      );
      return;
    }

    const baseIndex = assets.filter((a) => a.category === activeCategory).length;
    const added: ProjectAsset[] = validFiles.map((file, idx) => ({
      id: `asset-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      category: activeCategory,
      name: file.name,
      sizeBytes: file.size,
      mimeType: file.type || "application/octet-stream",
      orderIndex: baseIndex + idx,
      sessionKey: registerSessionFile(file),
      addedAt: new Date().toISOString(),
    }));

    onChangeAssets([...assets, ...added]);
  };

  const removeAsset = (id: string) => {
    const found = assets.find((a) => a.id === id);
    if (found) revokeSessionFile(found.sessionKey);
    onChangeAssets(assets.filter((a) => a.id !== id));
  };

  const movePhoto = (id: string, direction: -1 | 1) => {
    const photos = assets
      .filter((a) => a.category === "photos")
      .sort((a, b) => a.orderIndex - b.orderIndex);
    const idx = photos.findIndex((p) => p.id === id);
    const swapIdx = idx + direction;
    if (idx < 0 || swapIdx < 0 || swapIdx >= photos.length) return;

    const reordered = [...photos];
    const [moved] = reordered.splice(idx, 1);
    reordered.splice(swapIdx, 0, moved);
    const indexMap = new Map(reordered.map((p, i) => [p.id, i]));

    onChangeAssets(
      assets.map((a) =>
        a.category === "photos" ? { ...a, orderIndex: indexMap.get(a.id) ?? a.orderIndex } : a
      )
    );
  };

  const sortedAssets = [...assets].sort((a, b) => {
    if (a.category === "photos" && b.category === "photos") {
      return a.orderIndex - b.orderIndex;
    }
    return a.addedAt.localeCompare(b.addedAt);
  });

  return (
    <div className="space-y-6">
      {/* Honest Demo Local Preview Notice */}
      <div className="rounded-xl border border-amber-300/60 bg-amber-50/80 px-4 py-3 text-xs text-amber-950">
        <strong>Local demo preview only:</strong> Files you select here stay in your browser session for instant preview and are <strong>not uploaded to a remote server</strong> until cloud storage is connected.
      </div>

      {/* Category Tabs */}
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => {
          const count = assets.filter((a) => a.category === cat.id).length;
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

      {/* Dropzone */}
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
          {CATEGORIES.find((c) => c.id === activeCategory)?.hint} · JPG, PNG, WEBP, MP4, MOV, MP3, WAV
        </p>

        <input
          ref={fileInputRef}
          type="file"
          multiple={!replaceTargetId}
          accept=".jpg,.jpeg,.png,.webp,.mp4,.mov,.mp3,.wav"
          onChange={(e) => {
            handleFiles(e.target.files);
            e.target.value = "";
          }}
          className="sr-only"
        />

        <button
          type="button"
          onClick={() => {
            setReplaceTargetId(null);
            fileInputRef.current?.click();
          }}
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

      {/* Selected Files List */}
      {sortedAssets.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Selected Locally ({sortedAssets.length})
            </h3>
            <span className="text-[11px] text-zinc-500">
              Use arrows to reorder photos
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {sortedAssets.map((asset) => {
              const previewUrl =
                getSessionFileUrl(asset.sessionKey) || asset.staticPreviewUrl;
              const isImage = asset.mimeType.startsWith("image/");
              const isVideo = asset.mimeType.startsWith("video/");
              const isAudio = asset.mimeType.startsWith("audio/");
              const photoItems = sortedAssets.filter((a) => a.category === "photos");
              const photoIdx = photoItems.findIndex((p) => p.id === asset.id);

              return (
                <div
                  key={asset.id}
                  className="flex items-center gap-3 rounded-xl border border-black/10 bg-white p-3"
                >
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-zinc-100 text-zinc-500">
                    {isImage && previewUrl ? (
                      <img
                        src={previewUrl}
                        alt={asset.name}
                        className="h-full w-full object-cover"
                      />
                    ) : isVideo && previewUrl ? (
                      <video
                        src={previewUrl}
                        muted
                        playsInline
                        className="h-full w-full object-cover"
                      />
                    ) : isAudio ? (
                      <FileAudio className="h-6 w-6" />
                    ) : isVideo ? (
                      <FileVideo className="h-6 w-6" />
                    ) : (
                      <FileImage className="h-6 w-6" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-[#111214]">
                      {asset.name}
                    </p>
                    <p className="mt-0.5 text-[11px] text-zinc-500">
                      {CATEGORIES.find((c) => c.id === asset.category)?.label} ·{" "}
                      {formatFileSize(asset.sizeBytes)}
                    </p>
                    <p className="mt-0.5 text-[10px] font-medium text-amber-700">
                      Selected locally (session preview)
                    </p>

                    {isAudio && previewUrl && (
                      <audio controls src={previewUrl} className="mt-2 h-7 w-full" />
                    )}
                  </div>

                  <div className="flex flex-col items-end gap-1">
                    {asset.category === "photos" && photoItems.length > 1 && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={photoIdx === 0}
                          onClick={() => movePhoto(asset.id, -1)}
                          aria-label="Move photo up"
                          className="rounded p-1 text-zinc-500 hover:bg-zinc-100 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={photoIdx === photoItems.length - 1}
                          onClick={() => movePhoto(asset.id, 1)}
                          aria-label="Move photo down"
                          className="rounded p-1 text-zinc-500 hover:bg-zinc-100 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setReplaceTargetId(asset.id);
                          setTimeout(() => fileInputRef.current?.click(), 0);
                        }}
                        title="Replace file"
                        aria-label={`Replace ${asset.name}`}
                        className="rounded p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 cursor-pointer"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeAsset(asset.id)}
                        title="Remove file"
                        aria-label={`Remove ${asset.name}`}
                        className="rounded p-1.5 text-zinc-500 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Optional Reference Link */}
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
          placeholder="Instagram, YouTube, or Google Drive link"
          className="mt-2 w-full rounded-lg border border-black/10 bg-[#F7F7F5] px-3.5 py-2.5 text-sm text-[#111214] placeholder:text-zinc-400 focus:border-[#111214] focus:outline-none"
        />
      </div>
    </div>
  );
}
