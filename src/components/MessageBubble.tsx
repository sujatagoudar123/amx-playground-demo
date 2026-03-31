import React from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Mic, User, Copy, Check } from 'lucide-react'
import { useState } from 'react'
import type { Message } from '../types'

interface MessageBubbleProps {
  message: Message
}

export function MessageBubble({ message }: MessageBubbleProps) {
  const [copied, setCopied] = useState(false)
  const isUser = message.role === 'user'

  const handleCopy = () => {
    navigator.clipboard.writeText(message.content)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const timeStr = message.timestamp.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  })

  return (
    <div
      className={`flex gap-3 group animate-slide-up ${
        isUser ? 'flex-row-reverse' : 'flex-row'
      }`}
    >
      {/* Avatar */}
      <div
        className="w-8 h-8 rounded-xl flex-shrink-0 flex items-center justify-center mt-1"
        style={{
          background: isUser
            ? 'linear-gradient(135deg, #7c6af7, #5ad8f5)'
            : 'linear-gradient(135deg, #1e1e28, #25252f)',
          border: isUser ? 'none' : '1px solid rgba(255,255,255,0.08)',
        }}
      >
        {isUser ? (
          <User size={14} color="white" />
        ) : (
          <span
            style={{
              fontFamily: 'Syne, sans-serif',
              fontSize: '14px',
              fontWeight: 700,
              color: '#7c6af7',
            }}
          >
            α
          </span>
        )}
      </div>

      {/* Bubble */}
      <div className={`flex flex-col gap-1 max-w-[80%] ${isUser ? 'items-end' : 'items-start'}`}>
        {/* Voice badge */}
        {isUser && message.inputMode === 'voice' && (
          <div
            className="flex items-center gap-1 px-2 py-0.5 rounded-full text-xs mb-0.5"
            style={{
              background: 'rgba(90, 216, 245, 0.1)',
              border: '1px solid rgba(90, 216, 245, 0.2)',
              color: '#5ad8f5',
            }}
          >
            <Mic size={10} />
            <span style={{ fontFamily: 'Syne, sans-serif' }}>Voice</span>
          </div>
        )}

        <div
          className="relative px-4 py-3 rounded-2xl"
          style={{
            background: isUser
              ? 'linear-gradient(135deg, rgba(124, 106, 247, 0.25), rgba(90, 216, 245, 0.15))'
              : '#18181f',
            border: isUser
              ? '1px solid rgba(124, 106, 247, 0.3)'
              : '1px solid rgba(255,255,255,0.06)',
            borderRadius: isUser
              ? '18px 18px 6px 18px'
              : '18px 18px 18px 6px',
          }}
        >
          {isUser ? (
            <p className="text-sm leading-relaxed" style={{ color: '#e8e8f0' }}>
              {message.content}
            </p>
          ) : (
            <div className="prose-playground text-sm">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {message.content}
              </ReactMarkdown>
            </div>
          )}
        </div>

        {/* Footer: time + copy */}
        <div
          className={`flex items-center gap-2 px-1 opacity-0 group-hover:opacity-100 transition-opacity ${
            isUser ? 'flex-row-reverse' : 'flex-row'
          }`}
        >
          <span className="text-xs" style={{ color: '#5a5a70' }}>
            {timeStr}
          </span>
          <button
            onClick={handleCopy}
            className="flex items-center gap-1 text-xs px-2 py-0.5 rounded-lg transition-all"
            style={{
              color: '#5a5a70',
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
            }}
            title="Copy message"
          >
            {copied ? (
              <Check size={11} color="#4af590" />
            ) : (
              <Copy size={11} />
            )}
          </button>
        </div>
      </div>
    </div>
  )
}

export function TypingIndicator() {
  return (
    <div className="flex gap-3 animate-fade-in">
      <div
        className="w-8 h-8 rounded-xl flex-shrink-0 flex items-center justify-center"
        style={{
          background: 'linear-gradient(135deg, #1e1e28, #25252f)',
          border: '1px solid rgba(255,255,255,0.08)',
        }}
      >
        <span
          style={{
            fontFamily: 'Syne, sans-serif',
            fontSize: '14px',
            fontWeight: 700,
            color: '#7c6af7',
          }}
        >
          α
        </span>
      </div>
      <div
        className="px-4 py-3 rounded-2xl flex items-center gap-2"
        style={{
          background: '#18181f',
          border: '1px solid rgba(255,255,255,0.06)',
          borderRadius: '18px 18px 18px 6px',
        }}
      >
        <div className="flex gap-1">
          <div className="typing-dot" />
          <div className="typing-dot" />
          <div className="typing-dot" />
        </div>
      </div>
    </div>
  )
}
