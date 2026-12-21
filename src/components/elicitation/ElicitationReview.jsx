import { useEffect, useState } from 'react'
import { currentUser, elicitationScenarios } from '../../data'
import { ChevronDown, Clock, PrivateDisclaimer } from '../common'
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
                <option value="inline">Inline + reminder (recommended)</option>
                <option value="docked">Docked above compose</option>
              </select>
            </label>
            {scenario?.mode === 'form' && <label>Field rendering
              <select aria-label="Field rendering" value={demo.fieldStyle} onChange={event => demo.setFieldStyle(event.target.value)}>
                <option value="dropdown">Dropdown</option>
                <option value="chips">Selectable chips</option>
                <option value="radio">Radio buttons</option>
              </select>
            </label>}
            {scenario?.id === 'jira' && <label>Jira request flow
              <select aria-label="Jira request flow" value={demo.jiraFlow} disabled={busy} onChange={event => onJiraFlowChange(event.target.value)}>
                <option value="combined">One request with two fields</option>
                <option value="sequential">Two requests, one field each</option>
              </select>
              <span className="elicitation-review-note">Separate requests ask for Project, then Priority. Changing the flow resets the Jira demo.</span>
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
          ? 'Shared history preview: private requests, answers and receipts are hidden. Delivery and access control are simulated.'
          : 'An agent can pause for your input. You can keep chatting while it waits.'}
      </div>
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
  return (
    <div className="elicitation-reminder" role="status">
      <Clock size={16} />
      <span>{scenario.mode === 'url' ? 'GitHub' : 'Jira'} needs your input</span>
      <button type="button" onClick={onView}>View request</button>
    </div>
  )
}

export function ElicitationDock({ scenario, collapsed, onToggle, children }) {
  const agentName = scenario.mode === 'url' ? 'GitHub' : 'Jira'
  const panelId = `elicitation-dock-content-${scenario.id}`
  return (
    <div className={`elicitation-dock ${collapsed ? 'elicitation-dock-collapsed' : ''}`}>
      <button
        id={`elicitation-dock-toggle-${scenario.id}`}
        type="button"
        className="elicitation-dock-toggle"
        aria-label={`${collapsed ? 'Expand' : 'Collapse'} ${agentName} request`}
        aria-expanded={!collapsed}
        aria-controls={panelId}
        onClick={onToggle}
      >
        <Clock size={16} />
        <span className="elicitation-dock-label">{agentName} needs your input</span>
        <span>{collapsed ? 'Expand' : 'Collapse'}</span>
        <ChevronDown size={14} />
      </button>
      {collapsed && scenario.isPrivate && <div className="elicitation-dock-privacy elicitation-privacy"><PrivateDisclaimer text="Only you can see this message" /></div>}
      <div id={panelId} hidden={collapsed}>{children}</div>
    </div>
  )
}
