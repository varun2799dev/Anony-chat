import React, { useState, useRef, useCallback } from 'react'

const MAX_LENGTH = 500

export default function MessageInput({ onSend, disabled, rateLimitInfo }) {
  const [text, setText] = useState('')
  const textareaRef = useRef(null)

  const charsLeft = MAX_LENGTH - text.length
  const overLimit = charsLeft < 0
  const isEmpty = text.trim().length === 0

  const handleSend = useCallback(() => {
    if (disabled || isEmpty || overLimit || rateLimitInfo) return
    onSend(text.trim())
    setText('')
    textareaRef.current?.focus()
  }, [disabled, isEmpty, overLimit, rateLimitInfo, onSend, text])

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const charsColor =
    charsLeft < 0 ? '#e05a5a'
    : charsLeft < 50 ? '#f0a500'
    : 'var(--text-muted)'

  return (
    <div style={{
      borderTop: '1px solid var(--border)',
      background: 'var(--surface)',
      padding: '12px 16px',
    }}>
      {rateLimitInfo && (
        <div style={{
          background: '#2a1a1a',
          border: '1px solid #e05a5a44',
          color: '#e05a5a',
          borderRadius: 8,
          padding: '6px 12px',
          fontSize: 13,
          marginBottom: 8,
        }}>
          ⚠ Slow down — retry in {rateLimitInfo.retryAfter}s
        </div>
      )}

      <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end' }}>
        <div style={{ flex: 1, position: 'relative' }}>
          <textarea
            ref={textareaRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={disabled}
            placeholder={disabled ? 'Connect to start chatting…' : 'Type a message… (Enter to send)'}
            rows={1}
            style={{
              width: '100%',
              resize: 'none',
              background: 'var(--surface2)',
              border: `1px solid ${overLimit ? '#e05a5a' : 'var(--border)'}`,
              borderRadius: 10,
              color: 'var(--text-primary)',
              padding: '10px 14px',
              paddingBottom: 26,
              outline: 'none',
              lineHeight: 1.5,
              maxHeight: 120,
              overflowY: 'auto',
              transition: 'border-color 0.15s',
            }}
            onInput={(e) => {
              e.target.style.height = 'auto'
              e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px'
            }}
          />
          <span style={{
            position: 'absolute',
            bottom: 7,
            right: 10,
            fontSize: 11,
            color: charsColor,
            pointerEvents: 'none',
            transition: 'color 0.15s',
          }}>
            {charsLeft}
          </span>
        </div>

        <button
          onClick={handleSend}
          disabled={disabled || isEmpty || overLimit || !!rateLimitInfo}
          style={{
            background: 'var(--accent)',
            color: '#fff',
            padding: '10px 18px',
            borderRadius: 10,
            flexShrink: 0,
            alignSelf: 'flex-end',
            marginBottom: 1,
          }}
          onMouseOver={(e) => { if (!e.currentTarget.disabled) e.currentTarget.style.background = 'var(--accent-hover)' }}
          onMouseOut={(e) => { e.currentTarget.style.background = 'var(--accent)' }}
        >
          Send
        </button>
      </div>
    </div>
  )
}
