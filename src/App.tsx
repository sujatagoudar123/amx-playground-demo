import React, { useState, useRef, useEffect, useCallback } from 'react'
import { Settings, Trash2, Download, AlertCircle, X, Zap } from 'lucide-react'
import { MessageBubble, TypingIndicator } from './components/MessageBubble'
import { ChatInput } from './components/ChatInput'
import { Sidebar } from './components/Sidebar'
import type { ConversationSummary } from './components/Sidebar'
import { SettingsPanel } from './components/SettingsPanel'
import { ApiKeyBanner } from './components/ApiKeyBanner'
import { streamChatResponse, DEFAULT_CONFIG, AVAILABLE_MODELS } from './lib/claude'
import type { Message, ModelConfig } from './types'

// ── Local storage helpers ──────────────────────────────────────────────────
const LS_KEY_CONVOS  = 'amx_conversations'
const LS_KEY_API     = 'amx_api_key'
const LS_KEY_CONFIG  = 'amx_model_config'

function loadConversations(): Record<string, Message[]> {
  try {
    const raw = localStorage.getItem(LS_KEY_CONVOS)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as Record<string, unknown[]>
    // Re-hydrate Date objects
    const result: Record<string, Message[]> = {}
    for (const [id, msgs] of Object.entries(parsed)) {
      result[id] = (msgs as Message[]).map(m => ({
        ...m,
        timestamp: new Date(m.timestamp),
      }))
    }
    return result
  } catch {
    return {}
  }
}

function saveConversations(data: Record<string, Message[]>) {
  try {
    localStorage.setItem(LS_KEY_CONVOS, JSON.stringify(data))
  } catch { /* quota exceeded */ }
}

function getFirstLine(text: string, max = 42) {
  const line = text.split('\n')[0].trim()
  return line.length > max ? line.slice(0, max) + '…' : line
}

// ── Resolve API key at runtime ─────────────────────────────────────────────
// Vite bakes env vars at BUILD time. If the key wasn't in Amplify env before
// the build, import.meta.env.VITE_ANTHROPIC_API_KEY will be the literal string
// "undefined" or empty. We also check localStorage for a runtime-entered key.
function resolveApiKey(runtimeKey: string): string {
  if (runtimeKey && runtimeKey.startsWith('sk-ant-')) return runtimeKey
  const envKey = import.meta.env.VITE_ANTHROPIC_API_KEY ?? ''
  if (envKey && envKey !== 'sk-ant-your-key-here' && envKey.startsWith('sk-ant-')) return envKey
  return ''
}

