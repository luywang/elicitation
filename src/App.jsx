import { useState, useCallback } from 'react'
import { agentSessions as initialSessions, activityEvents as seedActivityEvents } from './data'
import NavRail from './components/NavRail'
import ChatList from './components/ChatList'
import ChatView from './components/ChatView'
import ActivityList from './components/ActivityList'
import TitleBar from './components/TitleBar'
import { FreModal } from './components/common'
import './App.css'

export default function App() {
  const [activeView, setActiveView] = useState('chat') // 'chat' | 'activity'
  const [activeChatId, setActiveChatId] = useState(4)
  const [readChatIds, setReadChatIds] = useState(() => new Set([4]))
  const [sessions, setSessions] = useState(initialSessions)
  const [dynamicSessionMessages, setDynamicSessionMessages] = useState({})
  // Activity feed: persist which events the user has opened so unread decorations clear.
  const [activityEvents, setActivityEvents] = useState(seedActivityEvents)
  const [activeActivityId, setActiveActivityId] = useState(null)
  // When navigating to a chat, optionally tell ChatView to open a specific
  // session (sessions rail), open a specific channel thread, or flash a
  // specific message so the user can see where a notification landed.
  const [navIntent, setNavIntent] = useState(null)
  // FRE shows on every load while iterating on the prototype — dismiss only
  // hides it for the current session. Swap to localStorage gating later if a
  // real first-run-only behavior is needed.
  const [showFre, setShowFre] = useState(true)

  const dismissFre = useCallback(() => setShowFre(false), [])

  const selectChat = useCallback((chatId) => {
    setActiveChatId(chatId)
    setReadChatIds(prev => (prev.has(chatId) ? prev : new Set(prev).add(chatId)))
  }, [])

  const navigateToChat = useCallback((chatId, { showSessions, sessionId } = {}) => {
    selectChat(chatId)
    if (showSessions) setNavIntent({ chatId, sessionId: sessionId || null })
  }, [selectChat])

  const clearNavIntent = useCallback(() => setNavIntent(null), [])

  const addSession = useCallback((agentId, session, messages) => {
    setSessions(prev => ({
      ...prev,
      [agentId]: [session, ...(prev[agentId] || [])],
    }))
    if (messages) {
      setDynamicSessionMessages(prev => ({ ...prev, [session.id]: messages }))
    }
  }, [])

  const updateSession = useCallback((agentId, sessionId, updates) => {
    setSessions(prev => ({
      ...prev,
      [agentId]: (prev[agentId] || []).map(s =>
        s.id === sessionId ? { ...s, ...updates } : s
      ),
    }))
  }, [])

  const updateSessionMessages = useCallback((sessionId, messages) => {
    setDynamicSessionMessages(prev => ({ ...prev, [sessionId]: messages }))
  }, [])

  const selectActivity = useCallback((event) => {
    setActiveActivityId(event.id)
    setActivityEvents(prev =>
      prev.map(e => (e.id === event.id && e.unread ? { ...e, unread: false } : e))
    )
    setActiveChatId(event.chatId)
    setReadChatIds(prev => (prev.has(event.chatId) ? prev : new Set(prev).add(event.chatId)))
    setNavIntent({
      chatId: event.chatId,
      channelThreadPostId: event.postId || null,
      highlightMessageId: event.messageId || null,
    })
  }, [])

  const activityUnreadCount = activityEvents.reduce((n, e) => n + (e.unread ? 1 : 0), 0)

  return (
    <div className="app">
      <TitleBar onShowFre={() => setShowFre(true)} />
      <div className="app-body">
        <NavRail
          activeView={activeView}
          onSelectView={setActiveView}
          activityUnreadCount={activityUnreadCount}
        />
        {activeView === 'activity' ? (
          <ActivityList
            events={activityEvents}
            activeEventId={activeActivityId}
            onSelectEvent={selectActivity}
          />
        ) : (
          <ChatList
            activeChatId={activeChatId}
            onSelectChat={selectChat}
            readChatIds={readChatIds}
          />
        )}
        <ChatView
          activeChatId={activeChatId}
          onSelectChat={navigateToChat}
          sessions={sessions}
          addSession={addSession}
          updateSession={updateSession}
          updateSessionMessages={updateSessionMessages}
          dynamicSessionMessages={dynamicSessionMessages}
          navIntent={navIntent}
          clearNavIntent={clearNavIntent}
        />
      </div>
      {showFre && (
        <FreModal
          title="Elicitation"
          subtitle="Unblock agents in collaboration without losing the conversation"
          onDismiss={dismissFre}
          dismissLabel="Explore prototype"
        >
          <h3 className="fre-section-title">Three scenarios to try</h3>
          <p><strong>Jira (Form mode).</strong> Start with <strong>Conversational choices</strong> and <strong>Two requests, one question each</strong>. Choose a project or enter your own. Next submits Project, Back reviews it read-only, and Submit sends Priority. Leave Project blank to try validation.</p>
          <p><strong>GitHub connection (URL mode).</strong> Review the destination, choose Continue to website, then Simulate connection. The task resumes automatically after server confirmation. Opening the simulation or returning without connecting does not complete the request.</p>
          <p><strong>Jira form in group chat.</strong> Respond privately while the team keeps chatting. Use Group visibility preview to compare your private view with Shared conversation history, where private requests, answers and receipts stay hidden.</p>
          <h3 className="fre-section-title">Compare in Review controls</h3>
          <p><strong>Placement.</strong> Start with Inline message (recommended), compare Docked above compose, or try Overlay compose. Inline and docked requests use a clickable View request reminder when their original message scrolls away; the dock auto-collapses. Overlay blocks this chat&apos;s composer until the request resolves and preserves your draft.</p>
          <p><strong>Rendering choices.</strong> Compare Dropdown, Selectable chips, Radio buttons and Conversational choices under Choice rendering. Choose One request with two questions to show Project and Priority together with one Submit.</p>
          <p><strong>Try the lifecycle.</strong> Send the prefilled sample message in inline or docked placement to reveal the reminder. Simulate failure or expiry, retry a failed request, or use Restart scenario to reset. Switching chats preserves pending requests and entered answers.</p>
          <p className="fre-modal-footnote">Interactive mock only. No real accounts, tickets, pull requests or MCP servers. Reloading resets the demo.</p>
        </FreModal>
      )}
    </div>
  )
}
