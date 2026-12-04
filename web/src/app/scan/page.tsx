"use client";

import jsQR from "jsqr";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { ImageIcon, ScanIcon } from "@/components/Icons";
import { NavRow, Screen, Spinner } from "@/components/ui";
import { normUsername } from "@/lib/format";
import { readScan } from "@/lib/scan";

type CamState = "starting" | "live" | "denied" | "none";

/**
 * Scan a QR code with the camera (or read one from a photo) and open what it points to.
 * Decoding is done here with jsQR, so it works the same on iPhone Safari, which has no
 * built-in barcode reader. Nothing is sent anywhere until the person confirms on the next screen.
 */
export default function ScanPage() {
  const router = useRouter();
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const [cam, setCam] = useState<CamState>("starting");
  const [found, setFound] = useState<string | null>(null);
  const [unknown, setUnknown] = useState<string | null>(null);
  const [name, setName] = useState("");
  const done = useRef(false);

  const handle = useCallback(
    (text: string) => {
      if (done.current) return;
      const t = readScan(text, window.location.origin);
      if (t.kind === "open") {
        done.current = true;
        setUnknown(null);
        setFound(t.label);
        router.push(t.path);
      } else {
        setUnknown(t.text);
      }
    },
    [router],
  );

  const decode = useCallback((source: CanvasImageSource, w: number, h: number): string | null => {
    if (!w || !h) return null;
    // Scale down: faster, and jsQR reads codes fine at this size.
    const scale = Math.min(1, 720 / Math.max(w, h));
    const cw = Math.round(w * scale);
    const ch = Math.round(h * scale);
    const c = (canvas.current ??= document.createElement("canvas"));
    c.width = cw;
    c.height = ch;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(source, 0, 0, cw, ch);
    const img = ctx.getImageData(0, 0, cw, ch);
    return jsQR(img.data, cw, ch, { inversionAttempts: "attemptBoth" })?.data ?? null;
  }, []);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let stopped = false;

    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) return setCam("none");
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
      } catch (e) {
        const n = (e as DOMException).name;
        return setCam(n === "NotAllowedError" || n === "SecurityError" ? "denied" : "none");
      }
      if (stopped) return stream.getTracks().forEach((t) => t.stop());
      const v = video.current;
      if (!v) return;
      v.srcObject = stream;
      await v.play().catch(() => {});
      setCam("live");
      const tick = () => {
        if (stopped || done.current) return;
        const text = v.readyState >= 2 ? decode(v, v.videoWidth, v.videoHeight) : null;
        if (text) handle(text);
        timer = setTimeout(tick, 180);
      };
      tick();
    }
    start();
    return () => {
      stopped = true;
      if (timer) clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [decode, handle]);

  async function fromPhoto(file: File) {
    setUnknown(null);
    try {
      const bmp = await createImageBitmap(file);
      const text = decode(bmp, bmp.width, bmp.height);
      bmp.close();
      if (text) handle(text);
      else setUnknown("");
    } catch {
      setUnknown("");
    }
  }

  const typed = normUsername(name);

  return (
    <Screen
      band={
        <>
          <NavRow title="Scan" back="/" />
          <div className={`scanbox ${cam}`}>
            <video ref={video} playsInline muted autoPlay aria-label="Camera view" />
            <span className="scan-corners" aria-hidden="true" />
            {cam !== "live" && (
              <div className="scan-msg">
                {cam === "starting" ? (
                  <>
                    <Spinner size={22} />
                    <span>Starting the camera…</span>
                  </>
                ) : (
                  <>
                    <ScanIcon size={28} />
                    <span>
                      {cam === "denied"
                        ? "Camera access is off. Allow it for this site in your browser settings, or use a photo below."
                        : "No camera found. Use a photo of the code, or type an @name below."}
                    </span>
                  </>
                )}
              </div>
            )}
            {found && (
              <div className="scan-msg ok" role="status">
                <Spinner size={22} />
                <span>{found}</span>
              </div>
            )}
          </div>
        </>
      }
    >
      <p className="hint center" aria-live="polite">
        {unknown === null
          ? "Point the camera at an AevumPay QR code. It opens on its own."
          : unknown === ""
            ? "Couldn't find a QR code in that photo. Try one that's sharper and closer."
            : "That QR code isn't an AevumPay link, so it wasn't opened."}
      </p>
      {unknown ? <div className="codebox">{unknown}</div> : null}
      <label className="btn ghost">
        <ImageIcon size={18} />
        Scan from a photo
        <input
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) fromPhoto(f);
            e.target.value = "";
          }}
        />
      </label>
      <form
        className="pillfield"
        onSubmit={(e) => {
          e.preventDefault();
          if (typed.length >= 3) router.push(`/send?to=${encodeURIComponent(typed)}`);
        }}
      >
        <span aria-hidden="true">@</span>
        <label htmlFor="scan-name" className="sr-only">
          Or type an @name
        </label>
        <input id="scan-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Or type an @name" autoCapitalize="none" spellCheck={false} />
        <button type="submit" className="linkbtn" disabled={typed.length < 3}>
          Pay
        </button>
      </form>
    </Screen>
  );
}
