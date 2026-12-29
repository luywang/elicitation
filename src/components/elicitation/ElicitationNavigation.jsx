import { ChevronLeft, IconButton } from '../common'
import './ElicitationNavigation.css'

export default function ElicitationNavigation({ index, total, busy, onBack, onDecline }) {
  return (
    <div className="elicitation-navigation">
      {total > 1 && <>
        <IconButton label="Previous question" className="elicitation-back" disabled={busy || !onBack} onClick={onBack}><ChevronLeft size={16} /></IconButton>
        <span className="elicitation-question-progress" aria-live="polite">{index + 1} of {total}</span>
      </>}
      <div className="elicitation-actions">
        {onDecline && <button type="button" className="elicitation-secondary" disabled={busy} onClick={onDecline}>Decline</button>}
        <button type="submit" className="elicitation-primary" disabled={busy}>{busy ? 'Submitting...' : index === total - 1 ? 'Submit' : 'Next'}</button>
      </div>
    </div>
  )
}
