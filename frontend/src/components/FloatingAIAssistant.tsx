import React, { useState, useRef, useEffect } from 'react';
import { Bot, X, Send, Sparkles, Globe, Loader2 } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  lang?: string;
}

const AI_LANGUAGES = [
  { code: 'en', label: 'English', native: 'English' },
  { code: 'hi', label: 'Hindi', native: 'हिन्दी' },
  { code: 'mr', label: 'Marathi', native: 'मराठी' },
  { code: 'ta', label: 'Tamil', native: 'தமிழ்' },
  { code: 'te', label: 'Telugu', native: 'తెలుగు' },
  { code: 'ml', label: 'Malayalam', native: 'മലയാളം' },
  { code: 'kn', label: 'Kannada', native: 'ಕನ್ನಡ' },
  { code: 'gu', label: 'Gujarati', native: 'ગુજરાતી' },
];

const QUICK_PROMPTS = [
  'How do I classify mixed PCBs?',
  'How are scrap prices calculated?',
  'Safety rules for lithium batteries?',
  'How do I find a CPCB recycler?',
];

function buildLocalFallbackReply(prompt: string, langCode: string): string {
  const q = prompt.toLowerCase();

  if (langCode === 'hi') {
    if (q.includes('battery') || q.includes('lithium')) {
      return 'लिथियम-आयन बैटरियों को कभी न दबाएं, छेदें या गर्म न करें। टर्मिनलों पर इंसुलेशन टेप लगाएं और अधिकृत ई-कचरा केंद्र को ही सौंपें।';
    }
    if (q.includes('price') || q.includes('rate')) {
      return 'स्क्रैप का अनुमानित मूल्य सामग्री के प्रकार (PCB, तांबा, लैपटॉप, फोन), वजन (kg) और स्थिति के आधार पर तय होता है।';
    }
    return 'मैं ई-कचरा वर्गीकरण, लाइव स्क्रैप दरों, CPCB सुरक्षा नियमों और रीसाइक्लिंग प्रक्रिया में आपकी मदद कर सकता हूँ। कृपया अपना प्रश्न पूछें।';
  }

  if (q.includes('battery') || q.includes('lithium')) {
    return 'Never puncture, crush, or expose lithium-ion batteries to heat or moisture. Tape exposed terminals with non-conductive electrical tape and hand them over only to authorized CPCB/hazardous e-waste facilities.';
  }
  if (q.includes('price') || q.includes('rate') || q.includes('calculat')) {
    return 'Estimated lot value is calculated from material benchmark rates (₹/kg), recorded weight (kg), and hardware condition/grade, with final settlement verified at weighment and handover.';
  }
  if (q.includes('pcb')) {
    return 'Sort printed circuit boards (PCBs) by grade—telecom/server and gold-finger boards typically carry higher recovery value than heavily corroded or burned boards. Keep them dry and separate from cables.';
  }
  if (q.includes('recycler') || q.includes('cpcb')) {
    return 'Use the Verified Recyclers section in the sidebar to filter authorized partners by city, accepted material streams, and pickup availability.';
  }
  return `EcoScrap AI (${langCode.toUpperCase()}): Ask me about e-waste classification, PCB/copper/battery scrap pricing, CPCB safety directives, or pickup handovers.`;
}

