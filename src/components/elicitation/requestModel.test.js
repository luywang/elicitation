import test from 'node:test'
import assert from 'node:assert/strict'
import { elicitationScenarios, jiraSequentialRequests } from '../../data/elicitation.js'
import { getRequestStatusLabel, newRequest, transitionRequest, transitionRequests, validateValues } from './requestModel.js'

const form = {
  mode: 'form',
  schema: {
    required: ['project', 'priority'],
    properties: {
      project: { title: 'Project', type: 'string', enum: ['Agents Platform v2', 'Conversational AI'] },
      priority: { title: 'Priority', type: 'string', enum: ['Low', 'Medium', 'High'], default: 'Medium' },
    },
  },
}
const url = { mode: 'url' }
const step = (state, type, scenario = form, rest = {}) => transitionRequest(state, { type, ...rest }, scenario)

test('multi-question Jira keeps editable draft answers until one final submission', () => {
  for (const scenario of elicitationScenarios.filter(item => item.schema?.properties.priority)) {
    let state = newRequest(scenario)
    assert.equal(state.questionIndex, 0)
    assert.equal(step(state, 'back', scenario).questionIndex, 0)
    state = step(state, 'next', scenario)
    assert.equal(state.questionIndex, 0)
    assert.ok(state.errors.project)
    state = step(state, 'edit', scenario, { key: 'project', value: 'Agents Platform v2' })
    state = step(state, 'next', scenario)
    assert.equal(state.questionIndex, 1)
    assert.equal(state.phase, 'pending')
    assert.equal(state.submittedSummary, '')
    assert.equal(state.result, false)
    assert.equal(step(state, 'next', scenario), state)
    state = step(state, 'edit', scenario, { key: 'priority', value: 'High' })
    state = step(state, 'back', scenario)
    assert.equal(state.questionIndex, 0)
    assert.equal(state.values.project, 'Agents Platform v2')
    state = step(state, 'edit', scenario, { key: 'project', value: '  Northwind partner readouts  ' })
    state = step(state, 'next', scenario)
    assert.equal(state.values.priority, 'High')
    state = step(state, 'submit', scenario)
    assert.equal(state.phase, 'submitting')
    assert.equal(step(state, 'back', scenario), state)
    assert.equal(step(state, 'next', scenario), state)
    state = step(state, 'settle', scenario, { revision: state.revision })
    assert.equal(state.submittedSummary, 'Project: Northwind partner readouts, Priority: High')
    assert.equal(state.phase, 'resuming')
    assert.deepEqual(state.values, {})
  }
})

test('page validation is local, while final validation returns to the first invalid answer', () => {
  let state = step(newRequest(form), 'edit', form, { key: 'project', value: 'Agents Platform v2' })
  state = step(state, 'edit', form, { key: 'priority', value: 'Urgent' })
  state = step(state, 'next')
  assert.equal(state.questionIndex, 1)
  assert.equal(state.errors.priority, undefined)
  state = step(state, 'submit')
  assert.equal(state.phase, 'pending')
  assert.equal(state.questionIndex, 1)
  assert.ok(state.errors.priority)
  state = step(state, 'edit', form, { key: 'project', value: '' })
  state = step(state, 'submit')
  assert.equal(state.questionIndex, 0)
  assert.ok(state.errors.project)
  assert.equal(state.submittedSummary, '')
})

test('Jira allows unanswered Priority, still requires Project, and validates Priority when supplied', () => {
  for (const scenario of elicitationScenarios.filter(item => item.schema?.properties.priority)) {
    let state = step(newRequest(scenario), 'submit', scenario)
    assert.ok(state.errors.project)
    assert.equal(state.errors.priority, undefined)
    state = step(state, 'edit', scenario, { key: 'project', value: 'Agents Platform v2' })
    state = step(state, 'next', scenario)
    assert.equal(state.questionIndex, 1)
    assert.equal(state.values.priority, '')
    state = step(state, 'edit', scenario, { key: 'priority', value: 'Urgent' })
    state = step(state, 'submit', scenario)
    assert.equal(state.phase, 'pending')
    assert.ok(state.errors.priority)
    state = step(state, 'edit', scenario, { key: 'priority', value: '' })
    state = step(state, 'submit', scenario)
    assert.equal(state.phase, 'submitting')
    state = step(state, 'settle', scenario, { revision: state.revision })
    assert.equal(state.submittedSummary, 'Project: Agents Platform v2')
    state = step(state, 'finish', scenario, { revision: state.revision })
    assert.equal(state.result, true)
  }
})

