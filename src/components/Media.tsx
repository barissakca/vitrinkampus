import { useState, useRef, useEffect } from "react";
import { useLanguage } from "@/i18n/Preferences";
import { Camera, ImagePlus } from "lucide-react";
import { request, useCampus } from "./context";
export function Media({
  bucket,
  onUpload,
  multiple = false,
  remaining = 8,
  children,
}: {
  bucket: string;
  onUpload: (paths: string[]) => void;
  multiple?: boolean;
  remaining?: number;
  children?: React.ReactNode;
}) {
  const { t: tr } = useLanguage();

  const { run, busy, notify } = useCampus(),
    [live, setLive] = useState(false),
    [preview, setPreview] = useState<File | null>(null),
    [url, setUrl] = useState("");
  const stream = useRef<MediaStream | null>(null),
    video = useRef<HTMLVideoElement>(null);
  function stop() {
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
  }
  useEffect(() => stop, []);
  useEffect(() => {
    if (preview) {
      const u = URL.createObjectURL(preview);
      setUrl(u);
      return () => URL.revokeObjectURL(u);
    }
  }, [preview]);
  const [drag, setDrag] = useState(false);
  async function upload(files: File[]) {
    if (files.length > remaining) return notify(tr("En fazla 8 dosya."));
    const paths = [];
    for (const file of files) {
      const form = new FormData();
      form.set("file", file);
      form.set("bucket", bucket);
      paths.push((await request("media", form)).path);
    }
    await onUpload(paths);
    setPreview(null);
  }
  function camera() {
    run(async () => {
      if (!navigator.mediaDevices?.getUserMedia)
        throw Error("Kamera için HTTPS veya localhost gerekli.");
      try {
        const s = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false,
        });
        if (!video.current) {
          s.getTracks().forEach((t) => t.stop());
          return;
        }
        stream.current = s;
        video.current.srcObject = s;
        setLive(true);
      } catch {
        throw Error("Kamera iznini kontrol edin veya galeriden yükleyin.");
      }
    });
  }
  function capture() {
    const v = video.current!,
      c = document.createElement("canvas");
    if (!v.videoWidth) return;
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    c.getContext("2d")!.drawImage(v, 0, 0);
    c.toBlob(
      (b) => {
        if (b) setPreview(new File([b], "kamera.jpg", { type: "image/jpeg" }));
      },
      "image/jpeg",
      0.92,
    );
    stop();
    setLive(false);
  }
  return (
    <div
      className={
        children
          ? "stack compact uploadZone" + (drag ? " dragging" : "")
          : "stack compact"
      }
      onDragOver={
        children
          ? (e) => {
              e.preventDefault();
              setDrag(true);
            }
          : undefined
      }
      onDragLeave={children ? () => setDrag(false) : undefined}
      onDrop={
        children
          ? (e) => {
              e.preventDefault();
              setDrag(false);
              const list = Array.from(e.dataTransfer.files);
              if (list.length && !busy && !preview && !live)
                run(() => upload(list));
            }
          : undefined
      }
    >
      {!live && !preview && children}
      <video hidden={!live} autoPlay muted playsInline ref={video} />
      {preview && url && (
        <img className="proof" src={url} alt={tr("Çekilen fotoğraf")} />
      )}
      {live || preview ? (
        <div className="row">
          <button
            type="button"
            className="outline"
            onClick={() => {
              stop();
              setLive(false);
              setPreview(null);
            }}
          >
            {tr("Vazgeç")}
          </button>
          <button
            type="button"
            className="btn dark"
            onClick={() => (preview ? run(() => upload([preview])) : capture())}
          >
            {preview ? tr("Fotoğrafı yükle") : tr("Çek")}
          </button>
        </div>
      ) : (
        <div className="row">
          <label
            className="outline"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                e.currentTarget.querySelector("input")?.click();
              }
            }}
          >
            <ImagePlus size={18} />
            {tr("Galeriden seç")}
            <input
              hidden
              type="file"
              multiple={multiple}
              accept={
                "image/jpeg,image/png,image/webp" +
                (multiple ? ",video/mp4" : "")
              }
              disabled={busy}
              onChange={(e) => {
                const list = Array.from(e.target.files || []);
                e.target.value = "";
                if (list.length > 8) return notify(tr("En fazla 8 dosya."));
                if (list.length) run(() => upload(list));
              }}
            />
          </label>
          <button
            type="button"
            className="outline"
            disabled={busy}
            onClick={camera}
          >
            <Camera size={18} />
            {tr("Fotoğraf Çek")}
          </button>
        </div>
      )}
    </div>
  );
}
