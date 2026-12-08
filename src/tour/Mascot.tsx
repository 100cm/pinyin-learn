import { Pic } from '../components/art'

/** 熊猫站长: the panda station master in a metro cap who leads tours and how-to cards. */
export function Mascot({ big = false, talking = false, className = '' }: { big?: boolean; talking?: boolean; className?: string }) {
  return (
    <span className={`mascot${big ? ' big' : ''}${talking ? ' talking' : ''} ${className}`} aria-hidden="true">
      <span className="mascot-head">
        <Pic e="🐼" className="mascot-panda" />
        <svg className="mascot-cap" viewBox="0 0 100 62">
          <path d="M12 40 C8 18 30 4 50 4 C70 4 92 18 88 40 Z" fill="#27407c" />
          <path d="M26 20 C34 12 44 9 56 9" fill="none" stroke="#4867b0" strokeWidth="5" strokeLinecap="round" />
          <rect x="11" y="35" width="78" height="11" rx="4" fill="#e4002b" />
          <path d="M16 45 C30 60 70 60 84 45 Z" fill="#1d2233" />
          <circle cx="50" cy="25" r="8" fill="#ffc93c" stroke="#d99a00" strokeWidth="2.5" />
        </svg>
      </span>
      {big && <Pic e="👋" className="mascot-wave" />}
    </span>
  )
}
