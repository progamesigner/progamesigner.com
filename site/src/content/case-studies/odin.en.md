---
project: odin
lang: en
summary: "A platform for AI agents that I host myself, built as four services: Huginn holds the conversations, Muninn the memory, Skírnir runs the work and Sleipnir is where the agents live."
role: Design, build, operate
architecture:
  caption: How the four services fit together
  alt: "Architecture diagram of Odin. The list that follows describes its seven numbered connections."
  nodes:
    person: { label: Me, detail: "On a phone: Telegram, the HTTP API or SSH" }
    huginn: { label: Huginn, detail: "Agent service. Keeps conversations in PostgreSQL, owns the tools and queues runs. Python." }
    muninn: { label: Muninn, detail: "Memory server that speaks MCP. Rust." }
    vault: { label: Markdown vault, detail: "Plain files that I also open in Obsidian" }
    sleipnir: { label: Sleipnir, detail: "One container image: s6, Herdr, Moshi, Tailscale and the agent CLIs" }
    skirnir: { label: Skírnir, detail: "Runner. Go." }
    agents: { label: Agent CLIs, detail: "Claude Code, Codex, Copilot, OpenCode, Antigravity" }
  flows:
    - "I message an agent over Telegram or the HTTP API. Huginn stores the message as an event and answers in the same chat."
    - "Skírnir long-polls Huginn for runs, renews its lease while it works and reports the result. Huginn never connects to the runner."
    - "Skírnir starts an agent CLI in the workspace that belongs to the conversation."
    - "The only MCP server the CLI sees is Huginn's worker MCP, which lends it the agent's tools."
    - "Huginn calls Muninn with the memory scope bound in configuration, so an agent cannot pick another scope."
    - "Muninn reads and writes Markdown notes. I edit the same files in Obsidian."
    - "I reach the terminal panes inside Sleipnir over Tailscale SSH, and Moshi reports back to my phone."
facts:
  - { value: "4", label: "public repositories, all Apache-2.0" }
  - { value: "5", label: agent CLIs behind one runner }
  - { value: "3", label: "languages: Rust, Python and Go" }
  - { value: "1,000+", label: commits since May 2026 }
---

## Problem

I work with several AI agents at once. Some answer in chat on my phone, and others are coding agents in terminals. Left alone, each one forgets everything between sessions and keeps its history somewhere I cannot read or correct, and the ones in terminals stop when my laptop goes to sleep.

I wanted one platform that I host myself, where the agents share conversations and memory, keep working on a server, and stay within reach of my phone.

## Constraints

Agent subscriptions are logged in on particular machines, so the work has to run where the logins are. The service that holds the conversations should never need a connection into those machines.

Memory has to stay ordinary Markdown that I can browse and edit by hand. Several agents share one memory server, and one scope must not be able to read another scope's private notes.

Everything that hosts agents has to fit in one container image that Kubernetes can restart at any time. Agents need real tools, Docker included, but the container cannot run a privileged daemon.

## How it works

[Huginn](https://github.com/progamesigner/huginn) is the agent service. It keeps an append-only event log for every conversation in PostgreSQL, takes messages from Telegram and an HTTP API, and owns the agent loop and the tool registry. An event and its delivery plan commit in one transaction, and an outbox worker then sends the replies. Schedules and triggers start turns when I am not there.

[Muninn](https://github.com/progamesigner/muninn) is the memory: an MCP server over a folder of Markdown notes. Every call names a scope, by default an agent and a user. Each scope has a private folder with its own search index, and an operator can declare shared channels that chosen scopes may read or write. A write goes to a temporary file, is synced and then renamed into place, and a version check rejects an edit made against a stale copy.

[Skírnir](https://github.com/progamesigner/skirnir) is the runner. It is one Go binary that sits on a machine with agent logins, long-polls Huginn for runs and carries each one out with Claude Code, Codex, Copilot, OpenCode or Antigravity. A run sees only Huginn's worker MCP. Skírnir turns off the account's own MCP servers and connectors for that run.

[Sleipnir](https://github.com/progamesigner/sleipnir) is where the agents live. It is one container image in which s6-overlay supervises Herdr for the terminal panes, Moshi for reports to my phone, Tailscale for access and the agent CLIs. Skírnir and a cron scheduler are optional services in the same image. Docker builds go to a rootless sidecar in the same pod.

## Decisions

- The runner pulls work and Huginn never pushes it. Huginn needs no route to the machines that hold the logins, and a runner token can do nothing except claim runs.
- Memory is files, and the indexes can be rebuilt. I can open, fix or move a note in any editor, and Muninn rebuilds its catalog and search indexes from the vault.
- Scopes are separated by structure. Each scope's private notes and each shared channel have their own index, and a query opens only the indexes its scope may read. Another scope's private notes are in none of them, so nothing needs filtering out of a shared index.
- A remote run gets its tools through Huginn. The agent CLI receives the agent's MCP tools with the same memory scope as in chat, and it cannot choose a different scope.
- The image uses s6 in place of systemd. There is one supervision tree, and each service keeps its restart and logging rules next to it.

## Outcome

All four parts are public under Apache-2.0. Muninn, Huginn and Skírnir each publish versioned releases, and Sleipnir is published as a container image for amd64 and arm64.

I run the platform on my own Kubernetes cluster. That deployment is public as well: it is part of the manifests repository described in the [Homelab](/work/homelab/) case.
