import { useState } from 'react'
import { sfx } from '../lib/sfx'
import { useUi } from '../store/ui'
import { Btn, Modal } from './ui'

function makeQ() {
  const a = 3 + Math.floor(Math.random() * 7)
  const b = 3 + Math.floor(Math.random() * 7)
  return { a, b, ans: a * b }
}

export function ParentGateBody({ onPass, onCancel, hint = '请家长完成下面的题目' }: { onPass: () => void; onCancel?: () => void; hint?: string }) {
  const unlock = useUi((s) => s.unlockParent)
  const [q, setQ] = useState(makeQ)
  const [typed, setTyped] = useState('')
  const [bad, setBad] = useState(false)

  const press = (d: string) => {
    sfx('tap')
    setBad(false)
    if (d === '⌫') return setTyped((t) => t.slice(0, -1))
    if (d === 'OK') {
      if (Number(typed) === q.ans) {
        unlock(10)
        onPass()
      } else {
        sfx('wrong')
        setBad(true)
        setTyped('')
        setQ(makeQ())
      }
      return
    }
    setTyped((t) => (t.length >= 3 ? t : t + d))
  }

  return (
    <div className="gate">
      <div className="emoji" style={{ fontSize: '3rem' }}>
        👨‍👩‍👧
      </div>
      <h2>家长专区</h2>
      <p className="muted small">{hint}</p>
      <div className="q">
        {q.a} × {q.b} = ?
      </div>
      <div className={`typed${bad ? ' bad' : ''}`} aria-live="polite">
        {typed || (bad ? '再算算' : '\u00a0')}
      </div>
      <div className="keypad">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', 'OK'].map((d) => (
          <button key={d} type="button" className={d === 'OK' ? 'ok' : ''} onClick={() => press(d)} aria-label={d === '⌫' ? '删除' : d === 'OK' ? '确定' : d}>
            {d}
          </button>
        ))}
      </div>
      {onCancel && (
        <Btn className="ghost" size="sm" onClick={onCancel}>
          返回
        </Btn>
      )}
    </div>
  )
}

export function ParentGate({ onPass, onClose, hint }: { onPass: () => void; onClose: () => void; hint?: string }) {
  return (
    <Modal onClose={onClose} className="gate-modal">
      <ParentGateBody onPass={onPass} onCancel={onClose} hint={hint} />
    </Modal>
  )
}
