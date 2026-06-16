"use client";

import { useState } from "react";
import Image from "next/image";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { Loader2, Upload, X } from "lucide-react";

/** Uploads an image to the `quiz-images` bucket and reports the public URL. */
export function ImageUpload({
  value,
  onChange,
  folder = "misc",
}: {
  value: string | null;
  onChange: (url: string | null) => void;
  folder?: string;
}) {
  const supabase = createClient();
  const { toast } = useToast();
  const [uploading, setUploading] = useState(false);

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const ext = file.name.split(".").pop();
      const path = `${folder}/${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage.from("quiz-images").upload(path, file, {
        cacheControl: "3600",
        upsert: false,
      });
      if (error) throw error;
      const { data } = supabase.storage.from("quiz-images").getPublicUrl(path);
      onChange(data.publicUrl);
    } catch (err) {
      toast({ variant: "destructive", title: "Error al subir", description: (err as Error).message });
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-2">
      {value && (
        <div className="relative h-32 w-full overflow-hidden rounded-md border border-border">
          <Image src={value} alt="Imagen" fill className="object-cover" />
          <button
            type="button"
            onClick={() => onChange(null)}
            className="absolute right-1 top-1 rounded-full bg-black/60 p-1 hover:bg-black/80"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
      <label className="flex cursor-pointer">
        <input type="file" accept="image/*" className="hidden" onChange={handleFile} disabled={uploading} />
        <Button type="button" variant="outline" size="sm" asChild disabled={uploading}>
          <span>
            {uploading ? <Loader2 className="animate-spin" /> : <Upload />}
            {value ? "Cambiar imagen" : "Subir imagen"}
          </span>
        </Button>
      </label>
    </div>
  );
}