test('paging survives failure and retry, resets on restart, and cannot navigate stopped requests', () => {
  let state = step(newRequest(form), 'edit', form, { key: 'project', value: 'Agents Platform v2' })
  state = step(state, 'next')
  const failed = step(state, 'fail')
  assert.equal(step(failed, 'back'), failed)
  const retried = step(failed, 'retry')
  assert.equal(retried.questionIndex, 1)
  assert.deepEqual(retried.values, state.values)
  assert.equal(step(retried, 'restart').questionIndex, 0)
  for (const type of ['decline', 'cancel', 'expire']) {
    const stopped = step(state, type)
    assert.equal(step(stopped, 'back'), stopped)
    assert.equal(step(stopped, 'next'), stopped)
  }
})

test('single-question Jira and group chat complete on Project alone without changing the multi-question draft', () => {
  let requests = initialRequests()
  requests = act(requests, 'jira', 'edit', { key: 'project', value: 'Agents Platform v2' })
  requests = act(requests, 'jira', 'next')
  requests = act(requests, 'jira', 'edit', { key: 'priority', value: 'High' })
  const multiQuestionDraft = requests.jira
  for (const id of ['jira-single', 'group']) {
    requests = act(requests, id, 'submit')
    assert.equal(requests[id].phase, 'pending')
    assert.ok(requests[id].errors.project)
    requests = act(requests, id, 'edit', { key: 'project', value: '  Conversational AI  ' })
    requests = act(requests, id, 'submit')
    assert.equal(requests[id].phase, 'submitting')
    assert.deepEqual(requests[id].values, { project: 'Conversational AI' })
    requests = act(requests, id, 'settle', { revision: 0 })
    assert.equal(requests[id].phase, 'resuming')
    assert.equal(requests[id].submittedSummary, 'Project: Conversational AI')
    requests = act(requests, id, 'finish', { revision: 0 })
    assert.equal(requests[id].result, true)
    requests = act(requests, id, 'restart')
    assert.equal(requests.jira, multiQuestionDraft)
    assert.deepEqual(requests[id].values, { project: '' })
  }
})

test('public task status keeps waiting generic without exposing answers and stops after resolution', () => {
  const pending = { ...newRequest(form), values: { project: 'Private project', priority: 'High' } }
  assert.equal(getRequestStatusLabel(pending, 'Jira', 'Alex'), 'Jira is waiting for input')
  const edited = step(pending, 'edit', form, { key: 'project', value: 'Agents Platform v2' })
  assert.equal(getRequestStatusLabel(step(edited, 'submit'), 'Jira', 'Alex'), "Jira is submitting Alex's input")
  assert.equal(getRequestStatusLabel(step(pending, 'fail'), 'Jira', 'Alex'), 'Jira needs Alex to retry the request')
  for (const phase of ['resuming', 'completed', 'declined', 'canceled', 'expired']) {
    assert.equal(getRequestStatusLabel({ ...pending, phase }, 'Jira', 'Alex'), null)
  }
})

test('URL task status distinguishes waiting for a person from waiting for the server', () => {
  let state = step(newRequest(url), 'consent', url)
  assert.equal(getRequestStatusLabel(state, 'GitHub', 'Alex'), 'GitHub is waiting for input')
  assert.equal(getRequestStatusLabel(step(state, 'check', url), 'GitHub', 'Alex'), 'GitHub is checking the connection')
  state = step(state, 'connect', url)
  assert.equal(getRequestStatusLabel(state, 'GitHub', 'Alex'), 'GitHub is waiting for server confirmation')
  state = step(state, 'url-complete', url, { revision: state.revision })
  assert.equal(getRequestStatusLabel(state, 'GitHub', 'Alex'), null)
})

