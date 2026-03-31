import React, { useRef, useEffect, KeyboardEvent } from 'react'
import { Send, Square } from 'lucide-react'
import { VoiceButton, VoiceWaveIndicator } from './VoiceButton'
import { useVoiceRecognition } from '../hooks/useVoiceRecognition'

interface ChatInputProps {
  value: string
  onChange: (val: string) => void
  onSend: (text: string, mode: 'text' | 'voice') => void
  onStop: () => void
  isStreaming: boolean
  disabled?: boolean
  onVoiceError?: (msg: string) => void
}

export function ChatInput({
  value,
  onChange,
  onSend,
  onStop,
  isStreaming,
  disabled,
  onVoiceError,
}: ChatInputProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const lastInputModeRef = useRef<'text' | 'voice'>('text')

  const { state: voiceState, interimTranscript, isListening, isSupported, start, stop } =
    useVoiceRecognition({
      onResult: (transcript) => {
        lastInputModeRef.current = 'voice'
        // Auto-send on voice result
        if (transcript.trim()) {
          onSend(transcript.trim(), 'voice')
        }
      },
      onError: (err) => onVoiceError?.(err),
    })

  // Auto-resize textarea
  useEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = Math.min(el.scrollHeight, 200) + 'px'
  }, [value])

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const handleSend = () => {
    const text = value.trim()
    if (!text || isStreaming) return
    lastInputModeRef.current = 'text'
    onSend(text, 'text')
  }

  const canSend = value.trim().length > 0 && !isStreaming && !isListening
  const showInterim = isListening && interimTranscript

  return (
    <div className="space-y-2">
      {/* Voice wave + interim transcript */}
      {isListening && (
        <div className="flex items-center gap-3 px-1 animate-fade-in">
          <VoiceWaveIndicator isListening={isListening} />
          {showInterim && (
            <p className="text-sm italic truncate" style={{ color: '#9090a8' }}>
              "{interimTranscript}"
            </p>
          )}
        </div>
      )}

      {/* Input row */}
      <div
        className="flex items-end gap-2 px-3 py-3 rounded-2xl transition-all"
        style={{
          background: '#18181f',
          border: `1px solid ${isListening ? 'rgba(90, 216, 245, 0.3)' : 'rgba(255,255,255,0.08)'}`,
          boxShadow: isListening ? '0 0 20px rgba(90,216,245,0.1)' : 'none',
          transition: 'border-color 0.2s, box-shadow 0.2s',
        }}
      >
        {/* Voice button */}
        <VoiceButton
          voiceState={voiceState}
          onStart={start}
          onStop={stop}
          disabled={disabled || isStreaming}
        />

        {/* Textarea */}
        <textarea
          ref={textareaRef}
          value={value}
          onChange={e => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={
            isListening
              ? 'Listening… speak now'
              : isSupported
              ? 'Type a message or click the mic to speak…'
              : 'Type your message… (Shift+Enter for new line)'
          }
          disabled={disabled || isListening}
          rows={1}
          className="flex-1 resize-none text-sm outline-none bg-transparent"
          style={{
            color: '#e8e8f0',
            fontFamily: 'Geist, sans-serif',
            lineHeight: 1.6,
            maxHeight: '200px',
            overflowY: 'auto',
          }}
        />

        {/* Send / Stop button */}
        {isStreaming ? (
          <button
            onClick={onStop}
            title="Stop generating"
            className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 transition-all"
            style={{
              background: 'rgba(245, 90, 106, 0.15)',
              border: '1px solid rgba(245, 90, 106, 0.3)',
              cursor: 'pointer',
            }}
          >
            <Square size={14} fill="#f55a6a" color="#f55a6a" />
          </button>
        ) : (
          <button
            onClick={handleSend}
            disabled={!canSend}
            title="Send message (Enter)"
            className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 transition-all"
            style={{
              background: canSend
                ? 'linear-gradient(135deg, #7c6af7, #5ad8f5)'
                : '#25252f',
              border: 'none',
              cursor: canSend ? 'pointer' : 'not-allowed',
              opacity: canSend ? 1 : 0.4,
              transform: canSend ? 'scale(1)' : 'scale(0.95)',
              transition: 'all 0.15s',
            }}
          >
            <Send size={15} color="white" />
          </button>
        )}
      </div>

      {/* Hint */}
      {!isListening && (
        <p className="text-xs text-center" style={{ color: '#3a3a50' }}>
          Enter to send · Shift+Enter for new line · Mic for voice
        </p>
      )}
    </div>
  )
}
