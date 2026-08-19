import { useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useT } from "@/lib/i18n";

const MAX_BYTES = 5 * 1024 * 1024;

type Props = {
  value: string;
  onChange: (value: string) => void;
  userId: string;
  label: string;
  placeholder: string;
  /** Name shown for an already-present image (e.g. one found by the fetch). */
  initialPreviewName?: string | null;
};

export function ManualImageField({
  value,
  onChange,
  userId,
  label,
  placeholder,
  initialPreviewName = null,
}: Props) {
  const t = useT();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploadedName, setUploadedName] = useState<string | null>(initialPreviewName);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);


  const linkClass =
    "label-caps text-muted-foreground underline decoration-border underline-offset-4 transition-colors hover:text-foreground";

  async function handleFile(file: File) {
    setError(null);
    if (!file.type.startsWith("image/")) {
      setError(t("addItem.manualEntry.uploadTypeError"));
      return;
    }
    if (file.size > MAX_BYTES) {
      setError(t("addItem.manualEntry.uploadSizeError"));
      return;
    }

    setUploading(true);
    const safeName = file.name.replace(/[^A-Za-z0-9._-]/g, "_").slice(-80);
    const path = `${userId}/${crypto.randomUUID()}-${safeName}`;
    const { error: uploadError } = await supabase.storage
      .from("item-images")
      .upload(path, file, { contentType: file.type, upsert: false });
    setUploading(false);

    if (uploadError) {
      setError(t("addItem.manualEntry.uploadFailed"));
      return;
    }

    setUploadedName(file.name);
    onChange(`/api/public/item-image/${path}`);
  }

  return (
    <div>
      <label className="label-caps text-muted-foreground">{label}</label>

      {uploadedName ? (
        <div className="mt-2 flex items-center gap-3 border-b border-input py-2">
          <img
            src={value}
            alt={uploadedName}
            className="h-10 w-10 shrink-0 object-cover"
            loading="lazy"
          />
          <span className="min-w-0 flex-1 truncate text-sm">{uploadedName}</span>
          <button type="button" className={linkClass} onClick={() => inputRef.current?.click()}>
            {t("addItem.manualEntry.uploadReplace")}
          </button>
          <button
            type="button"
            className={linkClass}
            onClick={() => {
              setUploadedName(null);
              setError(null);
              onChange("");
            }}
          >
            {t("addItem.manualEntry.uploadRemove")}
          </button>
        </div>
      ) : (
        <>
          <input
            value={value}
            onChange={(event) => onChange(event.target.value)}
            className="mt-2 w-full border-b border-input bg-transparent py-2 outline-none focus:border-ring"
            placeholder={placeholder}
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            className={`mt-2 inline-block ${linkClass} disabled:opacity-50`}
          >
            {uploading
              ? t("addItem.manualEntry.uploading")
              : t("addItem.manualEntry.uploadLink")}
          </button>
        </>
      )}

      {error ? <p className="mt-2 text-sm text-destructive">{error}</p> : null}

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void handleFile(file);
        }}
      />
    </div>
  );
}