// ── App ────────────────────────────────────────────────────────────────────
export default function App() {
  const [allConversations, setAllConversations] = useState<Record<string, Message[]>>(loadConversations)
  const [activeId, setActiveId]     = useState<string | null>(null)
  const [input, setInput]           = useState('')
  const [isStreaming, setIsStreaming] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [toast, setToast]           = useState<{ message: string; type: 'error' | 'info' } | null>(null)

  const [config, setConfig] = useState<ModelConfig>(() => {
    try {
      const saved = localStorage.getItem(LS_KEY_CONFIG)
      return saved ? { ...DEFAULT_CONFIG, ...JSON.parse(saved) } : DEFAULT_CONFIG
    } catch { return DEFAULT_CONFIG }
  })

  const [runtimeApiKey, setRuntimeApiKey] = useState<string>(() =>
    localStorage.getItem(LS_KEY_API) || ''
  )

  const effectiveKey = resolveApiKey(runtimeApiKey)
  const hasKey       = Boolean(effectiveKey)

  const abortRef    = useRef<AbortController | null>(null)
  const bottomRef   = useRef<HTMLDivElement>(null)

  // Safe: activeId might point to a conversation that was just deleted
  const activeMessages: Message[] = (activeId && allConversations[activeId]) ? allConversations[activeId] : []

  // ── Persist ────────────────────────────────────────────────────────────
  useEffect(() => { saveConversations(allConversations) }, [allConversations])
  useEffect(() => { localStorage.setItem(LS_KEY_CONFIG, JSON.stringify(config)) }, [config])

  // ── Auto-scroll ────────────────────────────────────────────────────────
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [activeMessages.length, isStreaming])

  // ── Suggestion chips ───────────────────────────────────────────────────
  useEffect(() => {
    const handler = (e: Event) => {
      const text = (e as CustomEvent<string>).detail
      setInput(text)
    }
    window.addEventListener('amx:suggest', handler)
    return () => window.removeEventListener('amx:suggest', handler)
  }, [])

  // ── Toast ──────────────────────────────────────────────────────────────
  const showToast = useCallback((message: string, type: 'error' | 'info' = 'error') => {
    setToast({ message, type })
    const t = setTimeout(() => setToast(null), 6000)
    return () => clearTimeout(t)
  }, [])

  // ── Conversations ──────────────────────────────────────────────────────
  const newConversation = useCallback(() => {
    const id = `conv_${Date.now()}`
    setAllConversations(prev => ({ ...prev, [id]: [] }))
    setActiveId(id)
    setInput('')
  }, [])

  const deleteConversation = useCallback((id: string) => {
    setAllConversations(prev => {
      const next = { ...prev }
      delete next[id]
      return next
    })
    setActiveId(prev => prev === id ? null : prev)
  }, [])

  const conversationSummaries: ConversationSummary[] = Object.entries(allConversations)
    .map(([id, msgs]) => {
      const firstUser = msgs.find(m => m.role === 'user')
      return {
        id,
        title: firstUser ? getFirstLine(firstUser.content) : 'New conversation',
        createdAt: msgs[0]?.timestamp instanceof Date ? msgs[0].timestamp : new Date(),
        messageCount: msgs.length,
      }
    })
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())

  // ── Send ───────────────────────────────────────────────────────────────
  const handleSend = useCallback(async (text: string, mode: 'text' | 'voice') => {
    const trimmed = text.trim()
    if (!trimmed || isStreaming) return

    if (!hasKey) {
      showToast('Please enter your Anthropic API key using the banner above.', 'error')
      return
    }

    // Make sure we have a real conversation id
    let convId = activeId
    if (!convId || !allConversations[convId]) {
      convId = `conv_${Date.now()}`
      // Register the new conversation synchronously before any async ops
      setAllConversations(prev => ({ ...prev, [convId!]: [] }))
      setActiveId(convId)
    }

    const userMsg: Message = {
      id: `msg_${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: new Date(),
      inputMode: mode,
    }

    const assistantId = `msg_${Date.now() + 1}`
    const assistantMsg: Message = {
      id: assistantId,
      role: 'assistant',
      content: '',
      timestamp: new Date(),
    }

    // Snapshot the conversation BEFORE adding new messages (for the API call)
    const previousMsgs = allConversations[convId] || []

    // Add both user + empty assistant at once to avoid double-render flicker
    setAllConversations(prev => ({
      ...prev,
      [convId!]: [...(prev[convId!] || []), userMsg, assistantMsg],
    }))
    setInput('')
    setIsStreaming(true)

    // Build the API messages array (history + new user message, no empty assistant)
    const apiMessages = [
      ...previousMsgs.filter(m => m.content.trim() !== ''),
      userMsg,
    ].map(m => ({ role: m.role as 'user' | 'assistant', content: m.content }))

    abortRef.current = new AbortController()

    await streamChatResponse(
      apiMessages,
      config,
      effectiveKey,
      // onChunk — stream text into the assistant placeholder
      (chunk) => {
        setAllConversations(prev => {
          const msgs = prev[convId!]
          if (!msgs) return prev
          return {
            ...prev,
            [convId!]: msgs.map(m =>
              m.id === assistantId ? { ...m, content: m.content + chunk } : m
            ),
          }
        })
      },
      // onDone
      () => {
        setIsStreaming(false)
        abortRef.current = null
      },
      // onError
      (err) => {
        setIsStreaming(false)
        abortRef.current = null
        showToast(err)
        // Remove the empty assistant placeholder so UI doesn't show blank bubble
        setAllConversations(prev => {
          const msgs = prev[convId!]
          if (!msgs) return prev
          return {
            ...prev,
            [convId!]: msgs.filter(m => !(m.id === assistantId && m.content === '')),
          }
        })
      },
      abortRef.current.signal,
    )
  }, [isStreaming, hasKey, activeId, allConversations, config, effectiveKey, showToast])

  const handleStop = useCallback(() => {
    abortRef.current?.abort()
    setIsStreaming(false)
  }, [])

  // ── Export ─────────────────────────────────────────────────────────────
  const handleExport = useCallback(() => {
    if (!activeMessages.length) return
    const text = activeMessages
      .map(m => `[${m.role.toUpperCase()}]\n${m.content}`)
      .join('\n\n---\n\n')
    const blob = new Blob([text], { type: 'text/plain' })
    const url  = URL.createObjectURL(blob)
    const a    = document.createElement('a')
    a.href = url
    a.download = `amx-chat-${Date.now()}.txt`
    a.click()
    URL.revokeObjectURL(url)
  }, [activeMessages])

  // ── Runtime key handler ────────────────────────────────────────────────
  const handleKeySet = useCallback((key: string) => {
    setRuntimeApiKey(key)
    localStorage.setItem(LS_KEY_API, key)
  }, [])

  const activeModel = AVAILABLE_MODELS.find(m => m.id === config.model)

  // ── Render ─────────────────────────────────────────────────────────────
  return (
    <div className="flex h-full" style={{ background: '#0a0a0f' }}>
      <Sidebar
        conversations={conversationSummaries}
        activeId={activeId}
        onSelect={setActiveId}
        onNew={newConversation}
        onDelete={deleteConversation}
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed(s => !s)}
      />

      <div className="flex flex-col flex-1 min-w-0 h-full overflow-hidden">
        {/* Top bar */}
        <div
          className="flex items-center justify-between px-4 py-3 flex-shrink-0"
          style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}
        >
          <div className="flex items-center gap-3">
            {activeId && allConversations[activeId] ? (
              <>
                <div className="flex items-center gap-2">
                  <Zap size={13} color="#7c6af7" />
                  <span style={{ fontFamily: 'Syne, sans-serif', fontWeight: 600, fontSize: '13px', color: '#9090a8' }}>
                    {activeModel?.name ?? config.model}
                  </span>
                </div>
                {activeMessages.length > 0 && (
                  <span
                    className="px-2 py-0.5 rounded-full text-xs"
                    style={{ background: 'rgba(124,106,247,0.1)', color: '#7c6af7', fontFamily: 'JetBrains Mono, monospace' }}
                  >
                    {activeMessages.length} msg
                  </span>
                )}
              </>
            ) : (
              <span style={{ fontFamily: 'Syne, sans-serif', fontWeight: 600, fontSize: '14px', color: '#3a3a50' }}>
                AlphaMetricX Playground
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {activeMessages.length > 0 && (
              <>
                <button onClick={handleExport} title="Export chat"
                  className="w-8 h-8 rounded-lg flex items-center justify-center"
                  style={{ background: '#1e1e28', border: '1px solid rgba(255,255,255,0.06)', cursor: 'pointer' }}>
                  <Download size={14} color="#9090a8" />
                </button>
                <button onClick={() => activeId && deleteConversation(activeId)} title="Clear chat"
                  className="w-8 h-8 rounded-lg flex items-center justify-center"
                  style={{ background: '#1e1e28', border: '1px solid rgba(255,255,255,0.06)', cursor: 'pointer' }}>
                  <Trash2 size={14} color="#9090a8" />
                </button>
              </>
            )}
            <button onClick={() => setShowSettings(true)} title="Settings"
              className="w-8 h-8 rounded-lg flex items-center justify-center"
              style={{ background: '#1e1e28', border: '1px solid rgba(255,255,255,0.06)', cursor: 'pointer' }}>
              <Settings size={14} color="#9090a8" />
            </button>
          </div>
        </div>

        {/* API key banner — shown when no key is configured */}
        <ApiKeyBanner hasKey={hasKey} onKeySet={handleKeySet} />

        {/* Messages area */}
        <div className="flex-1 overflow-y-auto px-4 py-6 space-y-6">
          {(!activeId || !allConversations[activeId] || activeMessages.length === 0) ? (
            <WelcomeScreen onNew={newConversation} hasKey={hasKey} />
          ) : (
            <>
              {activeMessages.map(msg => (
                <MessageBubble key={msg.id} message={msg} />
              ))}
              {/* Show typing dots only when streaming but assistant message is still empty */}
              {isStreaming && activeMessages[activeMessages.length - 1]?.role === 'assistant' &&
                activeMessages[activeMessages.length - 1]?.content === '' && (
                <TypingIndicator />
              )}
            </>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <div className="px-4 pb-4 pt-2 flex-shrink-0">
          <ChatInput
            value={input}
            onChange={setInput}
            onSend={(text, mode) => {
              if (!activeId) newConversation()
              handleSend(text, mode)
            }}
            onStop={handleStop}
            isStreaming={isStreaming}
            disabled={!hasKey}
            onVoiceError={(msg) => showToast(msg, 'error')}
          />
        </div>
      </div>

      {showSettings && (
        <SettingsPanel config={config} onChange={setConfig} onClose={() => setShowSettings(false)} />
      )}

      {toast && (
        <div
          className="fixed bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-3 px-4 py-3 rounded-2xl z-50 animate-slide-up max-w-sm w-full mx-4"
          style={{
            background: toast.type === 'error' ? 'rgba(245, 90, 106, 0.15)' : 'rgba(124,106,247,0.15)',
            border: `1px solid ${toast.type === 'error' ? 'rgba(245, 90, 106, 0.4)' : 'rgba(124,106,247,0.4)'}`,
            backdropFilter: 'blur(20px)',
          }}
        >
          <AlertCircle size={16} color={toast.type === 'error' ? '#f55a6a' : '#7c6af7'} />
          <p className="text-sm flex-1" style={{ color: '#e8e8f0' }}>{toast.message}</p>
          <button onClick={() => setToast(null)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
            <X size={14} color="#9090a8" />
          </button>
        </div>
      )}
    </div>
  )
}

// ── Welcome Screen ─────────────────────────────────────────────────────────
function WelcomeScreen({ onNew, hasKey }: { onNew: () => void; hasKey: boolean }) {
  const suggestions = [
    'Summarize the latest PR trends in tech',
    'Help me draft a press release',
    'Analyse sentiment in a news article',
    'What are key metrics for a PR campaign?',
  ]

  return (
    <div className="flex flex-col items-center justify-center text-center px-4 animate-fade-in" style={{ minHeight: '60vh' }}>
      <div
        className="w-16 h-16 rounded-2xl flex items-center justify-center mb-6"
        style={{ background: 'linear-gradient(135deg, #7c6af7, #5ad8f5)', boxShadow: '0 0 40px rgba(124, 106, 247, 0.3)' }}
      >
        <span style={{ fontFamily: 'Syne, sans-serif', fontWeight: 800, fontSize: '28px', color: 'white' }}>α</span>
      </div>

      <h1 style={{ fontFamily: 'Syne, sans-serif', fontWeight: 800, fontSize: '1.75rem', color: '#e8e8f0', marginBottom: '8px' }}>
        AlphaMetricX Playground
      </h1>
      <p style={{ color: '#5a5a70', fontSize: '14px', marginBottom: '32px', maxWidth: '380px', lineHeight: 1.6 }}>
        Chat with Claude using voice or text. Ask anything — analyse PR data, draft content, explore ideas.
      </p>

      {hasKey && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-w-lg w-full mb-8">
          {suggestions.map(s => (
            <button
              key={s}
              onClick={() => {
                onNew()
                setTimeout(() => window.dispatchEvent(new CustomEvent('amx:suggest', { detail: s })), 80)
              }}
              className="px-4 py-3 rounded-xl text-left text-sm transition-all hover:border-purple-500"
              style={{ background: '#18181f', border: '1px solid rgba(255,255,255,0.06)', color: '#9090a8', cursor: 'pointer', fontFamily: 'Geist, sans-serif', lineHeight: 1.4 }}
            >
              {s}
            </button>
          ))}
        </div>
      )}

      <button
        onClick={onNew}
        className="px-6 py-3 rounded-xl text-sm font-semibold"
        style={{ background: 'linear-gradient(135deg, #7c6af7, #5ad8f5)', border: 'none', color: 'white', cursor: 'pointer', fontFamily: 'Syne, sans-serif', fontWeight: 700 }}
      >
        Start a Conversation
      </button>
    </div>
  )
}
