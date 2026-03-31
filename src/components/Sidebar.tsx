import React from 'react'
import { Plus, MessageSquare, Trash2, ChevronLeft, ChevronRight } from 'lucide-react'

export interface ConversationSummary {
  id: string
  title: string
  createdAt: Date
  messageCount: number
}

interface SidebarProps {
  conversations: ConversationSummary[]
  activeId: string | null
  onSelect: (id: string) => void
  onNew: () => void
  onDelete: (id: string) => void
  collapsed: boolean
  onToggle: () => void
}

export function Sidebar({
  conversations,
  activeId,
  onSelect,
  onNew,
  onDelete,
  collapsed,
  onToggle,
}: SidebarProps) {
  return (
    <div
      className="flex flex-col h-full transition-all duration-300 relative"
      style={{
        width: collapsed ? '60px' : '240px',
        background: '#111118',
        borderRight: '1px solid rgba(255,255,255,0.05)',
        flexShrink: 0,
      }}
    >
      {/* Toggle button */}
      <button
        onClick={onToggle}
        className="absolute -right-3 top-5 w-6 h-6 rounded-full flex items-center justify-center z-10 transition-colors"
        style={{
          background: '#25252f',
          border: '1px solid rgba(255,255,255,0.08)',
          cursor: 'pointer',
        }}
        title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      >
        {collapsed ? (
          <ChevronRight size={12} color="#9090a8" />
        ) : (
          <ChevronLeft size={12} color="#9090a8" />
        )}
      </button>

      {/* Logo area */}
      <div
        className="flex items-center gap-3 px-4 py-4"
        style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}
      >
        <div
          className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{ background: 'linear-gradient(135deg, #7c6af7, #5ad8f5)' }}
        >
          <span style={{ fontFamily: 'Syne, sans-serif', fontWeight: 800, fontSize: '14px', color: 'white' }}>
            α
          </span>
        </div>
        {!collapsed && (
          <div>
            <p style={{ fontFamily: 'Syne, sans-serif', fontWeight: 700, fontSize: '13px', color: '#e8e8f0' }}>
              AlphaMetricX
            </p>
            <p style={{ fontSize: '10px', color: '#5a5a70' }}>AI Playground</p>
          </div>
        )}
      </div>

      {/* New chat button */}
      <div className="px-3 py-3">
        <button
          onClick={onNew}
          className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl transition-all text-sm"
          style={{
            background: 'rgba(124, 106, 247, 0.12)',
            border: '1px solid rgba(124, 106, 247, 0.25)',
            color: '#a89afa',
            cursor: 'pointer',
            fontFamily: 'Syne, sans-serif',
            fontWeight: 600,
            justifyContent: collapsed ? 'center' : 'flex-start',
          }}
          title="New conversation"
        >
          <Plus size={15} />
          {!collapsed && <span>New Chat</span>}
        </button>
      </div>

      {/* Conversations list */}
      <div className="flex-1 overflow-y-auto px-2 pb-4 space-y-1">
        {!collapsed && conversations.length === 0 && (
          <p className="text-xs text-center mt-4 px-4" style={{ color: '#3a3a50' }}>
            No conversations yet. Start chatting!
          </p>
        )}

        {conversations.map(conv => (
          <div
            key={conv.id}
            className="group flex items-center gap-2 rounded-xl px-3 py-2.5 cursor-pointer transition-all relative"
            onClick={() => onSelect(conv.id)}
            style={{
              background: activeId === conv.id ? 'rgba(124, 106, 247, 0.15)' : 'transparent',
              border: `1px solid ${activeId === conv.id ? 'rgba(124, 106, 247, 0.25)' : 'transparent'}`,
              justifyContent: collapsed ? 'center' : 'flex-start',
            }}
            title={collapsed ? conv.title : undefined}
          >
            <MessageSquare
              size={14}
              color={activeId === conv.id ? '#7c6af7' : '#5a5a70'}
              className="flex-shrink-0"
            />

            {!collapsed && (
              <>
                <div className="flex-1 min-w-0">
                  <p
                    className="text-xs truncate"
                    style={{
                      color: activeId === conv.id ? '#e8e8f0' : '#9090a8',
                      fontFamily: 'Geist, sans-serif',
                    }}
                  >
                    {conv.title}
                  </p>
                  <p className="text-xs" style={{ color: '#3a3a50' }}>
                    {conv.messageCount} msg
                  </p>
                </div>

                <button
                  onClick={e => {
                    e.stopPropagation()
                    onDelete(conv.id)
                  }}
                  className="opacity-0 group-hover:opacity-100 p-1 rounded-lg transition-all flex-shrink-0"
                  style={{ background: 'transparent', border: 'none', cursor: 'pointer' }}
                  title="Delete conversation"
                >
                  <Trash2 size={12} color="#f55a6a" />
                </button>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
