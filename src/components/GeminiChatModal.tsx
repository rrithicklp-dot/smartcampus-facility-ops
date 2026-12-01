import React, { useState, useRef, useEffect } from 'react';
import {
  MessageSquare,
  Send,
  Sparkles,
  Bot,
  User,
  ExternalLink,
  MapPin,
  Search,
  Zap,
  Cpu,
  ShieldAlert,
  Wrench,
  FileText,
  X,
  RotateCcw,
  Copy,
  Check,
  Loader2,
  Globe
} from 'lucide-react';
import { ChatMessage, ChatRole, ChatModelType, GroundingWebSource, GroundingMapPlace } from '../types';
import { AudioRecordButton } from './AudioRecordButton';

interface GeminiChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTopic?: string;
}

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: 'msg-welcome',
    role: 'model',
    text: "Hello! I am your SmartCampus Facility Intelligence Assistant powered by Gemini. How can I assist you with campus facilities, emergency repairs, equipment maintenance, or campus policies today?",
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    modelUsed: 'gemini-3.5-flash',
  },
];

const PRESET_PROMPTS = [
  {
    label: '⚡ Wi-Fi & Power Outage SLA',
    text: 'What are the response SLA times and emergency escalation protocols for hostel Wi-Fi or electrical tripping?',
    modelType: 'general' as ChatModelType,
  },
  {
    label: '📍 Nearby Hardware Suppliers (Maps)',
    text: 'Find nearby electrical and plumbing hardware supply stores close to campus for maintenance tools.',
    useMaps: true,
  },
  {
    label: '🌐 Campus Weather & Facility Alerts (Search)',
    text: 'Check current regional weather advisories and rain warnings affecting outdoor campus facilities.',
    useSearch: true,
  },
  {
    label: '🔬 Lab Safety & Chemical Hazard Protocol',
    text: 'Provide a detailed chemical spill and hazardous ventilation protocol for university chemistry laboratories.',
    modelType: 'complex' as ChatModelType,
  },
];

