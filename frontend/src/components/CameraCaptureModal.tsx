import { useEffect, useRef, useState } from "react";
import { Camera, X, RefreshCw, Check, Sparkles, AlertCircle, SunMedium, Move, Shield } from "lucide-react";

interface CameraCaptureModalProps {
  onCapture: (base64Image: string) => void;
  onClose: () => void;
}

export default function CameraCaptureModal({ onCapture, onClose }: CameraCaptureModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<"environment" | "user">("environment");
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);

  // Initialize camera stream
  useEffect(() => {
    let active = true;

    async function startCamera() {
      try {
        setCameraError(null);
        if (streamRef.current) {
          streamRef.current.getTracks().forEach((t) => t.stop());
        }

        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: facingMode },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });

        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      } catch (err: any) {
        console.warn("Camera init failed:", err);
        setCameraError(
          "Camera access is unavailable. You can upload a photo or continue by describing your symptoms."
        );
      }
    }

    if (!capturedImage) {
      void startCamera();
    }

    return () => {
      active = false;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, [facingMode, capturedImage]);

  const handleCapture = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
    setCapturedImage(dataUrl);

    // Stop camera stream while previewing
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
    }
  };

  const handleRetake = () => {
    setCapturedImage(null);
    setCameraError(null);
  };

  const handleUsePhoto = () => {
    if (!capturedImage) return;
    setProcessing(true);
    setTimeout(() => {
      onCapture(capturedImage);
    }, 400);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setCapturedImage(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const toggleFacingMode = () => {
    setFacingMode((prev) => (prev === "environment" ? "user" : "environment"));
  };

  return (
    <div className="absolute inset-0 z-50 flex flex-col justify-between bg-black text-white p-4 animate-fadeIn overflow-hidden">
      {/* Top Header: Cancel and Title */}
      <div className="relative z-10 flex items-center justify-between pb-2 border-b border-white/10">
        <button
          onClick={onClose}
          className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/20 active:scale-95 transition"
        >
          <X size={16} />
          <span>Cancel</span>
        </button>

        <div className="text-center">
          <p className="text-xs font-black uppercase tracking-wider text-cyan-400">
            {capturedImage ? "Review Image" : "Live Camera"}
          </p>
          <p className="text-[10px] text-slate-400">Position the affected area clearly</p>
        </div>

        {!capturedImage && !cameraError && (
          <button
            onClick={toggleFacingMode}
            aria-label="Flip Camera"
            className="grid h-8 w-8 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20 active:scale-95 transition"
          >
            <RefreshCw size={14} />
          </button>
        )}
        {(capturedImage || cameraError) && <div className="w-8" />}
      </div>

      {/* Center Stage: Video Preview or Captured Photo */}
      <div className="relative flex-1 flex flex-col items-center justify-center my-3 overflow-hidden rounded-3xl bg-slate-950 border border-slate-800">
        {cameraError ? (
          <div className="p-6 text-center max-w-xs space-y-4">
            <div className="grid h-12 w-12 place-items-center rounded-full bg-amber-500/20 text-amber-400 mx-auto border border-amber-500/40">
              <AlertCircle size={24} />
            </div>
            <div>
              <p className="text-sm font-bold text-white">Camera Unavailable</p>
              <p className="text-xs text-slate-400 mt-1">{cameraError}</p>
            </div>
            <label className="inline-flex items-center gap-2 rounded-2xl bg-cyan-600 px-4 py-2.5 text-xs font-bold text-white shadow-lg cursor-pointer hover:bg-cyan-500 active:scale-95 transition">
              <Camera size={16} />
              <span>Upload Photo from Gallery</span>
              <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
            </label>
          </div>
        ) : capturedImage ? (
          <div className="relative w-full h-full flex items-center justify-center bg-black">
            <img src={capturedImage} alt="Captured preview" className="max-h-full max-w-full object-contain" />
            <div className="absolute top-3 left-3 rounded-full bg-black/60 backdrop-blur-md px-3 py-1 text-[10px] font-bold text-cyan-300 border border-white/15">
              Image Captured · Ready for Analysis
            </div>
          </div>
        ) : (
          <div className="relative w-full h-full flex items-center justify-center bg-black">
            <video
              ref={videoRef}
              playsInline
              muted
              autoPlay
              className="h-full w-full object-cover rounded-3xl"
            />
            {/* Alignment Target Reticle */}
            <div className="pointer-events-none absolute inset-0 m-auto h-52 w-52 rounded-3xl border-2 border-dashed border-cyan-400/60 shadow-[0_0_20px_rgba(6,182,212,0.2)]" />

            {/* Guidance hints */}
            <div className="pointer-events-none absolute bottom-4 inset-x-4 flex items-center justify-center gap-2">
              <span className="flex items-center gap-1 rounded-full bg-black/60 backdrop-blur-md px-2.5 py-1 text-[10px] font-bold text-slate-200 border border-white/10">
                <SunMedium size={12} className="text-amber-400" /> Good lighting
              </span>
              <span className="flex items-center gap-1 rounded-full bg-black/60 backdrop-blur-md px-2.5 py-1 text-[10px] font-bold text-slate-200 border border-white/10">
                <Move size={12} className="text-cyan-400" /> Keep steady
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Controls */}
      <div className="relative z-10 pt-2 pb-3">
        {capturedImage ? (
          <div className="space-y-3">
            <div className="flex items-center justify-center gap-1 text-[10px] text-slate-400 text-center">
              <Shield size={12} className="text-emerald-400" />
              <span>Temporary processing only · Not saved permanently</span>
            </div>
            <div className="flex items-center gap-3 max-w-sm mx-auto">
              <button
                onClick={handleRetake}
                disabled={processing}
                className="flex-1 flex items-center justify-center gap-2 rounded-2xl bg-slate-800 border border-slate-700 py-3.5 text-xs font-bold text-slate-200 hover:bg-slate-700 active:scale-95 transition"
              >
                <RefreshCw size={15} />
                <span>Retake</span>
              </button>
              <button
                onClick={handleUsePhoto}
                disabled={processing}
                className="flex-1 flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-600 to-blue-600 py-3.5 text-xs font-bold text-white shadow-xl hover:from-cyan-500 hover:to-blue-500 active:scale-95 transition"
              >
                {processing ? (
                  <>
                    <RefreshCw size={15} className="animate-spin" />
                    <span>Processing...</span>
                  </>
                ) : (
                  <>
                    <Check size={16} />
                    <span>Use Photo</span>
                  </>
                )}
              </button>
            </div>
          </div>
        ) : !cameraError ? (
          <div className="flex flex-col items-center gap-3">
            <button
              onClick={handleCapture}
              aria-label="Capture Photo"
              className="group relative grid h-16 w-16 place-items-center rounded-full bg-white p-1 shadow-2xl active:scale-90 transition cursor-pointer"
            >
              <div className="h-14 w-14 rounded-full border-2 border-black bg-cyan-400 group-hover:bg-cyan-300 transition" />
            </button>
            <span className="text-[10px] font-bold text-slate-400">Tap to Capture Photo</span>
          </div>
        ) : null}
      </div>
    </div>
  );
}
