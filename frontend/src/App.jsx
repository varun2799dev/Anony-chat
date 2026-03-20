import React from 'react'
import { useChat } from './hooks/useChat'
import StatusBar from './components/StatusBar'
import MessageList from './components/MessageList'
import MessageInput from './components/MessageInput'
import ChatControls from './components/ChatControls'

export default function App() {
  const {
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
  } = useChat()

  const showInput = status === 'chatting'

  return (
    <div style={{
      height: '100dvh',
      display: 'flex',
      flexDirection: 'column',
      maxWidth: 720,
      margin: '0 auto',
      background: 'var(--bg)',
    }}>
      {/* Header */}
      <header style={{
        padding: '14px 20px',
        borderBottom: '1px solid var(--border)',
        background: 'var(--surface)',
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        flexShrink: 0,
      }}>
        <span style={{ fontSize: 22 }}>💬</span>
        <div>
          <div style={{ fontWeight: 600, fontSize: 16, color: 'var(--text-primary)' }}>
            AnonChat
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            Anonymous · No signup · No logging
          </div>
        </div>
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{
            width: 8,
            height: 8,
            borderRadius: '50%',
            background: connected ? '#3ddc84' : '#e05a5a',
            display: 'inline-block',
          }} />
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            {connected ? 'Connected' : 'Offline'}
          </span>
        </div>
      </header>

      {/* Status bar */}
      <StatusBar status={status} connected={connected} />

      {/* Error banner */}
      {error && (
        <div style={{
          background: '#2a1a1a',
          borderBottom: '1px solid #e05a5a44',
          color: '#e05a5a',
          padding: '8px 20px',
          fontSize: 13,
          flexShrink: 0,
        }}>
          ⚠ {error}
        </div>
      )}

      {/* Landing screen when idle */}
      {status === 'idle' && messages.length === 0 ? (
        <div style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 20,
          padding: 32,
          textAlign: 'center',
        }}>
          <div style={{ fontSize: 56 }}>🎲</div>
          <h1 style={{ fontSize: 24, fontWeight: 600, color: 'var(--text-primary)' }}>
            Chat with a random stranger
          </h1>
          <p style={{ color: 'var(--text-secondary)', maxWidth: 360, lineHeight: 1.7 }}>
            No account needed. You'll be paired with someone random.
            Either of you can skip or end the chat at any time.
          </p>
          <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', justifyContent: 'center', marginTop: 8 }}>
            {[
              ['🕵️', 'Fully anonymous'],
              ['⚡', 'Instant matching'],
              ['🔒', 'No chat history'],
            ].map(([icon, label]) => (
              <div key={label} style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                color: 'var(--text-muted)',
                fontSize: 13,
              }}>
                <span>{icon}</span><span>{label}</span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* Chat area */
        <MessageList messages={messages} status={status} />
      )}

      {/* Message input (only while chatting) */}
      {showInput && (
        <MessageInput
          onSend={sendMessage}
          disabled={status !== 'chatting'}
          rateLimitInfo={rateLimitInfo}
        />
      )}

      {/* Action buttons */}
      <ChatControls
        status={status}
        onStart={startSearch}
        onSkip={skip}
        onEnd={endChat}
        onReset={reset}
        connected={connected}
      />
    </div>
  )
}
