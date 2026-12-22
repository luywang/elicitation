import { useEffect, useReducer, useState } from 'react'
import { elicitationScenarios, jiraSequentialRequests } from '../../data'
import { newRequest, transitionRequests } from './requestModel'

const requestScenarios = [...elicitationScenarios, ...jiraSequentialRequests]

function reducer(requests, action) {
  return transitionRequests(requests, action, requestScenarios)
}

export default function useElicitation() {
  const [requests, dispatch] = useReducer(reducer, null, () =>
    Object.fromEntries(requestScenarios.map(scenario => [scenario.id, newRequest(scenario)])),
  )
  const [placement, setPlacement] = useState('inline')
  const [sharedView, setSharedView] = useState(false)
  const [fieldStyle, setFieldStyle] = useState('conversational')
  const [jiraFlow, setJiraFlow] = useState('sequential')
  const jiraRequests = jiraFlow === 'sequential'
    ? jiraSequentialRequests.filter(scenario => !scenario.previousRequestId || requests[scenario.previousRequestId].phase === 'completed')
    : [elicitationScenarios.find(scenario => scenario.id === 'jira')]

  useEffect(() => {
    const timers = Object.entries(requests).flatMap(([id, request]) => {
      const awaitingUrlCompletion = request.phase === 'waiting' && request.connected
      if (!awaitingUrlCompletion && !['submitting', 'checking', 'resuming'].includes(request.phase)) return []
      return [setTimeout(() => dispatch({
        id,
        type: awaitingUrlCompletion ? 'url-complete' : request.phase === 'resuming' ? 'finish' : 'settle',
        revision: request.revision,
      }), request.phase === 'resuming' ? 1000 : 850)]
    })
    return () => timers.forEach(clearTimeout)
  }, [requests])

  return {
    requests, dispatch, placement, setPlacement, sharedView, setSharedView,
    fieldStyle, setFieldStyle, jiraFlow, setJiraFlow, jiraRequests,
  }
}
