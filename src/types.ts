export interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
  inputMode?: 'voice' | 'text'
}

export interface ModelConfig {
  model: string
  maxTokens: number
  temperature: number
  systemPrompt: string
}

export interface ConversationStats {
  totalMessages: number
  totalTokens: number
  voiceMessages: number
}
