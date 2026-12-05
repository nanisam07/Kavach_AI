import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { CheckCircle2, FileImage, Loader2, ScanText, Trash2, UploadCloud } from "lucide-react";
import toast from "react-hot-toast";
import { extractOcrApi } from "../../services/api";
import type { OcrResponse } from "../../types/api";
import { ErrorState } from "../common/ErrorState";
import { MessageEditor } from "./MessageEditor";

const ACCEPTED_MIME_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
  "image/bmp",
  "image/tiff",
]);
const MAX_FILE_BYTES = 10 * 1024 * 1024;

interface FileUploaderProps {
  onConfirmAnalyze: (reviewedText: string) => void;
  isAnalyzing: boolean;
}

export function FileUploader({ onConfirmAnalyze, isAnalyzing }: FileUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [isExtracting, setIsExtracting] = useState(false);
  const [ocrResult, setOcrResult] = useState<OcrResponse | null>(null);
  const [editableText, setEditableText] = useState("");
  const [ocrError, setOcrError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const clearSelection = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl(null);
    setUploadProgress(0);
    setOcrResult(null);
    setEditableText("");
    setOcrError(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const handleFile = async (file: File) => {
    if (!ACCEPTED_MIME_TYPES.has(file.type.toLowerCase())) {
      const msg = "Unsupported image type. Accepted formats: PNG, JPG, JPEG, WEBP, BMP, TIFF.";
      setOcrError(msg);
      toast.error(msg);
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      const msg = "File exceeds the 10 MB maximum screenshot limit.";
      setOcrError(msg);
      toast.error(msg);
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setUploadProgress(0);
    setOcrError(null);
    setOcrResult(null);
    setEditableText("");
    setIsExtracting(true);

    try {
      const result = await extractOcrApi(file, (pct) => setUploadProgress(pct));
      setUploadProgress(100);
      setOcrResult(result);
      setEditableText(result.extracted_text);
      if (result.has_text) {
        toast.success(`Extracted ${result.line_count} line(s). Review before analyzing.`);
      } else if (result.warning) {
        toast(result.warning);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "OCR extraction failed.";
      setOcrError(msg);
      toast.error(msg);
    } finally {
      setIsExtracting(false);
    }
  };

  const onDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void handleFile(file);
  };

  return (
    <div className="space-y-4">
      {!selectedFile ? (
        <motion.div
          whileHover={{ scale: 1.002 }}
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={onDrop}
          onClick={() => inputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          className={`group flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-12 text-center transition ${
            dragActive
              ? "border-[#635BFF] bg-[#F1EEFF]/70"
              : "border-[#D5DBE7] bg-[#F9FAFD] hover:border-[#635BFF]/60 hover:bg-[#F1EEFF]/35"
          }`}
        >
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-[#DFD8FF] bg-[#F1EEFF] text-[#635BFF]">
            <UploadCloud className="h-6 w-6" />
          </div>
          <p className="font-display text-sm font-bold text-[#172033]">
            Drag and drop a screenshot, or click to browse
          </p>
          <p className="mt-1 text-xs text-[#667085]">
            Accepted formats: PNG, JPG, JPEG, WEBP, BMP, TIFF &bull; Max size: 10 MB
          </p>
          <p className="mt-2 font-mono text-[11px] text-[#8A94A6]">
            In-memory OCR only &bull; Screenshots are not stored permanently
          </p>
        </motion.div>
      ) : (
        <div className="rounded-2xl border border-[#E8EAF0] bg-[#F9FAFD] p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <FileImage className="h-4 w-4 text-[#635BFF]" />
              <div>
                <p className="text-sm font-semibold text-[#172033]">{selectedFile.name}</p>
                <p className="font-mono text-[11px] text-[#667085]">
                  {(selectedFile.size / 1024).toFixed(1)} KB
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={clearSelection}
              disabled={isExtracting || isAnalyzing}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Remove Image
            </button>
          </div>

          {previewUrl && (
            <div className="mt-3 overflow-hidden rounded-xl border border-[#E8EAF0] bg-white p-2">
              <img
                src={previewUrl}
                alt="Uploaded screenshot preview"
                className="mx-auto max-h-64 w-auto rounded object-contain"
              />
            </div>
          )}

          {isExtracting && (
            <div className="mt-4 space-y-2 rounded-xl border border-[#DFD8FF] bg-[#F1EEFF] px-4 py-3 text-xs text-[#635BFF]">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 font-semibold">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Uploading &amp; running local in-memory OCR extraction...
                </span>
                <span className="font-mono font-semibold">{uploadProgress}%</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-white">
                <div
                  className="h-full rounded-full bg-[#635BFF] transition-all"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/bmp,image/tiff"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleFile(file);
        }}
      />

      {ocrError && (
        <ErrorState
          title="OCR Extraction Error"
          message={ocrError}
          onRetry={selectedFile ? () => void handleFile(selectedFile) : undefined}
        />
      )}

      {ocrResult && !isExtracting && (
        <div className="space-y-3 rounded-2xl border border-[#E8EAF0] bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ScanText className="h-4 w-4 text-[#635BFF]" />
              <h3 className="font-display text-sm font-bold text-[#172033]">
                Extracted Text Preview &amp; Confirmation
              </h3>
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                <CheckCircle2 className="h-3 w-3" />
                OCR Complete
              </span>
            </div>
            <span className="font-mono text-xs text-[#667085]">
              {ocrResult.line_count} line(s) &bull; Confidence{" "}
              {Math.round(ocrResult.confidence * 100)}%
            </span>
          </div>

          {ocrResult.warning && (
            <p className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs text-amber-800">
              {ocrResult.warning}
            </p>
          )}

          <p className="text-xs text-[#667085]">
            Review and edit the extracted message below before confirming analysis.
          </p>

          <MessageEditor
            value={editableText}
            onChange={setEditableText}
            onAnalyze={() => onConfirmAnalyze(editableText)}
            disabled={isAnalyzing}
            submitLabel="Confirm & Analyze Extracted Text"
          />
        </div>
      )}
    </div>
  );
}
