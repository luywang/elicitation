# Design Guide

## Color Palette

### Layout Surfaces

| Element | Hex | Usage |
|---------|-----|-------|
| Title Bar | `#EBEBEB` | Top header bar containing search and navigation |
| App Bar (Nav Rail) | `#EBEBEB` | Far-left vertical icon navigation |
| Search Bar | `#FAFAFA` | Search input in the title bar |
| Chat List | `#F5F5F5` | Chat list panel (right of the app bar) |
| Chat Canvas | `#FFFFFF` | Main area where chat messages are displayed |
| Agents Rail | `#FAFAFA` | Right-side rail for per-conversation agents |
| Channel Thread Rail | `#FFFFFF` | Right-side rail for a channel post's replies |

The title bar, app bar, and chat list form a cool neutral palette that matches current Microsoft Teams. The chat list is slightly lighter than the chrome so its surface reads as a container nested inside it. The search bar is the lightest surface in the header, floating on top of the title bar.

### Message Bubbles

| Element | Hex | Alignment |
|---------|-----|-----------|
| Other User | `#F5F5F5` | Left-aligned |
| Current User | `#E8EBFA` | Right-aligned |

### Chat List

| Element | Hex | Notes |
|---------|-----|-------|
| Chat item hover + selected | `#FCFBFA` | Same fill for both states — a chat doesn't get a separate "selected" treatment. Subtle off-white above the `#F5F5F5` panel. |
| Active tab text | `#242424` | Bold, no background fill |
| Inactive tab text | `#616161` | Regular weight, no background fill |

**Shape:** hover/selected fills render as a rounded rectangle with side insets (`margin: 0 8px`, `border-radius: 4px`, content `padding` reduced by the same amount) — the highlight does **not** stretch full-width of the panel. Applies uniformly to chat items, pinned items (Copilot / Quick views), team rows, and channel rows.

## Typography

Sourced from live Teams (dev-tools inspection).

### Font Stack

```css
font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui,
             'Apple Color Emoji', 'Segoe UI Emoji', 'Segoe UI Web', sans-serif;
```

Set globally on `body` in `src/index.css`. All components should inherit — avoid overriding `font-family` in component CSS.

### Base Body Text

- **Size:** `14px` (Teams expresses this as `1.4rem` on a `10px` root; we use px directly)
- **Line height:** `1.4286` (unitless, inherited; produces 20px for 14px text)

### Chat List Item Names

- Size: 14px
- Weight: `400` regular, `600` when the chat is bold/unread

### Chat Header Name

- Size: 18px
- Weight: `700`
- Line height: inherits the body `1.4286` (≈25.7px at 18px)

### Chat Header Tabs

- Size: 14px
- Weight: `400` inactive, `600` active
- Color: `#424242` inactive, `#242424` active
- Spacing: `6px` gap between tabs
- Truncation: `max-width: 150px` with `text-overflow: ellipsis` and `white-space: nowrap` — keeps long chat names from breaking the header layout
- Active tab marker: 3px underline in Teams purple (`#6264A7`), `2px` border-radius, spans the tab label width only (not the full button click area — rendered via `::after` on the content box)

## Avatar Sizing

Pass `size` to the common `Avatar` component. Established sizes:

| Surface | Size |
|---|---|
| Chat list item | `20` |
| Title bar (current user) | `28` |
| Chat view header | `28` |
| Message row | `32` |
| Agents rail list + detail header | `24` |
| Prompt-suggestions empty state | `72` |

The status dot scales automatically (~28% of avatar size, min 6px) — no need to tune it per surface. Matches real Teams: 20px avatar → 6px dot, 28px → 8px, 32px → 9px, 36px → 10px.

### Avatar Shape

- **People, groups, agents:** circle (`border-radius: 50%`).
- **Channels** (`contact.isChannel`): rounded square. Radius is ~18% of size (min 3px) so it scales with the surface — matches the way Teams visually distinguishes channels from chats in the unified chat list.

## Dividers

Standard divider used throughout the app (chat list header rows, chat view tab bar, section separators):

- **Style:** `1px solid #E8E8E8`
- Use consistently anywhere a subtle horizontal rule is needed between sections.

## Iconography

