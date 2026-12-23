---
project: homelab
lang: en
summary: "My entire home lab, rebuildable from code: Ansible prepares the machines, Kustomize describes the cluster and every service on it."
role: Design, build, operate
diagram:
  caption: From commit to running service
  steps:
    - { label: Git, detail: "Ansible playbooks and Kustomize manifests" }
    - { label: Validate, detail: "make validate runs a server-side dry run of the whole tree" }
    - { label: Apply, detail: "kustomize build piped into kubectl apply" }
    - { label: Cluster, detail: "Ceph storage, MetalLB, ingress, cert-manager, apps" }
facts:
  - { value: "2019", label: first commit in the manifests repository }
  - { value: "3,600+", label: commits in that repository }
  - { value: "35", label: container images pinned by version }
  - { value: "5", label: public repositories }
---

## Problem

A home lab that grows by hand turns into a machine nobody can rebuild. I wanted every host, network setting and service written down, so losing a disk costs time, not knowledge.

## Constraints

It runs on my own machines, without a cloud provider's managed services. Storage, load balancing, certificates and DNS all have to be provided inside the cluster.

## How it works

Ansible playbooks prepare the hosts: the base system, containerd, Kubernetes through kubeadm, and Ceph. A Kustomize tree then describes the cluster in three layers: platform pieces such as Ceph, MetalLB, kube-router, CoreDNS, ingress and cert-manager; shared services such as PostgreSQL, MariaDB, MongoDB, Redis and Elasticsearch; and the applications on top.

A Makefile wraps the workflow: `validate` runs a server-side dry run, and `deploy` applies the whole tree.

## Decisions

- One repository and one `kustomize build` for the whole cluster, so its state can be reviewed as a diff.
- Platform, shared services and applications sit in separate layers, so a change to one application stays in that application's directory.
- Every container image is pinned by version in one file, so an upgrade shows up as a one-line diff.
- The pods that host AI agents run in user namespaces.
- Dev container features, a code-server image and a debug toolbox live in their own repositories. The Sleipnir image installs its agent CLIs with the same feature installers.

## Outcome

The first commit in the manifests repository dates from July 2019, and the repository now holds more than 3,600 commits. One `kustomize build` produces the whole cluster: 10 platform components, 8 shared services and 19 application directories, with 35 container images pinned in one file.

The [Odin](/work/odin/) platform runs here too. Huginn, Muninn and Sleipnir are three of those applications.
