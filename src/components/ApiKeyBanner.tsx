import React, { useState } from 'react'
import { Key, ExternalLink, Eye, EyeOff, CheckCircle2, ChevronDown, ChevronUp } from 'lucide-react'

interface ApiKeyBannerProps {
  onKeySet: (key: string) => void
  hasKey: boolean
}

export function ApiKeyBanner({ onKeySet, hasKey }: ApiKeyBannerProps) {
  const [inputKey, setInputKey]   = useState('')
  const [show, setShow]           = useState(false)
  const [saved, setSaved]         = useState(false)
  const [expanded, setExpanded]   = useState(true)
  const [error, setError]         = useState('')

  // If a key is already configured (env var or previously saved runtime key), hide banner
  if (hasKey) return null

  const handleSave = () => {
    const trimmed = inputKey.trim()
    setError('')

    if (!trimmed) {
      setError('Please paste your API key.')
      return
    }
    if (!trimmed.startsWith('sk-ant-')) {
      setError('Key must start with sk-ant- — copy it from console.anthropic.com')
      return
    }

    onKeySet(trimmed)
    setSaved(true)
    setInputKey('')
    setTimeout(() => setSaved(false), 3000)
  }

  return (
    <div
      className="mx-4 mt-3 rounded-2xl overflow-hidden animate-fade-in flex-shrink-0"
      style={{ background: 'rgba(124, 106, 247, 0.07)', border: '1px solid rgba(124, 106, 247, 0.22)' }}
    >
      {/* Header row — always visible */}
      <button
        onClick={() => setExpanded(e => !e)}
        className="w-full flex items-center gap-3 px-4 py-3"
        style={{ background: 'transparent', border: 'none', cursor: 'pointer', textAlign: 'left' }}
      >
        <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0"
          style={{ background: 'rgba(124, 106, 247, 0.2)' }}>
          <Key size={13} color="#7c6af7" />
        </div>
        <p style={{ fontFamily: 'Syne, sans-serif', fontWeight: 600, fontSize: '13px', color: '#b8a4fa', flex: 1 }}>
          Anthropic API Key Required
        </p>
        {expanded ? <ChevronUp size={14} color="#5a5a70" /> : <ChevronDown size={14} color="#5a5a70" />}
      </button>

      {/* Expandable body */}
      {expanded && (
        <div className="px-4 pb-4">
          <p style={{ fontSize: '12px', color: '#9090a8', marginBottom: '12px', lineHeight: 1.6 }}>
            Enter your API key to start. For a permanent fix, set{' '}
            <code style={{ color: '#7c6af7', fontSize: '11px', background: 'rgba(124,106,247,0.15)', padding: '1px 5px', borderRadius: 4 }}>
              VITE_ANTHROPIC_API_KEY
            </code>{' '}
            in <strong style={{ color: '#e8e8f0' }}>Amplify → App settings → Environment variables</strong>, then redeploy.
          </p>

          <div className="flex gap-2">
            <div className="relative flex-1">
              <input
                type={show ? 'text' : 'password'}
                value={inputKey}
                onChange={e => { setInputKey(e.target.value); setError('') }}
                onKeyDown={e => e.key === 'Enter' && handleSave()}
                placeholder="sk-ant-api03-…"
                autoComplete="off"
                spellCheck={false}
                className="w-full px-3 py-2.5 rounded-xl text-xs outline-none pr-9"
                style={{
                  background: '#0a0a0f',
                  border: `1px solid ${error ? 'rgba(245,90,106,0.5)' : 'rgba(255,255,255,0.08)'}`,
                  color: '#e8e8f0',
                  fontFamily: 'JetBrains Mono, monospace',
                }}
              />
              <button onClick={() => setShow(s => !s)} tabIndex={-1}
                className="absolute right-2.5 top-1/2 -translate-y-1/2"
                style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
                {show ? <EyeOff size={13} color="#5a5a70" /> : <Eye size={13} color="#5a5a70" />}
              </button>
            </div>

            <button
              onClick={handleSave}
              disabled={!inputKey.trim()}
              className="px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 flex-shrink-0 transition-all"
              style={{
                background: saved ? 'rgba(74,245,144,0.2)' : 'rgba(124,106,247,0.25)',
                border: `1px solid ${saved ? 'rgba(74,245,144,0.4)' : 'rgba(124,106,247,0.4)'}`,
                color: saved ? '#4af590' : '#a89afa',
                cursor: inputKey.trim() ? 'pointer' : 'not-allowed',
                fontFamily: 'Syne, sans-serif',
                opacity: inputKey.trim() ? 1 : 0.5,
              }}
            >
              {saved ? <><CheckCircle2 size={13} /> Saved!</> : 'Save Key'}
            </button>
          </div>

          {error && (
            <p className="mt-2 text-xs" style={{ color: '#f55a6a' }}>{error}</p>
          )}

          <a
            href="https://console.anthropic.com/settings/keys"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 mt-3 text-xs transition-colors"
            style={{ color: '#5a5a70', textDecoration: 'none' }}
          >
            <ExternalLink size={11} />
            Get a free key at console.anthropic.com
          </a>
        </div>
      )}
    </div>
  )
}