When you need a new icon, start your search at [fluenticons.co](https://fluenticons.co/) — it's the Fluent UI icon set that matches Teams' visual language.

Before adding an icon inline, check `src/components/common/Icon.jsx` — the shared library already covers common cases (`Close`, `Plus`, `ChevronDown`, `ChevronLeft`, `Send`, `Clock`, `Search`, `Dots`, `EmojiAdd`, `Edit`, `Lock`). Add new reusable icons there rather than inlining SVG in feature components.

### App Bar (Nav Rail) Icons

- **Size:** 24×24 SVG inside a 28×28 wrap (larger than Teams' typical 20px — the icons read more clearly at this size and the prototype skews the detail up slightly)
- **Inactive state:** Outlined icons, `#666666`
- **Active state:** Filled icons, Teams purple (`#5B5FC7`); same color drives a 3px left-edge active indicator spanning the **full height of the nav-item row** (flush top to bottom, not capped) and an 8% tinted background fill (`rgba(91, 95, 199, 0.08)`)
- **Clickable surfaces:** `chat` and `activity` toggle the left pane (ChatList ↔ ActivityList). Others are decorative for now.

## Message Patterns

### Bubble / compose alignment

Bubble edges line up with the edges of the compose field in all chat canvases (1:1, group, and channel) so the conversation reads as a single vertical column anchored to the same left/right rails as input:

- Others' bubble **left** edge aligns with compose left edge
- Mine bubble **right** edge aligns with compose right edge
- Avatars extend **past** those rails (to the left for others, to the right for mine in group chats)

Implemented by setting `.messages-container` side padding to `24px` (matching `.chat-compose`), then pulling the message row horizontally with `margin-left: -40px` (others) / `margin-right: -40px` (mine + avatar) so the 32px avatar + 8px gap lands outside the compose rail. In 1:1 chats my own messages have no avatar, so the mine row sits flush with no negative margin.

### Reactions

Reaction pills render under the bubble (left-aligned for others' messages, right-aligned for mine). Pills are oval (`border-radius: 12px`, `height: 24px`), white background with a `1px solid #E0E0E0` border. A reaction the current user has added flips the border to Teams purple (`#6264A7`) so "mine" vs "theirs" is visually clear.

- **Hover toolbar** (`MessageActions`) appears above the bubble on hover: four quick-reaction emojis (`👍 ❤️ 😂 😮`), a full emoji-picker trigger, a divider, then `Edit` and `More options`. Quick reactions toggle the current-user flag on that emoji when clicked.

### Thread reply indicator

Under a bubble that has replies (channel posts with `replies`, private agent threads with a `threadReply` badge), a small pill shows:
- Up to 3 participant avatars (18px, overlapping `-6px` with a 1.5px white ring)
- `1 reply` / `N replies` label in 12px/600 Teams purple (`#6264A7`)
- Hover fills with `#F0F0F0`

Click behavior depends on surface:
- **Channel post:** opens `ChannelThreadRail` with root + replies + compose
- **Private agent thread (Jira demo flow):** toggles the `AgentsRail` open/closed on the agent who owns the thread

### Private (only-you) bubble

Used for the anchor message of an agent thread that's visible only to the user and the agent:
- A `PrivateDisclaimer` strip at the top: lock icon + `Only you can see this conversation` in 11px `#616161`
- A thin `1px solid #BDBDBD` border around the whole bubble
- Background stays the standard mine color (`#E8EBFA`)

### Channel posts

Channel chats render a "Threads" layout. Each post has a `subject` (15px/600) rendered inside the bubble above the body. Posts live in `src/data/channelPosts.js` keyed by channel contact id. Replies are shown in `ChannelThreadRail`, not in the main canvas — the main canvas only shows the root posts.

Channel post bubbles get a slightly wider max-width (`80%` vs the default `65%`) because they tend to be announcement-style and run longer.

### Prompt suggestions

New-session empty state for an agent chat: centered 72px avatar + agent name + short description + a 2×3 grid of suggestion cards. Defined in `src/data/promptSuggestions.js` keyed by agent contact id; each card has a `title`, `description`, the `text` to send, and a canned `response`.

## Adaptive Cards

### Host-managed elicitation prototype

The welcome modal uses the title "Elicitation", subtitle "Unblock agents in collaboration without losing the conversation", and section heading "Three scenarios to try" (displayed in uppercase). In its review-controls overview, put "Placement." before "Rendering choices.".

Elicitation uses a distinct rounded container, not a normal chat bubble. Inline requests and timeline receipts show Jira or GitHub as the message sender, with the standard 32px avatar outside the card and a regular-weight sender name plus timestamp above it. Docked and overlay requests instead render as composer panels, not message rows: put a 24px agent avatar and regular-weight sender name inside the gray host header alongside the privacy legend, wrapping when needed, with no external avatar, name or timestamp. Apply the same pattern to Jira, GitHub and private-group requests. A divider separates Teams-owned chrome from server-supplied copy and fields. Teams owns status, Submit/Continue, Decline and close-to-cancel controls. No "verified safe" badge is used.

Keep elicitation lightweight: use 12px card padding, 8px spacing between related sections, 12px between questions, and a compact action row. Desktop choices and buttons are 32px tall; conversational rows have 2px gaps and 18px letter badges. Use 44px targets for coarse-primary-pointer/touch devices, not merely narrow desktop panes. Keep the two-row privacy/status header and readable text sizes; reduce spacing and redundant copy instead of shrinking type. Remove repetitive help from the mock schemas, but render meaningful descriptions whenever supplied and associate only existing help/error elements with inputs. Do not truncate server instructions, validation, destination URLs or consent information.

Inline card width is capped at 520px; a sender/avatar row can occupy 560px. Do not offer "Expand form" or "Collapse form" controls; inline forms keep their compact width. Docked and overlay cards instead match the compose box's left edge, right edge and width at every pane size, using its same 24px inner side insets rather than a message-width cap. Keep compact vertical spacing and the existing gray card surface.

Overflow scrolls inside the pinned gray card, not around it, so a scrollbar never shifts the panel's outer alignment. In narrow panes, put the privacy legend below the sender and keep the dismiss control beside the sender. Cards size to content, targeting roughly 240–280px for one conversational question and 360–420px for two on desktop; these are design targets, not clipping heights. Let copy wrap without clipping. Remove the repeated "Your answers are sent..." footer; keep the server in the header and show "Next submits this answer." in the navigation row only when Next actually submits a separate request. Returning from read-only review must not imply resubmission.

The default placement is labeled "Inline message (recommended)", aligned to the compose left edge. When the request scrolls completely out of view, a compact reminder above compose links back to it. Clicking "View request" smoothly centers the request and its sender in the chat viewport instead of aligning them to the top, within the available scroll range. Review controls allow comparison with a docked, scrollable card above compose; compose remains enabled in both treatments. Switching placement preserves draft values.

In docked placement, use the prompt-attached task status as the original scroll/visibility anchor, not a separate waiting-message marker or "View request below" link. Show the open gray card without a separate Collapse/Expand row or manual visibility controls. Remove the outer dock's gray fill and top border: only the elicitation card has a gray surface and outline, with the surrounding area matching the white compose surface. When the prompt-attached status leaves the chat viewport, automatically collapse the dock into the same bordered reminder used by inline placement: a pale purple fill (`#F5F5FC`), thin purple-gray border (`#D3D5ED`), clock icon, regular-weight "Jira needs your input" label (GitHub for URL requests), and right-aligned semibold "View request" action. Reuse one reminder renderer for both placements; the entire banner is one native button with hover and keyboard-focus feedback, keeping the label clickable too. Do not add Collapse/Expand labels. Clicking the reminder or Alex's prompt-attached status reopens the dock and smoothly returns the conversation to the original prompt, not to the dock itself. Keep it open during that return scroll; automatically collapse it again when the status is subsequently scrolled away. Collapsing only hides the form: preserve choices, validation and request state, and keep private-group reminders visibly private. If focus was inside the collapsing form, move it to compose without scrolling. Completed receipts still return to the conversation.

Active requests attach an unboxed CoT-style **AgentTaskStatus** directly below the original user prompt, outside the bubble and aligned with its edge. Use a 16px agent avatar, muted 12px regular text such as **Jira is waiting for input**, a 6px gap, and a small right chevron. Omit the respondent's name from the waiting-for-input label. The whole row is a keyboard-accessible button for Alex that reuses **View request** navigation in every placement; in docked placement it also reopens an automatically collapsed form. Shared-history audiences see the same generic status as noninteractive text without a chevron, but no private questions, URLs, answers, or receipts. Show only workflow state, not reasoning or form content. Update the label during submission, connection checks, server confirmation, and failure; remove it when the request resumes, completes, is declined, canceled, or expires. Sequential requests keep the attachment under the same original prompt while targeting the current question. Do not add a background, border, sender header, or separate waiting-message bubble. This live status is distinct from the existing final-result **ChainOfThought** completed-steps disclosure.

In the Jira group scenario, Alex invokes **@Jira** in a public message using the normal mention styling, not a private slash-command invocation. The elicitation and submitted-answer receipts remain private to Alex; Jira's final ticket-created message is public and visible in shared-history preview without a private-conversation disclaimer. Do not repeat private Project/Priority answers in that public completion. Prefix successful ticket-created and PR-ready messages with **✅**; keep the explicit demo/no-real-PR wording.

An additional "Overlay compose" placement explores the user's Copilot desktop reference beyond the PM spec. The request occupies the composer surface instead of sitting above an enabled composer; the underlying composer is hidden and inert, and sending is blocked in this chat until the request is submitted, declined, canceled or expires. Preserve its draft and restore it when the overlay resolves. Do not trap the user in a page-wide modal: conversation history, navigation and other chats remain available. Retain sender attribution, the private-message legend, all field renderers and existing Submit/Decline/dismiss controls. Failed requests stay over compose with Retry and Cancel; URL requests remain there until server confirmation or cancellation. Sequential Jira requests retain the overlay between Project and Priority. The overlay never auto-collapses and scrolls internally on small screens; private requests must not block or appear in shared-history previews. Resolved receipts return to the original timeline marker. This is a client placement exploration, not an MCP protocol extension; do not add an experimental suffix to its label.

After "View request" finishes scrolling, briefly highlight the destination card with a soft red fill (`#FDF0F0`) and red border/1px outline (`#D9898B`) for one second, then restore its normal appearance. This is a one-time navigation cue, not an error or warning status; do not loop it. Reduced-motion mode uses a static one-second tint instead of a fade. Keep keyboard focus on the request, and clear the cue when navigating away.

Pending requests follow the user's Teams targeted-message screenshot: a 1px dashed gray outline (`#B3B3B3`), 12px corners, and the same light gray background (`#F5F5F5`) across the header and form body. These colors were sampled from the reference image. Do not use a colored left stripe or outer shadow on pending cards. Keep inputs white for legibility. Do not use a "For you" pill. Instead, use the reference's plain lock-and-text legend, "Only you can see this message," above the status row. Outside the explicit one-second navigation cue, do not use warning colors, pulsing, animation, or new notifications to attract attention.

Keep the header to two text rows: the privacy legend, then a clock/status row with the requesting MCP server name inline after a middle dot. Do not add a separate "Connected server" line. MCP requires clear requesting-server attribution, not that specific wording or layout. Pending "Waiting for your input" and "Waiting for you to finish on the website" statuses use 13px semibold purple text; the inline server name uses 11px regular gray text. Allow natural wrapping on narrow panes. The card-level emphasis disappears when the user has responded or the request resolves.

The privacy legend reuses `PrivateDisclaimer` with the exact text "Only you can see this message," a 14px lock icon, and 13px regular gray (`#707070`) text. It has no pill, border, or separate background. Show it once in the host header of pending requests, including 1:1 agent chats; private group requests retain it in resolved receipts too. Accepted form receipts summarize the choices actually submitted, such as "Project: Agents Platform v2" or "Priority: High"; a combined request lists both fields. Keep these summaries in the request's original visibility scope: private group receipts and their values never appear in shared-history previews. Declined, canceled and expired receipts do not summarize unsubmitted choices. Terminal requests collapse to a neutral compact receipt; task results are separate messages. URL consent transitions to a waiting state, not success. The website step is an explicitly labeled local simulation with no external navigation or account access.

For URL mode, completing the simulated website step triggers a delayed, simulated `notifications/elicitation/complete` event and automatically resumes the task. Consent or returning without connecting is not completion. While awaiting confirmation, show "Waiting for server confirmation" instead of asking the user to finish an already-completed step. Keep "Check again" as a secondary manual fallback if confirmation does not arrive, not a required step. Ignore duplicate, stale and no-longer-active completion events. This remains a local simulation, not a real MCP connection.

Do not show explanatory footer wording about Teams managing the request or how to cancel. The explicit actions and accessible dismiss X provide those affordances. Do not add form expansion controls to the action row or a separate footer.

The slim prototype scenario bar and its Review controls are demo scaffolding, not proposed Teams production chrome. Label the selector "SELECT A DEMO SCENARIO:" and its options "Jira (Form mode)", "GitHub connection (URL mode)", and "Jira form in group chat". Pending requests survive chat navigation in this prototype; explicit close/Escape cancels them.

Review controls offer Dropdown, Selectable chips, and Radio buttons for single-select options. Switching renderer preserves selected values and validation state; selection alone never submits. Chips use native radio inputs with keyboard navigation, a checkmark and Teams-purple selected styling (`#E8EBFA` fill, `#5B5FC7` border), and a visible focus outline. Radio buttons retain their native indicator. Options wrap on narrow panes, and all styles retain explicit Submit and Decline controls.

Review controls also offer "Conversational choices": lettered selectable rows and a custom Project text-entry row. Use Teams purple for selected rows, neutral circular letter badges, native radio semantics and visible keyboard focus. In one combined request, show both Project and Priority together as distinct question groups in the same card, with one Submit and no progress or Next/Back navigation. Keep both answers editable until that single submission, validate both together, and retain per-question help and errors. The same layout applies across all placements and the private group scenario. Do not offer Skip for required questions. Project is a nonempty string in the mock server schema, with suggested project names supplied separately as prototype UI hints, not a strict enum that the client overrides. Priority remains enum-constrained. Trim custom project names at submission and reject whitespace-only entries. Preserve custom values when switching to Dropdown/chips/radios by showing the current custom value as a choice.

Use "questions", not "fields", in user-facing request-flow controls: "One request with two questions" and "Two requests, one question each". Label the renderer selector "Choice rendering". On a fresh load, default to "Conversational choices" and "Two requests, one question each", starting with the Project question; retain the default inline placement. Internal schema properties and code identifiers can retain field terminology.

Jira can demonstrate one request containing Project and Priority, or two sequential single-field requests. In the sequential flow, only Project is requested initially; accepting it produces a compact receipt and a separate Priority request with its own identity, schema, actions and validation. Center and focus the follow-up request. The task completes only after Priority is also accepted; declining, canceling or expiring either request stops that flow. Review controls act on the current request, and the reminder returns to that request rather than the earlier receipt. Changing the Jira flow explicitly resets the Jira demo; changing only rendering style does not.

All four question renderers and all three placements use the same progress and Next/Back navigation for two separate requests. Show "1 of 2" with Back disabled on Project; Next validates and submits Project, with explicit copy that the answer is being sent. Priority shows "2 of 2" and final Submit. Back reviews the submitted Project read-only at "1 of 2", without reopening, editing or resubmitting it. Next returns locally to the pending Priority request and preserves its draft. Read-only review offers no Decline action for the already accepted request; dismiss/Escape still cancel the current pending request. Navigation is client UI, not an MCP undo capability. Completed receipts remain in history.

User-facing request controls must not imply capabilities beyond MCP elicitation. Declined, canceled and expired receipts do not offer task restart or request reopening. "Restart scenario" exists only in Review controls to reset the local demo; it is not an MCP action.

At narrow chat-pane widths, decorative header tabs and compose toolbar controls collapse so the message input and Send remain usable. This responds to the pane width, including when a sidebar or rail reduces the canvas, rather than only the overall window width.

**Agents send rich, interactive content via the [Adaptive Cards framework](https://adaptivecards.microsoft.com/)** — the format the Teams team recommends for agent-authored content. When the user asks you to have an agent send content (status summaries, ticket details, action prompts, etc.), reach for an adaptive card rather than freeform text when the content is structured.

In the prototype's message model, adaptive cards attach to a message via `message.cards` — an array of card objects. The renderer (in `MessageRow.jsx`) currently supports:

```js
{
  accentColor: '#5B5FC7',                  // left border color (3px stripe)

  // Header row — optional Office-app icon tile + title + optional badge.
  iconType: 'word',                        // 'word' | 'excel' | 'powerpoint' | 'outlook' | 'teams'
  title: 'Northwind partner readout — Brief.docx',
  subtitle: 'One-pager covering scope, status, key risks, and partner asks.',
  badge: { text: 'Ready', tone: 'green' }, // tone: 'amber' | 'green' | 'purple' | 'neutral'

  // Plan steps with status pips (pending → running → done).
  steps: [
    { text: 'Aggregate context from the last 30 days', status: 'done' },
    { text: 'Pull external signals with citations', status: 'running' },
    { text: 'Draft one-page brief in Word', status: 'pending' },
  ],

  // Grouped sections — each can mix headings, bullets, free text, and facts.
  sections: [
    { heading: 'Sources', bullets: ['Northwind launch channel', '3 partner email threads'] },
    { heading: 'Output', text: 'One-page Word summary with inline citations.' },
  ],

  // Inline label/value pairs (still useful for compact metadata).
  facts: [
    { label: 'Citations', value: '8 sources' },
    { label: 'Saved to', value: 'Northwind / Launch /' },
  ],

  // Subtle metadata strip with a top divider — good for "Generated by..." lines.
  footer: 'Generated by Cowork · Mon 9:11 AM',

  // Link-style action buttons.
  actions: ['Open in Word', 'Show citations'],
}
```

Schema rules:
- **Office-app icon tiles** (`iconType: 'word' | 'excel' | 'powerpoint' | 'outlook' | 'teams'`) render a 32px rounded-square tile with the brand color and capital letter — use them for **artifact cards** so generated deliverables read as M365 outputs at a glance. Pair with `accentColor` matching the brand color (`#2B579A` Word, `#217346` Excel, `#B7472A` PowerPoint, `#0078D4` Outlook, `#5B5FC7` Teams).
- **Plan cards** should use `iconType: 'teams'`, `badge: { text: 'Awaiting approval', tone: 'amber' }`, and `steps` with all `status: 'pending'`. Use `actions: ['Approve & run', 'Edit plan']` (or similar) so the plan reads as a checkpoint.
- **Artifact cards** (a deliverable Cowork produced) should use the matching Office `iconType`, a `subtitle` describing what the artifact is, optionally a `badge: { text: 'Ready', tone: 'green' }`, and a `footer: 'Generated by Cowork · <time>'`.
- **Daily/recurring outputs** (digests, summaries, reports) should use `sections` with one heading per theme — preserves the "scannable, themed" reading pattern users expect from agent reports.

Real Adaptive Cards support richer elements still (images, input fields, action sets, containers, choice sets). Extend the renderer in `MessageRow.jsx` and the CSS in `ChatView.css` (`.adaptive-card`, `.card-*`) as the prototype needs them — match the [official Adaptive Cards samples](https://adaptivecards.microsoft.com/) and the [design best-practices guide](https://adaptivecards.microsoft.com/?topic=design-best-practices) for visual fidelity.

## Teams and channels

Channels appear in the chat list grouped under their parent team:
- Teams are defined in `contacts.js` via the `teams` export (id, name, initials, color, `channels: [{ id, bold? }]`).
- Team icons use the rounded-square treatment (same as channel avatars), indent-aligned with their channel rows.
- Clicking a channel selects it; channel chats use the "Conversation" / "Shared" tabs (vs "Chat" / "Shared" / "Recap" / "Storyline" for regular chats).

## Demo Hint Arrows

Red pulsing arrows (`#E8173A`) cue the viewer to the next click target during a prototype walkthrough. Use the reusable **`DemoArrow`** component in `components/common/` — do not inline a new SVG arrow.

**Visual spec:**
- Color: `#E8173A`
- Animation: ~1.5s opacity (`1` → `0.4`) + `translate` nudge (3px) toward the target
- Directions: `'left' | 'right' | 'up' | 'down'`
- Size: 24px default, caller-tunable

**Usage rules:**
- **Positioning is the caller's job.** Typically `position: absolute` anchored near the target, inside a wrapper with `pointer-events: none` so clicks pass through to the target underneath. Wrap `DemoArrow` in a positioning `<span>` / `<div>` rather than relying on the arrow's own layout.
- **Arrows are ephemeral.** Track a `show/hide` state wherever the target's click handler lives and unmount the arrow once the target is clicked so it doesn't linger after the action is taken. Clearing persistently (rather than toggling) matches demo/tutorial conventions.
- One arrow per target at a time — don't stack hints.

The disabled scripted Jira flow in `ChatView.jsx` retains pre-`DemoArrow` inline arrow styles (`.main-compose-hint-arrow`, `.demo-hint-arrow-send` in `Compose.css`; `.agent-chat-hint-arrow` in `AgentsRail.css`) as a reference pattern only. Any new walkthrough should use `DemoArrow` instead.
