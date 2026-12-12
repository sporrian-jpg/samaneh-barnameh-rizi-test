import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  Bot,
  Send,
  Trash2,
  Sparkles,
  AlertTriangle,
  Database,
  Filter,
  Loader2
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { COMPANIES } from '../types';
import { toPersianDigits } from '../utils/formatters';
import { buildPositionsStatsSnapshot } from '../utils/positionsAnalyticsContext';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  matchedSliceInfo?: {
    matchedCount: number;
    criteria: string[];
  } | null;
}

const SUGGESTED_QUESTIONS = [
  'آمار کلی سمت‌های بلاتصدی، دارای شاغل و درصد بلاتصدی چقدره؟',
  'تفکیک وضعیت تصدی سمت‌ها به تفکیک شرکت یا مدیریت چطوره؟',
  'بیشترین سمت‌های بلاتصدی در کدام خانواده‌های شغلی و استان‌ها هستند؟',
  'ترکیب رابطه استخدامی و مقاطع تحصیلی شاغلین چطوره؟',
  'کدام فیلدهای اطلاعاتی در داده‌های فعلی فاقد اطلاعات لازم هستند؟'
];

function renderFormattedInline(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-bold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function FormattedAnswerText({ text }: { text: string }) {
  const lines = text.split('\n');
  return (
    <div className="space-y-1.5 text-xs leading-relaxed text-slate-800">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) {
          return <div key={idx} className="h-1" />;
        }
        if (line.startsWith('### ') || line.startsWith('## ') || line.startsWith('# ')) {
          const cleanHeading = line.replace(/^#{1,3}\s+/, '');
          return (
            <div key={idx} className="font-bold text-slate-950 text-[13px] pt-1">
              {renderFormattedInline(cleanHeading)}
            </div>
          );
        }
        if (line.startsWith('- ') || line.startsWith('* ') || line.startsWith('• ')) {
          const itemText = line.replace(/^[-*•]\s+/, '');
          return (
            <div key={idx} className="flex items-start gap-2 pr-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 mt-1.5 shrink-0" />
              <span className="flex-1">{renderFormattedInline(itemText)}</span>
            </div>
          );
        }
        return <p key={idx}>{renderFormattedInline(line)}</p>;
      })}
    </div>
  );
}

