import React, { useEffect, useRef } from 'react'

function SystemMessage({ content }) {
  return (
    <div style={{
      textAlign: 'center',
      margin: '12px 0',
    }}>
      <span style={{
        display: 'inline-block',
        background: 'var(--surface2)',
        color: 'var(--text-muted)',
        fontSize: 12,
        padding: '4px 14px',
        borderRadius: 20,
        border: '1px solid var(--border)',
      }}>
        {content}
      </span>
    </div>
  )
}

function Message({ msg }) {
  if (msg.system) return <SystemMessage content={msg.content} />

  const isMine = msg.isMine

  return (
    <div style={{
      display: 'flex',
      justifyContent: isMine ? 'flex-end' : 'flex-start',
      marginBottom: 6,
    }}>
      <div style={{
        maxWidth: '72%',
        padding: '10px 14px',
        borderRadius: isMine ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
        background: isMine ? 'var(--msg-mine)' : 'var(--msg-theirs)',
        color: isMine ? '#fff' : 'var(--text-primary)',
        fontSize: 15,
        lineHeight: 1.5,
        wordBreak: 'break-word',
        border: isMine ? 'none' : '1px solid var(--border)',
      }}>
        {msg.content}
      </div>
    </div>
  )
}

function TypingPlaceholder() {
  return (
    <div style={{ display: 'flex', justifyContent: 'flex-start', marginBottom: 6 }}>
      <div style={{
        padding: '10px 16px',
        borderRadius: '18px 18px 18px 4px',
        background: 'var(--msg-theirs)',
        border: '1px solid var(--border)',
        display: 'flex',
        gap: 4,
        alignItems: 'center',
      }}>
        {[0, 1, 2].map(i => (
          <span key={i} style={{
            width: 7,
            height: 7,
            borderRadius: '50%',
            background: 'var(--text-muted)',
            display: 'inline-block',
            animation: `bounce 1.2s ease-in-out ${i * 0.2}s infinite`,
          }} />
        ))}
      </div>
    </div>
  )
}

export default function MessageList({ messages, status }) {
  const bottomRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const isEmpty = messages.length === 0

  return (
    <div style={{
      flex: 1,
      overflowY: 'auto',
      padding: '16px 20px',
      display: 'flex',
      flexDirection: 'column',
    }}>
      {/* Bounce keyframes injected once */}
      <style>{`
        @keyframes bounce {
          0%, 60%, 100% { transform: translateY(0); }
          30% { transform: translateY(-5px); }
        }
      `}</style>

      {isEmpty && status === 'chatting' && (
        <div style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'var(--text-muted)',
          fontSize: 14,
        }}>
          Say hello to your stranger 👋
        </div>
      )}

      {isEmpty && status === 'searching' && (
        <div style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 14,
          color: 'var(--text-muted)',
          fontSize: 14,
        }}>
          <div style={{ fontSize: 32 }}>🔍</div>
          <div>Looking for someone to chat with…</div>
          <div style={{ display: 'flex', gap: 6 }}>
            {[0, 1, 2].map(i => (
              <span key={i} style={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                background: 'var(--accent)',
                display: 'inline-block',
                animation: `bounce 1.2s ease-in-out ${i * 0.2}s infinite`,
              }} />
            ))}
          </div>
        </div>
      )}

      {messages.map((msg) => (
        <Message key={msg.id} msg={msg} />
      ))}

      <div ref={bottomRef} />
    </div>
  )
}
