import Avatar from './Avatar'
import { ChevronRight } from './Icon'
import './AgentTaskStatus.css'

export default function AgentTaskStatus({ id, agent, label, onClick }) {
  const Content = onClick ? 'button' : 'div'
  return (
    <div id={id} className="agent-task-status" role="status" aria-live="polite" aria-atomic="true">
      <Content
        type={onClick ? 'button' : undefined}
        className="agent-task-status-content"
        onClick={onClick}
        aria-label={onClick ? `${label}. View request` : undefined}
      >
        <span className="agent-task-status-icon" aria-hidden="true"><Avatar contact={agent} size={16} hideStatus /></span>
        <span className="agent-task-status-label">{label}</span>
        {onClick && <span className="agent-task-status-chevron" aria-hidden="true"><ChevronRight size={12} /></span>}
      </Content>
    </div>
  )
}