test('required and enum validation prevents submission and preserves editable values', () => {
  const pending = newRequest(form)
  const invalid = step(pending, 'submit')
  assert.equal(invalid.phase, 'pending')
  assert.equal(invalid.submittedSummary, '')
  assert.equal(invalid.errors.project, 'Choose project to continue.')
  assert.equal(invalid.values.priority, 'Medium')
  assert.ok(validateValues(form.schema, { project: 'Unknown', priority: 'High' }).project)
  const edited = step(invalid, 'edit', form, { key: 'project', value: 'Agents Platform v2' })
  assert.equal(edited.errors.project, undefined)
  assert.equal(step(edited, 'submit').phase, 'submitting')
})

test('Jira accepts and summarizes a trimmed custom project while Priority stays a strict enum', () => {
  for (const scenario of elicitationScenarios.filter(item => item.schema?.properties.priority)) {
    let state = step(newRequest(scenario), 'edit', scenario, { key: 'project', value: '  Northwind partner readouts  ' })
    state = step(state, 'edit', scenario, { key: 'priority', value: 'Medium' })
    state = step(state, 'submit', scenario)
    assert.equal(state.phase, 'submitting')
    assert.equal(state.values.project, 'Northwind partner readouts')
    state = step(state, 'settle', scenario, { revision: state.revision })
    assert.equal(state.submittedSummary, 'Project: Northwind partner readouts, Priority: Medium')
    assert.ok(validateValues(scenario.schema, { project: 'Northwind partner readouts', priority: 'Urgent' }).priority)
    assert.ok(validateValues(scenario.schema, { project: '   ', priority: 'Medium' }).project)
    assert.ok(validateValues(scenario.schema, { project: 42, priority: 'Medium' }).project)
  }
})

test('a custom project is accepted in the separate Project request without completing the task', () => {
  const project = jiraSequentialRequests.find(item => item.id === 'jira-project')
  let state = step(newRequest(project), 'edit', project, { key: 'project', value: 'Northwind partner readouts' })
  state = step(state, 'submit', project)
  assert.equal(state.phase, 'submitting')
  state = step(state, 'settle', project, { revision: state.revision })
  assert.equal(state.phase, 'completed')
  assert.equal(state.submittedSummary, 'Project: Northwind partner readouts')
  assert.equal(state.result, false)
})

test('accepted forms summarize submitted choices while clearing editable values before task completion', () => {
  let state = step(newRequest(form), 'edit', form, { key: 'project', value: 'Agents Platform v2' })
  state = step(state, 'submit')
  assert.equal(state.submittedSummary, '')
  assert.equal(step(state, 'submit'), state)
  state = step(state, 'settle', form, { revision: state.revision })
  assert.equal(state.phase, 'resuming')
  assert.equal(state.result, false)
  assert.deepEqual(state.values, {})
  assert.equal(state.submittedSummary, 'Project: Agents Platform v2, Priority: Medium')
  state = step(state, 'finish', form, { revision: state.revision })
  assert.equal(state.phase, 'completed')
  assert.equal(state.result, true)
  assert.equal(state.submittedSummary, 'Project: Agents Platform v2, Priority: Medium')
})

test('URL consent and returning without connecting do not complete a request; manual checks remain available', () => {
  let state = step(newRequest(url), 'consent', url)
  assert.equal(state.phase, 'waiting')
  assert.equal(state.result, false)
  state = step(state, 'return', url)
  state = step(state, 'check', url)
  state = step(state, 'settle', url, { revision: state.revision })
  assert.equal(state.phase, 'waiting')
  assert.match(state.notice, /not confirmed/)
  state = step(state, 'connect', url)
  assert.equal(state.phase, 'waiting')
  state = step(state, 'check', url)
  state = step(state, 'settle', url, { revision: state.revision })
  assert.equal(state.phase, 'resuming')
  assert.equal(state.submittedSummary, '')
})

