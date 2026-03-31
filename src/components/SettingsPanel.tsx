import React, { useState } from 'react'
import { X, ChevronDown, Info } from 'lucide-react'
import type { ModelConfig } from '../types'
import { AVAILABLE_MODELS } from '../lib/claude'

interface SettingsPanelProps {
  config: ModelConfig
  onChange: (config: ModelConfig) => void
  onClose: () => void
}

export function SettingsPanel({ config, onChange, onClose }: SettingsPanelProps) {
  const [localConfig, setLocalConfig] = useState(config)

  const handleSave = () => {
    onChange(localConfig)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0"
        style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)' }}
        onClick={onClose}
      />

      {/* Panel */}
      <div
        className="relative w-full max-w-lg rounded-2xl p-6 z-10 animate-slide-up"
        style={{
          background: '#18181f',
          border: '1px solid rgba(255,255,255,0.08)',
          boxShadow: '0 40px 80px rgba(0,0,0,0.6)',
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h2 style={{ fontFamily: 'Syne, sans-serif', fontWeight: 700, color: '#e8e8f0', fontSize: '1.1rem' }}>
            Model Settings
          </h2>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center transition-colors"
            style={{ background: '#25252f', border: 'none', cursor: 'pointer' }}
          >
            <X size={16} color="#9090a8" />
          </button>
        </div>

        <div className="space-y-5">
          {/* Model selector */}
          <div>
            <label className="block text-xs font-medium mb-2" style={{ color: '#9090a8', fontFamily: 'Syne, sans-serif', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              Model
            </label>
            <div className="relative">
              <select
                value={localConfig.model}
                onChange={e => setLocalConfig(prev => ({ ...prev, model: e.target.value }))}
                className="w-full px-4 py-3 rounded-xl appearance-none text-sm outline-none"
                style={{
                  background: '#0a0a0f',
                  border: '1px solid rgba(255,255,255,0.08)',
                  color: '#e8e8f0',
                  fontFamily: 'Geist, sans-serif',
                  cursor: 'pointer',
                }}
              >
                {AVAILABLE_MODELS.map(m => (
                  <option key={m.id} value={m.id}>
                    {m.name} — {m.description}
                  </option>
                ))}
              </select>
              <ChevronDown size={14} color="#5a5a70" className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          {/* Max tokens */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-medium" style={{ color: '#9090a8', fontFamily: 'Syne, sans-serif', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                Max Tokens
              </label>
              <span className="text-sm font-mono" style={{ color: '#7c6af7' }}>
                {localConfig.maxTokens.toLocaleString()}
              </span>
            </div>
            <input
              type="range"
              min={256}
              max={8096}
              step={256}
              value={localConfig.maxTokens}
              onChange={e => setLocalConfig(prev => ({ ...prev, maxTokens: Number(e.target.value) }))}
              className="w-full"
              style={{ accentColor: '#7c6af7' }}
            />
            <div className="flex justify-between mt-1">
              <span className="text-xs" style={{ color: '#5a5a70' }}>256</span>
              <span className="text-xs" style={{ color: '#5a5a70' }}>8,096</span>
            </div>
          </div>

          {/* System prompt */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <label className="text-xs font-medium" style={{ color: '#9090a8', fontFamily: 'Syne, sans-serif', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                System Prompt
              </label>
              <span title="Sets Claude's behavior and context"><Info size={12} color="#5a5a70" /></span>
            </div>
            <textarea
              value={localConfig.systemPrompt}
              onChange={e => setLocalConfig(prev => ({ ...prev, systemPrompt: e.target.value }))}
              rows={4}
              placeholder="You are a helpful AI assistant..."
              className="w-full px-4 py-3 rounded-xl text-sm resize-none outline-none"
              style={{
                background: '#0a0a0f',
                border: '1px solid rgba(255,255,255,0.08)',
                color: '#e8e8f0',
                fontFamily: 'Geist, sans-serif',
                lineHeight: 1.6,
              }}
            />
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3 mt-6">
          <button
            onClick={onClose}
            className="flex-1 py-3 rounded-xl text-sm font-medium transition-colors"
            style={{
              background: '#25252f',
              border: '1px solid rgba(255,255,255,0.06)',
              color: '#9090a8',
              cursor: 'pointer',
              fontFamily: 'Syne, sans-serif',
            }}
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="flex-1 py-3 rounded-xl text-sm font-medium transition-all"
            style={{
              background: 'linear-gradient(135deg, #7c6af7, #5ad8f5)',
              border: 'none',
              color: 'white',
              cursor: 'pointer',
              fontFamily: 'Syne, sans-serif',
              fontWeight: 600,
            }}
          >
            Save Changes
          </button>
        </div>
      </div>
    </div>
  )
}
