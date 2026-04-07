import { useCallback, useEffect, useState } from 'react'

type Msg = { role: 'user' | 'assistant'; content: string }

export default function App() {
  const [models, setModels] = useState<string[]>([])
  const [region, setRegion] = useState('')
  const [modelId, setModelId] = useState('')
  const [systemPrompt, setSystemPrompt] = useState(
    'You are a helpful assistant.',
  )
  const [temperature, setTemperature] = useState(0.5)
  const [topP, setTopP] = useState(0.9)
  const [maxTokens, setMaxTokens] = useState(1024)
  const [messages, setMessages] = useState<Msg[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetch('/api/config')
      .then((r) => r.json())
      .then((d: { models: string[]; region: string }) => {
        setModels(d.models)
        setRegion(d.region)
        if (d.models[0]) setModelId(d.models[0])
        else setError("No models in allowlist. Set BEDROCK_MODEL_ALLOWLIST or edit server/allowedModels.ts.")
      })
      .catch(() => setError('Failed to load /api/config'))
  }, [])

  const send = useCallback(async () => {
    const text = input.trim()
    if (!text || loading || !modelId) return
    setInput('')
    setError(null)
    const nextMessages: Msg[] = [...messages, { role: 'user', content: text }]
    setMessages(nextMessages)
    setLoading(true)
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextMessages,
          modelId,
          systemPrompt: systemPrompt.trim() || undefined,
          maxTokens,
          temperature,
          topP,
        }),
      })
      const data = (await res.json()) as { message?: string; error?: string }
      if (!res.ok) throw new Error(data.error ?? res.statusText)
      const reply = data.message ?? ''
      setMessages((m) => [...m, { role: 'assistant', content: reply }])
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
      setMessages((m) => m.slice(0, -1))
    } finally {
      setLoading(false)
    }
  }, [
    input,
    loading,
    modelId,
    messages,
    maxTokens,
    systemPrompt,
    temperature,
    topP,
  ])

  return (
    <div className="flex min-h-svh flex-col md:flex-row">
      <aside className="w-full shrink-0 border-b border-slate-800 p-4 md:w-80 md:border-b-0 md:border-r">
        <h1 className="text-lg font-semibold tracking-tight text-sky-400">
          Bedrock playground
        </h1>
        <p className="mt-1 text-xs text-slate-500">
          Region: {region || '…'} · Converse API
        </p>

        <label className="mt-4 block text-xs font-medium uppercase text-slate-500">
          Model
        </label>
        <select
          className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm outline-none focus:border-sky-600"
          value={modelId}
          onChange={(e) => setModelId(e.target.value)}
        >
          {models.map((id) => (
            <option key={id} value={id}>
              {id}
            </option>
          ))}
        </select>

        <label className="mt-4 block text-xs font-medium uppercase text-slate-500">
          System prompt
        </label>
        <textarea
          className="mt-1 h-28 w-full resize-y rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm outline-none focus:border-sky-600"
          value={systemPrompt}
          onChange={(e) => setSystemPrompt(e.target.value)}
        />

        <div className="mt-4 grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-medium uppercase text-slate-500">
              Max tokens
            </label>
            <input
              type="number"
              min={1}
              max={8192}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm"
              value={maxTokens}
              onChange={(e) => setMaxTokens(Number(e.target.value) || 1)}
            />
          </div>
          <div>
            <label className="text-xs font-medium uppercase text-slate-500">
              Temperature
            </label>
            <input
              type="number"
              step={0.1}
              min={0}
              max={1}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm"
              value={temperature}
              onChange={(e) => setTemperature(Number(e.target.value))}
            />
          </div>
        </div>

        <label className="mt-3 block text-xs font-medium uppercase text-slate-500">
          Top P ({topP})
        </label>
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          className="mt-1 w-full accent-sky-500"
          value={topP}
          onChange={(e) => setTopP(Number(e.target.value))}
        />

        <button
          type="button"
          className="mt-6 w-full rounded-lg border border-slate-600 py-2 text-sm text-slate-300 hover:bg-slate-800"
          onClick={() => {
            setMessages([])
            setError(null)
          }}
        >
          Clear conversation
        </button>
      </aside>

      <main className="flex min-h-0 min-w-0 flex-1 flex-col">
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
          {messages.length === 0 && (
            <p className="text-center text-sm text-slate-500">
              Send a message to call Bedrock Converse. Enable models in the
              console for <span className="text-slate-400">{region}</span>.
            </p>
          )}
          {messages.map((m, i) => (
            <div
              key={i}
              className={
                m.role === 'user'
                  ? 'ml-8 rounded-xl bg-slate-800/80 px-4 py-2 text-slate-100'
                  : 'mr-8 rounded-xl border border-slate-800 bg-slate-900/50 px-4 py-2 text-slate-200'
              }
            >
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                {m.role}
              </div>
              <div className="mt-1 whitespace-pre-wrap text-sm">{m.content}</div>
            </div>
          ))}
          {loading && (
            <p className="text-center text-sm text-sky-400/80">Thinking…</p>
          )}
        </div>

        {error && (
          <div className="border-t border-red-900/50 bg-red-950/40 px-4 py-2 text-sm text-red-300">
            {error}
          </div>
        )}

        <div className="border-t border-slate-800 p-4">
          <div className="flex gap-2">
            <textarea
              className="min-h-[44px] flex-1 resize-none rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm outline-none focus:border-sky-600"
              placeholder="Message…"
              rows={2}
              value={input}
              disabled={loading}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  void send()
                }
              }}
            />
            <button
              type="button"
              disabled={loading || !modelId}
              className="shrink-0 self-end rounded-xl bg-sky-600 px-5 py-3 text-sm font-medium text-white hover:bg-sky-500 disabled:opacity-40"
              onClick={() => void send()}
            >
              Send
            </button>
          </div>
        </div>
      </main>
    </div>
  )
}
