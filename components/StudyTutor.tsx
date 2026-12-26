'use client';

import { useEffect, useRef, useState } from 'react';
import { RotateCcw, Send, Settings2, Sparkles, X } from 'lucide-react';
import { TUTOR_MODELS } from '@/lib/tutor-models';
import { EMPTY_TUTOR_CONTEXT, type TutorContext } from '@/lib/tutor-context';
import type { LearningSource } from '@/lib/learning-knowledge';
import { useAiSettings } from '@/components/AiSettingsContext';

type Style = 'beginner' | 'medical-student' | 'biomedical-engineering' | 'research';
type Intent = 'question' | 'quiz' | 'hint' | 'check-answer';
type ChatMessage = { role: 'user' | 'assistant'; content: string; sources?: LearningSource[]; mode?: 'nvidia' | 'local'; error?: string; latencyMs?: number };
type Evaluation = { model: string; question: string; answer: string; latencyMs: number; mode: string; error?: string };
const starters = ['What does voxel spacing mean?', 'Why can 6-connected and mesh component counts differ?', 'Explain Poiseuille’s law in simple terms.', 'What does an open mesh mean?'];
const evaluationQuestions = ['Explain the difference between a true and false lumen in an aortic dissection.', 'Why does radius have a strong effect on resistance in the idealized Poiseuille equation?', 'Explain what voxel spacing and a NIfTI affine tell us.', 'Why can 6-connected voxel components differ from connected mesh components?'];

