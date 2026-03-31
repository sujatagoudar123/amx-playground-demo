import { useState, useRef, useCallback, useEffect } from 'react'

export type VoiceState = 'idle' | 'listening' | 'processing' | 'error' | 'unsupported'

interface UseVoiceRecognitionOptions {
  onResult: (transcript: string) => void
  onError?: (error: string) => void
  language?: string
  continuous?: boolean
}

export function useVoiceRecognition({
  onResult,
  onError,
  language = 'en-US',
  continuous = false,
}: UseVoiceRecognitionOptions) {
  const [state, setState] = useState<VoiceState>('idle')
  const [transcript, setTranscript] = useState('')
  const [interimTranscript, setInterimTranscript] = useState('')
  const recognitionRef = useRef<SpeechRecognition | null>(null)
  const isSupported = typeof window !== 'undefined' &&
    ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)

  useEffect(() => {
    if (!isSupported) {
      setState('unsupported')
    }
    return () => {
      recognitionRef.current?.abort()
    }
  }, [isSupported])

  const start = useCallback(() => {
    if (!isSupported) {
      setState('unsupported')
      onError?.('Speech recognition is not supported in this browser.')
      return
    }

    if (state === 'listening') return

    const SpeechRecognitionAPI =
      window.SpeechRecognition || window.webkitSpeechRecognition
    const recognition = new SpeechRecognitionAPI()

    recognition.lang = language
    recognition.continuous = continuous
    recognition.interimResults = true
    recognition.maxAlternatives = 1

    recognition.onstart = () => {
      setState('listening')
      setTranscript('')
      setInterimTranscript('')
    }

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let finalText = ''
      let interimText = ''

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i]
        if (result.isFinal) {
          finalText += result[0].transcript
        } else {
          interimText += result[0].transcript
        }
      }

      if (finalText) {
        setTranscript(prev => prev + finalText)
      }
      setInterimTranscript(interimText)
    }

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      setState('error')
      const errorMessages: Record<string, string> = {
        'not-allowed': 'Microphone access denied. Please allow microphone permissions.',
        'no-speech': 'No speech detected. Please try again.',
        'network': 'Network error. Please check your connection.',
        'aborted': 'Voice recognition was aborted.',
      }
      onError?.(errorMessages[event.error] || `Voice error: ${event.error}`)
      setTimeout(() => setState('idle'), 2000)
    }

    recognition.onend = () => {
      setInterimTranscript('')
      // Get the final accumulated transcript
      setTranscript(prev => {
        if (prev.trim()) {
          onResult(prev.trim())
        }
        return ''
      })
      if (state !== 'error') {
        setState('idle')
      }
    }

    recognitionRef.current = recognition as unknown as SpeechRecognition
    recognition.start()
  }, [isSupported, state, language, continuous, onResult, onError])

  const stop = useCallback(() => {
    recognitionRef.current?.stop()
    setState('idle')
  }, [])

  const abort = useCallback(() => {
    recognitionRef.current?.abort()
    setTranscript('')
    setInterimTranscript('')
    setState('idle')
  }, [])

  return {
    state,
    transcript,
    interimTranscript,
    isSupported,
    start,
    stop,
    abort,
    isListening: state === 'listening',
  }
}
