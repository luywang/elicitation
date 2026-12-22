import { ChevronLeft, IconButton } from '../common'
import './ElicitationNavigation.css'

export default function ElicitationNavigation({ index, total, busy, onBack, onNext, onDecline, onExpand, expanded, notice }) {
  return (
    <div className="elicitation-navigation">
      <IconButton label="Previous question" className="elicitation-back" disabled={busy || !onBack} onClick={onBack}><ChevronLeft size={16} /></IconButton>
      <span className="elicitation-question-progress" aria-live="polite">{index + 1} of {total}</span>
      {notice && <span className="elicitation-submit-notice">{notice}</span>}
      <div className="elicitation-actions">
        {onDecline && <button type="button" className="elicitation-secondary" disabled={busy} onClick={onDecline}>Decline</button>}
        <button type={onNext ? 'button' : 'submit'} className="elicitation-primary" disabled={busy} onClick={onNext}>{busy ? 'Submitting...' : index === total - 1 ? 'Submit' : 'Next'}</button>
        {onExpand && <button className="elicitation-link" type="button" disabled={busy} onClick={onExpand}>{expanded ? 'Collapse form' : 'Expand form'}</button>}
      </div>
    </div>
  )
}
