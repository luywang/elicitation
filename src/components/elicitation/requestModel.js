export function newRequest(scenario, revision = 0) {
  return {
    revision,
    phase: 'pending',
    questionIndex: 0,
    values: Object.fromEntries(Object.entries(scenario.schema?.properties || {}).map(
      ([key, field]) => [key, field.default ?? (field.type === 'boolean' ? false : '')],
    )),
    errors: {},
    submittedSummary: '',
    connected: false,
    browserOpen: false,
    notice: '',
    result: false,
  }
}

export function getFieldOptions(scenario, key) {
  return scenario.schema.properties[key].enum || scenario.fieldOptions?.[key] || []
}

export function getRequestStatusLabel(request, agentName, recipientName) {
  switch (request?.phase) {
    case 'pending':
      return `${agentName} is waiting for input`
    case 'waiting':
      return request.connected
        ? `${agentName} is waiting for server confirmation`
        : `${agentName} is waiting for input`
    case 'submitting':
      return `${agentName} is submitting ${recipientName}'s input`
    case 'checking':
      return `${agentName} is checking the connection`
    case 'failed':
      return `${agentName} needs ${recipientName} to retry the request`
    default:
      return null
  }
}

export function validateValues(schema, values) {
  const errors = {}
  for (const [key, field] of Object.entries(schema.properties)) {
    const value = values[key]
    const empty = value === '' || value === undefined || (typeof value === 'string' && !value.trim()) || (Array.isArray(value) && value.length === 0)
    if (empty) {
      if (schema.required?.includes(key)) errors[key] = `${field.enum ? 'Choose' : 'Choose or enter'} ${field.title.toLowerCase()} to continue.`
      continue
    }
    if (field.type === 'string' && typeof value !== 'string') {
      errors[key] = `Enter text for ${field.title.toLowerCase()}.`
      continue
    }
    if (field.enum && !field.enum.includes(value)) errors[key] = 'Choose one of the listed options.'
  }
  return errors
}

export function transitionRequest(state, action, scenario) {
  switch (action.type) {
    case 'edit':
      if (state.phase !== 'pending') return state
      return { ...state, values: { ...state.values, [action.key]: action.value }, errors: { ...state.errors, [action.key]: undefined } }
    case 'next': {
      if (state.phase !== 'pending' || scenario.mode !== 'form') return state
      const keys = Object.keys(scenario.schema.properties)
      const key = keys[state.questionIndex]
      if (state.questionIndex >= keys.length - 1) return state
      const errors = validateValues({
        ...scenario.schema,
        properties: { [key]: scenario.schema.properties[key] },
      }, state.values)
      return {
        ...state,
        errors: { ...state.errors, [key]: errors[key] },
        questionIndex: errors[key] ? state.questionIndex : state.questionIndex + 1,
      }
    }
    case 'back':
      return state.phase === 'pending'
        ? { ...state, questionIndex: Math.max(0, state.questionIndex - 1) }
        : state
    case 'submit': {
      if (state.phase !== 'pending') return state
      const values = Object.fromEntries(Object.entries(state.values).map(([key, value]) => [
        key, typeof value === 'string' && !scenario.schema.properties[key]?.enum ? value.trim() : value,
      ]))
      const errors = validateValues(scenario.schema, values)
      const firstInvalidIndex = Object.keys(scenario.schema.properties).findIndex(key => errors[key])
      return {
        ...state, values, errors,
        questionIndex: firstInvalidIndex === -1 ? state.questionIndex : firstInvalidIndex,
        phase: firstInvalidIndex === -1 ? 'submitting' : 'pending',
        notice: '',
      }
    }
    case 'consent':
      if (state.phase !== 'pending') return state
      return { ...state, phase: 'waiting', browserOpen: true, notice: '' }
    case 'open-browser':
      return state.phase === 'waiting' ? { ...state, browserOpen: true } : state
    case 'return':
      return { ...state, browserOpen: false }
    case 'connect':
      return state.phase === 'waiting' ? { ...state, browserOpen: false, connected: true } : state
    case 'url-complete':
      if (scenario.mode !== 'url' || state.revision !== action.revision || !state.connected
        || !['waiting', 'checking'].includes(state.phase)) return state
      return { ...state, phase: 'resuming', browserOpen: false, notice: '' }
    case 'check':
      return state.phase === 'waiting' ? { ...state, phase: 'checking', notice: '' } : state
    case 'settle': {
      if (state.revision !== action.revision) return state
      if (state.phase === 'checking' && !state.connected) {
        return { ...state, phase: 'waiting', notice: 'The demo server has not confirmed a connection yet. Finish the simulated website step; Teams will continue automatically when confirmation arrives.' }
      }
      if (state.phase !== 'submitting' && state.phase !== 'checking') return state
      const submittedSummary = scenario.mode === 'form'
        ? Object.entries(scenario.schema.properties)
          .filter(([key]) => state.values[key] !== undefined && state.values[key] !== '')
          .map(([key, field]) => `${field.title}: ${state.values[key]}`)
          .join(', ')
        : ''
      return {
        ...state,
        phase: scenario.nextRequestId ? 'completed' : 'resuming',
        values: {},
        errors: {},
        submittedSummary,
      }
    }
    case 'finish':
      return state.phase === 'resuming' && state.revision === action.revision
        ? { ...state, phase: 'completed', result: true }
        : state
    case 'decline':
    case 'cancel':
      if (!['pending', 'waiting', 'failed'].includes(state.phase)) return state
      return { ...state, phase: action.type === 'decline' ? 'declined' : 'canceled', values: {}, errors: {}, browserOpen: false }
    case 'expire':
      if (!['pending', 'waiting', 'failed'].includes(state.phase)) return state
      return { ...state, phase: 'expired', values: {}, errors: {}, browserOpen: false }
    case 'fail':
      if (!['pending', 'waiting'].includes(state.phase)) return state
      return {
        ...state,
        phase: 'failed',
        retryPhase: state.phase,
        browserOpen: false,
        notice: state.phase === 'waiting'
          ? 'The demo server could not be reached. The website step has not been verified. Retry to check the connection.'
          : 'The demo server could not be reached. Nothing was submitted. Your entries are preserved for retry.',
      }
    case 'retry':
      return state.phase === 'failed' ? { ...state, phase: state.retryPhase, notice: '' } : state
    case 'restart':
      return newRequest(scenario, state.revision + 1)
    default:
      return state
  }
}

export function transitionRequests(requests, { id, ...action }, scenarios) {
  const scenario = scenarios.find(item => item.id === id)
  if (!scenario) return requests
  if (action.type === 'restart') {
    return {
      ...requests,
      ...Object.fromEntries(scenarios
        .filter(item => item.id === id || item.parentId === id)
        .map(item => [item.id, newRequest(item, requests[item.id].revision + 1)])),
    }
  }
  if (scenario.previousRequestId && requests[scenario.previousRequestId].phase !== 'completed') return requests
  return { ...requests, [id]: transitionRequest(requests[id], action, scenario) }
}
