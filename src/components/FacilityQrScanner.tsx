import React, { useEffect, useRef, useState, useCallback } from 'react';
import jsQR from 'jsqr';
import { FacilityTagInfo } from '../types';
import { CAMPUS_FACILITY_TAGS, parseFacilityQrCode } from '../data/facilityTags';

interface FacilityQrScannerProps {
  isOpen: boolean;
  onClose: () => void;
  onTagScanned: (tagInfo: FacilityTagInfo) => void;
}

export const FacilityQrScanner: React.FC<FacilityQrScannerProps> = ({
  isOpen,
  onClose,
  onTagScanned,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animationFrameId = useRef<number | null>(null);

  const [cameraState, setCameraState] = useState<'requesting' | 'active' | 'error' | 'unsupported'>('requesting');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [hasTorch, setHasTorch] = useState<boolean>(false);
  const [torchOn, setTorchOn] = useState<boolean>(false);
  const [scannedResult, setScannedResult] = useState<FacilityTagInfo | null>(null);
  const [isProcessingFile, setIsProcessingFile] = useState<boolean>(false);
  const [fileScanError, setFileScanError] = useState<string | null>(null);

  // Stop video stream and cleanup
  const stopCamera = useCallback(() => {
    if (animationFrameId.current) {
      cancelAnimationFrame(animationFrameId.current);
      animationFrameId.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // ignore
        }
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  // Handle successful detection
  const handleDetectedCode = useCallback((rawPayload: string) => {
    // Prevent duplicate scans once detected
    if (scannedResult) return;

    try {
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate([40, 30, 40]);
      }
    } catch {
      // Haptics optional
    }

    const tagInfo = parseFacilityQrCode(rawPayload);
    setScannedResult(tagInfo);

    // Give visual confirmation before closing
    setTimeout(() => {
      onTagScanned(tagInfo);
      onClose();
    }, 700);
  }, [scannedResult, onTagScanned, onClose]);

  // Start video stream
  const startCamera = useCallback(async () => {
    stopCamera();
    setCameraState('requesting');
    setErrorMessage('');
    setScannedResult(null);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraState('unsupported');
      setErrorMessage('Camera access is not supported by your browser environment.');
      return;
    }

    try {
      const constraints: MediaStreamConstraints = {
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;

      // Check torch capability
      const videoTrack = stream.getVideoTracks()[0];
      if (videoTrack) {
        const capabilities = (videoTrack.getCapabilities?.() || {}) as any;
        if (capabilities.torch) {
          setHasTorch(true);
        } else {
          setHasTorch(false);
        }
      }

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute('playsinline', 'true');
        await videoRef.current.play();
        setCameraState('active');
        startScanLoop();
      }
    } catch (err: any) {
      console.warn('Camera initialization error:', err);
      setCameraState('error');
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setErrorMessage('Camera permission was denied. Please allow camera access in browser permissions or use the sample facility tags below.');
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        setErrorMessage('No camera device was detected on your system. You can simulate a scan using the facility tags below.');
      } else {
        setErrorMessage(err.message || 'Unable to access camera.');
      }
    }
  }, [facingMode, stopCamera]);

  // Frame processing loop using Native BarcodeDetector or jsQR
  const startScanLoop = useCallback(() => {
    let lastScanTime = 0;

    const tick = async (currentTime: number) => {
      if (!videoRef.current || !canvasRef.current || scannedResult) {
        return;
      }

      const video = videoRef.current;
      // Scan every ~100ms to conserve CPU
      if (currentTime - lastScanTime > 100 && video.readyState === video.HAVE_ENOUGH_DATA) {
        lastScanTime = currentTime;
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });

        if (ctx) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

          // 1. Try native BarcodeDetector API if available
          let detected = false;
          if (typeof window !== 'undefined' && 'BarcodeDetector' in window) {
            try {
              const detector = new (window as any).BarcodeDetector({ formats: ['qr_code'] });
              const barcodes = await detector.detect(canvas);
              if (barcodes && barcodes.length > 0 && barcodes[0].rawValue) {
                detected = true;
                handleDetectedCode(barcodes[0].rawValue);
                return;
              }
            } catch {
              // BarcodeDetector failed, fallback to jsQR
            }
          }

          // 2. Fallback to jsQR
          if (!detected) {
            try {
              const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
              const code = jsQR(imageData.data, imageData.width, imageData.height, {
                inversionAttempts: 'dontInvert',
              });

              if (code && code.data) {
                handleDetectedCode(code.data);
                return;
              }
            } catch {
              // Ignore decoding frame error
            }
          }
        }
      }

      animationFrameId.current = requestAnimationFrame(tick);
    };

    animationFrameId.current = requestAnimationFrame(tick);
  }, [scannedResult, handleDetectedCode]);

  // Toggle Torch
  const toggleTorch = async () => {
    if (!streamRef.current) return;
    const track = streamRef.current.getVideoTracks()[0];
    if (track) {
      try {
        const next = !torchOn;
        await (track as any).applyConstraints({
          advanced: [{ torch: next }],
        });
        setTorchOn(next);
      } catch (err) {
        console.warn('Torch toggle failed:', err);
      }
    }
  };

  // Flip Camera
  const flipCamera = () => {
    setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'));
  };

  // Process uploaded QR code image file
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsProcessingFile(true);
    setFileScanError(null);
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0);
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const code = jsQR(imageData.data, imageData.width, imageData.height);
          if (code && code.data) {
            handleDetectedCode(code.data);
          } else {
            setFileScanError(
              'No facility QR code could be detected in this photo. Try a clearer image or select a preset tag below.'
            );
          }
        }
        setIsProcessingFile(false);
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  // Effect to start/stop camera on mount/unmount and when isOpen changes
  useEffect(() => {
    if (isOpen) {
      startCamera();
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [isOpen, facingMode, startCamera, stopCamera]);

  if (!isOpen) return null;

  return (
    <div
      id="facility-qr-scanner-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm animate-fadeIn"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[#0b1329] text-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl border border-blue-500/20 flex flex-col max-h-[92vh]">
        {/* Top Header */}
        <div className="px-5 py-4 flex items-center justify-between border-b border-white/10 bg-[#061024]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-600/30 border border-blue-400/30 flex items-center justify-center text-blue-400">
              <span className="material-symbols-outlined text-[20px]">qr_code_scanner</span>
            </div>
            <div>
              <h3 className="font-outfit text-base font-bold text-white tracking-wide flex items-center gap-1.5">
                <span>Facility QR Tag Scanner</span>
                <span className="px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase bg-emerald-500/20 text-emerald-400 border border-emerald-400/30">
                  Live Vision
                </span>
              </h3>
              <p className="font-inter text-[11px] text-slate-400">
                Point camera at equipment asset tag to auto-fill report
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            title="Close scanner"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>

        {/* Viewfinder Container */}
        <div className="relative bg-black aspect-4/3 sm:aspect-16/10 flex items-center justify-center overflow-hidden">
          {/* Hidden Canvas for Decoding */}
          <canvas ref={canvasRef} className="hidden" />

          {/* Active Video Stream */}
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className={`w-full h-full object-cover transition-opacity duration-300 ${
              cameraState === 'active' ? 'opacity-100' : 'opacity-0'
            }`}
          />

          {/* Camera States Overlay */}
          {cameraState === 'requesting' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#061024]/90 p-4 text-center">
              <div className="w-12 h-12 rounded-full border-3 border-blue-500 border-t-transparent animate-spin" />
              <p className="font-inter text-xs text-blue-200">
                Requesting device camera access...
              </p>
            </div>
          )}

          {(cameraState === 'error' || cameraState === 'unsupported') && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#0d1629] p-6 text-center">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center mb-1">
                <span className="material-symbols-outlined text-[26px]">videocam_off</span>
              </div>
              <h4 className="font-outfit text-sm font-bold text-white">Camera Access Restricted</h4>
              <p className="font-inter text-xs text-slate-300 max-w-xs leading-relaxed">
                {errorMessage}
              </p>
              <div className="pt-2 flex flex-wrap gap-2 justify-center">
                <button
                  type="button"
                  onClick={startCamera}
                  className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-inter text-xs font-bold transition-colors cursor-pointer"
                >
                  Retry Camera
                </button>
              </div>
            </div>
          )}

          {/* Aiming Reticle / QR Target Box */}
          {cameraState === 'active' && !scannedResult && (
            <div className="absolute inset-0 pointer-events-none flex items-center justify-center p-6">
              <div className="relative w-56 h-56 sm:w-64 sm:h-64 border-2 border-white/20 rounded-2xl flex items-center justify-center">
                {/* 4 Framing Corner Brackets */}
                <span className="absolute -top-1 -left-1 w-6 h-6 border-t-4 border-l-4 border-blue-400 rounded-tl-lg" />
                <span className="absolute -top-1 -right-1 w-6 h-6 border-t-4 border-r-4 border-blue-400 rounded-tr-lg" />
                <span className="absolute -bottom-1 -left-1 w-6 h-6 border-b-4 border-l-4 border-blue-400 rounded-bl-lg" />
                <span className="absolute -bottom-1 -right-1 w-6 h-6 border-b-4 border-r-4 border-blue-400 rounded-br-lg" />

                {/* Animated Laser Scanning Line */}
                <div className="absolute inset-x-2 h-0.5 bg-gradient-to-r from-transparent via-cyan-400 to-transparent shadow-[0_0_12px_#38bdf8] animate-[scan_2s_ease-in-out_infinite]" />

                {/* Subtitle inside viewfinder */}
                <div className="absolute -bottom-8 px-3 py-1 rounded-full bg-black/60 backdrop-blur-md border border-white/10 text-[10px] text-white/80 font-mono tracking-wider">
                  ALIGN TAG INSIDE FRAME
                </div>
              </div>
            </div>
          )}

          {/* Success Flash / Scanned Tag Confirmation Card */}
          {scannedResult && (
            <div className="absolute inset-0 bg-emerald-950/85 backdrop-blur-sm flex flex-col items-center justify-center p-5 text-center animate-fadeIn">
              <div className="w-14 h-14 rounded-2xl bg-emerald-500 text-white flex items-center justify-center shadow-lg shadow-emerald-500/30 mb-3 animate-scaleUp">
                <span className="material-symbols-outlined text-[32px]">check_circle</span>
              </div>
              <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-300 font-bold">
                Tag Identified & Verified
              </span>
              <h4 className="font-outfit text-lg font-bold text-white mt-1">
                {scannedResult.assetName}
              </h4>
              <p className="font-mono text-xs text-emerald-200 mt-0.5 font-bold">
                {scannedResult.tagId}
              </p>
              <div className="mt-2 text-[11px] text-emerald-100/80 font-inter">
                {scannedResult.building} • {scannedResult.room}
              </div>
              <div className="mt-3 flex items-center gap-1.5 text-xs text-white/90">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                <span>Applying details to report form...</span>
              </div>
            </div>
          )}

          {/* On-Camera Floating Controls (Torch, Flip, Upload) */}
          <div className="absolute bottom-3 inset-x-3 flex items-center justify-between pointer-events-auto">
            <label
              className="px-3 py-1.5 rounded-full bg-black/60 hover:bg-black/80 text-white text-[11px] font-inter font-semibold border border-white/20 backdrop-blur-md flex items-center gap-1.5 cursor-pointer transition-all"
              title="Upload QR photo"
            >
              <span className="material-symbols-outlined text-[15px]">photo_camera</span>
              <span>{isProcessingFile ? 'Reading...' : 'Scan Image'}</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="hidden"
                disabled={isProcessingFile}
              />
            </label>

            <div className="flex items-center gap-2">
              {hasTorch && (
                <button
                  type="button"
                  onClick={toggleTorch}
                  className={`w-9 h-9 rounded-full flex items-center justify-center border transition-all cursor-pointer backdrop-blur-md ${
                    torchOn
                      ? 'bg-amber-400 text-black border-amber-300 shadow-md shadow-amber-400/30'
                      : 'bg-black/60 text-white border-white/20 hover:bg-black/80'
                  }`}
                  title="Toggle Flashlight"
                >
                  <span className="material-symbols-outlined text-[18px]">
                    {torchOn ? 'flashlight_on' : 'flashlight_off'}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={flipCamera}
                className="w-9 h-9 rounded-full bg-black/60 hover:bg-black/80 text-white border border-white/20 backdrop-blur-md flex items-center justify-center transition-all cursor-pointer"
                title="Switch Camera (Front/Rear)"
              >
                <span className="material-symbols-outlined text-[18px]">flip_camera_ios</span>
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Section: Quick Sample Campus Facility Tags */}
        <div className="p-4 bg-[#081329] border-t border-white/10 overflow-y-auto max-h-56">
          {fileScanError && (
            <div className="mb-3 p-2.5 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-200 text-xs font-inter flex items-center justify-between gap-2">
              <span>{fileScanError}</span>
              <button
                type="button"
                onClick={() => setFileScanError(null)}
                className="text-amber-300 hover:text-white font-bold cursor-pointer shrink-0"
              >
                ✕
              </button>
            </div>
          )}
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider font-inter flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[14px] text-blue-400">touch_app</span>
              <span>Quick Facility Tag Presets</span>
            </span>
            <span className="text-[10px] text-slate-400 font-inter">
              Click to simulate instant scan
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {CAMPUS_FACILITY_TAGS.slice(0, 4).map((tag) => (
              <button
                key={tag.tagId}
                type="button"
                onClick={() => handleDetectedCode(tag.tagId)}
                className="p-2.5 rounded-xl bg-white/5 hover:bg-blue-600/20 border border-white/10 hover:border-blue-400/40 text-left transition-all flex items-start gap-2.5 cursor-pointer group"
              >
                <div className="w-7 h-7 rounded-lg bg-blue-500/20 text-blue-400 flex items-center justify-center shrink-0 group-hover:bg-blue-500 group-hover:text-white transition-colors">
                  <span className="material-symbols-outlined text-[16px]">qr_code</span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-mono text-[10px] font-bold text-blue-300 truncate">
                      {tag.tagId}
                    </span>
                    <span className="text-[9px] font-bold uppercase px-1 rounded bg-white/10 text-slate-300">
                      {tag.category}
                    </span>
                  </div>
                  <div className="font-inter text-xs text-white font-medium truncate mt-0.5">
                    {tag.assetName}
                  </div>
                  <div className="font-inter text-[10px] text-slate-400 truncate">
                    {tag.room}
                  </div>
                </div>
              </button>
            ))}
          </div>

          <div className="mt-3 pt-2 border-t border-white/5 flex items-center justify-between text-[11px] text-slate-400 font-inter">
            <span>Scan standard QR barcodes stuck on equipment, air conditioners, or doors.</span>
            <button
              type="button"
              onClick={onClose}
              className="text-blue-400 hover:text-blue-300 font-semibold cursor-pointer underline underline-offset-2"
            >
              Manual Entry
            </button>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes scan {
          0%, 100% {
            top: 5%;
          }
          50% {
            top: 92%;
          }
        }
      `}</style>
    </div>
  );
};
