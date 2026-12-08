import { useState } from 'react'
import { sfx } from '../lib/sfx'
import { useUi } from '../store/ui'
import { Icon, Pic } from './art'
import { Btn, Modal } from './ui'

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', 'ok'] as const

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
    setBad(false)
    if (d === 'del') {
      sfx('tick')
      return setTyped((t) => t.slice(0, -1))
    }
    if (d === 'ok') {
      if (Number(typed) === q.ans) {
        sfx('unlock')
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
    sfx('tap')
    setTyped((t) => (t.length >= 3 ? t : t + d))
  }

  return (
    <div className="gate">
      <div className="gate-pic" aria-hidden="true">
        <Pic e="👨‍👩‍👧" style={{ fontSize: '3.4rem' }} />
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
        {KEYS.map((d) => (
          <button
            key={d}
            type="button"
            className={d === 'ok' ? 'ok' : d === 'del' ? 'del' : ''}
            data-sfx="none"
            onClick={() => press(d)}
            aria-label={d === 'del' ? '删除' : d === 'ok' ? '确定' : d}
          >
            {d === 'del' ? <Icon name="backspace-bold" /> : d === 'ok' ? <Icon name="check-bold" /> : d}
          </button>
        ))}
      </div>
      {onCancel && (
        <Btn className="ghost" size="sm" sound="back" onClick={onCancel}>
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
