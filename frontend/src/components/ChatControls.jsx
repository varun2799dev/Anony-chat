import React from 'react'

const btn = {
  base: {
    fontSize: 14,
    fontWeight: 500,
    padding: '11px 24px',
    borderRadius: 10,
    border: 'none',
    cursor: 'pointer',
    transition: 'background 0.15s, transform 0.1s',
  },
  primary: {
    background: 'var(--accent)',
    color: '#fff',
  },
  danger: {
    background: 'transparent',
    color: 'var(--accent-danger)',
    border: '1px solid var(--accent-danger)',
  },
  secondary: {
    background: 'var(--surface2)',
    color: 'var(--text-secondary)',
    border: '1px solid var(--border)',
  },
}

function Btn({ style, children, ...props }) {
  return (
    <button
      style={{ ...btn.base, ...style }}
      onMouseOver={(e) => { if (!props.disabled) e.currentTarget.style.opacity = '0.85' }}
      onMouseOut={(e) => { e.currentTarget.style.opacity = '1' }}
      {...props}
    >
      {children}
    </button>
  )
}

export default function ChatControls({ status, onStart, onSkip, onEnd, onReset, connected }) {
  return (
    <div style={{
      display: 'flex',
      gap: 10,
      padding: '14px 20px',
      borderTop: '1px solid var(--border)',
      background: 'var(--surface)',
      justifyContent: 'center',
      flexWrap: 'wrap',
    }}>
      {status === 'idle' && (
        <Btn style={btn.primary} onClick={onStart} disabled={!connected}>
          🎲 Start Chatting
        </Btn>
      )}

      {status === 'searching' && (
        <Btn style={btn.secondary} onClick={onReset}>
          ✕ Cancel Search
        </Btn>
      )}

      {status === 'chatting' && (
        <>
          <Btn style={btn.secondary} onClick={onSkip}>
            ⏭ Next Stranger
          </Btn>
          <Btn style={btn.danger} onClick={onEnd}>
            ✕ End Chat
          </Btn>
        </>
      )}

      {status === 'ended' && (
        <>
          <Btn style={btn.primary} onClick={onStart} disabled={!connected}>
            🎲 New Chat
          </Btn>
          <Btn style={btn.secondary} onClick={onReset}>
            Back to Start
          </Btn>
        </>
      )}
    </div>
  )
}
