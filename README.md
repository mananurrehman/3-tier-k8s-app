# 🚀 3-Tier Task Manager on Kubernetes

![Kubernetes](https://img.shields.io/badge/Kubernetes-326CE5?style=for-the-badge&logo=kubernetes&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white)
![React](https://img.shields.io/badge/React_18-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Node.js](https://img.shields.io/badge/Node.js_20-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL_15-316192?style=for-the-badge&logo=postgresql&logoColor=white)
![Nginx](https://img.shields.io/badge/Nginx-009639?style=for-the-badge&logo=nginx&logoColor=white)

A containerized **3-tier Task Manager web application** (**React + Nginx**, **Node.js + Express**, **PostgreSQL**) deployed on **Kubernetes (Minikube)** using production-grade manifests, persistent storage, health probes, init containers, and Ingress routing.

---

## 🏗️ Architecture

```mermaid
flowchart LR
    User(["Browser / Client"]) --> Ingress["Nginx Ingress<br/>(taskmanager.local)"]
    Ingress -->|"/ (prefix)"| FrontendSvc["frontend-service<br/>(NodePort :30080)"]
    Ingress -->|"/api (prefix)"| BackendSvc["backend-service<br/>(ClusterIP :3000)"]

    FrontendSvc --> FrontendPods["Frontend Pods x2<br/>(React + Nginx)"]
    FrontendPods -.->|"/api proxy via envsubst"| BackendSvc

    BackendSvc --> BackendPods["Backend Pods x2<br/>(Node.js Express API)"]
    BackendPods -->|"TCP :5432"| PostgresSvc["postgres-service<br/>(ClusterIP :5432)"]
    PostgresSvc --> PostgresPod["StatefulSet: postgres-0<br/>(PostgreSQL 15 Alpine)"]
    PostgresPod --> PVC["PVC: postgres-pvc (1Gi)<br/>+ ConfigMap init.sql"]
```

### Tier Breakdown

| Tier | Technology | Kubernetes Workloads & Objects | Docker Hub Image |
|---|---|---|---|
| **Presentation** | React 18 + Nginx | `Deployment` (2 replicas), `Service` (`NodePort: 30080`), `Ingress` | [`mananurrehman/taskmanager-frontend:v1`](https://hub.docker.com/r/mananurrehman/taskmanager-frontend) |
| **Application** | Node.js 20 + Express | `Deployment` (2 replicas), `Service` (`ClusterIP: 3000`), `ConfigMap`, `initContainer` | [`mananurrehman/taskmanager-backend:v1`](https://hub.docker.com/r/mananurrehman/taskmanager-backend) |
| **Data** | PostgreSQL 15 Alpine | `StatefulSet` (1 replica), `Service` (`ClusterIP: 5432`), `PersistentVolumeClaim` (`1Gi`), `Secret`, `ConfigMap` | `postgres:15-alpine` |

---

## ✨ Key Engineering & Kubernetes Highlights

- **Multi-Stage Docker Builds:** Reduced container image footprints (`node:20-alpine` & `nginx:alpine`), stripped dev dependencies (`--omit=dev`), and configured non-root container execution (`USER node`).
- **Environment-Agnostic Frontend Image:** Used Nginx's built-in `envsubst` template (`/etc/nginx/templates/default.conf.template`) so the same Docker image dynamically proxies `/api` to `backend` in Docker Compose and `backend-service` in Kubernetes without rebuilding.
- **Startup Ordering (`initContainers`):** Backend pods run a `busybox` `wait-for-postgres` init container (`nc -z postgres-service 5432`) before starting the API server.
- **Zero-Hardcoded-Secrets Config:** Non-sensitive config injected via `ConfigMap` (`backend-config`), credentials injected via `Secret` (`postgres-secret`) using `secretKeyRef`, and database schema initialized declaratively via a mounted `ConfigMap` (`postgres-init-sql`).
- **Self-Healing & Health Checks:** Configured `readinessProbe` and `livenessProbe` across all tiers (`/api/health`, `pg_isready`, HTTP `/`), plus CPU/memory `requests` and `limits`.
- **Persistent Stateful Storage:** PostgreSQL uses a `StatefulSet` backed by a `1Gi` `PersistentVolumeClaim` (`PGDATA` subdirectory to avoid `lost+found` mount conflicts). Data survives pod deletion and recreation.

---

## 📁 Project Structure

```text
3-tier-k8s-app/
├── backend/
│   ├── Dockerfile              # Multi-stage Node.js production image (non-root)
│   ├── .dockerignore
│   ├── .env.example
│   ├── db.js                   # PostgreSQL connection pool
│   ├── package.json
│   └── server.js               # Express REST API (/api/health, /api/tasks)
├── frontend/
│   ├── Dockerfile              # Multi-stage React build -> Nginx Alpine
│   ├── .dockerignore
│   ├── nginx.conf.template     # SPA routing + dynamic /api reverse proxy
│   ├── package.json
│   ├── public/index.html
│   └── src/
│       ├── App.js
│       ├── App.css
│       └── index.js
├── database/
│   └── init.sql                # Schema + seed data for local Docker Compose
├── k8s/
│   ├── namespace.yaml          # 'taskmanager' namespace
│   ├── ingress.yaml            # Nginx Ingress (/api -> backend, / -> frontend)
│   ├── database/
│   │   ├── secret.yaml
│   │   ├── init-configmap.yaml
│   │   ├── pvc.yaml
│   │   ├── statefulset.yaml
│   │   └── service.yaml
│   ├── backend/
│   │   ├── configmap.yaml
│   │   ├── deployment.yaml
│   │   └── service.yaml
│   └── frontend/
│       ├── deployment.yaml
│       └── service.yaml
├── docker-compose.yml          # Local 3-tier development stack
└── README.md
```

---

## 🛠️ Quick Start

### Option 1: Deploy on Kubernetes (Minikube)

**Prerequisites:** Docker, `kubectl`, and Minikube installed.

```bash
# 1. Start Minikube and enable Ingress & Metrics Server
minikube start --driver=docker --memory=2000mb --cpus=2
minikube addons enable ingress
minikube addons enable metrics-server

# 2. Deploy in tier order (Namespace first)
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/database/
kubectl apply -f k8s/backend/
kubectl apply -f k8s/frontend/
kubectl apply -f k8s/ingress.yaml

# 3. Verify all pods, services, PVC, and Ingress
kubectl get all,pvc,ingress -n taskmanager

# 4. Access the application
kubectl port-forward svc/frontend-service -n taskmanager 8080:80
# Open http://localhost:8080 in your browser
```

**Access from WSL in the background (alternative):**
```bash
nohup kubectl port-forward svc/frontend-service -n taskmanager 8080:80 > /tmp/pf.log 2>&1 &
# Open http://localhost:8080 in your browser

# Stop the port-forward
pkill -f "kubectl port-forward"
```

**Test Ingress routing directly:**
```bash
curl -H "Host: taskmanager.local" http://$(minikube ip)/api/health
curl -H "Host: taskmanager.local" http://$(minikube ip)/api/tasks
```

### Option 2: Run Locally with Docker Compose

```bash
docker compose up --build
# Open http://localhost in your browser
```

---

## 🧪 Verified Kubernetes Operations

- **Self-Healing & PVC Persistence:** Deleted `postgres-0` (`kubectl delete pod postgres-0 -n taskmanager`); StatefulSet automatically recreated the pod and preserved all user-created rows on `postgres-pvc`.
- **Horizontal Scaling:** Scaled `backend` Deployment from 2 to 3 replicas (`kubectl scale deployment backend --replicas=3 -n taskmanager`) and verified new pods passed `wait-for-postgres` init and `/api/health` readiness probes.
- **Resource Efficiency (`kubectl top pods`):** Observed steady footprint (~4–5 MiB per frontend pod, ~14–21 MiB per backend pod, ~24 MiB for PostgreSQL).

---

## 🔌 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Health check used by Kubernetes liveness/readiness probes |
| `GET` | `/api/tasks` | Fetch all tasks sorted by newest first |
| `POST` | `/api/tasks` | Create a new task (`{"title": "..."}`) |
| `PATCH` | `/api/tasks/:id` | Toggle task `completed` status |
| `DELETE` | `/api/tasks/:id` | Delete a task by ID |

---

## 📸 Screenshots

### Deployed Task Manager UI

![Deployed Task Manager UI](screenshots/UI_Deployed.png)

### Minikube Namespace Dashboard

![Minikube namespace dashboard](screenshots/Minikube%20NS%20Dashboard.png)

---

## 👤 Author

### Manan Ur Rehman - DevOps Engineer
- Docker Hub: [mananurrehman](https://hub.docker.com/u/mananurrehman)
- GitHub: [mananurrehman](https://github.com/mananurrehman)
- LinkedIn: [mananurrehman](https://www.linkedin.com/in/mananurrehman/)
