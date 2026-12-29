const reminderDemoDraft = `northwind partner-readout working notes - long sample update for this prototype

scope
- keep the readout focused on the April 25 milestone.
- cover the cross-tenant agent handoff, not a broader platform redesign.
- separate shipped behavior from proposed follow-up work.
- keep the migration guide and handoff notes linked from the same overview.
- use JIRA-4593 as the reference for the guest-tenant re-auth discussion.

engineering follow-up
- Kevin: capture the guest-tenant re-auth entry point.
- note when the user needs to sign in again.
- distinguish an expired session from a missing permission.
- document what happens to the original task during re-auth.
- call out which retry steps are safe to repeat.
- keep the token-refresh details in the engineering notes.
- James: describe how context moves between agents.
- include the point where responsibility changes hands.
- keep the original user request attached to the handoff.
- make the next owner and expected response explicit.
- Olivia: add the webhook delivery assumptions.
- distinguish delayed delivery from a failed operation.
- explain how duplicate delivery is handled.
- flag any ordering assumptions for the review.

documentation
- David: start with a short end-to-end walkthrough.
- show the happy path before covering recovery.
- add the guest-tenant prerequisites near the top.
- separate setup steps from everyday usage.
- label screenshots with the active tenant.
- include the user-visible result of each action.
- link the handoff notes from the migration guide.
- keep internal implementation details out of the partner summary.
- list open questions rather than filling gaps with assumptions.
- leave review comments next to the relevant section.

design review
- Sarah: check that the handoff preserves the conversation context.
- make pending user actions easy to notice without adding an alert.
- keep personal requests distinct from shared conversation history.
- check that the agent sender remains clear.
- avoid making consent look like task completion.
- preserve a clear way to decline or dismiss a request.
- keep the message composer usable while a request is pending.
- review the narrow-window layout as well as the full-width view.
- verify that returning to a request does not lose entered values.
- keep status wording short and consistent across surfaces.

QA checklist
- Emma: include a guest-tenant smoke test.
- cover the normal handoff path.
- cover an interrupted sign-in.
- cover returning without completing the website step.
- cover a delayed server response.
- cover an explicit decline.
- cover dismissing the request without submitting.
- check keyboard access to the primary actions.
- check that private request details stay out of shared history.
- record the observed result separately from the expected result.

review questions
- where does the user first see the handoff start?
- which agent owns the next step?
- what context is carried into that step?
- what remains visible in the original conversation?
- when does the user need to take action?
- can the user keep chatting while the agent waits?
- how is an offscreen pending request surfaced?
- does returning to the request preserve the form?
- is the requesting server clearly identified?
- can the user review answers before submitting?
- is there a clear distinction between decline and dismiss?
- what does the user see after an expired request?
- does a failed submission preserve the entered values?
- is website consent separate from connection confirmation?
- is the website destination readable before continuing?
- can the user return without completing the website step?
- what happens when the connection check is still pending?
- how does the user check the website outcome again?
- which parts of the group conversation are shared?
- which request details are visible only to Alex?
- do private receipts remain excluded from shared history?
- are any submitted values repeated unnecessarily?
- can the full flow be completed with a keyboard?
- is the pending request still discoverable after a long update?

readout preparation
- Rachel: keep a short list of decisions needed from the review.
- separate launch blockers from documentation follow-ups.
- attach an owner to each unresolved question.
- keep the partner summary focused on user-visible behavior.
- reuse the existing Agents Platform v2 terminology.
- link the northwind/agent-handoff documentation changes.
- leave PR creation and ticket updates to their respective agent flows.
- do not treat these working notes as confirmation that a task completed.

next steps
- collect comments in the handoff notes before the readout.
- ask David to consolidate the documentation feedback.
- ask Kevin and Emma to confirm the guest-tenant coverage.
- ask Sarah to review the screenshots and recovery wording.
- keep Rachel informed of any change to the milestone scope.

end of sample update - the pending agent request still needs a separate response.`

const issueFieldOptions = { project: ['Agents Platform v2', 'Conversational AI'] }

const issueSchema = {
  type: 'object',
  required: ['project'],
  properties: {
    project: {
      type: 'string',
      title: 'Project',
      minLength: 1,
    },
    priority: {
      type: 'string',
      title: 'Priority',
      enum: ['Low', 'Medium', 'High'],
    },
  },
}

const projectSchema = {
  type: 'object',
  required: ['project'],
  properties: { project: issueSchema.properties.project },
}

