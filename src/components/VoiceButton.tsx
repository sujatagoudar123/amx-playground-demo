import React from 'react'
import { Mic, MicOff, Square } from 'lucide-react'
import type { VoiceState } from '../hooks/useVoiceRecognition'

interface VoiceButtonProps {
  voiceState: VoiceState
  onStart: () => void
  onStop: () => void
  disabled?: boolean
}

export function VoiceButton({ voiceState, onStart, onStop, disabled }: VoiceButtonProps) {
  const isListening = voiceState === 'listening'
  const isError = voiceState === 'error'
  const isUnsupported = voiceState === 'unsupported'

  if (isUnsupported) {
    return (
      <div
        title="Voice recognition not supported in this browser"
        className="w-10 h-10 rounded-xl flex items-center justify-center opacity-30 cursor-not-allowed"
        style={{ background: '#25252f' }}
      >
        <MicOff size={16} color="#5a5a70" />
      </div>
    )
  }

  return (
    <button
      onClick={isListening ? onStop : onStart}
      disabled={disabled || isError}
      title={isListening ? 'Stop recording' : 'Start voice input'}
      className="relative w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
      style={{
        background: isListening
          ? 'rgba(90, 216, 245, 0.15)'
          : isError
          ? 'rgba(245, 90, 106, 0.15)'
          : '#1e1e28',
        border: `1px solid ${
          isListening
            ? 'rgba(90, 216, 245, 0.4)'
            : isError
            ? 'rgba(245, 90, 106, 0.4)'
            : 'rgba(255,255,255,0.06)'
        }`,
      }}
    >
      {/* Pulse ring when listening */}
      {isListening && (
        <span
          className="absolute inset-0 rounded-xl animate-ping"
          style={{ background: 'rgba(90, 216, 245, 0.2)' }}
        />
      )}

      {isListening ? (
        <Square size={14} fill="#5ad8f5" color="#5ad8f5" />
      ) : (
        <Mic
          size={16}
          color={isError ? '#f55a6a' : '#9090a8'}
          className="transition-colors"
        />
      )}
    </button>
  )
}

/* Wave visualizer shown above input when listening */
export function VoiceWaveIndicator({ isListening }: { isListening: boolean }) {
  if (!isListening) return null

  return (
    <div
      className="flex items-center gap-1 px-4 py-2 rounded-xl animate-fade-in"
      style={{ background: 'rgba(90, 216, 245, 0.08)', border: '1px solid rgba(90, 216, 245, 0.2)' }}
    >
      <span className="text-xs mr-2" style={{ color: '#5ad8f5', fontFamily: 'Syne, sans-serif' }}>
        Listening
      </span>
      {Array.from({ length: 7 }).map((_, i) => (
        <span
          key={i}
          className="wave-bar"
          style={{
            color: '#5ad8f5',
            animationDelay: `${i * 0.1}s`,
            height: [8, 16, 24, 20, 12, 18, 10][i] + 'px',
          }}
        />
      ))}
    </div>
  )
}
