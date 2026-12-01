"use client";

import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { Upload, X, ImagePlus, AlertCircle } from "lucide-react";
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
      if (combined.length > 10) {
        setError("Maximum 10 images allowed");
        return prev;
      }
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
      const errors = rejected.flatMap((r) => r.errors.map((e) => e.message));
      setError(errors[0] ?? "File rejected");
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

      if (!res.ok || json.error) {
        throw new Error(json.error?.message ?? "Upload failed");
      }

      const urls = json.data?.map((d) => d.url) ?? [];
      onUploadComplete(urls);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Drop zone */}
      <div
        {...getRootProps()}
        className={cn(
          "relative rounded-xl border-2 border-dashed p-8 text-center transition-all duration-200 cursor-pointer",
          isDragActive
            ? "border-orange-500 bg-orange-500/5"
            : "border-zinc-700 hover:border-zinc-500 hover:bg-zinc-800/30",
          (uploading || isLoading) && "cursor-not-allowed opacity-50"
        )}
        aria-label="Upload material photos"
      >
        <input {...getInputProps()} aria-label="File input" />
        <div className="flex flex-col items-center gap-3">
          <div className={cn(
            "flex h-14 w-14 items-center justify-center rounded-full transition-colors",
            isDragActive ? "bg-orange-500/20" : "bg-zinc-800"
          )}>
            {isDragActive ? (
              <ImagePlus className="h-6 w-6 text-orange-400" aria-hidden="true" />
            ) : (
              <Upload className="h-6 w-6 text-zinc-400" aria-hidden="true" />
            )}
          </div>
          <div>
            <p className="text-sm font-medium text-zinc-300">
              {isDragActive ? "Drop your photos here" : "Drag & drop material photos"}
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              or click to browse · JPEG, PNG, WebP · max 10MB each · up to 10 photos
            </p>
          </div>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center gap-2 rounded-lg bg-red-500/10 border border-red-500/20 px-3 py-2 text-sm text-red-400" role="alert">
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          {error}
        </div>
      )}

      {/* Preview grid */}
      {files.length > 0 && (
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2">
          {files.map(({ id, preview, file }) => (
            <div key={id} className="relative group aspect-square rounded-lg overflow-hidden bg-zinc-800">
              <Image
                src={preview}
                alt={file.name}
                fill
                className="object-cover"
                sizes="120px"
                unoptimized // data URLs / blob URLs
              />
              <button
                onClick={(e) => { e.stopPropagation(); removeFile(id); }}
                className="absolute top-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/70 text-white opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600"
                aria-label={`Remove ${file.name}`}
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Upload button */}
      {files.length > 0 && (
        <Button
          onClick={() => void handleUpload()}
          loading={uploading}
          disabled={isLoading}
          className="w-full"
          size="lg"
        >
          <Upload className="h-4 w-4" />
          {uploading ? `Uploading ${files.length} photo${files.length > 1 ? "s" : ""}…` : `Analyse ${files.length} photo${files.length > 1 ? "s" : ""}`}
        </Button>
      )}
    </div>
  );
}
