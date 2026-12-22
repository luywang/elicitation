import { useEffect, useRef, useState } from 'react'
import { contacts } from '../../data'
import { Avatar, Check, CheckCircle, Clock, Close, IconButton, Lock, PrivateDisclaimer } from '../common'
import ConversationalChoices from './ConversationalChoices'
import ElicitationNavigation from './ElicitationNavigation'
import { getFieldOptions } from './requestModel'
import './ElicitationCard.css'

const labels = {
  pending: 'Waiting for your input',
  submitting: 'Submitting your input',
  waiting: 'Waiting for you to finish on the website',
  checking: 'Checking with the demo server',
  resuming: 'Input received. Agent is continuing',
  completed: 'Input submitted',
  declined: 'Request declined',
  canceled: 'Request canceled',
  expired: 'Request expired',
  failed: 'Could not submit this request',
}

function WebsiteSimulation({ scenario, onAction }) {
  const dialogRef = useRef(null)
  useEffect(() => {
    const dialog = dialogRef.current
    const returnTarget = dialog.closest('.elicitation-card')
    dialog.showModal()
    return () => {
      dialog.close()
      if (returnTarget?.isConnected) returnTarget.focus()
    }
  }, [])

  return (
    <dialog
      ref={dialogRef}
      className="elicitation-browser"
      aria-labelledby="website-demo-title"
      aria-describedby="website-demo-description"
      onCancel={event => { event.preventDefault(); onAction('return') }}
      onKeyDown={event => event.stopPropagation()}
    >
      <div className="elicitation-browser-bar"><Lock size={14} /> Simulated browser <span>No external navigation</span></div>
      <div className="elicitation-browser-body">
        <Avatar contact={contacts.find(contact => contact.id === scenario.agentId)} size={40} />
        <h2 id="website-demo-title">Connect GitHub</h2>
        <p id="website-demo-description">In the product, this step opens in your system browser, outside Teams. This local demo does not sign in, request credentials, or connect an account.</p>
        <div className="elicitation-url">{scenario.url}</div>
        <p>Simulate completing the website step. Teams will continue automatically when the demo server confirms your connection.</p>
        <div className="elicitation-actions">
          <button type="button" className="elicitation-primary" onClick={() => onAction('connect')}>Simulate connection</button>
          <button type="button" className="elicitation-secondary" onClick={() => onAction('return')}>Return without connecting</button>
        </div>
      </div>
    </dialog>
  )
}

