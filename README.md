# Teams Shell

A high-fidelity static shell of the Microsoft Teams Chat UI, meant as a starting point for prototyping new Teams features. Fork this repo, drop in your idea, and you'll have a realistic-looking Teams surface from day one — so the prototyping work goes into the feature, not the chrome.

## What's inside

- **Teams chat UI** — title bar, nav rail, chat list, chat view, compose, sessions rail, agents rail, channel-post threads
- **Realistic mock data** — contacts, conversations, agents, sessions, channels and channel posts — populated so the shell looks lived-in out of the box
- **Reactions, @mentions, reply threads, Adaptive Cards** — the message-level patterns partners expect from Teams, ready to wire up
- **Persona-anchored copy** — seeded content reads like a real person's Teams. See [`PERSONA.md`](PERSONA.md) for the character sheet driving message content
- **Component-scoped styling** — each `.jsx` has a sibling `.css`, no Tailwind or CSS-in-JS
- **Design guide** — color tokens, spacing, typography, card patterns, and layout decisions in [`DESIGN_GUIDE.md`](DESIGN_GUIDE.md)
- **Reference assets** — [`images/avatars/`](images/avatars/) holds agent logo/avatar sources used to build the UI (Copilot, Designer, Jira, Claude)

Nothing is wired to a backend. The shell is static on purpose — prototypes stay small, fast, and easy to hand off.

## Elicitation prototype

The welcome dialog summarizes the scenarios, default question flow, placement behavior and review controls. Reopen it with **Show welcome info** in the title bar.

The app opens in Jira with one pending request containing Project and Priority, using **Conversational choices** and a **paged, client-side flow**. Placement defaults to inline. Use the prototype scenario bar to explore:

- **Jira (Multi-question):** choose a project or enter your own, then use **Next** to optionally set Priority. Priority starts unselected and can be left unanswered. **Back** lets you revise Project. The final **Submit** sends all supplied answers together. Leave Project blank and click Next to try validation.
- **Jira (Single-question):** answer only the required Project question, then **Submit** directly. There is no Priority question or paging navigation. The two Jira scenarios share the 1:1 chat but preserve request state and answers independently, including when navigating away and back.
- **Group chat (Alex's private view):** Alex publicly mentions **@Jira**, then answers a single required Project question privately while the team keeps chatting. Submit sends Project directly, with no Priority question or paging controls. Jira's ticket-created confirmation is public.
- **Group chat (Audience view):** see the same group conversation and live task status without private questions, answers or submitted-answer receipts. Switching between group views preserves the pending request and later shows its public completion.

The GitHub URL-mode implementation is retained, but its scenario entrance, chat-list entry and welcome instructions are hidden.

**Review controls** also compares inline-plus-reminder with docked placement, simulates a failed or expired request, and restarts the scenario. Each scenario prefills the composer with a long sample Northwind update: click **Send** to push the pending inline request out of view and reveal its reminder above compose, then use **View request** to return. The draft is editable and is never sent automatically. Selecting a scenario with an empty composer or restarting the scenario reloads the sample draft. Form entries survive placement changes and chat navigation. Accepted form receipts reflect the submitted choices, for example **Project: Agents Platform v2** or **Priority: High**. Private group receipts and their summaries stay out of shared history. Decline and cancel have distinct receipts without submitted-choice summaries; failed requests retain entries for retry.

For form requests, **Review controls → Choice rendering** switches between **Dropdown**, **Selectable chips**, **Radio buttons**, and **Conversational choices** without clearing answers or changing the current page. Conversational choices shows lettered rows and a custom project-name input. All renderers show one question at a time. Answers remain editable until submission, including in the private group scenario and all placements. Project accepts nonempty free text in the mock schema; its suggested names are prototype UI hints, while Priority remains a strict enum in the multi-question scenario. Switching to another renderer retains a custom project as a selectable choice.

In the multi-question scenario, Project shows **1 of 2**; **Next** validates only Project and advances locally to Priority at **2 of 2**, without sending an answer or creating a receipt. **Back** returns to an editable Project while retaining the Priority draft. Final **Submit** validates both answers and sends them together in one response; final validation errors return to the first invalid question. The page and drafts survive placement changes, chat navigation and failure/retry. Decline, cancel or expiry discard the unsubmitted answers. There is no Jira request-flow selector.

In **Docked above compose**, there are no manual Collapse/Expand controls or extra gray outer container. The gray elicitation card sits directly above the white compose surface. Sending the long sample update pushes the prompt-attached task status offscreen and automatically collapses the dock to the same pale-purple bordered reminder used inline, with **Jira needs your input** and a right-aligned **View request** action. The whole banner is clickable. Clicking it or Alex's prompt-attached status reopens the card and returns the conversation to the original prompt. Choices survive collapse, and scrolling the status away again collapses the dock again. There is no separate **View request below** timeline marker.

While a request is active, a compact CoT-style status sits directly beneath the original prompt: agent icon, **Jira is waiting for input**, and a chevron. Alex can click it to reach the elicitation UI in any placement, including reopening a collapsed dock. Shared-history audiences see the same generic status without navigation; private requests, URLs, answers and receipts remain hidden, while the final ticket-created message is public. Status copy distinguishes input, submission, retry, connection checks and server confirmation, and disappears when the request resumes or stops. Both question pages share one attachment targeting the single request. This is workflow status, not a reasoning trace. Successful Jira and GitHub completion messages start with **✅**.

Elicitation cards use compact 32px desktop choices, 18px conversational letter badges, tighter spacing and a single action row. Repetitive mock helper copy and the duplicate server-disclosure footer are removed; the privacy legend, requesting server, validation and explicit submission remain. Next never implies submission. Inline cards stay capped at 520px without Expand form or Collapse form controls, and retain 44px targets for touch-primary devices. Content wraps and scrolls rather than being clipped; the retained GitHub implementation still shows its destination, consent explanation and local-simulation notice.

Each elicitation uses a distinct rounded white HTML-widget surface inset inside its targeted message. Only the privacy legend remains outside the widget: **Only you can see this message** inline, or **Only you can see this** in docked and overlay panels. Inline outer corners match regular message bubbles; panel and inner-widget corners are unchanged. Status, server attribution, dismiss, questions, validation, navigation, actions and resolved receipts are inside. This is a visual shell in the local React prototype, not remote HTML loading or an iframe integration.

Docked and overlay requests align to the full compose-box width and place the agent avatar and name inside the widget header, without an external message avatar or timestamp. Inline requests and completed timeline receipts retain their message-style attribution outside the targeted message.

**Review controls → Request placement → Overlay compose** explores a Copilot-desktop-inspired alternative beyond the PM spec. The request covers and blocks the current chat's composer until you submit, decline, cancel or the request expires; your draft is preserved. History and other chats remain accessible. Failed requests offer Retry and Cancel, GitHub waits for server confirmation, and Jira keeps compose blocked while navigating between Project and Priority. All field renderers and private-group visibility apply unchanged. This is a client UX exploration, not a new MCP capability.

Declined, canceled and expired requests offer no task restart or reopening. **Restart scenario** is a local demo reset in Review controls, not a protocol-backed user action.

All delivery, server identity, authorization, privacy targeting, external navigation and task results are simulated locally. No URLs are fetched or opened, and no credentials are requested. The form renderer intentionally covers the Project string and Priority enum in these scenarios, not the complete MCP schema. Pending state is in memory only and resets on reload; expiry is triggered by the review control rather than a production timeout. No real MCP client, Adaptive Cards SDK or backend is integrated.

Run the focused lifecycle checks with `node --test src\components\elicitation\requestModel.test.js`.

## Quick start

Requires Node 20.19+ (Vite 8 requirement).

```bash
npm install
npm run dev
```

Opens at http://localhost:5173.

### Commands

| Command | What it does |
|---|---|
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Production build to `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | ESLint |

## Project layout

```
teams-shell/
├── CLAUDE.md             Guidance for AI coding assistants working in this repo
├── DESIGN_GUIDE.md       Color tokens, spacing, icons, typography, card patterns
├── PERSONA.md            The fictional user persona driving all seeded copy
├── README.md
├── images/               Reference assets
│   └── avatars/          Agent logo/avatar sources (Copilot, Designer, Jira, Claude)
├── public/avatars/       Static avatar images
└── src/
    ├── App.jsx           Four-panel layout root
    ├── data.js           Barrel re-export of everything in data/
    ├── components/       TitleBar, NavRail, ChatList, ChatView (ChatHeader, Compose),
    │   │                  MessageRow, MessageActions, PromptSuggestions,
    │   │                  SessionsRail, AgentsRail, ChannelThreadRail
    │   └── common/       Shared primitives (Avatar, LinkCard, Icon, IconButton, ...)
    └── data/             Mock contacts, messages, agents, sessions, channel posts,
                          prompt suggestions
```

## Prototyping a feature

1. **Set up the scenario** — edit the mock data in `src/data/` to add a chat, channel post, agent, message thread, or session that fits your feature. All files are re-exported from `src/data.js` — import from there.
2. **Make the current user yours** — update `currentUser` in `src/data/contacts.js` (name, initials, avatar). The default avatar is a generic placeholder at `public/avatars/user.jpg`.
3. **Match the voice** — when adding messages, read [`PERSONA.md`](PERSONA.md) and reuse the listed collaborators, projects, and communication style instead of inventing new ones.
4. **Build or extend a component** in `src/components/` — every component has a scoped `.css` sibling. Reach for primitives in `components/common/` (Avatar, IconButton, Icon library, LinkCard, PrivateDisclaimer) before rolling your own.
5. **Match the visual language** — reference [`DESIGN_GUIDE.md`](DESIGN_GUIDE.md) for colors, spacing, typography, and the Adaptive Cards pattern for agent-sent rich content.
6. **Ship it** — `npm run build` produces a static bundle you can host anywhere.

## Stack

React 19, Vite 8. No routing, no state management library, no backend — deliberately small so the code stays easy to read and modify.
