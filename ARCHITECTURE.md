# End-to-End Architecture

Low-level architecture of the `example-kubernetes-nodejs` project. Diagrams use [Mermaid](https://mermaid.js.org/) and render natively on GitHub.

The project ships a Node.js/Express service called **gateway** to a Kubernetes cluster (typically `minikube`). It demonstrates Deployments, Services (`LoadBalancer`), Secrets, liveness/readiness probes, the Horizontal Pod Autoscaler (HPA), and Helm packaging.

---

## 1. System Overview

```mermaid
flowchart LR
    DEV[Developer Laptop]
    DOCKER[Local Docker Daemon<br/>shared with minikube]
    REG[Image: my-co/gateway:v1<br/>arun15/kube-node-demo:v1]
    K8S[(Kubernetes Cluster<br/>minikube)]
    USER[End User / curl / ab]

    DEV -- "docker build" --> DOCKER
    DOCKER -- "image cached" --> REG
    DEV -- "kubectl create -f k8s/" --> K8S
    REG -- "image pulled by kubelet" --> K8S
    USER -- "HTTP :80 -> :3001" --> K8S
```

---

## 2. Repository Layout

```mermaid
flowchart TB
    ROOT[example-kubernetes-nodejs/]
    SRC[src/gateway/<br/>Node.js source + Dockerfile]
    K8S[k8s/<br/>Raw manifests]
    GW[gateway/<br/>Helm chart]
    CHART[chart.js<br/>kubectl -> Helm exporter]
    DASH[dashboard.yaml<br/>Kubernetes Dashboard]
    TGZ[gateway-1.0.0.tgz<br/>packaged Helm chart]

    ROOT --> SRC
    ROOT --> K8S
    ROOT --> GW
    ROOT --> CHART
    ROOT --> DASH
    ROOT --> TGZ

    SRC --> SRC1[Dockerfile<br/>FROM node:8]
    SRC --> SRC2[server.js<br/>Express on :3001]
    SRC --> SRC3[index.js<br/>cron sample]
    SRC --> SRC4[package.json]

    K8S --> K8S1[deployment-gateway.yaml<br/>replicas: 2]
    K8S --> K8S2[service-gateway.yaml<br/>LoadBalancer 80->3001]
    K8S --> K8S3[secret.yaml<br/>name: my, key: secret]

    GW --> GW1[Chart.yaml]
    GW --> GW2[values.yaml]
    GW --> GW3[templates/<br/>deployment, service, hpa, secret]
```

---

## 3. Kubernetes Control Plane vs Data Plane

```mermaid
flowchart TB
    subgraph CP[Control Plane]
        API[kube-apiserver<br/>REST + auth + admission]
        ETCD[(etcd<br/>cluster state)]
        SCHED[kube-scheduler<br/>pod -> node binding]
        CM[kube-controller-manager<br/>Deployment/ReplicaSet/HPA controllers]
        CCM[cloud-controller-manager<br/>LoadBalancer provisioning]
    end

    subgraph DP[Data Plane / Worker Node]
        KUBELET[kubelet<br/>watches API for pods<br/>bound to this node]
        CRI[Container Runtime<br/>containerd / dockerd]
        KP[kube-proxy<br/>iptables / IPVS rules]
        CNI[CNI Plugin<br/>flannel / calico / bridge]
        POD1[Pod: gateway-xxxx-1]
        POD2[Pod: gateway-xxxx-2]
    end

    KCTL[kubectl] -- "HTTPS" --> API
    API <--> ETCD
    SCHED -- "watch unscheduled pods" --> API
    CM -- "watch / reconcile" --> API
    CCM -- "watch Service type=LB" --> API

    KUBELET -- "watch bound pods" --> API
    KUBELET -- "CRI gRPC" --> CRI
    CRI --> POD1
    CRI --> POD2
    KP -- "watch Endpoints" --> API
    CNI -- "veth + IPAM" --> POD1
    CNI -- "veth + IPAM" --> POD2
```

---

## 4. Object Hierarchy: Deployment → ReplicaSet → Pod → Container

```mermaid
flowchart TB
    DEP[Deployment: gateway<br/>apiVersion: apps/v1beta1<br/>replicas: 2<br/>selector app=gateway]
    RS[ReplicaSet: gateway-XYZ<br/>owner: Deployment<br/>desired: 2]
    P1[Pod: gateway-XYZ-aaaa<br/>labels: app=gateway, track=black]
    P2[Pod: gateway-XYZ-bbbb<br/>labels: app=gateway, track=black]
    C1[Container: gateway<br/>image arun15/kube-node-demo:v1<br/>port 3001]
    C2[Container: gateway<br/>image arun15/kube-node-demo:v1<br/>port 3001]

    DEP -- "owns / rollouts" --> RS
    RS -- "creates" --> P1
    RS -- "creates" --> P2
    P1 --> C1
    P2 --> C2

    SVC[Service: gateway<br/>type LoadBalancer<br/>selector app=gateway<br/>port 80 -> targetPort 3001]
    SEC[Secret: my<br/>type Opaque<br/>data.secret = dHJhaW5pbmcK]
    EP[Endpoints: gateway<br/>auto-generated<br/>podIP:3001 list]

    SVC -. "label-selector match" .-> P1
    SVC -. "label-selector match" .-> P2
    SVC -- "API server populates" --> EP
    SEC -- "envFrom secretKeyRef<br/>MY_SECRET" --> C1
    SEC -- "envFrom secretKeyRef<br/>MY_SECRET" --> C2
```

Source manifests:
- `k8s/deployment-gateway.yaml` — `replicas: 2`, image `arun15/kube-node-demo:v1`, requests `100Mi/50m`, limits `1536Mi/55m`.
- `k8s/service-gateway.yaml` — `type: LoadBalancer`, `port: 80 -> targetPort: 3001`.
- `k8s/secret.yaml` — `Opaque` secret named `my`, key `secret`, base64 value `dHJhaW5pbmcK` ("training\n").

---

## 5. End-to-End Request Flow (`curl` → Pod)

```mermaid
sequenceDiagram
    autonumber
    participant U as User (curl/ab)
    participant LB as minikube LoadBalancer<br/>(NodePort fallback)
    participant NODE as Node IP:NodePort
    participant KP as kube-proxy<br/>(iptables/IPVS)
    participant EP as Endpoints: gateway
    participant POD as Pod gateway-XYZ-aaaa<br/>10.244.x.y:3001
    participant APP as Express server.js

    U->>LB: GET http://<external-ip>/secret
    LB->>NODE: forwards to node:NodePort
    NODE->>KP: PREROUTING DNAT chain
    KP->>EP: pick random podIP from Endpoints
    KP->>POD: DNAT to 10.244.x.y:3001
    POD->>APP: TCP accept on :3001
    APP->>APP: handler GET /secret<br/>reads process.env.MY_SECRET
    APP-->>POD: 200 {"secret":"training"}
    POD-->>KP: response (conntrack reverse)
    KP-->>NODE: SNAT back to client
    NODE-->>LB: response
    LB-->>U: 200 OK + JSON
```

The Express routes (`src/gateway/server.js`):

| Path | Behavior |
|------|----------|
| `GET /` | `{ service: 'gateway' }` |
| `GET /load` | computes a SHA-256 HMAC — used to drive CPU for HPA tests |
| `GET /secret` | echoes `process.env.MY_SECRET` (mounted from Secret `my`) |
| `GET /healthz` | empty 200 — used by liveness & readiness probes |

---

## 6. Pod Internals (Container, Probes, Env, Resources)

```mermaid
flowchart TB
    subgraph POD[Pod: gateway-XYZ-aaaa]
        direction TB
        PAUSE[pause container<br/>holds netns + IPC]
        subgraph C[container: gateway]
            NODE[node:8 process<br/>PID 1: bash -> npm/node]
            EXPRESS[Express listening :3001]
        end
        VOL[(tmpfs / no PVC)]
    end

    K[kubelet]

    K -- "HTTP GET /healthz<br/>initialDelay 3s, period 3s,<br/>failureThreshold 3" --> EXPRESS
    K -- "HTTP GET /healthz<br/>initialDelay 1s, period 1s,<br/>failureThreshold 3 (readiness)" --> EXPRESS
    K -- "exec /bin/bash<br/>cgroup: cpu 50m-55m, mem 100Mi-1536Mi" --> C
    K -- "inject env MY_SECRET<br/>from Secret 'my' key 'secret'" --> NODE
    PAUSE -. "shared network ns" .- C
```

Probe impact:
- **Liveness fail** → container restarted (Node.js process killed and respawned).
- **Readiness fail** → Pod IP removed from `Endpoints`, traffic stops; Pod is *not* killed.

---

## 7. Service Networking Deep Dive

```mermaid
flowchart LR
    CLIENT[client]
    subgraph NODE1[Node 1]
      direction TB
      IPT1[iptables KUBE-SERVICES<br/>match clusterIP:80]
      IPT2[KUBE-SVC-XXXX<br/>random/round-robin]
      IPT3[KUBE-SEP-A DNAT 10.244.1.5:3001]
      IPT4[KUBE-SEP-B DNAT 10.244.2.7:3001]
      KPROXY[kube-proxy<br/>watches Service+Endpoints]
    end
    subgraph PODS[Pods]
      P1[gateway-...-aaaa<br/>10.244.1.5:3001]
      P2[gateway-...-bbbb<br/>10.244.2.7:3001]
    end

    CLIENT --> IPT1 --> IPT2
    IPT2 --> IPT3 --> P1
    IPT2 --> IPT4 --> P2
    KPROXY -. "syncs rules" .- IPT1
```

DNS: every Pod has `/etc/resolv.conf` pointing at CoreDNS. `gateway` resolves to the Service ClusterIP; `gateway.default.svc.cluster.local` is the FQDN. The README's `nslookup kubernetes gateway` validates this.

Environment-variable service discovery (legacy): `env | grep GATEWAY` shows variables like `GATEWAY_SERVICE_HOST`, `GATEWAY_SERVICE_PORT` injected by kubelet at pod start.

---

## 8. HPA (Horizontal Pod Autoscaler) Loop

```mermaid
flowchart LR
    HEAP[Heapster / metrics-server<br/>kube-system namespace]
    KUBELET[kubelet cAdvisor<br/>per-pod CPU/mem]
    HPA[HPA: gateway<br/>cpu-percent=50<br/>min=1 max=10]
    CTRL[HPA controller<br/>kube-controller-manager]
    DEP[Deployment: gateway<br/>spec.replicas]
    LOAD[ab -n 10000 -c 100]

    KUBELET -- "stats" --> HEAP
    HEAP -- "metrics API" --> CTRL
    CTRL -- "compute desired<br/>currentCPU/targetCPU * replicas" --> HPA
    HPA -- "scale subresource" --> DEP
    LOAD -- "GET /load (CPU heavy)" --> DEP
```

Created by:
```sh
kubectl autoscale deployment gateway --cpu-percent=50 --min=1 --max=10
```
Reconciliation runs every ~15s (sync period) but scale-up/down are damped by stabilization windows; the README quotes "every 2 minutes by default" for the legacy Heapster-era behavior.

---

## 9. Image Build & Pull Flow

```mermaid
sequenceDiagram
    participant Dev as Developer
    participant Sh as Shell
    participant DockerD as Docker Daemon (minikube)
    participant Kubelet as kubelet
    participant Pod as Pod gateway

    Dev->>Sh: eval $(minikube docker-env)
    Note over Sh,DockerD: DOCKER_HOST now points<br/>at minikube's daemon
    Dev->>Sh: docker build -t my-co/gateway:v1 src/gateway
    Sh->>DockerD: build context (Dockerfile + src)
    DockerD-->>DockerD: layers cached locally<br/>(no registry push needed)
    Dev->>Sh: kubectl create -f k8s/
    Sh->>Kubelet: (via API server) Pod spec<br/>image arun15/kube-node-demo:v1
    Kubelet->>DockerD: CRI ImagePull / lookup
    DockerD-->>Kubelet: image present locally
    Kubelet->>Pod: create container, start
```

Note: the Deployment references `arun15/kube-node-demo:v1`, while the README's build command tags `my-co/gateway:v1`. To run end-to-end you must align tags (re-tag locally or edit the manifest).

---

## 10. Helm Packaging Flow (`chart.js` + `helm`)

```mermaid
flowchart LR
    LIVE[(Live cluster<br/>Deployment/Service/Secret/HPA)]
    CHARTJS[chart.js<br/>uses kubectl get -o yaml]
    TPL[gateway/templates/<br/>*.yaml]
    PKG[helm package gateway<br/>-> gateway-1.0.0.tgz]
    INST[helm install gateway]
    NEW[(Fresh cluster)]

    LIVE -- "export" --> CHARTJS
    CHARTJS -- "writes templates" --> TPL
    TPL -- "package" --> PKG
    PKG -- "deploy" --> INST
    INST -- "renders + applies" --> NEW
```

`gateway/templates/` already contains `deployment-gateway.yaml`, `service-gateway.yaml`, `secret-my.yaml`, `hpa-gateway.yaml` — the four objects produced by the workflow.

---

## 11. Lifecycle: From `kubectl create` to Running Pod

```mermaid
sequenceDiagram
    autonumber
    participant K as kubectl
    participant API as kube-apiserver
    participant ETCD as etcd
    participant CM as Deployment Controller
    participant RS as ReplicaSet Controller
    participant SCH as Scheduler
    participant KL as kubelet (Node)
    participant CRI as containerd
    participant CNI as CNI plugin

    K->>API: POST /apis/apps/v1/.../deployments
    API->>ETCD: persist Deployment object
    CM->>API: watch -> sees new Deployment
    CM->>API: create ReplicaSet (replicas=2)
    API->>ETCD: persist RS
    RS->>API: create 2 Pod objects (nodeName empty)
    API->>ETCD: persist Pods (Pending)
    SCH->>API: watch unscheduled
    SCH->>API: PATCH pod.spec.nodeName=node-1
    KL->>API: watch pods bound to me
    KL->>CRI: RunPodSandbox (pause)
    CRI->>CNI: ADD -> assign 10.244.x.y
    KL->>CRI: PullImage / CreateContainer / StartContainer
    KL->>API: PATCH status: Running, Ready=false
    KL->>KL: readiness probe /healthz -> 200
    KL->>API: PATCH status: Ready=true
    API->>API: Endpoints controller adds podIP:3001
```

---

## 12. Failure & Self-Healing Scenarios

| Scenario | Detection | Reaction |
|---|---|---|
| Process crashes | kubelet sees container exit | restart per `restartPolicy: Always` (default) |
| `/healthz` returns 5xx | livenessProbe fails 3× | kubelet kills + restarts container |
| Slow startup | readinessProbe fails | Pod removed from `Endpoints`; traffic skips it |
| Pod manually deleted (`kubectl delete pod`) | ReplicaSet sees count drop | new Pod scheduled to maintain `replicas=2` |
| Node lost | node controller marks NotReady | Pods evicted after toleration timeout, rescheduled |
| CPU surge on `/load` | HPA reads metrics | scales replicas up to `max=10` |

---

## 13. Quick Reference

| Object | Name | File |
|---|---|---|
| Deployment | `gateway` | `k8s/deployment-gateway.yaml` |
| Service (LoadBalancer) | `gateway` | `k8s/service-gateway.yaml` |
| Secret (Opaque) | `my` | `k8s/secret.yaml` |
| HPA (created via CLI) | `gateway` | `gateway/templates/hpa-gateway.yaml` |
| Container image | `arun15/kube-node-demo:v1` | `src/gateway/Dockerfile` |
| App entrypoint | Express on `:3001` | `src/gateway/server.js` |
| Helm chart | `gateway 1.0.0` | `gateway/Chart.yaml`, `gateway-1.0.0.tgz` |