export const FloatingAIAssistant: React.FC = () => {
  const langCtx = useLanguage() as unknown as {
    lang?: string;
    language?: string;
    selectLanguage?: (code: string) => void;
    setLanguage?: (code: string) => void;
  };

  const contextLang = langCtx?.lang || langCtx?.language || 'en';
  const [selectedLang, setSelectedLang] = useState<string>(contextLang);
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [input, setInput] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-1',
      role: 'assistant',
      text: 'Hello! I am EcoScrap AI. Choose your preferred language above and ask me anything about e-waste classification, live scrap rates, CPCB safety rules, or recycler handovers.',
    },
  ]);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setSelectedLang(contextLang);
  }, [contextLang]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  const handleLanguageChange = (newLang: string) => {
    setSelectedLang(newLang);
    if (typeof langCtx?.selectLanguage === 'function') {
      langCtx.selectLanguage(newLang);
    } else if (typeof langCtx?.setLanguage === 'function') {
      langCtx.setLanguage(newLang);
    }
  };

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
      lang: selectedLang,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const token =
        localStorage.getItem('ecoscrap_token') ||
        localStorage.getItem('token') ||
        localStorage.getItem('access_token') ||
        '';

      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          message: trimmed,
          language: selectedLang,
          lang: selectedLang,
        }),
      });

      let replyText = '';
      if (res.ok) {
        const data = await res.json();
        replyText = data?.reply || data?.response || data?.message || data?.answer || '';
      }

      if (!replyText) {
        replyText = buildLocalFallbackReply(trimmed, selectedLang);
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now() + 1}`,
          role: 'assistant',
          text: replyText,
          lang: selectedLang,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `a-err-${Date.now() + 1}`,
          role: 'assistant',
          text: buildLocalFallbackReply(trimmed, selectedLang),
          lang: selectedLang,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  return (
    <div className="fixed bottom-5 right-5 z-[9990] flex flex-col items-end">
      <style>{`
        @keyframes ecoBounce {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-7px); }
        }
        .eco-ai-bounce {
          animation: ecoBounce 2.1s ease-in-out infinite;
        }
      `}</style>

      {isOpen && (
        <div className="mb-3 w-[340px] sm:w-[380px] max-h-[540px] rounded-3xl bg-[#0B1922] border border-emerald-400/40 shadow-2xl flex flex-col overflow-hidden text-slate-100">
          {/* Header with Language Selector */}
          <div className="px-4 py-3 bg-[#0F2430] border-b border-emerald-400/20 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-400 shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-white truncate">EcoScrap AI Assistant</p>
                <p className="text-[10px] font-mono text-emerald-400">
                  Active • {selectedLang.toUpperCase()} Mode
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <label className="notranslate flex items-center gap-1 bg-slate-900/90 border border-emerald-400/35 rounded-xl px-2 py-1 text-[11px] text-slate-100">
                <Globe className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <select
                  aria-label="Select AI Chat Language"
                  value={selectedLang}
                  onChange={(e) => handleLanguageChange(e.target.value)}
                  className="notranslate bg-transparent text-xs font-bold text-white focus:outline-none cursor-pointer"
                >
                  {AI_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code} className="notranslate bg-slate-900 text-white">
                      {l.native} ({l.code.toUpperCase()})
                    </option>
                  ))}
                </select>
              </label>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close AI Assistant"
                className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages Area */}
          <div className="flex-1 p-4 space-y-3 overflow-y-auto text-xs">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 leading-relaxed whitespace-pre-line ${
                    msg.role === 'user'
                      ? 'bg-emerald-500 text-slate-950 font-semibold'
                      : 'bg-slate-900/95 border border-slate-700/70 text-slate-200'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex items-center gap-2 text-emerald-400 text-xs">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Thinking...</span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Quick Prompts */}
          <div className="px-3 py-2 border-t border-slate-800 bg-[#09141C] flex flex-wrap gap-1.5">
            {QUICK_PROMPTS.map((qp) => (
              <button
                key={qp}
                type="button"
                onClick={() => void sendMessage(qp)}
                className="text-[10px] px-2.5 py-1 rounded-full bg-slate-800/90 hover:bg-emerald-500/20 text-slate-300 hover:text-emerald-300 border border-slate-700/70 transition-colors"
              >
                {qp}
              </button>
            ))}
          </div>

          {/* Input Box */}
          <form onSubmit={handleSubmit} className="p-3 border-t border-slate-800 bg-[#0B1922] flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={`Ask EcoScrap AI (${selectedLang.toUpperCase()})...`}
              className="flex-1 px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-400"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send message"
              className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-bold flex items-center justify-center transition-colors"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* Bouncing Floating Button */}
      <button
        type="button"
        data-tour="ecoscrap-ai-button"
        id="ecoscrap-ai-fab"
        onClick={() => setIsOpen((prev) => !prev)}
        className="eco-ai-bounce flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 font-extrabold text-xs shadow-xl shadow-emerald-500/30 transition-all"
      >
        <Bot className="w-4 h-4" />
        <div className="text-left leading-tight">
          <div className="notranslate">EcoScrap AI</div>
          <div className="text-[10px] font-semibold opacity-85">
            {selectedLang.toUpperCase()} • {AI_LANGUAGES.length} Languages
          </div>
        </div>
      </button>
    </div>
  );
};