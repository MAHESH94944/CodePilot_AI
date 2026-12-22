'use client';

import { useState } from 'react';
import { Github, BrainCircuit, ShieldCheck, Code2, Search, Sparkles, GitPullRequest, FlaskConical } from 'lucide-react';

type ApiError = { code?: string; message?: string; requestId?: string };
type ApiResult = { error?: string | ApiError; [key: string]: unknown };

export default function Home() {
  const [token, setToken] = useState('');
  const [repo, setRepo] = useState('');
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [question, setQuestion] = useState('Where is authentication implemented, and how does the login flow work?');
  const [answer, setAnswer] = useState('');
  const [reviewInput, setReviewInput] = useState('');
  const [review, setReview] = useState('');

  async function callApi(path: string, body: object): Promise<ApiResult> {
    const res = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const data = await res.json();
    if (!res.ok) {
      // API error shape: { error: { code, message, requestId } }. Tolerate a plain string too.
      const message =
        typeof data.error === 'string'
          ? data.error
          : (data.error?.message as string | undefined);
      throw new Error(message || `Request failed (${res.status})`);
    }
    return data;
  }

  async function inspect() {
    setBusy(true); setStatus('Inspecting GitHub repository…');
    try {
      const data = await callApi('/api/repositories/inspect', { token, repository: repo });
      setStatus(`Connected: ${String(data.fullName)} · ${String(data.fileCount)} files discovered.`);
    } catch (e) { setStatus(e instanceof Error ? e.message : 'Inspection failed.'); }
    finally { setBusy(false); }
  }

  async function index() {
    setBusy(true); setStatus('Indexing source files and creating embeddings…');
    try {
      const data = await callApi('/api/repositories/index', { token, repository: repo });
      setStatus(`Index complete: ${String(data.filesIndexed)} files · ${String(data.chunksProcessed)} chunks processed · ${String(data.chunksInserted)} new chunks stored.`);
    } catch (e) { setStatus(e instanceof Error ? e.message : 'Indexing failed.'); }
    finally { setBusy(false); }
  }

  async function ask() {
    setBusy(true); setAnswer('');
    try {
      const data = await callApi('/api/ask', { repository: repo, question });
      setAnswer(String(data.answer || 'No answer returned.'));
    } catch (e) { setAnswer(e instanceof Error ? e.message : 'Question failed.'); }
    finally { setBusy(false); }
  }

  async function runReview() {
    setBusy(true); setReview('');
    try {
      const data = await callApi('/api/review', { codeOrDiff: reviewInput });
      setReview(String(data.review || 'No review returned.'));
    } catch (e) { setReview(e instanceof Error ? e.message : 'Review failed.'); }
    finally { setBusy(false); }
  }

  return <main className="min-h-screen px-5 py-8 md:px-10">
    <div className="mx-auto max-w-6xl">
      <header className="mb-9 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-indigo-400/15 p-3 text-indigo-300"><BrainCircuit size={27}/></div>
          <div><div className="text-xl font-bold tracking-tight">CodePilot <span className="text-indigo-300">AI</span></div><div className="text-xs muted">Software Engineering Intelligence</div></div>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1.5 text-xs text-emerald-300"><ShieldCheck size={14}/> Developer workspace</div>
      </header>

      <section className="mb-8 grid gap-6 lg:grid-cols-[1.4fr_.8fr]">
        <div className="rounded-3xl border border-indigo-400/20 bg-gradient-to-br from-indigo-500/15 via-slate-900 to-cyan-500/10 p-7 md:p-9">
          <div className="mb-3 flex items-center gap-2 text-sm text-indigo-200"><Sparkles size={16}/> Your AI engineering teammate</div>
          <h1 className="max-w-2xl text-3xl font-bold leading-tight md:text-5xl">Understand your codebase. <span className="text-indigo-300">Ship better software.</span></h1>
          <p className="mt-4 max-w-2xl leading-7 muted">Connect a GitHub repository, index its source code, ask grounded questions, and get structured AI code reviews.</p>
          <div className="mt-7 flex flex-wrap gap-3 text-xs muted"><span className="rounded-full border border-slate-700 px-3 py-2">RAG-powered code search</span><span className="rounded-full border border-slate-700 px-3 py-2">Repository-aware answers</span><span className="rounded-full border border-slate-700 px-3 py-2">Engineering workflows</span></div>
        </div>
        <div className="panel p-6">
          <div className="mb-4 flex items-center gap-2 font-semibold"><Github size={18}/> Connect repository</div>
          <label className="mb-2 block text-xs muted">GitHub repository (owner/name)</label>
          <input className="field mb-3" value={repo} onChange={e=>setRepo(e.target.value)} placeholder="vercel/next.js"/>
          <label className="mb-2 block text-xs muted">GitHub token (read-only scope)</label>
          <input className="field mb-4" type="password" value={token} onChange={e=>setToken(e.target.value)} placeholder="github_pat_…"/>
          <div className="grid grid-cols-2 gap-2"><button className="btn" disabled={busy||!repo||!token} onClick={inspect}>Inspect</button><button className="btn" disabled={busy||!repo||!token} onClick={index}>Index code</button></div>
          {status && <p className="mt-4 break-words text-xs leading-5 text-indigo-200">{status}</p>}
          <p className="mt-4 text-[11px] leading-4 muted">Token is sent to your server for the request and is not saved by this starter app. Use a fine-grained read-only token.</p>
        </div>
      </section>

      <section className="mb-6 grid gap-4 md:grid-cols-3">
        {[{icon:Search,title:'Semantic code search',desc:'Find relevant code using meaning, not just keywords.'},{icon:Code2,title:'Codebase Q&A',desc:'Ask questions and get file-level evidence.'},{icon:GitPullRequest,title:'AI code review',desc:'Surface bugs, risks, and maintainability issues.'}].map(x=><div className="panel p-5" key={x.title}><div className="mb-3 text-indigo-300"><x.icon size={21}/></div><div className="font-semibold">{x.title}</div><p className="mt-2 text-sm leading-6 muted">{x.desc}</p></div>)}
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="panel p-6">
          <div className="mb-4 flex items-center gap-2 font-semibold"><BrainCircuit size={18} className="text-indigo-300"/> Ask your codebase</div>
          <textarea className="field min-h-28 resize-y" value={question} onChange={e=>setQuestion(e.target.value)}/>
          <button className="btn mt-3" disabled={busy||!repo||!question.trim()} onClick={ask}>Ask CodePilot</button>
          {answer && <pre className="mt-4 max-h-96 overflow-auto whitespace-pre-wrap rounded-xl border border-slate-700 bg-slate-950/70 p-4 text-sm leading-6">{answer}</pre>}
        </div>
        <div className="panel p-6">
          <div className="mb-4 flex items-center gap-2 font-semibold"><GitPullRequest size={18} className="text-indigo-300"/> Review code or a diff</div>
          <textarea className="field min-h-28 resize-y font-mono text-xs" value={reviewInput} onChange={e=>setReviewInput(e.target.value)} placeholder="Paste a git diff or code excerpt here…"/>
          <button className="btn mt-3" disabled={busy||!reviewInput.trim()} onClick={runReview}>Review code</button>
          {review && <pre className="mt-4 max-h-96 overflow-auto whitespace-pre-wrap rounded-xl border border-slate-700 bg-slate-950/70 p-4 text-sm leading-6">{review}</pre>}
        </div>
      </section>
      <footer className="mt-10 flex items-center justify-between border-t border-slate-800 pt-5 text-xs muted"><span>CodePilot AI · MVP foundation</span><span className="flex items-center gap-1"><FlaskConical size={13}/> Built for measurable engineering quality</span></footer>
    </div>
  </main>;
}
