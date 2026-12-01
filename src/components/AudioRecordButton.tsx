import React, { useState, useRef, useEffect } from 'react';
import { Mic, Square, Loader2, Volume2, AlertCircle } from 'lucide-react';

interface AudioRecordButtonProps {
  onTranscribed?: (text: string) => void;
  onTranscriptionComplete?: (text: string) => void;
  label?: string;
  className?: string;
  compact?: boolean;
}

export const AudioRecordButton: React.FC<AudioRecordButtonProps> = ({
  onTranscribed,
  onTranscriptionComplete,
  label = 'Record Voice Description',
  className = '',
  compact = false,
}) => {
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<any>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  const startRecording = async () => {
    setErrorMessage(null);
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Microphone access is not supported in this browser.');
      }

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];

      // Select mimeType supported by browser
      let mimeType = 'audio/webm';
      if (!MediaRecorder.isTypeSupported('audio/webm')) {
        if (MediaRecorder.isTypeSupported('audio/mp4')) {
          mimeType = 'audio/mp4';
        } else if (MediaRecorder.isTypeSupported('audio/ogg')) {
          mimeType = 'audio/ogg';
        } else {
          mimeType = '';
        }
      }

      const options = mimeType ? { mimeType } : undefined;
      const mediaRecorder = new MediaRecorder(stream, options);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        // Stop all tracks to release mic light
        stream.getTracks().forEach((track) => track.stop());

        const finalMime = mediaRecorder.mimeType || mimeType || 'audio/webm';
        const audioBlob = new Blob(audioChunksRef.current, { type: finalMime });

        if (audioBlob.size === 0) {
          setErrorMessage('No audio captured. Please try speaking again.');
          return;
        }

        await handleTranscribe(audioBlob, finalMime);
      };

      mediaRecorder.start(250);
      setIsRecording(true);
      setRecordSeconds(0);

      timerRef.current = setInterval(() => {
        setRecordSeconds((prev) => prev + 1);
      }, 1000);
    } catch (err: any) {
      console.error('Microphone error:', err);
      setErrorMessage(
        err.name === 'NotAllowedError'
          ? 'Microphone permission denied. Please allow microphone access in browser settings.'
          : err.message || 'Could not start microphone recording.'
      );
    }
  };

  const stopRecording = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const handleTranscribe = async (audioBlob: Blob, mimeType: string) => {
    setIsTranscribing(true);
    setErrorMessage(null);
    try {
      const reader = new FileReader();
      reader.readAsDataURL(audioBlob);
      reader.onloadend = async () => {
        try {
          const base64DataUrl = reader.result as string;
          const base64Audio = base64DataUrl.split(',')[1];

          const response = await fetch('/api/ai/transcribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              audioBase64: base64Audio,
              mimeType: mimeType.split(';')[0],
            }),
          });

          if (!response.ok) {
            const errData = await response.json().catch(() => ({}));
            throw new Error(errData.error || 'Server transcription request failed');
          }

          const data = await response.json();
          if (data.transcript && data.transcript.trim()) {
            const cleanText = data.transcript.trim();
            if (onTranscribed) onTranscribed(cleanText);
            if (onTranscriptionComplete) onTranscriptionComplete(cleanText);
          } else {
            setErrorMessage('No clear speech detected in recording. Please try speaking closer to your mic.');
          }
        } catch (postErr: any) {
          console.error('Transcription API error:', postErr);
          setErrorMessage(postErr.message || 'Audio transcription failed. Please try again.');
        } finally {
          setIsTranscribing(false);
        }
      };
    } catch (err: any) {
      console.error('File reading error:', err);
      setErrorMessage('Could not process audio data.');
      setIsTranscribing(false);
    }
  };

  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remainder = secs % 60;
    return `${mins}:${remainder < 10 ? '0' : ''}${remainder}`;
  };

  if (compact) {
    return (
      <div className="relative inline-flex items-center">
        {isRecording ? (
          <button
            type="button"
            onClick={stopRecording}
            className="h-9 px-3 rounded-xl bg-red-600 hover:bg-red-700 text-white font-inter text-xs font-semibold flex items-center gap-1.5 shadow-sm animate-pulse cursor-pointer"
            title="Stop recording"
          >
            <Square className="w-3.5 h-3.5 fill-current" />
            <span>{formatTime(recordSeconds)} Stop</span>
          </button>
        ) : isTranscribing ? (
          <div className="h-9 px-3 rounded-xl bg-[#eff4ff] border border-[#dbe1ff] text-[#0051d5] font-inter text-xs font-medium flex items-center gap-1.5 shadow-xs">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            <span>Transcribing...</span>
          </div>
        ) : (
          <button
            type="button"
            onClick={startRecording}
            className="h-9 w-9 rounded-xl bg-[#f0f4ff] hover:bg-[#e0eaff] text-[#0051d5] border border-[#dbe1ff] flex items-center justify-center transition-colors cursor-pointer"
            title="Speak your query (Gemini 3.5 Transcribe)"
          >
            <Mic className="w-4 h-4" />
          </button>
        )}
      </div>
    );
  }

  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <div className="flex items-center gap-2">
        {isRecording ? (
          <button
            type="button"
            onClick={stopRecording}
            className="h-10 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white font-inter text-xs font-bold flex items-center gap-2 shadow-sm transition-all cursor-pointer animate-pulse"
          >
            <Square className="w-4 h-4 fill-white" />
            <span>Stop Recording ({formatTime(recordSeconds)})</span>
          </button>
        ) : isTranscribing ? (
          <button
            type="button"
            disabled
            className="h-10 px-4 rounded-xl bg-[#e5eeff] text-[#0051d5] font-inter text-xs font-bold flex items-center gap-2 cursor-wait border border-[#b9c4fc]"
          >
            <Loader2 className="w-4 h-4 animate-spin text-[#0051d5]" />
            <span>Transcribing with Gemini 3.5...</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={startRecording}
            className="h-10 px-3.5 rounded-xl bg-[#eef4ff] hover:bg-[#dbe7ff] text-[#0051d5] border border-[#b9c4fc] font-inter text-xs font-bold flex items-center gap-2 transition-all cursor-pointer shadow-xs active:scale-[0.98]"
          >
            <Mic className="w-4 h-4 text-[#0051d5]" />
            <span>{label}</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-white text-[#0051d5] border border-[#b9c4fc] font-mono">
              AI Voice
            </span>
          </button>
        )}

        {isRecording && (
          <div className="flex items-center gap-1 text-red-600 font-inter text-xs font-semibold">
            <Volume2 className="w-4 h-4 animate-bounce" />
            <span>Listening to microphone...</span>
          </div>
        )}
      </div>

      {errorMessage && (
        <div className="flex items-center gap-1.5 p-2 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}
    </div>
  );
};