test('URL completion notification resumes the task without a manual check and ignores duplicates', () => {
  let state = step(newRequest(url), 'consent', url)
  state = step(state, 'connect', url)
  assert.equal(state.phase, 'waiting')
  assert.equal(state.result, false)
  assert.equal(state.browserOpen, false)
  state = step(state, 'url-complete', url, { revision: state.revision })
  assert.equal(state.phase, 'resuming')
  assert.equal(state.result, false)
  assert.equal(step(state, 'url-complete', url, { revision: state.revision }), state)
  state = step(state, 'finish', url, { revision: state.revision })
  assert.equal(state.phase, 'completed')
  assert.equal(state.result, true)
  assert.equal(step(state, 'url-complete', url, { revision: state.revision }), state)
})

test('URL completion cannot bypass website connection or revive stopped or restarted requests', () => {
  const waiting = step(newRequest(url), 'consent', url)
  assert.equal(step(waiting, 'url-complete', url, { revision: 0 }), waiting)
  const connected = step(waiting, 'connect', url)
  for (const action of ['decline', 'cancel', 'expire']) {
    const stopped = step(connected, action, url)
    assert.equal(step(stopped, 'url-complete', url, { revision: 0 }), stopped)
  }
  const restarted = step(step(step(connected, 'restart', url), 'consent', url), 'connect', url)
  assert.equal(step(restarted, 'url-complete', url, { revision: 0 }), restarted)
  assert.equal(step(restarted, 'url-complete', url, { revision: restarted.revision }).phase, 'resuming')
  const pendingForm = newRequest(form)
  assert.equal(step(pendingForm, 'url-complete', form, { revision: 0 }), pendingForm)
})

test('decline, cancel and expiry remain distinct and discard drafts', () => {
  for (const [action, phase] of [['decline', 'declined'], ['cancel', 'canceled'], ['expire', 'expired']]) {
    const state = step(newRequest(form), action)
    assert.equal(state.phase, phase)
    assert.deepEqual(state.values, {})
    assert.equal(state.submittedSummary, '')
    assert.equal(step(state, 'submit'), state)
  }
})

test('failed form entries survive retry and URL retries restore the waiting state', () => {
  let state = step(newRequest(form), 'edit', form, { key: 'project', value: 'Conversational AI' })
  state = step(step(state, 'fail'), 'retry')
  assert.equal(state.phase, 'pending')
  assert.equal(state.values.project, 'Conversational AI')
  const waiting = step(newRequest(url), 'consent', url)
  assert.equal(step(step(waiting, 'fail', url), 'retry', url).phase, 'waiting')
})

test('stale server responses cannot resolve restarted requests', () => {
  const restarted = step(newRequest(form), 'restart')
  assert.equal(restarted.revision, 1)
  assert.equal(step(restarted, 'settle', form, { revision: 0 }), restarted)
  assert.equal(step(restarted, 'finish', form, { revision: 0 }), restarted)
})

const requestScenarios = [...elicitationScenarios, ...jiraSequentialRequests]
const initialRequests = () => Object.fromEntries(requestScenarios.map(scenario => [scenario.id, newRequest(scenario)]))
const act = (requests, id, type, rest = {}) => transitionRequests(requests, { id, type, ...rest }, requestScenarios)

function acceptProject(requests) {
  requests = act(requests, 'jira-project', 'edit', { key: 'project', value: 'Agents Platform v2' })
  requests = act(requests, 'jira-project', 'submit')
  return act(requests, 'jira-project', 'settle', { revision: requests['jira-project'].revision })
}