export default function ElicitationCard({ scenario, request, dispatch, expanded, onExpand, fieldStyle = 'dropdown', autoFocus = true, sequence, showSender = false }) {
  const cardRef = useRef(null)
  const reviewRef = useRef(null)
  const wasReviewing = useRef(false)
  const [reviewedRequest, setReviewedRequest] = useState(null)
  const agent = contacts.find(contact => contact.id === scenario.agentId)
  const { phase, values, errors } = request
  const reviewKey = `${scenario.id}:${request.revision}`
  const reviewingPrevious = reviewedRequest === reviewKey && phase === 'pending' && !!sequence?.previousSummary
  const onPreviousRequest = sequence?.previousSummary ? () => setReviewedRequest(reviewKey) : undefined
  const terminal = ['completed', 'declined', 'canceled', 'expired', 'resuming'].includes(phase)
  const busy = ['submitting', 'checking', 'resuming'].includes(phase)
  const canCancel = ['pending', 'waiting', 'failed'].includes(phase)
  const needsInput = ['pending', 'waiting'].includes(phase)
  const action = type => dispatch({ id: scenario.id, type })
  const status = scenario.mode === 'url' && phase === 'completed'
    ? 'Website step confirmed'
    : phase === 'waiting' && request.connected ? 'Waiting for server confirmation' : labels[phase]

  useEffect(() => {
    if (autoFocus && phase !== 'pending') cardRef.current?.focus({ preventScroll: true })
  }, [phase, autoFocus])

  useEffect(() => {
    const firstError = Object.keys(errors).find(key => errors[key])
    if (firstError) document.getElementById(`${scenario.id}-${firstError}`)?.focus()
  }, [errors, scenario.id])

  useEffect(() => {
    if (reviewingPrevious) reviewRef.current?.focus({ preventScroll: true })
    else if (wasReviewing.current && phase === 'pending') cardRef.current?.querySelector('form fieldset')?.focus({ preventScroll: true })
    wasReviewing.current = reviewingPrevious
  }, [reviewingPrevious, phase])

  const url = scenario.url ? new URL(scenario.url) : null
  const urlPrefix = url ? `${url.protocol}//` : ''
  const urlSuffix = url ? `${url.pathname}${url.search}${url.hash}` : ''

  return (
    <section
      ref={cardRef}
      id={`elicitation-${scenario.id}`}
      className={`elicitation-card ${showSender ? 'elicitation-card-panel' : ''} ${needsInput ? 'elicitation-card-awaiting' : ''} ${terminal ? 'elicitation-compact' : ''}`}
      aria-label={`${agent.name}: ${scenario.requestLabel ? `${scenario.requestLabel}. ` : ''}${status}`}
      tabIndex={-1}
      onKeyDown={event => {
        if (event.key === 'Escape' && canCancel) {
          event.preventDefault()
          event.stopPropagation()
          action('cancel')
        }
      }}
    >
      <div className="elicitation-host-header">
        <div className="elicitation-identity">
          {showSender && <div className="elicitation-sender"><Avatar contact={agent} size={24} /><span>{agent.name}</span></div>}
          {(needsInput || scenario.isPrivate) && <div className="elicitation-privacy"><PrivateDisclaimer text="Only you can see this message" /></div>}
        </div>
        {canCancel && <IconButton label="Dismiss request" className="elicitation-close" onClick={() => action('cancel')}><Close /></IconButton>}
      </div>
      <div className={`elicitation-status ${needsInput ? 'elicitation-status-pending' : ''} ${phase === 'failed' ? 'elicitation-status-error' : ''}`} role="status" aria-live="polite" aria-atomic="true">
        {phase === 'completed' ? <CheckCircle size={16} /> : <Clock size={16} />}
        <span>{status}<span className="elicitation-server"> · {scenario.server}</span></span>
        {busy && <span className="elicitation-progress" aria-hidden="true" />}
      </div>
      {!terminal && (
        <div className="elicitation-content">
          <p className="elicitation-question">{reviewingPrevious ? 'Review your previously submitted answer.' : scenario.message}</p>
          {reviewingPrevious && (
            <>
              <div ref={reviewRef} className="elicitation-previous-answer" role="group" aria-label="Previously submitted answer" tabIndex={-1}>
                <p>{sequence.previousSummary}</p>
                <p className="elicitation-help">Submitted and read-only. Next returns to the pending question.</p>
              </div>
              <div className="elicitation-controls">
                <ElicitationNavigation
                  index={sequence.index - 1}
                  total={sequence.total}
                  onNext={() => setReviewedRequest(null)}
                  onExpand={onExpand}
                  expanded={expanded}
                />
              </div>
            </>
          )}
          {scenario.mode === 'form' && phase !== 'failed' && !reviewingPrevious && (
            fieldStyle === 'conversational' ? (
              <ConversationalChoices
                key={`${scenario.id}:${request.revision}`}
                scenario={scenario}
                request={request}
                dispatch={dispatch}
                busy={busy}
                expanded={expanded}
                onExpand={onExpand}
                sequence={sequence}
                onPreviousRequest={onPreviousRequest}
              />
            ) : (
            <form noValidate onSubmit={event => { event.preventDefault(); action('submit') }}>
              <fieldset disabled={busy} tabIndex={-1}>
                <legend className="elicitation-sr-only">Details requested by {agent.name}</legend>
                {Object.entries(scenario.schema.properties).map(([key, field]) => {
                  const id = `${scenario.id}-${key}`
                  const required = scenario.schema.required.includes(key)
                  const descriptionId = [field.description && `${id}-help`, errors[key] && `${id}-error`].filter(Boolean).join(' ') || undefined
                  const fieldLabel = <>{field.title} {required && <span className="elicitation-required">*</span>}</>
                  const suggestions = getFieldOptions(scenario, key)
                  const options = !field.enum && values[key] && !suggestions.includes(values[key])
                    ? [...suggestions, values[key]]
                    : suggestions
                  const changeValue = value => dispatch({ id: scenario.id, type: 'edit', key, value })
                  return (
                    <div className="elicitation-field" key={key}>
                      {fieldStyle === 'dropdown' ? (
                        <>
                          <label htmlFor={id}>{fieldLabel}</label>
                          <select
                            id={id}
                            name={key}
                            value={values[key] || ''}
                            required={required}
                            aria-invalid={!!errors[key]}
                            aria-describedby={descriptionId}
                            onChange={event => changeValue(event.target.value)}
                          >
                            <option value="">Select {field.title.toLowerCase()}</option>
                            {options.map(option => <option key={option} value={option}>{option}</option>)}
                          </select>
                        </>
                      ) : (
                        <fieldset className="elicitation-choice-field" aria-describedby={descriptionId} aria-invalid={!!errors[key]}>
                          <legend>{fieldLabel}</legend>
                          <div className={`elicitation-choices elicitation-choices-${fieldStyle}`}>
                            {options.map((option, index) => (
                              <label className={`elicitation-choice ${fieldStyle === 'chips' ? 'elicitation-choice-chip' : ''}`} key={option}>
                                <input
                                  id={index === 0 ? id : `${id}-${index}`}
                                  className={fieldStyle === 'chips' ? 'elicitation-sr-only' : undefined}
                                  type="radio"
                                  name={`${scenario.id}-${key}`}
                                  value={option}
                                  checked={values[key] === option}
                                  required={required}
                                  aria-invalid={!!errors[key]}
                                  aria-describedby={descriptionId}
                                  onChange={event => changeValue(event.target.value)}
                                />
                                {fieldStyle === 'chips' && <Check size={12} />}
                                <span>{option}</span>
                              </label>
                            ))}
                          </div>
                        </fieldset>
                      )}
                      {field.description && <span id={`${id}-help`} className="elicitation-help">{field.description}</span>}
                      {errors[key] && <span id={`${id}-error`} className="elicitation-field-error">{errors[key]}</span>}
                    </div>
                  )
                })}
              </fieldset>
              <div className="elicitation-controls">
                {sequence ? (
                  <ElicitationNavigation
                    index={sequence.index}
                    total={sequence.total}
                    busy={busy}
                    onBack={onPreviousRequest}
                    onDecline={() => action('decline')}
                    onExpand={onExpand}
                    expanded={expanded}
                    notice={scenario.nextRequestId ? 'Next submits this answer.' : undefined}
                  />
                ) : <div className="elicitation-actions">
                  <button className="elicitation-primary" type="submit" disabled={busy}>{busy ? 'Submitting...' : 'Submit'}</button>
                  <button className="elicitation-secondary" type="button" disabled={busy} onClick={() => action('decline')}>Decline</button>
                  {onExpand && <button className="elicitation-link" type="button" disabled={busy} onClick={onExpand}>{expanded ? 'Collapse form' : 'Expand form'}</button>}
                </div>}
              </div>
            </form>
            )
          )}
          {scenario.mode === 'url' && phase !== 'failed' && (
            <>
              {phase === 'pending' ? (
                <>
                  <div className="elicitation-destination">
                    <span className="elicitation-source-label">Website destination</span>
                    <div className="elicitation-url">{urlPrefix}<strong>{url.hostname}</strong>{urlSuffix}</div>
                  </div>
                  <p className="elicitation-help">In the product, this opens outside Teams. Teams and the agent cannot see what you enter.</p>
                  <p className="elicitation-demo-note">Demo only: local simulation, no website or account access.</p>
                  <div className="elicitation-actions">
                    <button className="elicitation-primary" type="button" onClick={() => action('consent')}>Continue to website</button>
                    <button className="elicitation-secondary" type="button" onClick={() => action('decline')}>Decline</button>
                  </div>
                </>
              ) : (
                <>
                  <p className="elicitation-help">Finish the website step. Teams will continue automatically when the server confirms the connection. If confirmation does not arrive, use Check again.</p>
                  <div className="elicitation-actions">
                    <button className="elicitation-secondary" type="button" disabled={busy} onClick={() => action('check')}>{busy ? 'Checking...' : 'Check again'}</button>
                    <button className="elicitation-secondary" type="button" disabled={busy} onClick={() => action('cancel')}>Cancel request</button>
                    <button className="elicitation-link" type="button" disabled={busy} onClick={() => action('open-browser')}>Open simulation</button>
                  </div>
                </>
              )}
            </>
          )}
          {request.notice && <p className={phase === 'failed' ? 'elicitation-field-error' : 'elicitation-notice'} role={phase === 'failed' ? 'alert' : 'status'}>{request.notice}</p>}
          {phase === 'failed' && (
            <div className="elicitation-actions">
              <button className="elicitation-primary" type="button" onClick={() => action('retry')}>Retry</button>
              <button className="elicitation-secondary" type="button" onClick={() => action('cancel')}>Cancel request</button>
            </div>
          )}
        </div>
      )}
      {terminal && (
        <div className="elicitation-receipt">
          <span>{phase === 'expired' ? 'This request is no longer active.' : request.submittedSummary || scenario.task}</span>
        </div>
      )}
      {request.browserOpen && <WebsiteSimulation scenario={scenario} onAction={action} />}
    </section>
  )
}