const jiraScenario = {
  id: 'jira',
  chatId: 4,
  agentId: 4,
  label: 'Jira (Multi-question)',
  promptMessageId: 'jira-ask',
  draft: reminderDemoDraft,
  mode: 'form',
  server: 'Northwind Jira MCP',
  message: 'Choose a project and priority for the handoff docs.',
  schema: issueSchema,
  fieldOptions: issueFieldOptions,
  task: 'Document cross-tenant handoff for partner readouts',
  messages: [
    { id: 'jira-context', senderId: 4, text: 'JIRA-4593 is still New. Kevin owns the guest-tenant re-auth fix; David is covering the migration guide.', time: '10:18 AM' },
    { id: 'jira-ask', senderId: 'me', text: 'create a ticket: document cross-tenant handoff for partner readouts. assign to David Nguyen.', time: '10:19 AM' },
    { id: 'jira-request', senderId: 4, elicitationId: 'jira', time: '10:19 AM' },
  ],
  result: '✅ Demo ticket created: "Document cross-tenant handoff for partner readouts". Assigned to David Nguyen.',
}

export const elicitationScenarios = [
  jiraScenario,
  {
    ...jiraScenario,
    id: 'jira-single',
    label: 'Jira (Single-question)',
    message: 'Choose a project for the handoff docs.',
    schema: projectSchema,
    messages: jiraScenario.messages.map(message => message.elicitationId
      ? { ...message, elicitationId: 'jira-single' }
      : message),
  },
  {
    id: 'github',
    chatId: 34,
    agentId: 34,
    label: 'GitHub connection (URL mode)',
    promptMessageId: 'github-ask',
    draft: reminderDemoDraft,
    mode: 'url',
    server: 'Northwind GitHub MCP',
    message: 'Connect GitHub to open the handoff documentation PR.',
    url: 'https://connect.northwind.example/github/authorize?scope=pull_requests',
    task: 'Open the handoff documentation PR',
    messages: [
      { id: 'github-context', senderId: 34, text: 'The handoff documentation changes are ready for review in northwind/agent-handoff.', time: '10:21 AM' },
      { id: 'github-ask', senderId: 'me', text: 'open a draft PR for the handoff docs. Rachel and David should review.', time: '10:22 AM' },
      { id: 'github-request', senderId: 34, elicitationId: 'github', time: '10:22 AM' },
    ],
    result: '✅ Demo draft PR ready in northwind/agent-handoff: "Document cross-tenant handoff". Reviewers: Rachel Thompson and David Nguyen. No real PR was created.',
  },
  {
    id: 'group',
    chatId: 16,
    agentId: 4,
    label: "Group chat (Alex's private view)",
    promptMessageId: 'group-ask',
    draft: reminderDemoDraft,
    mode: 'form',
    server: 'Northwind Jira MCP',
    message: 'Choose a project for the handoff docs.',
    schema: projectSchema,
    fieldOptions: issueFieldOptions,
    task: 'Document cross-tenant handoff for partner readouts',
    isPrivate: true,
    messages: [
      { id: 'group-context', senderId: 12, text: 'can we get the cross-tenant handoff notes ready for the partner readout? David can take the first pass.', time: '10:24 AM' },
      { id: 'group-ask', senderId: 'me', text: [{ type: 'mention', name: '@Jira' }, ' create a ticket for the partner-readout handoff docs. assign to David Nguyen.'], time: '10:25 AM' },
      { id: 'group-request', senderId: 4, elicitationId: 'group', time: '10:25 AM' },
      { id: 'group-continues', senderId: 15, text: 're-auth fix is still on track. Emma has the guest-tenant smoke test queued.', time: '10:26 AM' },
      { id: 'group-reply', senderId: 12, text: 'thanks Kevin. keeping the readout scoped to the current milestone.', time: '10:27 AM' },
    ],
    result: '✅ Demo ticket created: "Document cross-tenant handoff for partner readouts". Assigned to David Nguyen.',
  },
]

export const elicitationDemoScenarios = [
  ...elicitationScenarios.filter(scenario => scenario.mode === 'form').map(scenario => ({
    id: scenario.id,
    scenarioId: scenario.id,
    chatId: scenario.chatId,
    label: scenario.label,
    sharedView: false,
  })),
  {
    id: 'group-audience',
    scenarioId: 'group',
    chatId: 16,
    label: 'Group chat (Audience view)',
    sharedView: true,
  },
]

export const jiraSequentialRequests = ['project', 'priority'].map((key, index) => ({
  ...elicitationScenarios[0],
  id: `jira-${key}`,
  parentId: 'jira',
  requestLabel: `${issueSchema.properties[key].title} request`,
  previousRequestId: index === 1 ? 'jira-project' : undefined,
  nextRequestId: index === 0 ? 'jira-priority' : undefined,
  message: index === 0
    ? 'Choose a project for the handoff docs.'
    : 'Set the priority for the handoff docs.',
  task: `${issueSchema.properties[key].title} for the partner-readout documentation ticket`,
  schema: {
    type: 'object',
    required: issueSchema.required.filter(requiredKey => requiredKey === key),
    properties: { [key]: issueSchema.properties[key] },
  },
}))
