import { useEffect, useRef, useState, useCallback } from 'react'
import { io } from 'socket.io-client'

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3001'

/**
 * Status values:
 *   idle       → not searching, no chat
 *   searching  → in queue, waiting for a match
 *   chatting   → paired and chatting
 *   ended      → chat ended by local user
 */

export function useChat() {
  const socketRef = useRef(null)
  const [status, setStatus] = useState('idle')
  const [messages, setMessages] = useState([])
  const [error, setError] = useState(null)
  const [connected, setConnected] = useState(false)
  const [rateLimitInfo, setRateLimitInfo] = useState(null)
  const roomIdRef = useRef(null)

  // ─── Connect on mount ───────────────────────────────────────────────────
  useEffect(() => {
    const socket = io(BACKEND_URL, {
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 5,
      reconnectionDelay: 1500,
    })

    socketRef.current = socket

    socket.on('connect', () => {
      setConnected(true)
      setError(null)
      console.log('socket connected:', socket.id)
    })

    socket.on('disconnect', () => {
      setConnected(false)
    })

    socket.on('connect_error', () => {
      setError('Unable to connect to server. Retrying…')
    })

    // ─── Match events ─────────────────────────────────────────────────────
    socket.on('waiting', () => {
      setStatus('searching')
    })

    socket.on('matched', ({ roomId }) => {
      roomIdRef.current = roomId
      setStatus('chatting')
      setMessages([]) // fresh conversation
      setRateLimitInfo(null)
    })

    socket.on('partner_disconnected', ({ reason }) => {
      const reasonText =
        reason === 'skipped' ? 'Stranger skipped to next chat.'
        : reason === 'ended' ? 'Stranger ended the chat.'
        : 'Stranger disconnected.'
      setMessages((prev) => [
        ...prev,
        { id: `sys-${Date.now()}`, system: true, content: reasonText },
      ])
      setStatus('idle')
      roomIdRef.current = null
    })

    socket.on('chat_ended', () => {
      setStatus('ended')
      roomIdRef.current = null
    })

    // ─── Message events ───────────────────────────────────────────────────
    socket.on('receive_message', (msg) => {
      setMessages((prev) => [...prev, msg])
    })

    socket.on('message_sent', (msg) => {
      setMessages((prev) => [...prev, msg])
    })

    socket.on('message_error', ({ reason, retryAfter, maxLength }) => {
      if (reason === 'rate_limit') {
        setRateLimitInfo({ retryAfter })
        setTimeout(() => setRateLimitInfo(null), retryAfter * 1000)
      } else if (reason === 'too_long') {
        setError(`Message too long (max ${maxLength} chars).`)
        setTimeout(() => setError(null), 3000)
      }
    })

    socket.on('error_event', ({ message }) => {
      setError(message)
      setTimeout(() => setError(null), 4000)
    })

    return () => {
      socket.disconnect()
    }
  }, [])

  // ─── Actions ─────────────────────────────────────────────────────────────
  const startSearch = useCallback(() => {
    if (!socketRef.current) return
    setStatus('searching')
    setMessages([])
    setError(null)
    socketRef.current.emit('join_queue')
  }, [])

  const sendMessage = useCallback((content) => {
    if (!socketRef.current || status !== 'chatting') return
    socketRef.current.emit('send_message', { content })
  }, [status])

  const skip = useCallback(() => {
    if (!socketRef.current) return
    setMessages([])
    socketRef.current.emit('skip')
    setStatus('searching')
  }, [])

  const endChat = useCallback(() => {
    if (!socketRef.current) return
    socketRef.current.emit('end_chat')
    setStatus('ended')
    roomIdRef.current = null
  }, [])

  const reset = useCallback(() => {
    setStatus('idle')
    setMessages([])
    setError(null)
    setRateLimitInfo(null)
  }, [])

  return {
    status,
    messages,
    error,
    connected,
    rateLimitInfo,
    startSearch,
    sendMessage,
    skip,
    endChat,
    reset,
  }
}