export const GeminiChatModal: React.FC<GeminiChatModalProps> = ({
  isOpen,
  onClose,
  initialTopic,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [inputText, setInputText] = useState('');
  const [role, setRole] = useState<ChatRole>('triage_specialist');
  const [modelType, setModelType] = useState<ChatModelType>('general');
  const [useSearch, setUseSearch] = useState(false);
  const [useMaps, setUseMaps] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (initialTopic) {
      setInputText(initialTopic);
    }
  }, [initialTopic]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  if (!isOpen) return null;

  const handleSendMessage = async (customPrompt?: string) => {
    const textToSend = (customPrompt || inputText).trim();
    if (!textToSend || isLoading) return;

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    setInputText('');
    setIsLoading(true);

    // If Maps Grounding is enabled, attempt to acquire browser location
    let userLocation: { latitude: number; longitude: number } | undefined = undefined;
    if (useMaps && navigator.geolocation) {
      try {
        const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 4000 });
        });
        userLocation = {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        };
      } catch (locErr) {
        console.warn('Geolocation lookup bypassed or timed out:', locErr);
      }
    }

    try {
      // Build conversation history for multi-turn chat
      const historyForApi = updatedMessages.map((m) => ({
        role: m.role,
        text: m.text,
      }));

      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: historyForApi,
          role,
          modelType,
          useSearch,
          useMaps,
          userLocation,
        }),
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || 'Chat request failed');
      }

      const data = await res.json();

      const botReply: ChatMessage = {
        id: `bot-${Date.now()}`,
        role: 'model',
        text: data.reply || 'No response generated.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        modelUsed: data.modelUsed,
        searchSources: data.searchSources,
        mapPlaces: data.mapPlaces,
      };

      setMessages((prev) => [...prev, botReply]);
    } catch (err: any) {
      console.error('Chat error:', err);
      const errorMessage: ChatMessage = {
        id: `err-${Date.now()}`,
        role: 'model',
        text: `Error connecting to Gemini assistant: ${err.message || 'Please try again in a moment.'}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopyText = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleClearChat = () => {
    setMessages(INITIAL_MESSAGES);
  };

  const handleVoiceTranscribed = (transcript: string) => {
    setInputText((prev) => (prev ? `${prev} ${transcript}` : transcript));
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl w-full max-w-2xl h-[90vh] max-h-[780px] shadow-2xl flex flex-col border border-[#e5eeff] overflow-hidden">
        {/* Header */}
        <div className="p-4 bg-[#061343] text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#0051d5] flex items-center justify-center text-white shadow-sm">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-jakarta text-[16px] font-bold leading-tight">
                  Campus Ops AI Assistant
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-[#e5eeff]/20 text-[#b9c4fc] font-mono text-[10px] font-bold">
                  Gemini Multi-Turn
                </span>
              </div>
              <p className="font-inter text-xs text-[#b9c4fc] mt-0.5">
                Facility Triage, Safety Guidelines & Real-Time Intelligence
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={handleClearChat}
              title="Reset conversation"
              className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Controls Bar: Roles & Models */}
        <div className="p-3 bg-[#f8faff] border-b border-[#e5eeff] flex flex-wrap items-center justify-between gap-2.5 text-xs">
          {/* Role selector */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="font-inter font-bold text-[#45464f]">Role:</span>
            <button
              type="button"
              onClick={() => setRole('triage_specialist')}
              className={`px-2.5 py-1 rounded-lg font-inter font-semibold flex items-center gap-1 transition-all cursor-pointer ${
                role === 'triage_specialist'
                  ? 'bg-[#0051d5] text-white shadow-xs'
                  : 'bg-white border border-[#dbe1ff] text-[#45464f] hover:bg-[#eff4ff]'
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>Facility Triage</span>
            </button>

            <button
              type="button"
              onClick={() => setRole('technical_advisor')}
              className={`px-2.5 py-1 rounded-lg font-inter font-semibold flex items-center gap-1 transition-all cursor-pointer ${
                role === 'technical_advisor'
                  ? 'bg-[#0051d5] text-white shadow-xs'
                  : 'bg-white border border-[#dbe1ff] text-[#45464f] hover:bg-[#eff4ff]'
              }`}
            >
              <Wrench className="w-3.5 h-3.5" />
              <span>Tech Advisor</span>
            </button>

            <button
              type="button"
              onClick={() => setRole('policy_officer')}
              className={`px-2.5 py-1 rounded-lg font-inter font-semibold flex items-center gap-1 transition-all cursor-pointer ${
                role === 'policy_officer'
                  ? 'bg-[#0051d5] text-white shadow-xs'
                  : 'bg-white border border-[#dbe1ff] text-[#45464f] hover:bg-[#eff4ff]'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Policy & Safety</span>
            </button>
          </div>

          {/* Model Selector */}
          <div className="flex items-center gap-1.5">
            <span className="font-inter font-bold text-[#45464f]">Model:</span>
            <div className="flex bg-white rounded-lg p-0.5 border border-[#dbe1ff]">
              <button
                type="button"
                onClick={() => setModelType('fast')}
                title="Fast tasks: gemini-3.1-flash-lite"
                className={`px-2 py-0.5 rounded-md font-inter font-bold text-[11px] transition-all cursor-pointer ${
                  modelType === 'fast'
                    ? 'bg-[#0051d5] text-white'
                    : 'text-[#45464f] hover:bg-[#f0f4ff]'
                }`}
              >
                Fast (3.1-Lite)
              </button>
              <button
                type="button"
                onClick={() => setModelType('general')}
                title="General tasks: gemini-3.5-flash"
                className={`px-2 py-0.5 rounded-md font-inter font-bold text-[11px] transition-all cursor-pointer ${
                  modelType === 'general'
                    ? 'bg-[#0051d5] text-white'
                    : 'text-[#45464f] hover:bg-[#f0f4ff]'
                }`}
              >
                General (3.5-Flash)
              </button>
              <button
                type="button"
                onClick={() => setModelType('complex')}
                title="Complex tasks: gemini-3.1-pro-preview"
                className={`px-2 py-0.5 rounded-md font-inter font-bold text-[11px] transition-all cursor-pointer ${
                  modelType === 'complex'
                    ? 'bg-[#0051d5] text-white'
                    : 'text-[#45464f] hover:bg-[#f0f4ff]'
                }`}
              >
                Complex (3.1-Pro)
              </button>
            </div>
          </div>
        </div>

        {/* Grounding Toggles Bar */}
        <div className="px-4 py-2 bg-[#f0f5ff] border-b border-[#e5eeff] flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-inter font-bold text-[#061343] flex items-center gap-1">
              <Globe className="w-3.5 h-3.5 text-[#0051d5]" />
              Grounding:
            </span>

            {/* Google Search Toggle */}
            <button
              type="button"
              onClick={() => {
                setUseSearch(!useSearch);
                if (!useSearch) setUseMaps(false);
              }}
              className={`px-2.5 py-1 rounded-lg font-inter font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer ${
                useSearch
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-white border border-[#b9c4fc] text-[#0051d5] hover:bg-[#e0eaff]'
              }`}
            >
              <Search className="w-3.5 h-3.5" />
              <span>Google Search {useSearch ? 'ON' : 'OFF'}</span>
            </button>

            {/* Google Maps Toggle */}
            <button
              type="button"
              onClick={() => {
                setUseMaps(!useMaps);
                if (!useMaps) setUseSearch(false);
              }}
              className={`px-2.5 py-1 rounded-lg font-inter font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer ${
                useMaps
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-white border border-[#b9c4fc] text-[#047857] hover:bg-[#ecfdf5]'
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>Google Maps {useMaps ? 'ON' : 'OFF'}</span>
            </button>
          </div>

          <span className="font-inter text-[11px] text-[#767680] hidden sm:inline">
            {useSearch
              ? 'Using gemini-4-hydrogen with googleSearch'
              : useMaps
              ? 'Using gemini-4-hydrogen with googleMaps'
              : 'Direct model reasoning'}
          </span>
        </div>

        {/* Scrollable Message Thread */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-[#fbfcfe]">
          {messages.map((msg) => {
            const isModel = msg.role === 'model';
            return (
              <div
                key={msg.id}
                className={`flex gap-3 ${isModel ? 'justify-start' : 'justify-end'}`}
              >
                {isModel && (
                  <div className="w-8 h-8 rounded-full bg-[#0051d5] text-white flex items-center justify-center shrink-0 shadow-xs mt-0.5">
                    <Bot className="w-4 h-4" />
                  </div>
                )}

                <div className={`max-w-[85%] flex flex-col ${isModel ? 'items-start' : 'items-end'}`}>
                  <div
                    className={`rounded-2xl p-3.5 text-sm shadow-xs ${
                      isModel
                        ? 'bg-white border border-[#e5eeff] text-[#061343] rounded-tl-xs'
                        : 'bg-[#0051d5] text-white rounded-tr-xs'
                    }`}
                  >
                    <p className="whitespace-pre-wrap leading-relaxed font-inter">{msg.text}</p>

                    {/* Grounding Web Search Sources */}
                    {msg.searchSources && msg.searchSources.length > 0 && (
                      <div className="mt-3 pt-2.5 border-t border-gray-100 flex flex-col gap-1.5">
                        <span className="font-inter text-[11px] font-bold text-gray-500 flex items-center gap-1">
                          <Search className="w-3 h-3 text-[#0051d5]" />
                          Verified Google Search Sources:
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {msg.searchSources.map((source, idx) => (
                            <a
                              key={idx}
                              href={source.url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#eff4ff] hover:bg-[#dbe7ff] text-[#0051d5] font-inter text-xs font-semibold transition-colors"
                            >
                              <span className="truncate max-w-[200px]">{source.title}</span>
                              <ExternalLink className="w-3 h-3 shrink-0" />
                            </a>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Grounding Google Maps Places */}
                    {msg.mapPlaces && msg.mapPlaces.length > 0 && (
                      <div className="mt-3 pt-2.5 border-t border-gray-100 flex flex-col gap-1.5">
                        <span className="font-inter text-[11px] font-bold text-emerald-700 flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-emerald-600" />
                          Google Maps Facility Locations:
                        </span>
                        <div className="flex flex-col gap-1.5">
                          {msg.mapPlaces.map((place, idx) => (
                            <a
                              key={idx}
                              href={place.uri}
                              target="_blank"
                              rel="noreferrer"
                              className="flex flex-col gap-1 p-2 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-900 font-inter text-xs transition-colors"
                            >
                              <div className="flex items-center justify-between">
                                <div className="flex flex-col">
                                  <span className="font-bold">{place.title}</span>
                                  {place.address && (
                                    <span className="text-[11px] text-emerald-700">{place.address}</span>
                                  )}
                                </div>
                                <ExternalLink className="w-3.5 h-3.5 text-emerald-700 shrink-0 ml-2" />
                              </div>
                              {place.reviewSnippets && place.reviewSnippets.length > 0 && place.reviewSnippets[0].content && (
                                <p className="text-[10px] text-emerald-800/80 italic line-clamp-2 border-t border-emerald-200/70 pt-1">
                                  &ldquo;{place.reviewSnippets[0].content}&rdquo;
                                </p>
                              )}
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Message footer with timestamp, model badge, and copy */}
                  <div className="flex items-center gap-2 mt-1 px-1 text-[10px] text-[#767680]">
                    <span>{msg.timestamp}</span>
                    {msg.modelUsed && (
                      <span className="px-1.5 py-0.2 rounded bg-gray-100 text-gray-600 font-mono">
                        {msg.modelUsed}
                      </span>
                    )}
                    {isModel && (
                      <button
                        onClick={() => handleCopyText(msg.id, msg.text)}
                        className="hover:text-[#0051d5] flex items-center gap-0.5 cursor-pointer ml-1"
                        title="Copy answer"
                      >
                        {copiedId === msg.id ? (
                          <>
                            <Check className="w-3 h-3 text-green-600" />
                            <span className="text-green-600">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>

                {!isModel && (
                  <div className="w-8 h-8 rounded-full bg-[#061343] text-white flex items-center justify-center shrink-0 shadow-xs mt-0.5">
                    <User className="w-4 h-4" />
                  </div>
                )}
              </div>
            );
          })}

          {isLoading && (
            <div className="flex gap-3 justify-start">
              <div className="w-8 h-8 rounded-full bg-[#0051d5] text-white flex items-center justify-center shrink-0 shadow-xs">
                <Bot className="w-4 h-4" />
              </div>
              <div className="bg-white border border-[#e5eeff] rounded-2xl rounded-tl-xs p-3.5 text-sm text-[#45464f] flex items-center gap-2.5 shadow-xs">
                <Loader2 className="w-4 h-4 animate-spin text-[#0051d5]" />
                <span className="font-inter text-xs">
                  {useSearch
                    ? 'Searching Google Web & Grounding...'
                    : useMaps
                    ? 'Querying Google Maps Places...'
                    : 'Gemini reasoning in progress...'}
                </span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Quick Presets */}
        <div className="px-4 py-2 bg-white border-t border-[#e5eeff] flex items-center gap-2 overflow-x-auto shrink-0 scrollbar-none">
          <span className="font-inter text-[11px] font-bold text-[#767680] shrink-0">
            Suggested:
          </span>
          {PRESET_PROMPTS.map((p, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                if (p.modelType) setModelType(p.modelType);
                if (p.useSearch) {
                  setUseSearch(true);
                  setUseMaps(false);
                }
                if (p.useMaps) {
                  setUseMaps(true);
                  setUseSearch(false);
                }
                handleSendMessage(p.text);
              }}
              className="px-2.5 py-1 rounded-full bg-[#f0f4ff] hover:bg-[#e0eaff] border border-[#dbe1ff] text-[#0051d5] font-inter text-[11px] font-semibold shrink-0 transition-colors cursor-pointer"
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Input Footer with Microphone (Audio Transcription) and Send */}
        <div className="p-3 bg-white border-t border-[#e5eeff] flex items-center gap-2 shrink-0">
          {/* Audio recording with gemini-3.5-transcribe */}
          <AudioRecordButton
            compact
            onTranscribed={handleVoiceTranscribed}
          />

          <div className="relative flex-1">
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSendMessage();
                }
              }}
              placeholder={
                useSearch
                  ? 'Ask anything (Google Search Grounding active)...'
                  : useMaps
                  ? 'Find campus locations or nearby suppliers (Maps Grounding active)...'
                  : 'Ask about campus facilities, report issues, or click mic to speak...'
              }
              className="w-full h-11 pl-3.5 pr-10 rounded-xl bg-[#f8faff] border border-[#dbe1ff] focus:border-[#0051d5] focus:bg-white focus:outline-none font-inter text-sm text-[#061343] transition-all"
            />
          </div>

          <button
            type="button"
            onClick={() => handleSendMessage()}
            disabled={!inputText.trim() || isLoading}
            className="h-11 px-4 rounded-xl bg-[#0051d5] hover:bg-[#316bf3] disabled:bg-[#dbe1ff] disabled:cursor-not-allowed text-white font-inter font-bold text-xs flex items-center gap-1.5 shadow-sm active:scale-95 transition-all cursor-pointer shrink-0"
          >
            <span>Send</span>
            <Send className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
