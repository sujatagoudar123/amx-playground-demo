import Anthropic from '@anthropic-ai/sdk'
import type { ModelConfig } from '../types'

export const AVAILABLE_MODELS = [
  { id: 'claude-sonnet-4-20250514', name: 'Claude Sonnet 4', description: 'Smartest, latest' },
  { id: 'claude-haiku-4-5-20251001', name: 'Claude Haiku 4.5', description: 'Fast & efficient' },
] as const

export const DEFAULT_CONFIG: ModelConfig = {
  model: 'claude-sonnet-4-20250514',
  maxTokens: 2048,
  temperature: 1,
  systemPrompt:
    (import.meta.env.VITE_SYSTEM_PROMPT as string) ||
    'You are a helpful, intelligent AI assistant for AlphaMetricX — a PR intelligence platform. Help with analysis, writing, research, and answering questions. Be concise and clear.',
}

export async function streamChatResponse(
  messages: Array<{ role: 'user' | 'assistant'; content: string }>,
  config: ModelConfig,
  apiKey: string,
  onChunk: (text: string) => void,
  onDone: () => void,
  onError: (error: string) => void,
  signal?: AbortSignal
) {
  if (!apiKey || apiKey === 'sk-ant-your-key-here') {
    onError(
      'No API key configured. Set VITE_ANTHROPIC_API_KEY in Amplify environment variables, or enter your key in the banner above.'
    )
    return
  }

  try {
    const client = new Anthropic({
      apiKey,
      dangerouslyAllowBrowser: true,
    })

    const stream = await client.messages.stream({
      model: config.model,
      max_tokens: config.maxTokens,
      system: config.systemPrompt,
      messages,
    })

    for await (const chunk of stream) {
      if (signal?.aborted) break

      if (
        chunk.type === 'content_block_delta' &&
        chunk.delta.type === 'text_delta'
      ) {
        onChunk(chunk.delta.text)
      }
    }

    if (!signal?.aborted) onDone()
  } catch (err: unknown) {
    if (signal?.aborted) return
    if (err instanceof Error) {
      if (err.message.includes('401') || err.message.includes('authentication')) {
        onError('Invalid API key. Please check your VITE_ANTHROPIC_API_KEY value.')
      } else if (err.message.includes('429')) {
        onError('Rate limit reached. Please wait a moment and try again.')
      } else if (err.message.includes('overloaded')) {
        onError('Claude is overloaded right now. Please try again shortly.')
      } else {
        onError(`Error: ${err.message}`)
      }
    } else {
      onError('An unexpected error occurred. Please try again.')
    }
  }
}