export const PositionsAiAssistantDrawer: React.FC = () => {
  const {
    isAiAssistantOpen,
    setIsAiAssistantOpen,
    positions,
    visiblePositions,
    currentUser,
    isUsingRealData
  } = useApp();

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [useFilteredOnly, setUseFilteredOnly] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const scopedPositions = useMemo(() => {
    if (currentUser.role === 'manager' && currentUser.company) {
      return positions.filter(p => p.company === currentUser.company);
    }
    return positions;
  }, [positions, currentUser]);

  const hasActiveTableFilter = visiblePositions.length !== scopedPositions.length;
  const activePositions =
    useFilteredOnly && hasActiveTableFilter ? visiblePositions : scopedPositions;

  useEffect(() => {
    if (!hasActiveTableFilter && useFilteredOnly) {
      setUseFilteredOnly(false);
    }
  }, [hasActiveTableFilter, useFilteredOnly]);

  useEffect(() => {
    if (isAiAssistantOpen) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isAiAssistantOpen]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  if (!isAiAssistantOpen) return null;

  const companyScopeLabel =
    currentUser.role === 'manager' && currentUser.company
      ? COMPANIES[currentUser.company].shortName
      : 'کل صنعت نفت';

  const sendQuestion = async (rawQuestion: string) => {
    const question = rawQuestion.trim();
    if (!question || isLoading) return;

    setErrorMsg(null);
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: question
    };

    const historyPayload = messages.slice(-10).map(m => ({
      role: m.role,
      text: m.text
    }));

    setMessages(prev => [...prev, userMsg]);
    setInputText('');
    setIsLoading(true);

    try {
      const statsContext = buildPositionsStatsSnapshot({
        positions: activePositions,
        currentUser,
        isUsingRealData,
        datasetScopeLabel:
          useFilteredOnly && hasActiveTableFilter
            ? `سمت‌های فیلترشده فعلی (${toPersianDigits(activePositions.length)} سمت)`
            : `کل سمت‌های مجاز (${toPersianDigits(activePositions.length)} سمت)`,
        question
      });

      const res = await fetch('/api/ai/positions-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question,
          history: historyPayload,
          statsContext
        })
      });

      const data = (await res.json().catch(() => ({}))) as {
        answer?: string;
        error?: string;
      };

      if (!res.ok || !data.answer) {
        throw new Error(data.error || 'خطا در دریافت پاسخ از دستیار هوشمند.');
      }

      const botMsg: ChatMessage = {
        id: `m-${Date.now()}`,
        role: 'model',
        text: data.answer,
        matchedSliceInfo: statsContext.matchedQuerySlice
          ? {
              matchedCount: statsContext.matchedQuerySlice.matchedCount,
              criteria: statsContext.matchedQuerySlice.appliedCriteria
            }
          : null
      };

      setMessages(prev => [...prev, botMsg]);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'خطا در برقراری ارتباط با دستیار هوشمند.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void sendQuestion(inputText);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div
        className="flex-1"
        onClick={() => setIsAiAssistantOpen(false)}
        aria-hidden="true"
      />
      <aside className="w-full max-w-xl bg-white h-full shadow-2xl border-r border-slate-200 flex flex-col text-right">
        {/* Header */}
        <div className="bg-slate-900 text-white p-4 border-b border-slate-800 space-y-3 shrink-0">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white shadow-sm shrink-0">
                <Bot className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] text-emerald-300 font-semibold flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>تحلیلگر آماری سمت‌های سازمانی</span>
                </div>
                <h3 className="text-sm sm:text-base font-bold text-white truncate">
                  دستیار هوشمند آمار سمت‌ها
                </h3>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setMessages([]);
                    setErrorMsg(null);
                  }}
                  className="p-2 text-slate-400 hover:text-rose-300 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                  title="پاک‌کردن تاریخچه گفتگو"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsAiAssistantOpen(false)}
                className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                title="بستن دستیار"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Context & Scope Status Bar */}
          <div className="flex items-center justify-between gap-2 flex-wrap text-[11px] pt-1 border-t border-slate-800">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-200 font-vazir-fd">
                <Database className="w-3 h-3 text-emerald-400" />
                <span>{isUsingRealData ? 'داده‌های واقعی' : 'داده آزمایشی'}</span>
                <span className="text-slate-500">|</span>
                <span>{companyScopeLabel}</span>
              </span>
              <span className="text-amber-300 font-vazir-fd font-bold">
                {toPersianDigits(activePositions.length)} سمت فعال در محاسبه
              </span>
            </div>

            {hasActiveTableFilter && (
              <button
                type="button"
                onClick={() => setUseFilteredOnly(prev => !prev)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[10px] font-bold transition-colors cursor-pointer ${
                  useFilteredOnly
                    ? 'bg-amber-500 text-slate-950 border-amber-400'
                    : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                }`}
                title="تغییر مبنای محاسبه بین کل سمت‌های مجاز و سمت‌های فیلترشده در جدول"
              >
                <Filter className="w-3 h-3" />
                <span>
                  {useFilteredOnly
                    ? `فقط فیلتر جدول (${toPersianDigits(visiblePositions.length)})`
                    : `کل سمت‌های مجاز (${toPersianDigits(scopedPositions.length)})`}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Messages Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/70">
          {messages.length === 0 ? (
            <div className="space-y-4 py-4">
              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-2">
                <div className="font-bold text-slate-900 text-xs flex items-center gap-2">
                  <Bot className="w-4 h-4 text-emerald-600" />
                  <span>سوالات آماری خود درباره سمت‌ها و نیروی انسانی را بپرسید</span>
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  می‌توانید آمار سمت‌های بلاتصدی، دارای شاغل، تفکیک شرکت‌ها، مدیریت‌ها، خانواده‌های شغلی، استان‌ها، پایه‌ها، مقاطع تحصیلی و وضعیت درخواست‌های جذب را در{' '}
                  <strong className="text-slate-800">
                    {toPersianDigits(activePositions.length)} سمت
                  </strong>{' '}
                  فعلی بپرسید.
                </p>
              </div>

              <div className="space-y-2">
                <div className="text-[11px] font-bold text-slate-600 px-1">
                  نمونه پرسش‌های آماده:
                </div>
                <div className="space-y-1.5">
                  {SUGGESTED_QUESTIONS.map((q, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => void sendQuestion(q)}
                      className="w-full text-right px-3.5 py-2.5 rounded-xl bg-white hover:bg-emerald-50/70 border border-slate-200 hover:border-emerald-300 text-xs text-slate-700 hover:text-emerald-950 transition-all shadow-2xs cursor-pointer flex items-center justify-between gap-2"
                    >
                      <span>{q}</span>
                      <Send className="w-3.5 h-3.5 text-emerald-600 shrink-0 rotate-180" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            messages.map(msg => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === 'user' ? 'items-start' : 'items-end'
                }`}
              >
                <div
                  className={`max-w-[92%] rounded-2xl px-4 py-3 shadow-2xs ${
                    msg.role === 'user'
                      ? 'bg-slate-900 text-white text-xs leading-relaxed rounded-tr-sm'
                      : 'bg-white border border-slate-200 text-slate-800 rounded-tl-sm w-full'
                  }`}
                >
                  {msg.role === 'user' ? (
                    <div className="whitespace-pre-wrap">{msg.text}</div>
                  ) : (
                    <div className="space-y-2">
                      <FormattedAnswerText text={msg.text} />
                      {msg.matchedSliceInfo && (
                        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-1.5 text-[10px] text-emerald-800">
                          <span className="font-bold bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded font-vazir-fd">
                            محاسبه دقیق روی {toPersianDigits(msg.matchedSliceInfo.matchedCount)} سمت منطبق
                          </span>
                          <span className="text-slate-500">
                            ({msg.matchedSliceInfo.criteria.join(' • ')})
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))
          )}

          {isLoading && (
            <div className="flex items-end justify-end">
              <div className="bg-white border border-slate-200 rounded-2xl rounded-tl-sm px-4 py-3 shadow-2xs flex items-center gap-2.5 text-xs text-slate-600">
                <Loader2 className="w-4 h-4 text-emerald-600 animate-spin" />
                <span>در حال محاسبه و تحلیل آمار سمت‌ها...</span>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-rose-800 flex items-start gap-2 text-xs">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div className="flex-1 leading-relaxed">{errorMsg}</div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Footer */}
        <div className="p-3.5 bg-white border-t border-slate-200 shrink-0">
          <div className="flex items-end gap-2">
            <textarea
              ref={inputRef}
              value={inputText}
              onChange={e => setInputText(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="سوال آماری خود درباره سمت‌ها را بنویسید... (مثال: چند سمت بلاتصدی در استان خوزستان داریم؟)"
              rows={2}
              disabled={isLoading}
              className="flex-1 resize-none rounded-xl border border-slate-300 bg-slate-50 focus:bg-white px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 disabled:opacity-60"
            />
            <button
              type="button"
              disabled={!inputText.trim() || isLoading}
              onClick={() => void sendQuestion(inputText)}
              className="h-11 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:cursor-not-allowed shrink-0 shadow-xs"
            >
              <Send className="w-4 h-4 rotate-180" />
              <span>ارسال</span>
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
};
