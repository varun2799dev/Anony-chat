import React from 'react'

const dot = {
  display: 'inline-block',
  width: 8,
  height: 8,
  borderRadius: '50%',
  marginRight: 8,
}

const colors = {
  idle:      '#5a5f7a',
  searching: '#f0a500',
  chatting:  '#3ddc84',
  ended:     '#e05a5a',
  offline:   '#e05a5a',
}

const labels = {
  idle:      'Idle',
  searching: 'Searching…',
  chatting:  'Connected',
  ended:     'Chat ended',
  offline:   'Offline',
}

export default function StatusBar({ status, connected }) {
  const key = !connected ? 'offline' : status
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      fontSize: 13,
      color: '#9398b8',
      padding: '10px 20px',
      borderBottom: '1px solid var(--border)',
      background: 'var(--surface)',
    }}>
      <span style={{ ...dot, background: colors[key] }} />
      <span style={{ color: colors[key], fontWeight: 500 }}>{labels[key]}</span>
      {status === 'searching' && (
        <span style={{ marginLeft: 8 }}>Finding you a stranger…</span>
      )}
      {status === 'chatting' && (
        <span style={{ marginLeft: 8 }}>You're chatting with a stranger</span>
      )}
    </div>
  )
}