export default function StudyTutor({ context, initialPrompt, onInitialPromptHandled }: { context: TutorContext; initialPrompt?: string; onInitialPromptHandled?: () => void }) {
  const { settings, openSettings, getApiKey } = useAiSettings();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [style, setStyle] = useState<Style>('beginner');
  const [model, setModel] = useState<(typeof TUTOR_MODELS)[number]>(
    (TUTOR_MODELS as readonly string[]).includes(settings.tutorModel)
      ? (settings.tutorModel as (typeof TUTOR_MODELS)[number])
      : TUTOR_MODELS[0]
  );
  const [intent, setIntent] = useState<Intent>('question');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [copied, setCopied] = useState(false);
  const [evaluation, setEvaluation] = useState<Evaluation[]>([]);
  const [evaluating, setEvaluating] = useState(false);
  const [shareDatasetName, setShareDatasetName] = useState(false);
  const controller = useRef<AbortController | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if ((TUTOR_MODELS as readonly string[]).includes(settings.tutorModel)) {
      setModel(settings.tutorModel as (typeof TUTOR_MODELS)[number]);
    }
  }, [settings.tutorModel]);
  useEffect(() => { if (initialPrompt) { setDraft(initialPrompt); document.getElementById('learning-tutor')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); onInitialPromptHandled?.(); } }, [initialPrompt, onInitialPromptHandled]);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, [messages]);

  async function request(question: string, nextIntent: Intent, chosenModel: string, prior: ChatMessage[], requestContext = context): Promise<ChatMessage> {
    const started = performance.now();
    const apiKey = await getApiKey();
    const headers: Record<string, string> = { 'content-type': 'application/json' };
    if (apiKey) headers['x-nvidia-api-key'] = apiKey;
    const response = await fetch('/api/tutor', { method: 'POST', headers, signal: controller.current?.signal, body: JSON.stringify({ question, intent: nextIntent, style, model: chosenModel, conversation: prior.slice(-10).map(({ role, content }) => ({ role, content })), context: { ...requestContext, datasetName: shareDatasetName ? requestContext.datasetName : null } }) });
    const data = await response.json();
    if (!response.ok && !data.answer) throw new Error(data.error || `Tutor request failed (${response.status}).`);
    return { role: 'assistant', content: data.answer || data.error || 'No answer returned.', sources: data.sources ?? [], mode: data.mode, error: data.error, latencyMs: Math.round(performance.now() - started) };
  }
  async function send(question = draft, nextIntent: Intent = intent, prior = messages) {
    const text = question.trim(); if (!text || busy) return;
    controller.current = new AbortController(); setBusy(true); setStatus('');
    const userMessage: ChatMessage = { role: 'user', content: text };
    setMessages((old) => [...old, userMessage]);
    try { const answer = await request(text, nextIntent, model, prior); setMessages((old) => [...old, answer]); setDraft(''); setIntent('question'); }
    catch (error) { setStatus(error instanceof Error ? error.message : 'Tutor request failed. You can retry or use the local educational response.'); }
    finally { controller.current = null; setBusy(false); }
  }
  function cancel() { controller.current?.abort(); controller.current = null; setBusy(false); setStatus('Request cancelled.'); }
  async function testSelectedModel() {
    if (busy || evaluating) return;
    controller.current = new AbortController(); setBusy(true); setStatus(`Checking ${model} with a generic prompt and no project context…`);
    try { const result = await request('Reply only with: Connection check succeeded.', 'question', model, [], EMPTY_TUTOR_CONTEXT); setStatus(result.mode === 'nvidia' && !result.error ? `${model} responded in ${result.latencyMs} ms.` : `${result.error || 'The configured model returned a local fallback.'} Connection check took ${result.latencyMs} ms.`); }
    catch (error) { setStatus(error instanceof Error ? `Connection check failed: ${error.message}` : 'Connection check failed.'); }
    finally { controller.current = null; setBusy(false); }
  }
  async function compareModels() {
    if (evaluating || busy) return;
    setEvaluating(true); setEvaluation([]); setStatus('Running the same four educational prompts against both models. No scan data is sent.');
    const rows: Evaluation[] = [];
    for (const evaluationModel of TUTOR_MODELS) {
      for (const question of evaluationQuestions) {
        controller.current = new AbortController(); const started = performance.now();
        try { const apiKey = await getApiKey(); const headers: Record<string, string> = { 'content-type': 'application/json' }; if (apiKey) headers['x-nvidia-api-key'] = apiKey; const response = await fetch('/api/tutor', { method: 'POST', headers, signal: controller.current.signal, body: JSON.stringify({ question, intent: 'question', style: 'biomedical-engineering', model: evaluationModel, conversation: [], context: { ...context, datasetName: null } }) }); const data = await response.json(); rows.push({ model: evaluationModel, question, answer: data.answer ?? '', latencyMs: Math.round(performance.now() - started), mode: data.mode ?? 'error', error: data.error }); if (data.error || !response.ok) break; }
        catch (error) { rows.push({ model: evaluationModel, question, answer: '', latencyMs: Math.round(performance.now() - started), mode: 'error', error: error instanceof Error ? error.message : 'Request failed' }); break; }
      }
    }
    controller.current = null; setEvaluation(rows); setEvaluating(false); setStatus('Latency and HTTP outcomes are measured. Judge correctness, explanation quality, instruction following, and unsupported claims manually; this small comparison does not estimate a general hallucination rate.');
  }
  return <section className="card study-tutor" id="learning-tutor">
    <div className="cardhead"><div><div className="cardtitle"><Sparkles size={15} style={{ verticalAlign: '-3px', marginRight: 6 }} />VASCULAB learning tutor</div><div className="sub tiny">Ask about anatomy, imaging, segmentation, pharmacology, DNA/RNA, or the current educational experiment.</div></div><div className="tutor-head-actions"><span className="tag">Educational · no diagnosis</span><button type="button" className="button secondary compact" onClick={openSettings}><Settings2 size={12} aria-hidden="true" /> {settings.isConfigured ? 'AI Settings' : 'Configure AI'}</button></div></div>
    <div className="tutor-settings"><label>Explanation style <select className="input" value={style} onChange={(event) => setStyle(event.target.value as Style)}><option value="beginner">Beginner</option><option value="medical-student">Medical student</option><option value="biomedical-engineering">Biomedical engineering</option><option value="research">Research level</option></select></label><label>Tutor model <select className="input" value={model} onChange={(event) => setModel(event.target.value as (typeof TUTOR_MODELS)[number])}><option value={TUTOR_MODELS[0]}>Nemotron 3.5 Bolt E4B</option><option value={TUTOR_MODELS[1]}>Inkling 2 Mini</option></select></label><label className="tutor-dataset-share"><input type="checkbox" checked={shareDatasetName} onChange={(event) => setShareDatasetName(event.target.checked)} disabled={!context.datasetName} /> Include typed dataset description in hosted request</label></div>
    <div className="tutor-chat" role="log" aria-live="polite" aria-label="Tutor conversation">{messages.length === 0 ? <div className="tutor-empty">Start with a suggested question, or enter your own. The tutor receives a compact summary of the selected label and computed geometry when available; it never receives CT or mask files.</div> : messages.map((message, index) => <article className={`tutor-message ${message.role}`} key={`${index}-${message.role}`}><b>{message.role === 'user' ? 'You' : `Tutor${message.mode === 'local' ? ' · local fallback' : ''}`}</b><p>{message.content}</p>{message.error && <div className="tutor-error">{message.error}</div>}{message.sources?.length ? <div className="tutor-sources"><b>Retrieved learning sources</b>{message.sources.map((source) => <a key={source.id} href={source.url} target="_blank" rel="noreferrer">{source.title} · {source.organization}, {source.section} <small>relevance {source.relevance.toFixed(2)}</small></a>)}</div> : message.role === 'assistant' ? <div className="tutor-source-note">No supporting source was retrieved for this response.</div> : null}{message.role === 'assistant' && <button className="text-button" onClick={async () => { try { await navigator.clipboard.writeText(message.content); setCopied(true); setTimeout(() => setCopied(false), 1400); } catch { setStatus('Copy was unavailable in this browser. Select the response text to copy it.'); } }}>{copied ? 'Copied' : 'Copy response'}</button>}</article>)}{busy && <div className="tutor-loading" role="status">Thinking through the question…</div>}<div ref={endRef} /></div>
    <div className="tutor-starters">{starters.map((starter) => <button type="button" key={starter} className="tag" disabled={busy} onClick={() => void send(starter, 'question')}>{starter}</button>)}</div>
    <div className="tutor-compose"><label className="sr-only" htmlFor="tutor-question">Ask the tutor</label><textarea id="tutor-question" className="input" rows={2} value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Ask a question or follow up…" onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); void send(); } }} /><select className="input tutor-intent" aria-label="Learning action" value={intent} onChange={(event) => setIntent(event.target.value as Intent)}><option value="question">Explain</option><option value="hint">Give a hint</option><option value="quiz">Knowledge check</option><option value="check-answer">Check my explanation</option></select>{busy ? <button type="button" className="button secondary" onClick={cancel}><X size={14} aria-hidden="true" /> Cancel</button> : <button type="button" className="button" onClick={() => void send()} disabled={!draft.trim()}><Send size={14} aria-hidden="true" /> Ask</button>}</div>
    <div className="tutor-tools"><button type="button" className="button secondary" onClick={() => { setMessages([]); setStatus('Conversation cleared.'); }} disabled={!messages.length || busy}><RotateCcw size={13} aria-hidden="true" /> Clear conversation</button><button type="button" className="button secondary" onClick={() => { const index = messages.findLastIndex((item) => item.role === 'user'); if (index >= 0) void send(messages[index].content, 'question', messages.slice(0, index)); }} disabled={busy || !messages.some((item) => item.role === 'user')}>Retry last question</button><button type="button" className="button secondary" onClick={() => void testSelectedModel()} disabled={busy || evaluating}>Test selected model</button><button type="button" className="button secondary" onClick={() => void compareModels()} disabled={busy || evaluating}>{evaluating ? 'Comparing models…' : 'Compare models · 4 questions'}</button></div>
    {evaluation.length > 0 && <div className="tutor-evaluation"><b>Observed model comparison</b><div className="tutor-eval-table"><div className="tutor-eval-row heading"><span>Model</span><span>Question</span><span>Latency</span><span>Result</span></div>{evaluation.map((item, index) => <details key={`${item.model}-${index}`} className="tutor-eval-row"><summary><span>{item.model.split('/').at(-1)}</span><span>{item.question}</span><span>{item.latencyMs} ms</span><span>{item.error ? 'Fallback/error' : item.mode}</span></summary><p>{item.error && <b>{item.error} · </b>}{item.answer || 'No answer returned.'}</p></details>)}</div><p className="disclaimer">Use these paired responses for a human rubric review. A four-question run cannot establish a model-wide hallucination rate or future service congestion.</p></div>}
    {status && <div className="response" role="status">{status}</div>}
    <p className="disclaimer">Privacy: VASCULAB never sends CT or segmentation files. Hosted tutor requests contain your question and bounded metadata/calculation summaries. Short DNA text is excluded unless the separate BioLab checkbox is enabled; do not include personal or patient sequence data. Dataset descriptions are excluded unless you check the opt-in above. NVIDIA trial API inputs may be logged under NVIDIA’s current trial terms. Educational/research use only; not clinical advice.</p>
  </section>;
}
