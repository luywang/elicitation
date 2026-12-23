import { useEffect, useState } from 'react'
import { currentUser, elicitationScenarios } from '../../data'
import { Clock, PrivateDisclaimer } from '../common'
import './ElicitationReview.css'

export default function ElicitationReview({ scenario, requestScenario, demo, onSelect, onRestart, onJiraFlowChange }) {
  const request = requestScenario && demo.requests[requestScenario.id]
  const busy = request && ['submitting', 'checking', 'resuming'].includes(request.phase)
  const canInterrupt = request && ['pending', 'waiting'].includes(request.phase)
  return (
    <div className="elicitation-review">
      <div className="elicitation-review-top">
        <span className="elicitation-prototype-label">SELECT A DEMO SCENARIO:</span>
        <div className="elicitation-scenarios" role="group" aria-label="Prototype scenarios">
          {elicitationScenarios.map(item => (
            <button type="button" key={item.id} aria-pressed={scenario?.id === item.id} onClick={() => onSelect(item.chatId)}>{item.label}</button>
          ))}
        </div>
        <details className="elicitation-review-options">
          <summary>Review controls</summary>
          <div className="elicitation-review-popover">
            <label>Request placement
              <select aria-label="Request placement" value={demo.placement} onChange={event => demo.setPlacement(event.target.value)}>
                <option value="inline">Inline message (recommended)</option>
                <option value="docked">Docked above compose</option>
                <option value="overlay">Overlay compose</option>
              </select>
              {demo.placement === 'overlay' && <span className="elicitation-review-note">Exploration beyond the PM spec: resolve the request before sending a message in this chat. Other chats remain available.</span>}
            </label>
            {scenario?.mode === 'form' && <label>Choice rendering
              <select aria-label="Choice rendering" value={demo.fieldStyle} onChange={event => demo.setFieldStyle(event.target.value)}>
                <option value="dropdown">Dropdown</option>
                <option value="chips">Selectable chips</option>
                <option value="radio">Radio buttons</option>
                <option value="conversational">Conversational choices</option>
              </select>
            </label>}
            {scenario?.id === 'jira' && <label>Jira request flow
              <select aria-label="Jira request flow" value={demo.jiraFlow} disabled={busy} onChange={event => onJiraFlowChange(event.target.value)}>
                <option value="combined">One request with two questions</option>
                <option value="sequential">Two requests, one question each</option>
              </select>
              <span className="elicitation-review-note">Next submits Project, then Priority is requested. Back reviews the submitted Project read-only. Changing the flow resets the Jira demo.</span>
            </label>}
            {scenario?.isPrivate && <label>Group visibility preview
              <select aria-label="Group visibility preview" value={demo.sharedView ? 'shared' : 'private'} onChange={event => demo.setSharedView(event.target.value === 'shared')}>
                <option value="private">{currentUser.name.split(' ')[0]}&apos;s private view</option>
                <option value="shared">Shared conversation history</option>
              </select>
            </label>}
            <div className="elicitation-review-actions">
              <button type="button" disabled={!canInterrupt || (scenario?.isPrivate && demo.sharedView)} onClick={() => demo.dispatch({ id: requestScenario.id, type: 'fail' })}>Simulate failure</button>
              <button type="button" disabled={!canInterrupt || (scenario?.isPrivate && demo.sharedView)} onClick={() => demo.dispatch({ id: requestScenario.id, type: 'expire' })}>Expire request</button>
              <button type="button" disabled={!scenario || busy} onClick={onRestart}>Restart scenario</button>
            </div>
            <p>Mock data only. No MCP calls, real tickets, PRs or account connections. Requests survive chat switches, not a page reload.</p>
          </div>
        </details>
      </div>
      <div className="elicitation-review-caption">
        {scenario?.isPrivate && demo.sharedView
          ? 'Shared history preview: task status is visible; private requests, answers and receipts are hidden. Delivery and access control are simulated.'
          : scenario && demo.placement === 'overlay'
            ? 'Experimental placement: requests cover the composer until submitted, declined or canceled.'
            : 'An agent can pause for your input. You can keep chatting while it waits.'}
      </div>
    </div>
  )
}

function RequestReminder({ scenario, onView, controlsId }) {
  return (
    <div className="elicitation-reminder" role="status">
      <button type="button" onClick={onView} aria-controls={controlsId}>
        <Clock size={16} />
        <span className="elicitation-reminder-label">{scenario.mode === 'url' ? 'GitHub' : 'Jira'} needs your input</span>
        <span className="elicitation-reminder-action">View request</span>
      </button>
    </div>
  )
}

export function ElicitationReminder({ scenario, onView }) {
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const target = document.getElementById(`elicitation-${scenario.id}`)
    if (!target) return
    const observer = new IntersectionObserver(([entry]) => setVisible(!entry.isIntersecting), {
      root: target.closest('.chat-messages'),
      threshold: 0,
    })
    observer.observe(target)
    return () => observer.disconnect()
  }, [scenario.id])
  if (!visible) return null
  return <RequestReminder scenario={scenario} onView={onView} />
}

export function ElicitationDock({ scenario, collapsed, onView, children }) {
  const panelId = `elicitation-dock-content-${scenario.id}`
  return (
    <div className={`elicitation-dock ${collapsed ? 'elicitation-dock-collapsed' : ''}`}>
      {collapsed && <RequestReminder scenario={scenario} onView={onView} controlsId={panelId} />}
      {collapsed && scenario.isPrivate && <div className="elicitation-dock-privacy elicitation-privacy"><PrivateDisclaimer text="Only you can see this message" /></div>}
      <div id={panelId} className="elicitation-dock-content" hidden={collapsed}>{children}</div>
    </div>
  )
}
