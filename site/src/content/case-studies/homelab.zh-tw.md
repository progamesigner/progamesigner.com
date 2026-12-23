---
project: homelab
lang: zh-tw
summary: "整個 home lab 都能從程式碼重建：Ansible 準備機器，Kustomize 描述叢集與上面的每個服務。"
role: 設計、開發、維運
diagram:
  caption: 從 commit 到服務上線
  steps:
    - { label: Git, detail: "Ansible playbooks 與 Kustomize manifests" }
    - { label: 驗證, detail: "make validate 對整棵樹做伺服器端 dry run" }
    - { label: 套用, detail: "kustomize build 接 kubectl apply" }
    - { label: 叢集, detail: "Ceph 儲存、MetalLB、ingress、cert-manager、應用程式" }
facts:
  - { value: "2019", label: "manifests repo 第一個 commit 的年份" }
  - { value: "3,600+", label: "manifests repo 累積的 commit 數" }
  - { value: "35", label: "個鎖定版本的容器映像" }
  - { value: "5", label: "個公開 repo" }
---

## 問題

靠手動長大的 home lab，最後會變成沒人能重建的機器。我希望每台主機、每個網路設定和每個服務都寫成程式碼，壞一顆硬碟只損失時間，不損失知識。

## 限制

它跑在我自己的機器上，沒有雲端的代管服務。儲存、負載平衡、憑證和 DNS 都得在叢集裡自己提供。

## 運作方式

Ansible playbooks 準備主機：基礎系統、containerd、用 kubeadm 建立的 Kubernetes，還有 Ceph。接著用 Kustomize 把叢集分三層描述：平台元件（Ceph、MetalLB、kube-router、CoreDNS、ingress、cert-manager）、共用服務（PostgreSQL、MariaDB、MongoDB、Redis、Elasticsearch），以及最上層的應用程式。

Makefile 包好流程：`validate` 執行伺服器端 dry run，`deploy` 套用整棵樹。

## 關鍵決策

- 整個叢集一個 repo、一次 `kustomize build`，狀態可以用 diff 審查。
- 平台、共用服務、應用程式各自一層，改一個應用程式，只會動到它自己的目錄。
- 所有容器映像的版本都鎖定在同一個檔案裡，升級在 diff 上就是一行。
- 讓 AI agent 住的 pod 跑在 user namespace 裡。
- Dev container features、code-server 映像與除錯工具箱各自獨立成 repo。Sleipnir 映像安裝 agent CLI 時，用的就是同一套 feature 安裝腳本。

## 成果

manifests repo 的第一個 commit 是 2019 年 7 月，現在累積超過 3,600 個 commit。一次 `kustomize build` 就產生整個叢集：10 個平台元件、8 個共用服務、19 個應用程式目錄，35 個容器映像的版本鎖定在同一個檔案裡。

[Odin](/zh-tw/work/odin/) 平台也跑在這裡，Huginn、Muninn 和 Sleipnir 就是其中三個應用程式。
