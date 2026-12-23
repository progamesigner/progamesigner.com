---
project: odin
lang: zh-tw
summary: "我自己架設的 AI agent 平台，由四個服務組成：Huginn 管對話，Muninn 管記憶，Skírnir 負責執行工作，Sleipnir 是 agent 住的地方。"
role: 設計、開發、維運
architecture:
  caption: 四個服務怎麼分工
  alt: "Odin 的架構圖。圖上七條編號連線的說明列在圖的下方。"
  nodes:
    person: { label: 我, detail: "用手機：Telegram、HTTP API 或 SSH" }
    huginn: { label: Huginn, detail: "Agent 服務。對話存在 PostgreSQL，管理工具，把工作排進佇列。Python。" }
    muninn: { label: Muninn, detail: "用 MCP 溝通的記憶伺服器。Rust。" }
    vault: { label: Markdown vault, detail: "純文字檔，我也用 Obsidian 開同一批檔案" }
    sleipnir: { label: Sleipnir, detail: "一個容器映像：s6、Herdr、Moshi、Tailscale 與各家 agent CLI" }
    skirnir: { label: Skírnir, detail: "Runner。Go。" }
    agents: { label: Agent CLI, detail: "Claude Code、Codex、Copilot、OpenCode、Antigravity" }
  flows:
    - "我透過 Telegram 或 HTTP API 傳訊息給 agent。Huginn 把訊息存成事件，並在同一個聊天裡回覆。"
    - "Skírnir 用 long polling 向 Huginn 領工作，執行期間持續續約，做完再回報結果。Huginn 從不主動連到 runner。"
    - "Skírnir 在這段對話專屬的工作區裡啟動 agent CLI。"
    - "CLI 只看得到一個 MCP 伺服器，就是 Huginn 的 worker MCP，agent 的工具由它出借。"
    - "Huginn 呼叫 Muninn 時，記憶的 scope 已經由設定綁定，agent 沒辦法換成別的 scope。"
    - "Muninn 讀寫 Markdown 筆記，我用 Obsidian 編輯的是同一批檔案。"
    - "我透過 Tailscale SSH 連進 Sleipnir 裡的終端機 pane，Moshi 則把狀況回報到手機。"
facts:
  - { value: "4", label: "個公開 repo，都採 Apache-2.0" }
  - { value: "5", label: "種 agent CLI 共用一個 runner" }
  - { value: "3", label: "種語言：Rust、Python、Go" }
  - { value: "1,000+", label: "個 commit（2026 年 5 月起）" }
---

## 問題

我同時和好幾個 AI agent 一起工作：有的在手機的聊天軟體裡回我，有的是跑在終端機裡的 coding agent。放著不管的話，每個 agent 換一個 session 就什麼都忘了，歷史紀錄也存在我讀不到、改不了的地方；跑在終端機裡的那些，筆電一休眠就跟著停下來。

我想要一個自己架設的平台：agent 共用對話和記憶，在伺服器上持續工作，而且我用手機隨時找得到它們。

## 限制

Agent 的訂閱帳號登入在特定的機器上，所以工作必須在那些機器上執行。保管對話的服務不應該需要連進那些機器。

記憶必須維持一般的 Markdown 檔，讓我能直接瀏覽、手動修改。好幾個 agent 共用同一台記憶伺服器，但一個 scope 不能讀到另一個 scope 的私人筆記。

Agent 住的環境要能裝進一個容器映像，讓 Kubernetes 隨時可以重啟。Agent 需要真正的工具，包含 Docker，但容器裡不能跑有特權的 daemon。

## 運作方式

[Huginn](https://github.com/progamesigner/huginn) 是 agent 服務。它把每段對話存成 PostgreSQL 裡只能附加的事件紀錄，從 Telegram 和 HTTP API 接收訊息，並負責 agent 迴圈和工具註冊表。事件和它的送出計畫在同一筆交易裡寫入，再由 outbox worker 把回覆送出去。排程和觸發器會在我不在的時候啟動新的一輪對話。

[Muninn](https://github.com/progamesigner/muninn) 是記憶：一台架在 Markdown 筆記資料夾上的 MCP 伺服器。每次呼叫都要指明 scope，預設是一個 agent 加一位使用者。每個 scope 有自己的私人資料夾和搜尋索引，管理者也可以另外設定共用頻道（shared channel），開放給指定的 scope 讀寫。寫入時先寫到暫存檔，同步到磁碟後再改名到定位。編輯時會檢查版本，根據舊內容做的修改會被拒絕。

[Skírnir](https://github.com/progamesigner/skirnir) 是 runner，只有一個 Go 執行檔。它跑在已經登入 agent 帳號的機器上，用 long polling 向 Huginn 領工作，再交給 Claude Code、Codex、Copilot、OpenCode 或 Antigravity 執行。每次執行只看得到 Huginn 的 worker MCP；帳號本身設定的 MCP 伺服器和連接器，Skírnir 都會在這次執行中關掉。

[Sleipnir](https://github.com/progamesigner/sleipnir) 是 agent 住的地方。它是一個容器映像，由 s6-overlay 監管 Herdr（終端機 pane）、Moshi（回報到手機）、Tailscale（連線）和各家 agent CLI。Skírnir 和 cron 排程器是同一個映像裡可選的服務。Docker build 則交給同一個 pod 裡的 rootless sidecar。

## 關鍵決策

- 由 runner 主動來領工作，Huginn 從不往外推。Huginn 不需要連得到那些登入了帳號的機器，runner 的 token 除了領工作以外什麼都不能做。
- 記憶就是檔案，索引可以重建。任何一則筆記我都能用編輯器打開、修改或搬移，Muninn 能從 vault 把 catalog 和搜尋索引重建回來。
- 用結構隔開 scope。每個 scope 的私人筆記和每個共用頻道各有一份索引，查詢時只會打開這個 scope 有權讀取的那幾份。別的 scope 的私人筆記不在其中，所以不必再從共用索引裡過濾。
- 遠端執行的工具一律經過 Huginn。Agent CLI 拿到的是這個 agent 的 MCP 工具，記憶的 scope 也和聊天時相同，而且換不了。
- 映像裡用 s6 取代 systemd：只有一棵監管樹，每個服務的重啟和 log 規則就寫在服務旁邊。

## 成果

四個部分都以 Apache-2.0 公開。Muninn、Huginn 和 Skírnir 各自發布帶版號的版本，Sleipnir 則發布成支援 amd64 與 arm64 的容器映像。

這個平台跑在我自己的 Kubernetes 叢集上。部署設定也是公開的，就放在 [Homelab](/zh-tw/work/homelab/) 個案介紹的 manifests repo 裡。