test('sequential requests validate and accept Project separately before Priority can respond', () => {
  let requests = initialRequests()
  assert.equal(act(requests, 'jira-priority', 'submit'), requests)
  requests = act(requests, 'jira-project', 'submit')
  assert.equal(requests['jira-project'].phase, 'pending')
  assert.ok(requests['jira-project'].errors.project)
  assert.equal(requests['jira-project'].errors.priority, undefined)
  requests = acceptProject(requests)
  assert.equal(requests['jira-project'].phase, 'completed')
  assert.deepEqual(requests['jira-project'].values, {})
  assert.equal(requests['jira-project'].submittedSummary, 'Project: Agents Platform v2')
  assert.equal(requests['jira-project'].result, false)
  assert.equal(requests['jira-priority'].phase, 'pending')
  assert.deepEqual(requests['jira-priority'].values, { priority: '' })
  assert.equal(requests['jira-priority'].submittedSummary, '')
  requests = act(requests, 'jira-priority', 'edit', { key: 'priority', value: 'Medium' })
  requests = act(requests, 'jira-priority', 'submit')
  requests = act(requests, 'jira-priority', 'settle', { revision: 0 })
  assert.equal(requests['jira-priority'].phase, 'resuming')
  assert.equal(requests['jira-priority'].result, false)
  requests = act(requests, 'jira-priority', 'finish', { revision: 0 })
  assert.equal(requests['jira-priority'].result, true)
  assert.deepEqual(requests['jira-priority'].values, {})
  assert.equal(requests['jira-priority'].submittedSummary, 'Priority: Medium')
})

test('declining, canceling or expiring either sequential request cannot complete the task', () => {
  for (const action of ['decline', 'cancel', 'expire']) {
    const stoppedAtProject = act(initialRequests(), 'jira-project', action)
    assert.equal(act(stoppedAtProject, 'jira-priority', 'submit'), stoppedAtProject)
    assert.equal(stoppedAtProject['jira-project'].result, false)
    let stoppedAtPriority = act(acceptProject(initialRequests()), 'jira-priority', action)
    stoppedAtPriority = act(stoppedAtPriority, 'jira-priority', 'finish', { revision: 0 })
    assert.equal(stoppedAtPriority['jira-project'].phase, 'completed')
    assert.equal(stoppedAtPriority['jira-priority'].result, false)
    assert.deepEqual(stoppedAtPriority['jira-priority'].values, {})
  }
})

test('retrying Priority preserves its value without reopening the accepted Project request', () => {
  let requests = acceptProject(initialRequests())
  requests = act(requests, 'jira-priority', 'edit', { key: 'priority', value: 'High' })
  requests = act(requests, 'jira-priority', 'fail')
  requests = act(requests, 'jira-priority', 'retry')
  assert.equal(requests['jira-priority'].values.priority, 'High')
  assert.equal(requests['jira-project'].phase, 'completed')
  assert.equal(act(requests, 'jira-project', 'submit')['jira-project'], requests['jira-project'])
  requests = act(requests, 'jira-priority', 'submit')
  requests = act(requests, 'jira-priority', 'settle', { revision: requests['jira-priority'].revision })
  assert.equal(requests['jira-priority'].submittedSummary, 'Priority: High')
})

test('Jira demo reset clears both request variants and rejects stale completions without resetting GitHub', () => {
  let requests = acceptProject(initialRequests())
  requests = act(requests, 'jira-priority', 'submit')
  requests = act(requests, 'github', 'consent')
  const github = requests.github
  requests = act(requests, 'jira', 'restart')
  for (const id of ['jira', 'jira-project', 'jira-priority']) {
    assert.equal(requests[id].phase, 'pending')
    assert.equal(requests[id].revision, 1)
    assert.equal(requests[id].result, false)
    assert.equal(requests[id].submittedSummary, '')
  }
  assert.equal(requests['jira-project'].values.project, '')
  assert.equal(requests['jira-priority'].values.priority, '')
  const resetPriority = requests['jira-priority']
  requests = acceptProject(requests)
  requests = act(requests, 'jira-priority', 'settle', { revision: 0 })
  requests = act(requests, 'jira-priority', 'finish', { revision: 0 })
  assert.equal(requests['jira-priority'], resetPriority)
  assert.equal(requests.github, github)
})
