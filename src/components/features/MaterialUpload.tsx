"use client";

import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { X, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import Image from "next/image";

interface UploadedFile {
  file: File;
  preview: string;
  id: string;
}

interface MaterialUploadProps {
  onUploadComplete: (urls: string[]) => void;
  isLoading?: boolean;
}

export function MaterialUpload({ onUploadComplete, isLoading }: MaterialUploadProps) {
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    setError(null);
    const newFiles = acceptedFiles.map((file) => ({
      file,
      preview: URL.createObjectURL(file),
      id: crypto.randomUUID(),
    }));
    setFiles((prev) => {
      const combined = [...prev, ...newFiles];
      if (combined.length > 10) { setError("Maximum 10 images"); return prev; }
      return combined;
    });
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "image/jpeg": [], "image/png": [], "image/webp": [] },
    maxSize: 10 * 1024 * 1024,
    maxFiles: 10,
    disabled: uploading || isLoading,
    onDropRejected: (rejected) => {
      setError(rejected[0]?.errors[0]?.message ?? "File rejected");
    },
  });

  const removeFile = (id: string) => {
    setFiles((prev) => {
      const target = prev.find((f) => f.id === id);
      if (target) URL.revokeObjectURL(target.preview);
      return prev.filter((f) => f.id !== id);
    });
  };

  const handleUpload = async () => {
    if (!files.length) return;
    setUploading(true);
    setError(null);
    try {
      const formData = new FormData();
      files.forEach((f) => formData.append("files", f.file));
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const json = await res.json() as { data?: Array<{ url: string }>; error?: { message: string } };
      if (!res.ok || json.error) throw new Error(json.error?.message ?? "Upload failed");
      onUploadComplete(json.data?.map((d) => d.url) ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Drop zone */}
      <div
        {...getRootProps()}
        className={cn(
          "relative rounded-lg border-2 border-dashed p-12 text-center transition-all duration-200 cursor-pointer",
          isDragActive
            ? "border-ember/60 bg-ember/5"
            : "border-bone/20 hover:border-bone/35 hover:bg-night-raised",
          (uploading || isLoading) && "cursor-not-allowed opacity-40"
        )}
        aria-label="Upload material photos"
      >
        <input {...getInputProps()} />
        <div className="flex flex-col items-center gap-4">
          <div className={cn(
            "flex h-14 w-14 items-center justify-center rounded-full border transition-colors",
            isDragActive ? "border-ember/40 bg-ember/10" : "border-bone/15 bg-night-raised"
          )}>
            <span className="text-2xl" aria-hidden="true">{isDragActive ? "🎃" : "📸"}</span>
          </div>
          <div>
            <p className="text-sm font-mono text-bone-soft">
              {isDragActive ? "Drop your photos here" : "Drag & drop material photos"}
            </p>
            <p className="mt-1 text-xs text-bone-faint">
              or click to browse · JPEG, PNG, WebP · max 10MB · up to 10 photos
            </p>
          </div>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-md border border-red-400/20 bg-red-400/5 px-4 py-3 text-xs text-red-400 font-mono" role="alert">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          {error}
        </div>
      )}

      {files.length > 0 && (
        <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
          {files.map(({ id, preview, file }) => (
            <div key={id} className="relative group aspect-square rounded-md overflow-hidden bg-night-deep border border-bone/10">
              <Image src={preview} alt={file.name} fill className="object-cover" sizes="100px" unoptimized />
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity" />
              <button
                onClick={(e) => { e.stopPropagation(); removeFile(id); }}
                className="absolute top-1 right-1 h-5 w-5 flex items-center justify-center rounded-full bg-black/70 text-white opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-400"
                aria-label={`Remove ${file.name}`}
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {files.length > 0 && (
        <Button
          onClick={() => void handleUpload()}
          loading={uploading}
          disabled={isLoading}
          className="w-full"
          size="lg"
        >
          {uploading
            ? `Uploading ${files.length} photo${files.length > 1 ? "s" : ""}…`
            : `Analyse ${files.length} photo${files.length > 1 ? "s" : ""} with AI`}
        </Button>
      )}
    </div>
  );
}
