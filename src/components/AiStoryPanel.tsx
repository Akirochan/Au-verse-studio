import React, { useRef, useState } from 'react';
import {
  Brain,
  Check,
  Copy,
  FileText,
  Image as ImageIcon,
  Loader2,
  Plus,
  Sparkles,
  SpellCheck,
  Zap,
} from 'lucide-react';
import { useStudioStore } from '../store/useStudioStore';
import { PanelCategory, Project } from '../types/studio';

type AiToolTab = 'quick' | 'grammar' | 'docs' | 'image' | 'architect';
type GrammarMode = 'standard' | 'au-casual' | 'editorial';

export function AiStoryPanel({ project }: { project: Project }) {
  const {
    selectedPanelIds,
    addCharacter,
    addPanel,
    updatePanelPayload,
    pushToast,
  } = useStudioStore();

  const selectedPanel = project.panels.find((p) => p.id === selectedPanelIds[0]);
  const [toolTab, setToolTab] = useState<AiToolTab>('quick');
  const [loading, setLoading] = useState(false);

  // Quick Write state
  const [quickPrompt, setQuickPrompt] = useState('');
  const [quickTone, setQuickTone] = useState('natural, emotional, casual lowercase');
  const [quickSuggestions, setQuickSuggestions] = useState<
    { speaker: string; text: string; note?: string }[]
  >([]);

  // Doc Analyzer state
  const docInputRef = useRef<HTMLInputElement>(null);
  const [docFile, setDocFile] = useState<File | null>(null);
  const [docQuestion, setDocQuestion] = useState('');
  const [docResult, setDocResult] = useState<{
    summary?: string;
    answer?: string;
    keyPoints?: string[];
    extractedCharacters?: { name: string; role: string; username: string; bio: string }[];
    suggestedPanels?: {
      title: string;
      category: string;
      skin: string;
      summaryText: string;
      lines?: { speaker: string; text: string }[];
    }[];
  } | null>(null);

  // Image Analyzer state
  const imgInputRef = useRef<HTMLInputElement>(null);
  const [imgFile, setImgFile] = useState<File | null>(null);
  const [imgPrompt, setImgPrompt] = useState('');
  const [imgResult, setImgResult] = useState<{
    mood?: string;
    paletteHex?: string[];
    detectedText?: string;
    sceneDescription?: string;
    suggestedCaption?: string;
    suggestedPanelCategory?: string;
    extractedDialogue?: { speaker: string; text: string }[];
  } | null>(null);

  // Story Architect (High Thinking) state
  const [architectQuery, setArchitectQuery] = useState('');
  const [architectAnswer, setArchitectAnswer] = useState('');

  // Grammar Correction state
  const [grammarText, setGrammarText] = useState('');
  const [grammarMode, setGrammarMode] = useState<GrammarMode>('standard');
  const [grammarCopied, setGrammarCopied] = useState(false);
  const [grammarResult, setGrammarResult] = useState<{
    correctedText?: string;
    changesSummary?: string;
    issues?: { original: string; corrected: string; reason: string; category?: string }[];
    auAlternatives?: string[];
  } | null>(null);

  const parseApiResponse = async (res: Response, fallbackMsg: string) => {
    const text = await res.text();
    let data: Record<string, any> = {};
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        if (res.status === 413) {
          throw new Error('File is too large for hosting upload limit (max ~4 MB).');
        }
        if (res.status === 404) {
          throw new Error('AI API route not found on this host. Check deployment /api routes.');
        }
        if (!res.ok) {
          throw new Error(`${fallbackMsg} (HTTP ${res.status})`);
        }
        throw new Error('Unexpected response format from AI server.');
      }
    }
    if (!res.ok) {
      throw new Error(data.error || `${fallbackMsg} (HTTP ${res.status})`);
    }
    return data;
  };

  const handleQuickWrite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickPrompt.trim()) return;
    setLoading(true);
    try {
      const res = await fetch('/api/ai/quick-write', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: selectedPanel?.category === 'post' ? 'x-thread' : 'chat-continuation',
          context: quickPrompt,
          tone: quickTone,
          characters: project.characters.map((c) => `${c.name} (@${c.username})`),
        }),
      });
      const data = await parseApiResponse(res, 'Failed to generate dialogue');
      setQuickSuggestions(data.suggestions || []);
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'AI Writer Error',
        message: err instanceof Error ? err.message : 'Request failed',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyzeDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docFile) {
      pushToast({ type: 'warning', title: 'Select a document first' });
      return;
    }
    setLoading(true);
    try {
      const form = new FormData();
      form.append('file', docFile);
      if (docQuestion.trim()) form.append('question', docQuestion.trim());
      const res = await fetch('/api/ai/analyze-doc', { method: 'POST', body: form });
      const data = await parseApiResponse(res, 'Document analysis failed');
      setDocResult(data);
      pushToast({ type: 'success', title: 'Document analyzed' });
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Document Analysis Failed',
        message: err instanceof Error ? err.message : 'Request failed',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyzeImage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imgFile) {
      pushToast({ type: 'warning', title: 'Select an image first' });
      return;
    }
    setLoading(true);
    try {
      const form = new FormData();
      form.append('image', imgFile);
      if (imgPrompt.trim()) form.append('prompt', imgPrompt.trim());
      const res = await fetch('/api/ai/analyze-image', { method: 'POST', body: form });
      const data = await parseApiResponse(res, 'Image analysis failed');
      setImgResult(data);
      pushToast({ type: 'success', title: 'Image analyzed' });
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Image Analysis Failed',
        message: err instanceof Error ? err.message : 'Request failed',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleArchitect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!architectQuery.trim()) return;
    setLoading(true);
    try {
      const res = await fetch('/api/ai/story-architect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: architectQuery,
          projectContext: {
            title: project.name,
            characters: project.characters.map((c) => ({
              name: c.name,
              role: c.role,
              bio: c.bio,
              notes: c.notes,
            })),
            panels: project.panels.map((p) => ({
              title: p.title,
              category: p.category,
              skin: p.skin,
              messages: p.payload.messages.slice(0, 8).map((m) => m.text),
              postText: p.payload.postText,
            })),
          },
        }),
      });
      const data = await parseApiResponse(res, 'Story Architect failed');
      setArchitectAnswer(data.analysis || '');
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Story Architect Error',
        message: err instanceof Error ? err.message : 'Request failed',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleGrammarCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!grammarText.trim()) return;
    setLoading(true);
    setGrammarCopied(false);
    try {
      const res = await fetch('/api/ai/grammar-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: grammarText,
          style: grammarMode,
        }),
      });
      const data = await parseApiResponse(res, 'Grammar check failed');
      setGrammarResult(data);
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Grammar Check Error',
        message: err instanceof Error ? err.message : 'Request failed',
      });
    } finally {
      setLoading(false);
    }
  };

  const loadSelectedPanelText = () => {
    if (!selectedPanel) {
      pushToast({ type: 'warning', title: 'Select a panel on the canvas first' });
      return;
    }
    const p = selectedPanel.payload;
    if (selectedPanel.category === 'post' && p.postText?.trim()) {
      setGrammarText(p.postText);
    } else if (
      (selectedPanel.category === 'narration' || selectedPanel.category === 'story-notes') &&
      p.noteBody?.trim()
    ) {
      setGrammarText(p.noteBody);
    } else if (p.storyCaption?.trim()) {
      setGrammarText(p.storyCaption);
    } else if (p.messages?.length) {
      setGrammarText(p.messages.map((m) => m.text).filter(Boolean).join('\n'));
    } else {
      pushToast({ type: 'info', title: 'Selected panel has no text yet' });
    }
  };

  return (
    <div className="space-y-3 text-xs">
      <div className="grid grid-cols-5 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-white/5">
        {(
          [
            ['quick', 'Write', <Zap key="z" className="w-3.5 h-3.5" />],
            ['grammar', 'Grammar', <SpellCheck key="g" className="w-3.5 h-3.5" />],
            ['docs', 'Docs', <FileText key="f" className="w-3.5 h-3.5" />],
            ['image', 'Vision', <ImageIcon key="i" className="w-3.5 h-3.5" />],
            ['architect', 'Think', <Brain key="b" className="w-3.5 h-3.5" />],
          ] as [AiToolTab, string, React.ReactNode][]
        ).map(([id, label, icon]) => (
          <button
            key={id}
            onClick={() => setToolTab(id)}
            className={`py-1.5 rounded-lg flex flex-col items-center gap-0.5 text-[10px] font-semibold transition-colors ${
              toolTab === id
                ? 'bg-sky-500 text-slate-950'
                : 'text-slate-500 dark:text-slate-400 hover:text-white'
            }`}
          >
            {icon}
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* FAST DIALOGUE WRITER */}
      {toolTab === 'quick' && (
        <form onSubmit={handleQuickWrite} className="space-y-2.5">
          <p className="text-[11px] text-slate-400">
            Draft realistic chat lines or social replies and insert them straight into the selected panel.
          </p>
          <textarea
            value={quickPrompt}
            onChange={(e) => setQuickPrompt(e.target.value)}
            rows={3}
            placeholder="Describe the beat (e.g., Keonho avoids Ari's question at 1am)..."
            className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 outline-none resize-none"
          />
          <input
            value={quickTone}
            onChange={(e) => setQuickTone(e.target.value)}
            placeholder="Tone / style"
            className="w-full px-2.5 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 outline-none"
          />
          <button
            disabled={loading}
            type="submit"
            className="w-full py-2 rounded-xl bg-sky-500 text-slate-950 font-semibold flex items-center justify-center gap-1.5 hover:bg-sky-400 disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            Generate Lines
          </button>

          {quickSuggestions.length > 0 && (
            <div className="space-y-2 pt-1">
              {quickSuggestions.map((sug, i) => (
                <div
                  key={i}
                  className="p-2.5 rounded-xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 space-y-1.5"
                >
                  <div className="font-semibold text-sky-400">{sug.speaker}</div>
                  <p className="text-slate-700 dark:text-slate-200">{sug.text}</p>
                  {selectedPanel && (
                    <button
                      type="button"
                      onClick={() => {
                        const matched =
                          project.characters.find(
                            (c) => c.name.toLowerCase() === sug.speaker.toLowerCase()
                          ) || project.characters[0];
                        if (selectedPanel.category === 'chat') {
                          updatePanelPayload(selectedPanel.id, {
                            messages: [
                              ...selectedPanel.payload.messages,
                              {
                                id: `ai_${Date.now()}_${i}`,
                                senderId: matched?.id || 'char_1',
                                text: sug.text,
                                type: 'text',
                              },
                            ],
                          });
                        } else if (selectedPanel.category === 'post') {
                          updatePanelPayload(selectedPanel.id, {
                            postReplies: [
                              ...selectedPanel.payload.postReplies,
                              {
                                id: `air_${Date.now()}_${i}`,
                                authorId: matched?.id || 'char_1',
                                text: sug.text,
                                timestamp: 'now',
                                likes: '',
                                reposts: '',
                                replies: '',
                              },
                            ],
                          });
                        }
                        pushToast({ type: 'success', title: 'Added line to panel' });
                      }}
                      className="text-[11px] font-semibold text-sky-400 hover:underline"
                    >
                      + Insert into Selected Panel
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </form>
      )}

      {/* DOCUMENT & SCRIPT ANALYZER */}
      {toolTab === 'docs' && (
        <form onSubmit={handleAnalyzeDoc} className="space-y-2.5">
          <p className="text-[11px] text-slate-400">
            Upload a PDF, Word (.docx), Excel (.xlsx), PowerPoint (.pptx), or script file to summarize, extract cast, and generate panels.
          </p>
          <input
            ref={docInputRef}
            type="file"
            accept=".pdf,.docx,.xlsx,.pptx,.txt,.md,.csv"
            className="hidden"
            onChange={(e) => setDocFile(e.target.files?.[0] || null)}
          />
          <button
            type="button"
            onClick={() => docInputRef.current?.click()}
            className="w-full py-3 rounded-xl border border-dashed border-slate-300 dark:border-white/20 hover:border-sky-400 text-center px-2 truncate"
          >
            {docFile ? docFile.name : 'Choose PDF / DOCX / XLSX / PPTX'}
          </button>
          <input
            value={docQuestion}
            onChange={(e) => setDocQuestion(e.target.value)}
            placeholder="Optional question grounded in this file..."
            className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 outline-none"
          />
          <button
            disabled={loading}
            type="submit"
            className="w-full py-2 rounded-xl bg-sky-500 text-slate-950 font-semibold flex items-center justify-center gap-1.5 hover:bg-sky-400 disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileText className="w-3.5 h-3.5" />}
            Analyze Document
          </button>

          {docResult && (
            <div className="space-y-2.5 pt-2 border-t border-white/10">
              {docResult.summary && (
                <div>
                  <div className="font-semibold text-sky-400 mb-0.5">Summary</div>
                  <p className="text-slate-300 leading-relaxed">{docResult.summary}</p>
                </div>
              )}
              {docResult.answer && (
                <div>
                  <div className="font-semibold text-sky-400 mb-0.5">Key Answer</div>
                  <p className="text-slate-300 leading-relaxed">{docResult.answer}</p>
                </div>
              )}
              {docResult.extractedCharacters && docResult.extractedCharacters.length > 0 && (
                <div className="space-y-1.5">
                  <div className="font-semibold text-sky-400">Extracted Cast</div>
                  {docResult.extractedCharacters.map((c, i) => (
                    <div
                      key={i}
                      className="p-2 rounded-xl bg-white/5 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold truncate">{c.name}</div>
                        <div className="text-[10.5px] text-slate-400 truncate">{c.role}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          addCharacter({
                            name: c.name,
                            displayName: c.name,
                            username: c.username || c.name.toLowerCase().replace(/\s+/g, '.'),
                            role: c.role,
                            bio: c.bio,
                          });
                          pushToast({ type: 'success', title: `Added ${c.name} to Cast` });
                        }}
                        className="px-2 py-1 rounded bg-sky-500/20 text-sky-300 font-semibold shrink-0"
                      >
                        + Cast
                      </button>
                    </div>
                  ))}
                </div>
              )}
              {docResult.suggestedPanels && docResult.suggestedPanels.length > 0 && (
                <div className="space-y-1.5">
                  <div className="font-semibold text-sky-400">Suggested Panels</div>
                  {docResult.suggestedPanels.map((sp, i) => (
                    <div key={i} className="p-2 rounded-xl bg-white/5 space-y-1">
                      <div className="font-semibold">{sp.title}</div>
                      <p className="text-[11px] text-slate-400">{sp.summaryText}</p>
                      <button
                        type="button"
                        onClick={() => {
                          const cat = (['chat', 'post', 'narration', 'story', 'corpo'].includes(
                            sp.category
                          )
                            ? sp.category
                            : 'chat') as PanelCategory;
                          const pid = addPanel(cat, sp.skin || 'imessage');
                          if (pid && sp.lines && sp.lines.length > 0) {
                            updatePanelPayload(pid, {
                              messages: sp.lines.map((l, idx) => ({
                                id: `docm_${idx}_${Date.now()}`,
                                senderId:
                                  project.characters.find(
                                    (ch) => ch.name.toLowerCase() === l.speaker.toLowerCase()
                                  )?.id ||
                                  project.characters[idx % project.characters.length]?.id ||
                                  'char_1',
                                text: l.text,
                                type: 'text',
                              })),
                            });
                          }
                          pushToast({ type: 'success', title: `Created panel: ${sp.title}` });
                        }}
                        className="text-sky-400 font-semibold flex items-center gap-1"
                      >
                        <Plus className="w-3 h-3" /> Create on Canvas
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </form>
      )}

      {/* IMAGE ANALYZER */}
      {toolTab === 'image' && (
        <form onSubmit={handleAnalyzeImage} className="space-y-2.5">
          <p className="text-[11px] text-slate-400">
            Upload a photo or reference screenshot to extract dialogue, color palette, mood, or turn it into an editable panel.
          </p>
          <input
            ref={imgInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(e) => setImgFile(e.target.files?.[0] || null)}
          />
          <button
            type="button"
            onClick={() => imgInputRef.current?.click()}
            className="w-full py-3 rounded-xl border border-dashed border-slate-300 dark:border-white/20 hover:border-sky-400 text-center px-2 truncate"
          >
            {imgFile ? imgFile.name : 'Choose Image (PNG, JPG, WEBP)'}
          </button>
          <input
            value={imgPrompt}
            onChange={(e) => setImgPrompt(e.target.value)}
            placeholder="Optional focus (e.g., transcribe messages)..."
            className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 outline-none"
          />
          <button
            disabled={loading}
            type="submit"
            className="w-full py-2 rounded-xl bg-sky-500 text-slate-950 font-semibold flex items-center justify-center gap-1.5 hover:bg-sky-400 disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ImageIcon className="w-3.5 h-3.5" />}
            Analyze Image
          </button>

          {imgResult && (
            <div className="space-y-2 pt-2 border-t border-white/10">
              <div className="font-semibold text-sky-400">Visual Mood: {imgResult.mood}</div>
              <p className="text-slate-300">{imgResult.sceneDescription}</p>
              {imgResult.paletteHex && (
                <div className="flex items-center gap-1.5">
                  {imgResult.paletteHex.map((hex, i) => (
                    <span
                      key={i}
                      title={hex}
                      className="w-6 h-6 rounded-lg border border-white/20"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              )}
              {imgResult.extractedDialogue && imgResult.extractedDialogue.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const pid = addPanel('chat', 'imessage');
                    if (pid) {
                      updatePanelPayload(pid, {
                        messages: imgResult.extractedDialogue!.map((d, idx) => ({
                          id: `imgm_${idx}_${Date.now()}`,
                          senderId:
                            project.characters[idx % project.characters.length]?.id || 'char_1',
                          text: d.text,
                          type: 'text',
                        })),
                      });
                    }
                    pushToast({ type: 'success', title: 'Created chat panel from screenshot' });
                  }}
                  className="w-full py-1.5 rounded-lg bg-sky-500/20 text-sky-300 font-semibold"
                >
                  + Convert Extracted Dialogue to Panel
                </button>
              )}
            </div>
          )}
        </form>
      )}

      {/* HIGH-THINKING STORY ARCHITECT */}
      {toolTab === 'architect' && (
        <form onSubmit={handleArchitect} className="space-y-2.5">
          <p className="text-[11px] text-slate-400">
            Deep reasoning assistant for multi-panel AU pacing, character motivation checks, and plot twist architecture.
          </p>
          <textarea
            value={architectQuery}
            onChange={(e) => setArchitectQuery(e.target.value)}
            rows={4}
            placeholder="Ask a complex plotting question about your AU..."
            className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 outline-none resize-none"
          />
          <button
            disabled={loading}
            type="submit"
            className="w-full py-2 rounded-xl bg-sky-500 text-slate-950 font-semibold flex items-center justify-center gap-1.5 hover:bg-sky-400 disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Brain className="w-3.5 h-3.5" />}
            Run Deep Story Analysis
          </button>

          {architectAnswer && (
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 whitespace-pre-wrap text-[11.5px] leading-relaxed text-slate-200 max-h-80 overflow-y-auto">
              {architectAnswer}
            </div>
          )}
        </form>
      )}

      {/* GRAMMAR & SPELLING CORRECTION */}
      {toolTab === 'grammar' && (
        <form onSubmit={handleGrammarCheck} className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] text-slate-400">
              Fix grammar, spelling &amp; flow while keeping your AU voice.
            </p>
            {selectedPanel && (
              <button
                type="button"
                onClick={loadSelectedPanelText}
                className="px-2 py-1 rounded-lg bg-sky-500/15 text-sky-400 text-[10px] font-semibold hover:bg-sky-500/25 shrink-0"
              >
                Load Panel
              </button>
            )}
          </div>

          <div className="grid grid-cols-3 gap-1">
            {(
              [
                ['standard', 'Standard'],
                ['au-casual', 'AU Casual'],
                ['editorial', 'Editorial'],
              ] as [GrammarMode, string][]
            ).map(([m, label]) => (
              <button
                key={m}
                type="button"
                onClick={() => setGrammarMode(m)}
                className={`py-1.5 rounded-lg border text-[10.5px] font-semibold transition-colors ${
                  grammarMode === m
                    ? 'border-sky-400 bg-sky-500/15 text-sky-400'
                    : 'border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <textarea
            value={grammarText}
            onChange={(e) => setGrammarText(e.target.value)}
            rows={4}
            placeholder="Paste dialogue, narration, or post text to proofread..."
            className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 outline-none resize-none"
          />

          <button
            disabled={loading}
            type="submit"
            className="w-full py-2 rounded-xl bg-sky-500 text-slate-950 font-semibold flex items-center justify-center gap-1.5 hover:bg-sky-400 disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <SpellCheck className="w-3.5 h-3.5" />}
            Correct Grammar
          </button>

          {grammarResult?.correctedText && (
            <div className="space-y-2.5 pt-2 border-t border-white/10">
              {grammarResult.changesSummary && (
                <p className="text-[11px] text-slate-400">{grammarResult.changesSummary}</p>
              )}

              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-sky-400">Corrected Version</span>
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard?.writeText(grammarResult.correctedText || '');
                      setGrammarCopied(true);
                      pushToast({ type: 'success', title: 'Copied corrected text' });
                      setTimeout(() => setGrammarCopied(false), 1800);
                    }}
                    className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-slate-300 hover:text-sky-400"
                  >
                    {grammarCopied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    {grammarCopied ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <p className="text-slate-700 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
                  {grammarResult.correctedText}
                </p>

                {selectedPanel &&
                  (selectedPanel.category === 'post' ||
                    selectedPanel.category === 'narration' ||
                    selectedPanel.category === 'story-notes' ||
                    selectedPanel.category === 'story') && (
                    <button
                      type="button"
                      onClick={() => {
                        const corrected = grammarResult.correctedText || '';
                        if (selectedPanel.category === 'post') {
                          updatePanelPayload(selectedPanel.id, { postText: corrected });
                        } else if (
                          selectedPanel.category === 'narration' ||
                          selectedPanel.category === 'story-notes'
                        ) {
                          updatePanelPayload(selectedPanel.id, { noteBody: corrected });
                        } else if (selectedPanel.category === 'story') {
                          updatePanelPayload(selectedPanel.id, { storyCaption: corrected });
                        }
                        pushToast({ type: 'success', title: 'Applied correction to selected panel' });
                      }}
                      className="text-[11px] font-semibold text-sky-400 hover:underline"
                    >
                      Apply to Selected Panel
                    </button>
                  )}
              </div>

              {grammarResult.issues && grammarResult.issues.length > 0 && (
                <div className="space-y-1.5">
                  <div className="font-semibold text-sky-400">
                    Fixes ({grammarResult.issues.length})
                  </div>
                  {grammarResult.issues.map((item, idx) => (
                    <div
                      key={idx}
                      className="p-2 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/70 dark:border-white/10 space-y-0.5"
                    >
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="line-through text-rose-400">{item.original}</span>
                        <span className="text-slate-400">→</span>
                        <span className="text-emerald-400 font-semibold">{item.corrected}</span>
                      </div>
                      <div className="text-[10.5px] text-slate-400">{item.reason}</div>
                    </div>
                  ))}
                </div>
              )}

              {grammarResult.auAlternatives && grammarResult.auAlternatives.length > 0 && (
                <div className="space-y-1">
                  <div className="font-semibold text-sky-400">Natural AU Alternatives</div>
                  {grammarResult.auAlternatives.map((alt, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setGrammarText(alt)}
                      className="w-full text-left p-2 rounded-xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/10 text-slate-300 transition-colors"
                    >
                      {alt}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </form>
      )}
    </div>
  );
}
