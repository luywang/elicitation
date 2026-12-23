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

The app opens in Jira with a pending Project request, using **Conversational choices** and **Two requests, one question each** by default. Placement defaults to inline. Use the prototype scenario bar to explore:

- **Jira (Form mode):** submit without a project to see validation; choose a project and priority to resume the task. In **Review controls → Jira request flow**, compare **One request with two questions** with **Two requests, one question each**. The second flow asks for Project first, retains its accepted receipt, then asks for Priority in a separate request. The task completes only after both requests are accepted. Changing the flow resets the Jira demo.
- **GitHub connection (URL mode):** review the full destination and consent to open the local simulation. **Simulate connection** returns to Teams; a simulated server completion notification then automatically resumes the task. **Check again** remains a manual fallback if confirmation does not arrive. Returning without connecting does not complete the request; use **Open simulation** to finish the website step.
- **Jira form in group chat:** Alex publicly mentions **@Jira**, then responds privately while the team keeps chatting. Jira's ticket-created confirmation is public. In **Review controls**, switch to **Shared conversation history** to see the prompt and completion without private requests or submitted-answer receipts.

**Review controls** also compares inline-plus-reminder with docked placement, simulates a failed or expired request, and restarts the scenario. Each scenario prefills the composer with a long sample Northwind update: click **Send** to push the pending inline request out of view and reveal its reminder above compose, then use **View request** to return. The draft is editable and is never sent automatically. Selecting a scenario with an empty composer or restarting the scenario reloads the sample draft. Form entries survive placement changes and chat navigation. Accepted form receipts reflect the submitted choices, for example **Project: Agents Platform v2** or **Priority: High**. Private group receipts and their summaries stay out of shared history. Decline and cancel have distinct receipts without submitted-choice summaries; failed requests retain entries for retry.

For form requests, **Review controls → Choice rendering** switches between **Dropdown**, **Selectable chips**, **Radio buttons**, and **Conversational choices** without clearing answers. Conversational choices shows lettered rows and a custom project-name input. A combined request displays Project and Priority together in one card, with no progress or Next/Back navigation; one **Submit** validates and sends both answers. Both questions remain editable until submission, including in the private group scenario and all placements. Project accepts nonempty free text in the mock schema; its suggested names are prototype UI hints, while Priority remains a strict enum. Switching to another renderer retains a custom project as a selectable choice.

**Two requests, one question each** uses progress and **Next/Back** navigation across all four renderers and all three placements. Project shows **1 of 2**; **Next** validates and submits that request before Priority appears at **2 of 2**. From Priority, **Back** reviews the submitted Project read-only; **Next** returns to Priority without resubmitting Project or clearing the Priority draft. Final **Submit** sends Priority. Back does not undo an accepted MCP response. Failure/expiry controls and the reminder still target the current request, even during read-only review; stopping either request prevents task completion.

In **Docked above compose**, there are no manual Collapse/Expand controls or extra gray outer container. The gray elicitation card sits directly above the white compose surface. Sending the long sample update pushes the prompt-attached task status offscreen and automatically collapses the dock to the same pale-purple bordered reminder used inline, with **Jira needs your input** and a right-aligned **View request** action. The whole banner is clickable. Clicking it or Alex's prompt-attached status reopens the card and returns the conversation to the original prompt. Choices survive collapse, and scrolling the status away again collapses the dock again. There is no separate **View request below** timeline marker.

While a request is active, a compact CoT-style status sits directly beneath the original prompt: agent icon, **Jira is waiting for input**, and a chevron. Alex can click it to reach the elicitation UI in any placement, including reopening a collapsed dock. Shared-history audiences see the same generic status without navigation; private requests, URLs, answers and receipts remain hidden, while the final ticket-created message is public. Status copy distinguishes input, submission, retry, connection checks and server confirmation, and disappears when the request resumes or stops. Sequential questions keep one attachment targeting the active request. This is workflow status, not a reasoning trace. Successful Jira and GitHub completion messages start with **✅**.

Elicitation cards use compact 32px desktop choices, 18px conversational letter badges, tighter spacing and a single action row. Repetitive mock helper copy and the duplicate server-disclosure footer are removed; the privacy legend, requesting server, validation and explicit submission remain. **Next submits this answer.** appears only for the first separate request. Inline cards stay capped at 520px without Expand form or Collapse form controls, and retain 44px targets for touch-primary devices. Content wraps and scrolls rather than being clipped; GitHub still shows its destination, consent explanation and local-simulation notice.

Docked and overlay requests align to the full compose-box width and place the agent avatar and name inside the gray card, without an external message avatar or timestamp. Inline requests and completed timeline receipts retain their message-style attribution.

**Review controls → Request placement → Overlay compose** explores a Copilot-desktop-inspired alternative beyond the PM spec. The request covers and blocks the current chat's composer until you submit, decline, cancel or the request expires; your draft is preserved. History and other chats remain accessible. Failed requests offer Retry and Cancel, GitHub waits for server confirmation, and sequential Jira keeps compose blocked between Project and Priority. All field renderers and private-group visibility apply unchanged. This is a client UX exploration, not a new MCP capability.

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
