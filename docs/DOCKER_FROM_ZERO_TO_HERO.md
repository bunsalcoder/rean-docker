# Docker From Zero to Hero

> **Project:** `rean-docker`  
> **Audience:** Absolute beginners → advanced practitioners  
> **Style:** Step-by-step, with commands you can run, explanations of *why*, labs in this repo, plus a special deploy/CI/CD chapter

---

## How to use this guide

1. Read each chapter in order (they build on each other).
2. Type the commands yourself — do not only read them.
3. After each chapter, answer **Check yourself** before you open the matching lab.
4. After each beginner/intermediate chapter, complete the matching lab under `labs/`.
5. Keep a terminal open in this project root (wherever you cloned or downloaded the repo):

```bash
cd path/to/rean-docker
```

**Conventions used here**

| Symbol | Meaning |
|--------|---------|
| `$` | Run in your host terminal |
| `#` | Comment / explanation |
| `→` | Expected idea / outcome |

### Prerequisites (before Lab 01)

- **Docker Engine + Compose plugin** — `docker compose version` should work. Chapter 4 walks through install and verify.
- **`curl`** — several labs hit `/health` or API endpoints from your host.
- **A terminal** — type the commands; reading alone will not stick.
- **Optional: Python 3** — `make serve` for the learning site, and `python3 -m json.tool` to pretty-print JSON in a few labs (no `jq` required).
- **Windows:** prefer **WSL 2** with Docker Desktop. Some bind-mount examples use `/tmp`; if that path is awkward, use a folder inside this repo instead.

---

## Table of contents

1. [What problem does Docker solve?](#1-what-problem-does-docker-solve)
2. [Containerization foundations](#2-containerization-foundations)
3. [Core mental model](#3-core-mental-model)
4. [Install & verify](#4-install--verify)
5. [Your first containers](#5-your-first-containers)
6. [Images deeply explained](#6-images-deeply-explained)
7. [Dockerfile — build your own images](#7-dockerfile--build-your-own-images)
8. [Volumes — keep data alive](#8-volumes--keep-data-alive)
9. [Networks — how containers talk](#9-networks--how-containers-talk)
10. [Environment, secrets, and config](#10-environment-secrets-and-config)
11. [Docker Compose — multi-container apps](#11-docker-compose--multi-container-apps)
12. [Multi-stage builds & image size](#12-multi-stage-builds--image-size)
13. [Production-minded practices](#13-production-minded-practices)
14. [Debugging & troubleshooting](#14-debugging--troubleshooting)
15. [Security essentials](#15-security-essentials)
16. [Advanced topics](#16-advanced-topics)
17. [Deploy with Docker & CI/CD](#17-deploy-with-docker--cicd) *(special)*
18. [Capstone project](#18-capstone-project)
19. [Cheat sheet](#19-cheat-sheet)
20. [Learning path checklist](#20-learning-path-checklist)
- [Suggested weekly plan](#suggested-weekly-plan)
- [Glossary](#glossary)
- [Next steps after this guide](#next-steps-after-this-guide)

---

## 1. What problem does Docker solve?

### The classic pain

You build an app on your laptop. It works. On a teammate’s machine: broken. On the server: broken. Reasons usually include:

- Different OS packages
- Different language runtimes (Node 20 vs 22, Python 3.10 vs 3.12)
- Missing system libraries
- “It works on my machine” configuration drift

### Docker’s answer

**Package the application *and* its runtime dependencies into a portable unit called a container.**

That unit:

- Runs the same way on laptop, CI, and server
- Starts in seconds (much lighter than a full virtual machine)
- Isolates processes, filesystems, and (optionally) networks

### Containers vs virtual machines

| | Virtual Machine | Container |
|--|-----------------|-----------|
| Includes guest OS? | Yes (full OS) | No — shares host kernel |
| Size | GBs | MBs–hundreds of MBs |
| Start time | Minutes | Seconds |
| Isolation | Strong (hypervisor) | Process-level (namespaces + cgroups) |
| Density | Fewer per host | Many per host |

**Analogy:** A VM is a whole house. A container is an apartment in a building that shares plumbing and electricity (the host kernel), but has its own locked rooms (filesystem, process tree, network namespace).

Next, **Chapter 2** explains containerization in plain language (beginner foundations), then **Lab 01** lets you feel isolation with simple commands.

### What Docker is (and is not)

**Docker is:**

- A platform to build, ship, and run containers
- A client (`docker`) talking to a daemon (`dockerd`)
- An ecosystem: images, registries (Docker Hub), Compose, etc.

**Docker is not:**

- A replacement for good application architecture
- Magically “secure by default” (you still harden images and configs)
- The same thing as Kubernetes (K8s *orchestrates* containers at scale; Docker *runs* them)

### Check yourself

1. What does “it works on my machine” usually mean in this chapter?
2. How is a container different from a virtual machine?
3. Is Docker the same thing as Kubernetes?


---

## 2. Containerization foundations

Containerization is the **idea**. Docker is the **tool most people use to practice that idea**.

**This chapter is beginner foundations**, not an advanced systems course. Skim the deep parts (namespaces, OCI, `runc`) on a first read if you want — the matching lab only needs simple `docker` commands.

**Lab pairing:** after (or while) reading this chapter, do **`labs/01-isolation-basics`** (Lab 01 — Isolation basics). Then continue to Lab 02 for everyday workflow.

This chapter explains containerization in general, then in enough detail that Docker’s later commands feel inevitable — not magical.

### In one sentence

**Containerization** packages an application together with everything it needs to run (runtime, libraries, config) into an isolated unit that shares the host’s OS kernel but has its own view of processes, files, and network.

That unit is a **container**.

### The general picture (start here)

Think of three layers of “how do I run software?”:

| Approach | What you ship | Isolation | Typical size / start |
|----------|---------------|-----------|----------------------|
| Bare metal / host install | App + hope the machine matches | Almost none | Fast, fragile |
| Virtual machine | App + full guest OS | Strong (separate kernel) | Heavy, slow to start |
| Container | App + userland deps (no full guest OS) | Process-level (shared kernel) | Light, starts in seconds |

**Containerization’s bet:** most apps do not need a whole second operating system. They need a **consistent filesystem and libraries**, plus **enough isolation** so one app doesn’t break another.

#### Everyday analogy

- A **VM** is renting a whole house (foundation, plumbing, electrical panel = guest OS).
- A **container** is an apartment: private rooms (your files, processes, ports), shared building systems (the host kernel).
- An **image** is the furnished apartment blueprint; a **container** is a rented unit started from that blueprint.

#### What problem it solves (beyond “Docker”)

1. **Reproducibility** — same bits run on laptop, CI, and server.
2. **Density** — many apps per machine without a VM per app.
3. **Speed** — start/stop in seconds for deploys and tests.
4. **Portability** — move the unit between environments without reinstalling the world.
5. **Clear boundaries** — dependencies live *inside* the unit, not “somewhere on the host.”

#### Containerization vs Docker vs Kubernetes

| Term | What it is |
|------|------------|
| **Containerization** | The *concept*: isolate + package + run with a shared kernel |
| **Docker** | A popular *platform* to build, ship, and run containers |
| **OCI** | Open standards for images and runtimes (so tools can interoperate) |
| **Kubernetes** | An *orchestrator*: schedules many containers across many machines |

You can containerize without Docker (Podman, containerd, nerdctl, etc.). You usually learn Docker first because the workflow is clear and the ecosystem is huge.

```text
  Concept: containerization
       │
       ▼
  Standards: OCI image + runtime
       │
       ▼
  Engines/tools: Docker, containerd, Podman, …
       │
       ▼
  Orchestration (optional): Kubernetes, Swarm, Nomad, …
```

### A short history (why this exists)

1. **chroot** (Unix) — change the apparent root filesystem for a process (filesystem jail; weak alone).
2. **Linux namespaces + cgroups** — the kernel features that make real containers possible (isolate identity; limit CPU/RAM).
3. **LXC** and others — early “Linux containers” using those features.
4. **Docker (2013+)** — made the *developer experience* mainstream: Dockerfile, images, Hub, simple CLI.
5. **OCI** — standardized image/runtime formats so the ecosystem isn’t locked to one vendor forever.

You do not need to memorize history. Remember: **containers are a Linux kernel feature set + a packaging format + a nice UX**.

### Detailed model: what is actually isolated?

On Linux, a container is mostly **normal processes** with extra kernel controls.

#### Namespaces — “what do I see?”

Namespaces give a process its own view of system resources:

| Namespace | Isolates | Why it matters |
|-----------|----------|----------------|
| **pid** | Process IDs | Inside the container, your app can be PID 1 |
| **mnt** | Mounts / filesystem tree | Container has its own `/`, not the host’s |
| **net** | Network stack | Own interfaces, IPs, ports, routing |
| **uts** | Hostname | Container hostname ≠ host hostname |
| **ipc** | Shared memory / IPC | Apps don’t collide on IPC objects |
| **user** | User IDs (optional) | Map container root to unprivileged host user |

**Example idea:** two containers can each listen on port `80` *inside* their own network namespace. On the host you publish different ports (`-p 8080:80` and `-p 8081:80`).

#### cgroups — “how much may I use?”

**Control groups (cgroups)** limit and account for resources:

- CPU time
- Memory
- PIDs / process count
- Block I/O (sometimes)

Without cgroups, one runaway container could starve the host. With them, you can say “this API gets at most 512MB RAM.”

#### Union filesystem / layers — “how is the disk built?”

Images are stacked **layers** (read-only). When a container runs, Docker adds a thin **writable layer** on top:

```text
[ writable container layer ]  ← changes while running (unless volumes)
[ image layer: your app ]
[ image layer: npm deps ]
[ image layer: base OS userland ]
```

That is why:

- Images share layers on disk (efficient).
- Rebuilds can be fast (cache unchanged layers).
- Deleting a container throws away the writable layer (unless you used volumes).

#### Shared kernel — the important tradeoff

Containers **share the host kernel**. That means:

- They are lighter than VMs.
- A kernel bug or misconfigured privileged container is a bigger deal than in a well-isolated VM.
- You cannot run a Windows container kernel on a Linux kernel (or vice versa) without virtualization underneath (Docker Desktop uses a small VM on Mac/Windows for this reason).

### Detailed model: image vs container (lifecycle)

```text
Build time                         Run time
─────────                          ────────
Dockerfile  ──build──►  Image  ──run──►  Container (running)
                          │                 │
                          │                 ├─ stop  → stopped container
                          │                 ├─ start → running again
                          │                 └─ rm    → gone (writable layer lost)
                          │
                     push/pull
                          │
                       Registry
```

- **Image** = immutable template (usually).
- **Container** = instance with state (running or stopped).
- **Registry** = remote shelf for images (Docker Hub, GHCR, …).

One image → many containers (like one class → many objects).

### How Docker implements containerization (simplified stack)

You type `docker …`. Roughly:

```text
docker CLI  →  dockerd (Docker daemon)  →  containerd  →  runc  →  Linux namespaces/cgroups
```

| Piece | Role |
|-------|------|
| **CLI** | Human interface (`docker run`, `build`, …) |
| **dockerd** | Docker’s API/orchestrator on one machine |
| **containerd** | Manages container lifecycle / images |
| **runc** | Actually creates the container via OCI runtime + kernel features |

On Docker Desktop (Mac/Windows), this stack runs inside a **lightweight Linux VM**, because the Mac/Windows kernel is not the Linux kernel containers expect.

You rarely touch `runc` directly. Understanding the stack explains error messages and “where” things run.

### Lab: `labs/01-isolation-basics` (beginner)

**Preferred path:** complete Lab 01 (Isolation basics). It is the same ideas as the demos below, with a checklist and clear “what to notice.”

You do **not** need advanced knowledge — only `docker run`, `exec`, and `rm`.

### Worked examples (optional reference)

Same demos as Lab 01, kept here for the handbook. They assume Docker is installed (Chapter 4). If you are reading ahead, skim now and re-run after install — or just do the lab.

#### Example A — Isolation of processes (pid namespace)

```bash
# Start a quiet container
docker run -d --name rean-ps alpine:3.22 sleep 3600

# Processes *inside* the container (small list; sleep is typically PID 1)
docker exec rean-ps ps aux

# Processes on the host (huge list) — different pid namespace
ps aux | head

docker rm -f rean-ps
```

→ Inside the container you do **not** see your host’s Chrome/Slack processes. That is pid isolation.

#### Example B — Isolation of filesystem (mnt namespace)

```bash
docker run --rm -it alpine:3.22 sh -c 'echo hello-from-container > /tmp/note.txt; cat /tmp/note.txt; ls /'
```

→ The container has its own `/tmp` and `/`. Creating `/tmp/note.txt` inside does not create that file on your host desktop.

Compare with a **bind mount** (intentionally shared folder — you will use this later for live coding):

```bash
mkdir -p /tmp/rean-share
echo 'from-host' > /tmp/rean-share/msg.txt
docker run --rm -v /tmp/rean-share:/data alpine:3.22 cat /data/msg.txt
# → from-host
```

Isolation is the default; sharing is opt-in.

#### Example C — Isolation of network (net namespace)

```bash
# Two containers, each with nginx on container-port 80
docker run -d --name rean-web-a -p 18080:80 nginx:1.28-alpine
docker run -d --name rean-web-b -p 18081:80 nginx:1.28-alpine

curl -s -o /dev/null -w "%{http_code}\n" http://127.0.0.1:18080/
curl -s -o /dev/null -w "%{http_code}\n" http://127.0.0.1:18081/

docker rm -f rean-web-a rean-web-b
```

→ Each container thinks it owns port `80`. The host maps different published ports. That is network namespacing plus port publishing.

#### Example D — Resource limits (cgroups)

```bash
# Limit memory; watch Docker enforce it
docker run --rm -m 128m --memory-swap 128m alpine:3.22 \
  sh -c 'echo "cgroup memory limit applied"; cat /sys/fs/cgroup/memory.max 2>/dev/null || cat /sys/fs/cgroup/memory/memory.limit_in_bytes 2>/dev/null || echo "(limit visible via docker inspect)"'
```

Inspect from the outside:

```bash
docker run -d --name rean-limited -m 256m alpine:3.22 sleep 60
docker inspect -f '{{.HostConfig.Memory}}' rean-limited
# → 268435456 (bytes)
docker rm -f rean-limited
```

→ Containerization is not only isolation of *identity*; it is also **controlled consumption**.

#### Example E — Same image, many containers (density)

```bash
docker pull redis:7-alpine
docker run -d --name rean-r1 redis:7-alpine
docker run -d --name rean-r2 redis:7-alpine
docker run -d --name rean-r3 redis:7-alpine
docker ps --filter name=rean-r
docker rm -f rean-r1 rean-r2 rean-r3
```

→ One image, three isolated Redis processes. That is the density win versus three VMs.

#### Example F — “Works the same” packaging (portable unit)

```bash
# Official image already packages Redis + its defaults
docker run --rm -p 6379:6379 redis:7-alpine
# In another terminal: docker run --rm -it redis:7-alpine redis-cli -h host.docker.internal ping
# (On Linux you may use --network host or the container IP instead)
```

Later chapters teach you to **build your own** portable unit with a Dockerfile. The idea is the same: ship the environment with the app.

### What is *inside* a typical container image?

Usually:

- A minimal **userland** (Alpine, Debian slim, distroless, …) — *not* a second kernel
- Language runtime (Node, Python, JVM, …) if needed
- Your application files
- Default command (`CMD` / `ENTRYPOINT`)
- Metadata (ports, env defaults, labels)

Usually **not**:

- A hypervisor
- Your host’s `/home` (unless you mount it)
- Other containers’ filesystems
- A full desktop environment

### What containerization does *not* mean

| Myth | Reality |
|------|---------|
| “Containers are VMs” | No — shared kernel, process-level isolation |
| “Containers are automatically secure” | Defaults help, but you still harden (users, scans, least privilege) |
| “One container = one VM-sized machine” | Prefer **one main concern per container** (API, DB, worker), composed together |
| “Docker is the only way” | Docker popularized it; OCI-compatible tools also run containers |
| “If it runs in Docker, production is solved” | You still need config, secrets, networking, observability, and often an orchestrator |

### When to containerize (and when not to)

**Good fits**

- Web APIs, workers, job runners
- Sidecars (proxy, log shipper)
- Databases in *dev/test* (prod DB often managed separately — team choice)
- CI tasks that need a clean, repeatable environment
- Shipping the same artifact from laptop → staging → prod

**Weaker fits / be careful**

- GUI desktop apps (possible, often awkward)
- Apps that need full host device / kernel module access
- Ultra-low-latency kernel-specific workloads where VM or bare metal is mandated
- “Lift and shift” a giant messy monolith *without* fixing config — containers package chaos too

### Mental checklist before every container you run

1. **What image** am I starting from? (trust + tag/digest)
2. **What is isolated** vs **what am I sharing**? (ports, volumes, env)
3. **What resources** may it use? (memory/CPU limits in prod)
4. **What happens to data** when the container is removed? (volumes!)
5. **Who can reach it**? (published ports, networks)

### Bridge to the rest of this guide

| Next topic | How it connects to containerization |
|------------|-------------------------------------|
| Core mental model (Ch.3) | Image / container / Dockerfile / registry vocabulary |
| Isolation basics (Lab 01) | Feel isolation with simple `docker` commands |
| First containers (Ch.5 / Lab 02) | Everyday workflow: run, logs, clean up |
| Images & Dockerfiles | How you *build* the portable unit |
| Volumes & networks | Controlled exceptions to isolation |
| Compose | Many containers cooperating as one app |
| Production & security | Harden the shared-kernel world |

**Takeaway:** Containerization = **package + isolate + limit + ship** on a shared kernel. Docker is how you will practice that for the rest of `rean-docker`.

### Check yourself

1. In one sentence, what does containerization package and isolate?
2. Why are containers lighter than VMs?
3. After Lab 01, which isolation types did you observe (process, files, network, memory)?


---

## 3. Core mental model

Memorize these four words, then keep them distinct while you type commands. Most later mistakes come from mixing them up: treating a container as if it were the image, or treating `localhost` as if every process shared one network.

### Image

A **read-only template** — like a class or a snapshot of a filesystem + metadata (default command, env, exposed ports).

Examples: `nginx:1.28-alpine`, `postgres:16`, `node:22-alpine`.

An image does not “run.” It sits on disk until `docker run` or Compose `up` creates a container from it. Deleting a container does **not** delete the image.

### Container

A **running (or stopped) instance** of an image — like an object created from a class.

You can start many containers from one image. Each container gets a thin **writable layer**. Files you create inside that layer disappear when you `docker rm` the container, unless you mounted a volume (Chapter 8).

A stopped container still exists (`docker ps -a`) until you remove it. Stop is not the same as delete.

### Dockerfile

A **recipe** (text file) that tells Docker how to build an image, line by line.

You do not need a Dockerfile to *run* someone else’s image (`nginx`, `redis`, `postgres`). You write a Dockerfile when you want *your* app packaged the same way on a laptop, in CI, and on a server.

### Registry

A **storage/server for images**. Public default: [Docker Hub](https://hub.docker.com). Private options: GHCR, ECR, GCR, Harbor, etc.

```text
Dockerfile  →  docker build  →  Image  →  docker run  →  Container
                                    ↓
                              docker push/pull
                                    ↓
                                Registry
```

`docker pull` copies an image from a registry onto your machine. `docker push` uploads an image you built. Registries store images, not running processes.

### Layers

Images are stacks of **layers**. Each Dockerfile instruction often creates a layer. Unchanged layers are **cached**, so rebuilds are fast when you order instructions wisely.

Put rarely changing, expensive steps early (`COPY package.json` then `npm ci`) and frequently changing source late (`COPY . .`). Chapter 7 shows that cache-friendly order.

### How the four words connect

| You want to… | You use |
|--------------|---------|
| Package your app | Dockerfile + `docker build` |
| Start a process from an image | `docker run` or Compose |
| Share that image | Registry `push` / `pull` |
| Keep files after `docker rm` | A volume (Chapter 8), not the container writable layer |

### Check yourself

1. After `docker rm`, is the image gone too?
2. Why can two containers start from one `nginx:1.28-alpine` image?
3. What does a registry store: running processes, or images?

Chapter 4 installs Docker. Labs start after the engine works: Lab 01 with Chapter 2, then Lab 02 with Chapter 5.

---

## 4. Install & verify

You need Docker on **your** computer before the labs will work. Most learners install **Docker Desktop** (Windows, macOS, or Linux). On Linux servers you can install **Docker Engine** instead.

Official downloads and docs: [https://docs.docker.com/get-started/get-docker/](https://docs.docker.com/get-started/get-docker/)

Pick your operating system below, then finish with the shared **Verify** steps.

### Windows

**Recommended:** Docker Desktop with the **WSL 2** backend.

1. **Check requirements**
   - 64-bit Windows 10 (version 22H2+) or Windows 11
   - Virtualization enabled in BIOS/UEFI (often labeled *Intel VT-x*, *AMD-V*, or *SVM*)
   - About 4 GB RAM free (8 GB+ recommended)

2. **Install WSL 2** (required for the recommended setup)
   - Open **PowerShell as Administrator** and run:

```powershell
wsl --install
```

   - Restart when Windows asks you to.
   - After reboot, finish any Ubuntu (or other distro) first-time setup if a terminal opens.
   - Confirm WSL is ready:

```powershell
wsl --status
```

3. **Download Docker Desktop for Windows**
   - Go to [Docker Desktop for Windows](https://docs.docker.com/desktop/setup/install/windows-install/)
   - Download the installer for your CPU (AMD64 for most PCs, ARM64 for Snapdragon/ARM devices)

4. **Run the installer**
   - Double-click `Docker Desktop Installer.exe`
   - Prefer the default options
   - Ensure **Use WSL 2 instead of Hyper-V** is selected when offered
   - Finish the wizard and start Docker Desktop when prompted

5. **Accept the terms and wait for the engine**
   - Open Docker Desktop from the Start menu if it is not already running
   - Accept the Docker Subscription Service Agreement (personal / learning use is allowed under Docker’s terms)
   - Wait until the whale icon in the system tray shows Docker is **running** (not “starting”)

6. **Verify in a terminal**
   - Open **PowerShell**, **Windows Terminal**, or a **WSL** shell and continue with the Verify section below

**If something fails on Windows**

- Restart the PC after installing WSL, then start Docker Desktop again
- In Docker Desktop → Settings → General, confirm WSL 2 is selected
- In Docker Desktop → Settings → Resources → WSL Integration, enable your installed distro
- Run `wsl --update` in an elevated PowerShell if WSL is outdated

### macOS

**Recommended:** Docker Desktop for Mac.

1. **Check requirements**
   - A supported macOS version (current release and the two previous majors are typically supported)
   - Apple Silicon (M1/M2/M3/M4…) **or** Intel Mac
   - About 4 GB RAM free (8 GB+ recommended)

2. **Download the correct installer**
   - Go to [Docker Desktop for Mac](https://docs.docker.com/desktop/setup/install/mac-install/)
   - Choose **Apple Silicon** or **Intel Chip** to match your Mac
   - Tip: Apple menu → About This Mac shows the chip type

3. **Install Docker Desktop**
   - Open the downloaded `Docker.dmg`
   - Drag the Docker icon into **Applications**
   - Eject the disk image when finished

4. **Start Docker for the first time**
   - Open **Applications → Docker**
   - Approve macOS security / privacy prompts (Password or Touch ID may be required)
   - Accept the Docker Subscription Service Agreement
   - Wait until the menu-bar whale icon shows Docker is **running**

5. **Verify in Terminal**
   - Open **Terminal** (or iTerm) and continue with the Verify section below

**If something fails on macOS**

- System Settings → Privacy & Security: allow Docker if macOS blocked it
- Quit Docker completely (whale menu → Quit), then reopen it
- Confirm you installed the Apple Silicon build on an M-series Mac (Intel builds will not run well there)

### Linux

You have two common choices:

| Option | Best when |
|--------|-----------|
| **Docker Desktop for Linux** | You want a GUI and an easy all-in-one setup |
| **Docker Engine** (daemon + CLI) | You prefer a lighter install on Ubuntu/Debian/Fedora/etc. |

#### Option A — Docker Desktop for Linux

1. Confirm your distro is supported (Ubuntu, Debian, and Fedora are common choices): [Desktop for Linux](https://docs.docker.com/desktop/setup/install/linux/)
2. Install the package for your distro (`.deb` or `.rpm`) from the official page
3. Launch Docker Desktop from your app menu
4. Accept the agreement and wait until the engine shows as running
5. Continue with Verify below

#### Option B — Docker Engine (CLI) on Ubuntu/Debian-family

These steps are the usual path for many Linux learners. For other distros, follow Docker’s Engine docs for your family ([Install Docker Engine](https://docs.docker.com/engine/install/)).

1. **Update packages and install prerequisites**

```bash
sudo apt-get update
sudo apt-get install ca-certificates curl
```

2. **Add Docker’s official GPG key and apt repository**

```bash
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc

echo \
  "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] \
  https://download.docker.com/linux/ubuntu \
  $(. /etc/os-release && echo "${UBUNTU_CODENAME:-$VERSION_CODENAME}") stable" | \
  sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

sudo apt-get update
```

> On Debian, use Docker’s Debian instructions (`download.docker.com/linux/debian`) instead of the Ubuntu URL above.

3. **Install Engine, CLI, Compose plugin, and helpers**

```bash
sudo apt-get install docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
```

4. **Start Docker and enable it on boot**

```bash
sudo systemctl enable --now docker
sudo systemctl status docker
```

You want `active (running)`.

5. **(Recommended) Use Docker without typing `sudo` every time**

```bash
sudo usermod -aG docker $USER
```

Then **log out and log back in** (or reboot) so the group membership applies. Until you do, keep using `sudo docker …`.

### Verify (all platforms)

After Docker is installed and running, open a terminal and run:

```bash
docker --version
docker compose version
docker info
docker run --rm hello-world
```

**What you should see**

- A Docker version (Engine / Desktop)
- Compose version (plugin: `docker compose`, not only the old `docker-compose` binary)
- `docker info` shows server details (storage driver, CPUs, memory)
- `hello-world` downloads a tiny image and prints a success message

If `docker info` or `hello-world` fails, Docker is not fully running yet — start Docker Desktop (or `sudo systemctl start docker` on Linux Engine) and try again.

### Important Linux note: permissions

If you get `permission denied` talking to the Docker socket:

```bash
# Option A (common): add your user to the docker group, then log out/in
sudo usermod -aG docker $USER

# Option B: prefix with sudo (works, less convenient)
sudo docker ps
```

### Daemon vs client

- **Client:** the `docker` CLI you type
- **Daemon:** `dockerd` background service that actually creates containers

```bash
# Is the daemon running? (Linux Engine / many distros)
sudo systemctl status docker
```

On Windows and macOS with Docker Desktop, the daemon runs inside Desktop’s Linux VM — keep the Desktop app running while you work.

### Check yourself

1. Which command proves the Compose plugin is available?
2. On Windows, why does this guide prefer WSL 2?
3. What should `docker run --rm hello-world` print if the install works?


---

## 5. Your first containers

### Lab: `labs/02-hello`

### Run a container (foreground)

```bash
docker run -it ubuntu:24.04 bash
```

| Flag | Meaning |
|------|---------|
| `run` | Create + start a container from an image |
| `-i` | Keep STDIN open |
| `-t` | Allocate a TTY (interactive terminal) |
| `ubuntu:24.04` | Image name + tag |
| `bash` | Command to run inside |

Inside the container try:

```bash
cat /etc/os-release
whoami
exit
```

When you `exit`, the container **stops**. It still exists until you remove it.

### Run in the background (detached)

```bash
docker run -d --name my-nginx -p 8080:80 nginx:1.28-alpine
```

| Flag | Meaning |
|------|---------|
| `-d` | Detached (background) |
| `--name` | Friendly name instead of random ID |
| `-p 8080:80` | Map host port 8080 → container port 80 |

Open: [http://localhost:8080](http://localhost:8080)

### Essential day-1 commands

```bash
docker ps                 # running containers
docker ps -a              # all containers (incl. stopped)
docker logs my-nginx      # stdout/stderr of container
docker logs -f my-nginx   # follow logs (Ctrl+C to stop following)
docker exec -it my-nginx sh   # open a shell in a running container
docker stop my-nginx      # graceful stop (SIGTERM)
docker start my-nginx     # start a stopped container
docker rm my-nginx        # delete stopped container
docker rm -f my-nginx     # force remove (stop + delete)
```

### `--rm` for throwaway containers

```bash
docker run --rm -it alpine sh
# when you exit, container is auto-deleted
```

### Cleaning up (safe practice early)

```bash
docker ps -a                      # see leftover containers
docker container prune            # remove all *stopped* containers
docker image ls                   # list images
docker image prune                # remove dangling images
# Nuclear (careful): remove unused images, networks, build cache
docker system prune -a
```

**Lab exercise**

1. Run Nginx on port `8080`.
2. `curl localhost:8080` and confirm HTML.
3. `docker exec` into it and list `/usr/share/nginx/html`.
4. Stop and remove the container.

### Check yourself

1. What does `-p 8080:80` map?
2. After you `exit` an interactive container, is that container deleted?
3. What is the difference between `docker stop` and `docker rm`?


---

## 6. Images deeply explained

Chapter 5 ran containers. This chapter is about the **image** those containers start from: how to list it, what a tag really means, and why two names can point at the same bits.

There is no separate lab here. Practice the inspect commands below, then Chapter 7 / Lab 03 write a Dockerfile that *creates* an image.

### What an image actually is

An image is a read-only stack of filesystem layers plus a small config (default command, env, exposed ports, user). When you `docker run nginx:1.28-alpine`, Docker:

1. Finds that image locally, or pulls it from a registry.
2. Creates a writable container layer on top.
3. Starts the image’s default command (unless you override it).

You can `docker pull` an image and never run it. You can also run an image you built yourself (Chapter 7).

### List and inspect

```bash
docker images
# or
docker image ls

docker pull redis:7-alpine
docker image inspect redis:7-alpine
docker history redis:7-alpine
```

`history` shows layers and approximate sizes — gold for understanding bloat. If a layer is hundreds of megabytes, look at what that Dockerfile step installed.

`inspect` prints JSON: architecture, env, command, and the image ID. You do not need to memorize the JSON. You do need the habit of inspecting before you guess.

### Tags

`nginx:alpine` means:

- Repository/name: `nginx`
- Tag: `alpine` (variant based on Alpine Linux)

Special tag: `latest` — **do not rely on it in production**. Prefer explicit versions: `nginx:1.28-alpine`. Labs in this repo pin that kind of tag for commands you run. `nginx:alpine` is still a real tag; it just moves when the publisher republishes it.

A tag is a movable label. Today `redis:7-alpine` may point at one digest; next week the same tag can point at a rebuilt image. Chapter 15 shows digest pins when you need the exact bits.

### Official vs custom images

- **Official images** on Docker Hub are curated (postgres, redis, python…).
- **Your images** are built from Dockerfiles and pushed to a registry.

Pull official images for databases and proxies. Build a custom image for your application code.

### Image IDs vs names

Images have a content digest / ID. Names are human labels pointing at IDs. Retagging does not copy layers; it adds another name.

```bash
docker tag nginx:1.28-alpine my-nginx:dev
docker images | grep nginx
```

After that, `nginx:1.28-alpine` and `my-nginx:dev` are two names for the **same** image ID. `docker rmi my-nginx:dev` removes that name. The other name still works until you remove the last reference.

### Check yourself

1. What is the difference between `docker pull` and `docker run`?
2. Why is `nginx:latest` a weak production pin?
3. After `docker tag nginx:1.28-alpine my-nginx:dev`, did Docker copy the layers?

---

## 7. Dockerfile — build your own images

### Lab: `labs/03-dockerfile`

A Dockerfile is a script of instructions. Example (Node static-ish app):

```dockerfile
# Start from a small official base
FROM node:22-alpine

# Metadata (optional but good)
LABEL maintainer="you@example.com"

# Working directory inside the image
WORKDIR /app

# Copy dependency manifests first (better cache)
COPY package.json package-lock.json ./

# Install exact dependency versions from the lockfile
RUN npm ci --omit=dev

# Copy application source
COPY . .

# Document the port the app listens on (does NOT publish it)
EXPOSE 3000

# Default command when container starts
CMD ["node", "server.js"]
```

### Instruction cheat sheet

| Instruction | Purpose |
|-------------|---------|
| `FROM` | Base image (required first, except ARG before FROM) |
| `WORKDIR` | Set working directory (creates if missing) |
| `COPY` / `ADD` | Copy files into image (`COPY` preferred; `ADD` has extra magic) |
| `RUN` | Execute build-time commands (install packages, etc.) |
| `ENV` | Set environment variables |
| `EXPOSE` | Document ports (documentation + tooling hint) |
| `CMD` | Default command (easily overridden) |
| `ENTRYPOINT` | Fixed main executable (args often appended) |
| `USER` | Switch to non-root user |
| `VOLUME` | Declare mount points |
| `HEALTHCHECK` | How Docker probes container health |
| `ARG` | Build-time variables |

### CMD vs ENTRYPOINT

```dockerfile
ENTRYPOINT ["nginx"]
CMD ["-g", "daemon off;"]
```

- `docker run img` → runs `nginx -g 'daemon off;'`
- `docker run img -t` → runs `nginx -t` (CMD replaced, ENTRYPOINT kept)

Prefer **exec form** (JSON array), not shell form, so signals (SIGTERM) reach your process correctly:

```dockerfile
# Good
CMD ["node", "server.js"]

# Avoid for main process (PID 1 signal issues)
CMD node server.js
```

### Build and run

From `labs/03-dockerfile`:

```bash
cd labs/03-dockerfile
docker build -t rean-hello:1.0 .
docker run --rm -p 3000:3000 rean-hello:1.0
```

| Part | Meaning |
|------|---------|
| `build` | Build image from Dockerfile |
| `-t rean-hello:1.0` | Name:tag |
| `.` | Build context (files sent to daemon) |

### Build context & `.dockerignore`

Everything in the context directory can be sent to Docker. Exclude junk:

```gitignore
node_modules
.git
*.md
.env
npm-debug.log
```

**Why it matters:** Smaller context = faster builds. Never copy secrets into images accidentally.

### Layer caching strategy (critical skill)

**Bad order** (any code change busts `npm install` cache):

```dockerfile
COPY . .
RUN npm install
```

**Good order**:

```dockerfile
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY . .
```

Rule: **put rarely changing, expensive steps early; put frequently changing source late.**

### Check yourself

1. Why copy `package.json` before `COPY . .`?
2. What does `.dockerignore` keep out of the build context?
3. In one sentence, how do `CMD` and `ENTRYPOINT` differ?


---

## 8. Volumes — keep data alive

### Lab: `labs/07-volumes`

Containers are **ephemeral**. Delete a container → its writable layer is gone.

To persist data, use **volumes** or **bind mounts**.

### Three mount types

| Type | Use case | Example |
|------|----------|---------|
| **Named volume** | DB data, managed by Docker | `docker volume create pgdata` |
| **Bind mount** | Live-edit host source code | `-v $(pwd):/app` |
| **tmpfs** | Sensitive/temp in memory | `--tmpfs /tmp` |

### Named volume example (Postgres)

```bash
docker volume create rean-pgdata

docker run -d --name rean-pg \
  -e POSTGRES_PASSWORD=secret \
  -v rean-pgdata:/var/lib/postgresql/data \
  -p 5432:5432 \
  postgres:16-alpine
```

`POSTGRES_PASSWORD=secret` here is **demo-only** shorthand for a short copy-paste. Prefer `.env` / `--env-file` (Labs 04/05 / Lab 07 Compose) when you care about the secrets habit.

Stop/remove container — **data remains** in `rean-pgdata`.

```bash
docker volume ls
docker volume inspect rean-pgdata
```

### Bind mount example (dev)

```bash
docker run --rm -v "$PWD":/app -w /app node:22-alpine node -e "console.log('hi from bind mount')"
```

### Volume vs bind: when to use which

- **Volume:** production data, databases, anything Docker should manage
- **Bind:** local development, config files you edit on the host

### Beware of permissions

Bind mounts inherit host UID/GID issues. Prefer matching user in Dockerfile (`USER`) or fix ownership carefully.

The container writable layer is fine for scratch files. It is the wrong place for database files: `docker rm` deletes that layer. Named volumes survive recreate (Lab 07).

### Check yourself

1. Why is the container writable layer the wrong place for Postgres data?
2. For production database files, do you want a named volume or a bind mount?
3. What does `docker volume rm` delete?


---

## 9. Networks — how containers talk

### Lab: `labs/06-networks`

Each container has its own network namespace (Chapter 2). That is why `localhost` inside a container is **that container**, not your laptop and not a sibling container.

On the default `bridge` network, containers can often reach each other by IP, but **not** by container name. Create a **user-defined** bridge when you want Docker’s DNS. Containers on the same user-defined bridge can then reach each other **by container name**.

```bash
docker network create rean-net

docker run -d --name rean-redis --network rean-net redis:7-alpine

docker run --rm --network rean-net redis:7-alpine \
  redis-cli -h rean-redis ping
# → PONG
```

The same ping **without** `--network rean-net` fails: the client is on the default bridge, so the name `rean-redis` does not resolve. Lab 06 makes you run both sides of that contrast.

Hostnames:

- From another container on `rean-net`: `rean-redis`
- From your host machine: usually via published ports (`localhost:6379`), not the internal name

Compose (Chapter 11) creates a user-defined network for the project automatically. Service names (`db`, `redis`, `api`) become DNS names on that network. That is why Lab 05 used `db` as the Postgres host, not `localhost`.

### Network types (simplified)

| Driver | Typical use |
|--------|-------------|
| `bridge` | Default for single-host apps (most common) |
| `host` | Container shares host network stack (Linux) |
| `none` | No networking |
| `overlay` | Multi-host (Swarm) |

Stay on user-defined `bridge` networks for this course. `host` skips isolation. `overlay` belongs to multi-node clusters.

### Port publishing again

`-p HOST:CONTAINER` only affects access **from the host / outside**. Containers on the same Docker network talk on the *container* port without `-p`.

Example: app connects to `postgres:5432` internally; you only publish `5432` if you want host tools (psql GUI) to connect.

Publishing `5432:5432` does **not** change how the API finds Postgres. The API still uses `db:5432` on the Compose network.

### Check yourself

1. Inside a container, what does `localhost` refer to?
2. Why does a sibling container fail to reach Redis by name on the default bridge?
3. When do you need `-p`, and when is the Compose service name enough?

---

## 10. Environment, secrets, and config

### Lab: `labs/04-env-secrets`

Do this after Lab 03 (you already write Dockerfiles) and before Lab 05. You will pass config at **runtime**, then watch a password baked into an image show up in `docker history`.

The same image should run in development, CI, and production. What changes is **config**: ports, log level, database host, passwords. Bake the app. Inject the config when the container starts.

### Pass env vars

```bash
docker run --rm -e GREETING=Hello alpine printenv GREETING

docker run --rm --env-file .env alpine printenv
```

`-e` sets one variable. `--env-file` loads many from a file on the host. Neither command copies that file into the image.

Compose uses the same idea with `environment:` and `env_file:` (Labs 04 and 05). Lab 05 builds `DATABASE_URL` from those values.

### Inside Dockerfile

```dockerfile
ENV NODE_ENV=production
```

`ENV` in a Dockerfile becomes part of the image. That is fine for non-secret defaults (`NODE_ENV`, `PORT`). It is **not** fine for passwords: anyone with the image can read them in `docker history` or `inspect`. Lab 04 builds a leaky image so you can see that leak.

Deleting the `ENV PASSWORD=...` line later does **not** erase older layers. You must rebuild a new image that never contained the secret.

### Config vs secrets

| Kind | Examples | Where it belongs |
|------|----------|------------------|
| Config | `NODE_ENV`, `PORT`, feature flags | Image `ENV`, Compose `environment`, or runtime `-e` |
| Secret | DB password, API token | Host `.env`, Compose env at runtime, a vault — never a layer |

`ENV NODE_ENV=production` is config. `ENV DB_PASSWORD=super-secret` is a leak.

### Rules of thumb

1. **Config** (non-secret): env vars, Compose `environment`, config files.
2. **Secrets** (passwords, API keys): never bake into image layers; use env at runtime, Docker secrets, or a vault — and keep `.env` out of git.
3. Prefer **12-factor** style: same image, different env per environment (dev/stage/prod).
4. Do not commit `.env`. Commit `.env.example` with dummy values so a teammate knows which keys exist.

### Example `.env` (do not commit secrets)

```env
POSTGRES_USER=rean
POSTGRES_PASSWORD=change-me
POSTGRES_DB=rean
```

Add `.env` to `.gitignore`.

Lab 11 later shows BuildKit `--secret` for build-time credentials that must not land in `docker history`. Runtime passwords still belong in env or a secret store, not in the image.

### Check yourself

1. Why is `ENV NODE_ENV=production` acceptable, while `ENV DB_PASSWORD=...` is not?
2. Does `--env-file .env` copy `.env` into the image?
3. If a secret was baked into an old layer, does deleting the Dockerfile line remove it from that image?

---

## 11. Docker Compose — multi-container apps

### Lab: `labs/05-compose`

Manually `docker run` for app + db + redis gets painful. **Compose** describes the whole stack in YAML.

### Minimal `compose.yaml`

Lab 05 keeps the **password in `.env`**, not in YAML (Lab 04). Compose interpolates `${POSTGRES_PASSWORD}` when the stack starts:

```yaml
services:
  web:
    build: .
    ports:
      # Lab 05 binds localhost so a forgotten stack is not open on the LAN.
      - "127.0.0.1:3000:3000"
    env_file: .env
    environment:
      DATABASE_URL: postgres://${POSTGRES_USER}:${POSTGRES_PASSWORD}@db:5432/${POSTGRES_DB}
    depends_on:
      - db
    networks:
      - rean

  db:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: ${POSTGRES_USER}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
      POSTGRES_DB: ${POSTGRES_DB}
    volumes:
      - pgdata:/var/lib/postgresql/data
    networks:
      - rean

volumes:
  pgdata:

networks:
  rean:
```

Copy `.env.example` → `.env` before `docker compose up`. A value in the Compose file is visible in `docker compose config` on your machine — that is expected. The rule is: **do not commit `.env` or bake secrets into the image**. Use `3000:3000` (all interfaces) only when you intentionally need remote access.

**URL passwords:** `DATABASE_URL: postgres://${POSTGRES_USER}:${POSTGRES_PASSWORD}@db:…` breaks if the password contains `@`, `:`, `/`, or `#` (Compose interpolates before the URL parser runs). Lab passwords stay simple on purpose. In real apps, prefer discrete env vars into the process, or URL-encode the password before assembling the string.

### Essential Compose commands

```bash
docker compose up           # create & start (foreground, logs)
docker compose up -d        # detached
docker compose ps           # status
docker compose logs -f web  # follow one service
docker compose exec web sh  # shell into service
docker compose stop         # stop
docker compose down         # stop + remove containers/networks
docker compose down -v      # also delete named volumes (DATA LOSS)
docker compose build        # build images
docker compose up --build   # rebuild then start
```

### Key Compose concepts

| Concept | Meaning |
|---------|---------|
| `services` | Containers in your app |
| `build` | Build from Dockerfile |
| `image` | Use existing image |
| `depends_on` | Start order (not full readiness unless you add healthchecks) |
| `volumes` | Named volumes declared at bottom |
| `networks` | Isolated networks for the project |
| `env_file` / `.env` | Runtime config and secrets (not baked into the image) |

### Service DNS

In Compose, service name = hostname. The web service connects to Postgres at host `db`, not `localhost`.

**`localhost` inside a container means that container itself**, never the host or sibling services.

### Profiles & overrides (intermediate)

```yaml
# compose.override.yaml is auto-merged for local dev
services:
  web:
    volumes:
      - ./:/app
    command: npm run dev
```

```yaml
# Use profiles for optional tools
services:
  adminer:
    image: adminer
    profiles: ["tools"]
    ports: ["8080:8080"]
```

```bash
docker compose --profile tools up -d
```

### Check yourself

1. Why use Compose instead of a long list of `docker run` commands?
2. In Lab 05, which hostname does the API use to reach Postgres?
3. Does `depends_on` wait until the database is ready to accept connections?


---

## 12. Multi-stage builds & image size

### Lab: `labs/08-multi-stage`

Problem: build tools (compilers, TypeScript/`tsc`, npm with all deps, Go toolchain) bloat production images and increase attack surface.

**Multi-stage builds** use multiple `FROM` lines and copy only artifacts forward.

Lab 08 compiles TypeScript in the build stage so `:fat` (compiler left in the image) is clearly larger than `:slim` (compiled JS + production deps only).

```dockerfile
# syntax=docker/dockerfile:1
# ---- build stage ----
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN --mount=type=cache,target=/root/.npm \
    npm ci
COPY . .
RUN npm run build

# ---- runtime stage ----
FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN --mount=type=cache,target=/root/.npm \
    npm ci --omit=dev
COPY --from=build /app/dist ./dist
USER node
EXPOSE 3000
CMD ["node", "dist/server.js"]
```

Benefits:

- Final image has no compilers / unused build deps
- Smaller attack surface
- Often much smaller downloads

The `# syntax=docker/dockerfile:1` line (Lab 08) enables BuildKit features such as cache mounts. `RUN --mount=type=cache,target=/root/.npm` keeps the npm download cache between builds **without** copying it into an image layer.

### Alpine vs distroless vs slim

| Base | Pros | Cons |
|------|------|------|
| `*-alpine` | Small | musl quirks, fewer packages |
| `*-slim` | Debian-based, smaller than full | Still larger than Alpine |
| Distroless | Minimal, very secure | Harder to debug (no shell) |

Choose based on app needs; consistency across services helps ops.

### Size inspection habits

```bash
docker images rean-hello
docker history rean-hello:1.0
dive rean-hello:1.0   # if you install dive — visual layer explorer
```

### Check yourself

1. Why is a multi-stage image usually smaller than a fat image?
2. What should the runtime stage copy from the build stage?
3. Name one tradeoff of Alpine vs distroless.


---

## 13. Production-minded practices

### Lab: `labs/09-production`

### Checklist before “real” deploy

1. **Pin versions** — `postgres:16-alpine`, not `postgres:latest`. Early labs use series tags (`redis:7-alpine`, `node:22-alpine`, `nginx:1.28-alpine`). CRITICAL-gated / production-minded labs pin digests (`FROM node:22-alpine@sha256:…` in Labs 05, 08 slim, 09, 12, and 13; Postgres/Redis in Lab 13 Compose — Lab 05 Compose still floats those tags on purpose). Chapter 15 explains tag vs digest.
2. **Non-root user** — `USER node` or custom UID
3. **Read-only root filesystem** where possible (`--read-only` + writable tmp mounts)
4. **Healthchecks** — Alpine Node images often have no `wget`/`curl`. Probe with the same Node runtime as the app:

```dockerfile
HEALTHCHECK --interval=15s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
```

```yaml
healthcheck:
  test:
    [
      "CMD",
      "node",
      "-e",
      "fetch('http://127.0.0.1:3000/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))",
    ]
  interval: 15s
  timeout: 3s
  retries: 3
  start_period: 5s
```

5. **Resource limits** — Compose V2 (`docker compose`) applies `deploy.resources` on a single node. You do not need Swarm or the old `mem_limit` / `cpus` keys.

```yaml
deploy:
  resources:
    limits:
      cpus: "0.50"
      memory: 256M
```

6. **Restart policy**

```yaml
restart: unless-stopped
```

7. **Init process** — `init: true` (or `docker run --init`) so PID 1 reaps zombies and forwards `SIGTERM` from `docker stop`. Pair with exec-form `CMD` and a graceful shutdown in the app.

```yaml
init: true
```

8. **Logging** — don’t log secrets; ship logs to a collector; cap Docker json-file logs so a noisy app cannot fill the disk.

```yaml
logging:
  driver: json-file
  options:
    max-size: "10m"
    max-file: "3"
```

9. **One process per container** (guideline) — app in one, db in another; use Compose/K8s to compose them.

10. **Immutable images** — rebuild and redeploy; don’t “hotfix” running containers.

11. **Publish on localhost** when a reverse proxy will terminate TLS — `127.0.0.1:3000:3000` so the API is not advertised on every host interface. Lab 09 and Lab 12’s prod Compose do this.

12. **Drop Linux capabilities** — `cap_drop: [ALL]` (or `docker run --cap-drop ALL`) so the process cannot gain kernel privileges it does not need. Pair with `no-new-privileges`.

### Restart policies

| Policy | Behavior |
|--------|----------|
| `no` | Never restart |
| `always` | Always restart |
| `on-failure` | Restart on non-zero exit |
| `unless-stopped` | Always, except if you manually stopped it |

### Check yourself

1. Why publish `127.0.0.1:3000` instead of `0.0.0.0:3000` when a proxy will sit in front?
2. What does a healthcheck change in `docker compose ps`?
3. Why cap json-file logs with `max-size`?


---

## 14. Debugging & troubleshooting

### Lab: `labs/10-debugging`

Practice `logs`, `inspect`, and a Compose client that talks to `localhost` by mistake. Fix the hostname, then come back here for the rest of the patterns.

### Container won’t stay up

```bash
docker ps -a
docker logs <name>
docker inspect <name>   # look at State.ExitCode, Error, Mounts, NetworkSettings
```

### Interactive debug

```bash
docker run --rm -it --entrypoint sh myimage:tag
docker compose run --rm web sh
```

### Copy files in/out

```bash
docker cp my-nginx:/etc/nginx/nginx.conf ./nginx.conf
docker cp ./file.txt my-nginx:/tmp/
```

### See processes / resource use

```bash
docker top my-nginx
docker stats
```

### Common failure patterns

| Symptom | Likely cause |
|---------|----------------|
| Port already allocated | Another process/container uses host port |
| Connection refused to `db` | Wrong network, wrong hostname, db not ready |
| Permission denied on volume | UID mismatch on bind mount |
| Huge image | Fat base, leftover build tools, no multi-stage |
| Changes not appearing | Old image cached; rebuild; or editing wrong mount |
| `localhost` from browser works, app can’t reach db | App uses `localhost` instead of service name |

### “Database not ready” race

`depends_on` only waits for **start**, not **ready**. Fix with:

- Healthcheck + `depends_on: condition: service_healthy` (Compose)
- App-level retry/backoff
- Init containers / wait scripts

```yaml
depends_on:
  db:
    condition: service_healthy
```

### Check yourself

1. Which three commands do you run first when a container will not stay up?
2. Why is `localhost` the wrong database host from inside an API container?
3. What does `depends_on: condition: service_healthy` wait for?


---

## 15. Security essentials

### Lab: `labs/11-security`

Compare `whoami` on a non-root image vs Alpine, build with BuildKit `--secret` (nothing in `docker history`), and optionally scan with Trivy. Lab 04 already showed the leaky `ENV` anti-pattern.

Containers share the host kernel (Chapter 2). Hardening is how you shrink what a compromised process can do. Lab 11 is the hands-on pass; this chapter is the why behind each habit.

### 1. Do not run as root when you can avoid it

Root inside a container is still root for that process. If the app is compromised, a root process has a shorter path to damaging the container filesystem and, with extra privileges, the host.

Lab 03 already ends with `USER node`. Lab 11 asks you to compare `whoami` on that image vs Alpine (which stays root). Prefer a non-root `USER` in production images (Lab 09).

### 2. Scan images before you promote them

```bash
docker run --rm aquasec/trivy:0.63.0 image alpine:3.22
```

Read the report. LOW findings are common. Unfixed CRITICAL findings in images you ship are the ones this repo’s CI fails on (Labs 05, 08 slim, 09, 12, and 13). Early teaching images (Lab 03, Lab 08 fat) are built in CI but not CRITICAL-gated — a green pipeline does not mean every Dockerfile is production-clean.

### 3. Start from a smaller base, then multi-stage

A fat image ships compilers and package managers the running app never needs. Each extra package is more CVE surface. Chapter 12 / Lab 08 keep the compiler in a build stage and copy only the runtime artifacts forward.

### 4. Keep secrets out of git and out of layers

Never commit real secrets. Never `ENV PASSWORD=...` with a real secret in a Dockerfile. Lab 04 showed that leak in `docker history`. Lab 11 shows the BuildKit `--secret` mount, which is available for one `RUN` and does not stay in a layer.

### 5. Pin digests when the exact bits matter

A tag moves. A digest (`image@sha256:…`) is the content you actually pulled.

```bash
docker image inspect alpine:3.22 --format '{{index .RepoDigests 0}}'
# Labs 05/08(slim)/09/12/13 pin FROM node:22-alpine@sha256:…; Lab 13 Compose pins Postgres/Redis too.
```

```bash
docker pull nginx@sha256:...
```

Early labs use series tags so the files stay readable. Production-minded labs pin Node by digest. Refresh those pins when the publisher ships a security rebuild (Dependabot / `make refresh-digests` in this repo).

### 6. Drop capabilities and block privilege gain

Linux **capabilities** are slices of root power (`NET_BIND_SERVICE`, `SYS_ADMIN`, …). Drop what the app does not need:

```bash
docker run --rm --cap-drop ALL alpine:3.22 id
```

Lab 09 Compose uses `cap_drop: [ALL]` and `no-new-privileges:true` so the process cannot pick up extra privileges later.

### 7. Keep Engine updated

The daemon and `runc` are part of the security boundary. An outdated Engine can leave known kernel or runtime bugs unpatched even if your image is clean.

### 8. Treat the Docker socket as root

Mounting `/var/run/docker.sock` into a container lets that container talk to the Engine. That is nearly equivalent to giving it root on the host: it can start privileged containers, mount host paths, and read other containers. Do not mount the socket into an app container “for convenience.”

### Check yourself

1. Why is `USER node` a security habit, not only a style choice?
2. What is the difference between a tag and a digest when a publisher rebuilds `alpine:3.22`?
3. Why is mounting `docker.sock` into an app container dangerous?

---

## 16. Advanced topics

### Lab: `labs/14-advanced`

BuildKit cache mounts, a multi-arch inspect, Compose Watch, and an SBOM peek. Do this after Lab 11 (secrets are already practiced there, §2) and before Lab 12. Profiles showed up briefly in Chapter 11 — revisit them when optional services clutter your day-to-day Compose file.

> **Tip:** The Practice CTA above this chapter opens Lab 14.

### BuildKit

Modern builder (usually default now):

```bash
DOCKER_BUILDKIT=1 docker build -t myapp .
```

Features: better cache, parallel builds, secrets mounts during build (without leaving secrets in layers), and cache mounts for package managers.

```dockerfile
# syntax=docker/dockerfile:1
RUN --mount=type=secret,id=npmrc \
    npm ci

RUN --mount=type=cache,target=/root/.npm \
    npm ci --omit=dev
```

```bash
docker build --secret id=npmrc,src=$HOME/.npmrc -t myapp .
```

### Multi-arch builds

```bash
docker buildx create --use
docker buildx build --platform linux/amd64,linux/arm64 -t you/app:1.0 --push .
```

Useful for Apple Silicon + Linux servers.

### Registries

```bash
docker login
docker tag rean-hello:1.0 youruser/rean-hello:1.0
docker push youruser/rean-hello:1.0
docker pull youruser/rean-hello:1.0
```

GHCR example tag: `ghcr.io/you/rean-hello:1.0`

### Compose Watch (local iterate)

`docker compose up` rebuilds when you ask. **Compose Watch** rebuilds or syncs when files change — useful for bind-mount-style iteration without a custom file watcher.

```yaml
# sketch — see labs/14-advanced/compose.watch.yaml
services:
  demo:
    image: alpine:3.22
    develop:
      watch:
        - action: sync
          path: ./watch-demo
          target: /data
```

```bash
docker compose -f compose.watch.yaml up -d
docker compose -f compose.watch.yaml watch
```

Use Watch for **local feedback loops**. Keep production Compose free of `develop:` blocks — ship images, not laptop sync rules (Chapter 17).

### SBOM & provenance

An **SBOM** (Software Bill of Materials) lists what an image contains so scanners and auditors can reason about supply chain risk. **Provenance** / attestations record *how* it was built (Dockerfile, git commit, builder).

Practical ways to see one without installing extra tools:

```bash
# Trivy can emit SPDX (Lab 14)
docker run --rm aquasec/trivy:0.63.0 image --format spdx alpine:3.22 | head

# BuildKit can attach SBOM + provenance when you build/push (needs a capable builder)
docker buildx build --sbom=true --provenance=true -t you/app:1.0 --push .
```

You do not need to memorize SPDX. You do need the habit: **generate or attach an SBOM before you treat an image as “release candidate.”**

### Signing images (orientation)

Tags and digests say *which bits*. **Signatures** say *who published them* (and that they were not swapped). Tools such as [Sigstore Cosign](https://docs.sigstore.dev/cosign/system_config/installation/) verify signatures in CI or at deploy time.

```bash
# Shape only — install cosign separately if you try this for real
cosign sign ghcr.io/you/app@sha256:...
cosign verify ghcr.io/you/app@sha256:...
```

Signing pairs with digests (Chapter 15) and registry push (Chapter 17). Skip installing Cosign on day one; know that “pull by digest + verify signature” is the production-grade trust story.

### Rootless Docker (orientation)

By default the Docker daemon often runs as root on the host. **Rootless mode** runs the daemon as your user so a compromised container has a harder path to owning the machine. Trade-offs: some features (certain ports, storage drivers, GPU) need extra setup.

```bash
# After installing rootless extras (distro-specific — see Docker docs):
dockerd-rootless-setuptool.sh install
export DOCKER_HOST=unix://$XDG_RUNTIME_DIR/docker.sock
docker info
```

Prefer non-root **inside** images first (Lab 11 §1 / Lab 09). Graduate to rootless Engine when hardening a shared laptop or CI runner.

### Docker Swarm vs Kubernetes (orientation)

| Tool | Role |
|------|------|
| Docker Compose | Local / simple single-host stacks |
| Docker Swarm | Built-in clustering (less common today) |
| Kubernetes | Industry standard orchestration at scale |

Learn Compose thoroughly first. Move to K8s when you need multi-node scheduling, rolling updates, service meshes, etc.

### Init process & zombies

Use `tini` or Docker’s `--init` so PID 1 reaps zombie processes and forwards signals:

```bash
docker run --init ...
```

### Custom bridge & aliases

```bash
docker network create --subnet=172.28.0.0/16 rean-custom
docker run -d --network rean-custom --network-alias cache redis:7-alpine
```

### Check yourself

1. What does a BuildKit cache mount keep out of the image layers?
2. When is Compose Watch useful, and when should production Compose omit it?
3. What does an SBOM list?


---

## 17. Deploy with Docker & CI/CD

> **Special chapter:** this is the “ship it” path — how a containerized app leaves your laptop, gets built in CI, lands in a registry, and runs on a server. Complete Chapters 11–13 (and ideally 15–16) first.

### Lab: `labs/12-ci-cd`

Deployment is not one command. It is a **pipeline** of decisions:

```text
  Code → Build image → Test → Push to registry → Pull on server → Run (Compose) → Observe
```

If any step is manual and undocumented, deploys become fragile. CI/CD turns the repeatable parts into automation.

### What “deploy with Docker” means

| Piece | Job |
|-------|-----|
| **Image** | Immutable artifact (app + runtime) identified by tag/digest |
| **Registry** | Store and distribute images (Docker Hub, GHCR, ECR, …) |
| **Runtime host** | Machine(s) with Docker Engine that pull and run images |
| **Compose (or orchestrator)** | Declares services, env, volumes, networks, restart, health |
| **CI/CD** | Automates build/test/push (and often deploy) on every change |

Docker Compose is enough for **single-host** production (a VPS, a small VM). When you need multi-node scheduling, rolling updates across a cluster, and richer autoscaling, you graduate to Kubernetes (Chapter 16 orientation) — still using the **same images**.

### Environments: same image, different config

Follow 12-factor habits from Chapter 10:

| Environment | Typical source of config | Image |
|-------------|--------------------------|-------|
| Local / lab | `.env`, bind mounts, `compose.override.yaml` | Built on your machine |
| Staging | secrets on the host / CI variables | Same image as prod (or release candidate) |
| Production | host env / secret manager; no bind-mounted source | **Only** images from the registry |

Rules that prevent most deploy disasters:

1. **Build once, promote the same digest** (or the same git SHA tag) through staging → prod.
2. **Never bake secrets into the image.**
3. Prefer **`IMAGE:git-sha`** (or semver) over relying on `latest`.
4. Keep a **prod Compose file** that pulls images (`image:`) instead of building on the server (`build:`) when possible.

### Production Compose layout

A practical split used in Lab 12:

**`compose.yaml`** — local / CI smoke (may `build:`)

```yaml
services:
  api:
    build: .
    ports:
      - "127.0.0.1:3000:3000"
    environment:
      NODE_ENV: production
      PORT: "3000"
    healthcheck:
      test: ["CMD", "node", "-e", "fetch('http://127.0.0.1:3000/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
      interval: 10s
      timeout: 3s
      retries: 3
```

**`compose.prod.yaml`** — server (pull-only)

```yaml
services:
  api:
    # IMAGE_REF is ":sha-…" (tag) or "@sha256:…" (digest)
    image: ghcr.io/YOUR_USER/rean-deploy-api${IMAGE_REF:?set IMAGE_REF to :sha-… or @sha256:…}
    ports:
      - "127.0.0.1:3000:3000"
    environment:
      NODE_ENV: ${NODE_ENV:-production}
      PORT: ${PORT:-3000}
      APP_VERSION: ${APP_VERSION:-unknown}
    restart: unless-stopped
    init: true
    read_only: true
    tmpfs: ["/tmp"]
    cap_drop: ["ALL"]
    security_opt: ["no-new-privileges:true"]
    logging:
      driver: json-file
      options:
        max-size: "10m"
        max-file: "3"
    healthcheck:
      test: ["CMD", "node", "-e", "fetch('http://127.0.0.1:3000/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
      interval: 15s
      timeout: 3s
      retries: 3
    deploy:
      resources:
        limits:
          cpus: "0.50"
          memory: 256M
```

On the server:

```bash
export IMAGE_REF=:sha-abc1234   # or :1.2.3 — or @sha256:… for a digest pin
docker compose -f compose.prod.yaml pull
docker compose -f compose.prod.yaml up -d
docker compose -f compose.prod.yaml ps
```

Validate files anywhere (laptop or CI) with:

```bash
docker compose -f compose.yaml config
IMAGE_REF=:sha-deadbee docker compose -f compose.prod.yaml config
```

`compose.prod.yaml` refuses to interpolate if `IMAGE_REF` is missing — that is intentional. Prod must pin a SHA tag or digest (`:sha-…` / `@sha256:…`), not `:latest`.

### Registry workflow (build → tag → push → pull)

```bash
# Authenticate (Docker Hub, GHCR, etc.)
docker login ghcr.io

# Build with an immutable-ish tag (git short SHA is a great default)
GIT_SHA=$(git rev-parse --short HEAD)
IMAGE=ghcr.io/YOUR_USER/rean-deploy-api

docker build -t "$IMAGE:sha-$GIT_SHA" .
docker push "$IMAGE:sha-$GIT_SHA"
# Do not also tag :latest for deploys — that name moves. Browse GHCR by SHA tag.
```

On the server you pull the **same** tag CI pushed:

```bash
docker pull ghcr.io/YOUR_USER/rean-deploy-api:sha-$GIT_SHA
```

**GHCR tip:** for GitHub Actions, `GITHUB_TOKEN` can push to `ghcr.io/<owner>/<image>` when the workflow has `packages: write` permission. Package visibility (public/private) is configured in GitHub → Packages.

### Server bootstrap (single VPS checklist)

Do this once per host:

1. Install Docker Engine + Compose plugin (Chapter 4 Linux path).
2. Create a non-root deploy user; add them to the `docker` group (or use rootless later).
3. Harden SSH (keys only, no password login).
4. Clone or copy **only** deploy files (`compose.prod.yaml`, `.env`, maybe a reverse-proxy config) — not necessarily the whole app source.
5. Create `.env` on the server (never commit real values).
6. Optional but recommended: **Caddy** or **Nginx** as reverse proxy for TLS (`https://your.domain` → `127.0.0.1:3000`).

Minimal mental model for TLS:

```text
Internet → :443 (Caddy/Nginx) → localhost:3000 (your container published port)
```

You can publish the app only on `127.0.0.1:3000` so it is not exposed raw to the internet:

```yaml
ports:
  - "127.0.0.1:3000:3000"
```

### Reverse proxy (why it belongs next to Docker)

Containers are great at running the app. A reverse proxy handles:

- HTTPS certificates (Let’s Encrypt)
- Multiple hostnames on one machine
- Request logging / basic rate limits
- Hiding internal ports

You do **not** need Kubernetes for a single API + Postgres on one VPS. Compose + proxy is a common, honest production setup.

**Hands-on:** Lab 12 §5 ships `compose.proxy.yaml` + `Caddyfile` — a local HTTP demo of the same hop (`http://127.0.0.1:8080` → Caddy → `api:3000`). Real TLS still needs a DNS name; the Caddyfile comments show the production shape.

### Releases without drama

| Practice | Why |
|----------|-----|
| Healthchecks + `restart: unless-stopped` | Unhealthy/crashed containers recover or stay marked unhealthy |
| `docker compose up -d` after `pull` | Recreates only changed services |
| Keep previous tag/digest noted | Instant rollback: set `IMAGE_REF` to last good `:sha-…` or `@sha256:…` and `up -d` again |
| Database volumes | Named volumes survive container recreation (Chapter 8) |
| Migrations | Run as an explicit step (one-off `compose run`) before/after switching the API — document the order |

Rollback sketch:

```bash
export IMAGE_REF=:sha-OLDGOOD
docker compose -f compose.prod.yaml pull api
docker compose -f compose.prod.yaml up -d api
```

### CI/CD: what each stage should do

Think in stages, not “one giant script”:

| Stage | Typical checks | Failure means |
|-------|----------------|---------------|
| **Validate** | `docker compose config`, Dockerfile present | Bad YAML / broken project layout |
| **Test** | Unit tests (host or in a build stage) | App logic broken |
| **Build** | `docker build` (BuildKit) | Image won’t build |
| **Smoke** | `compose up` + `curl /health` in CI | Container starts but app is dead |
| **Push** | `docker push` tagged image | Artifact not published |
| **Deploy** | SSH / API / platform “pull + up” | Runtime host not updated |

**Continuous Integration (CI)** = validate + test + build (+ smoke) on every PR/push.  
**Continuous Delivery/Deployment (CD)** = promote a built image to an environment automatically or with one click.

Start with CI that **builds and pushes**. Add automatic deploy to staging when that is stable. Keep production deploy gated (manual approval) until you trust the pipeline.

### GitHub Actions — complete pattern

Lab 12 includes a ready-to-copy workflow. The shape looks like this:

```yaml
name: CI — build, smoke, push

on:
  push:
    branches: [main]
  pull_request:

permissions:
  contents: read
  packages: write

env:
  IMAGE: ghcr.io/${{ github.repository_owner }}/rean-deploy-api

jobs:
  ci:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@11d5960a326750d5838078e36cf38b85af677262 # v4.4.0

      - name: Validate Compose files
        working-directory: labs/12-ci-cd
        run: |
          docker compose -f compose.yaml config >/dev/null
          REGISTRY_OWNER=example IMAGE_REF=:sha-deadbee \
            docker compose -f compose.prod.yaml config >/dev/null

      - name: Build image
        working-directory: labs/12-ci-cd
        run: |
          TAG=sha-$(git rev-parse --short HEAD)
          docker build -t "$IMAGE:$TAG" .
          echo "TAG=$TAG" >> "$GITHUB_ENV"

      - name: Smoke test
        working-directory: labs/12-ci-cd
        run: |
          docker compose up -d --build
          for i in $(seq 1 30); do
            if curl -fsS http://127.0.0.1:3000/health; then exit 0; fi
            sleep 1
          done
          docker compose logs
          exit 1

      - name: Teardown smoke stack
        if: always()
        working-directory: labs/12-ci-cd
        run: docker compose down -v

      - name: Login to GHCR
        if: github.event_name == 'push' && github.ref == 'refs/heads/main'
        uses: docker/login-action@c94ce9fb468520275223c153574b00df6fe4bcc9 # v3.7.0
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}

      - name: Push image
        if: github.event_name == 'push' && github.ref == 'refs/heads/main'
        run: docker push "$IMAGE:$TAG"
```

Notes:

- **PRs build + smoke** but do not push (keeps the registry clean).
- **`main` pushes** publish the **SHA tag** (`sha-abc1234`), not `:latest`. That name moves; you cannot roll it back.
- Replace the image name / working directory when you wire this to your own app.
- For a private deploy key or SSH deploy step, store secrets in GitHub → Settings → Secrets (`SSH_HOST`, `SSH_KEY`, …) — never in the repo.

### Optional CD: deploy over SSH after push

After a successful push job (same workflow or a second `deploy` job):

```yaml
      - name: Deploy over SSH
        uses: appleboy/ssh-action@823bd89e131d8d508129f9443cad5855e9ba96f0 # v1.2.4
        with:
          host: ${{ secrets.SSH_HOST }}
          username: ${{ secrets.SSH_USER }}
          key: ${{ secrets.SSH_KEY }}
          script: |
            cd /opt/rean-deploy
            export IMAGE_REF=:sha-$(echo ${{ github.sha }} | cut -c1-7)
            docker compose -f compose.prod.yaml pull
            docker compose -f compose.prod.yaml up -d
```

Keep deploy scripts **idempotent**: running them twice should leave the system healthy.

### Secrets & supply chain in CI

1. Use GitHub/GitLab **masked secrets** for registry passwords, SSH keys, API tokens.
2. Prefer `GITHUB_TOKEN` / OIDC cloud roles over long-lived PATs when the platform supports it.
3. Pin third-party Actions to **full commit SHAs** (`owner/action@<40-hex>`), not moving tags like `@v4`. A tag can be force-pushed; a SHA cannot. This repo’s workflows and Lab 12’s template do that — the `# v4.4.0` comment is only a human label (Dependabot can still bump it).
4. Scan images in CI (`docker scout`, Trivy, Grype) and fail on critical CVEs when you are ready for that bar (Chapter 15).
5. Treat the Docker socket in CI runners as trusted infrastructure — do not expose it to untrusted PR code from forks without isolation.

### Observability after deploy

Minimum viable production eyes:

```bash
docker compose -f compose.prod.yaml ps
docker compose -f compose.prod.yaml logs -f --tail=200 api
curl -fsS https://your.domain/health
```

Then graduate to log shipping and uptime checks. A green CI build is not a substitute for a live `/health` from the public URL.

### End-to-end checklist (print this)

- [ ] App has a real `/health` (or equivalent) used by Compose **and** CI smoke tests
- [ ] `compose.prod.yaml` uses `image:` + `IMAGE_REF` (`:sha-…` or `@sha256:…`; no surprise remote builds)
- [ ] `.env.example` documents every required variable; real `.env` is gitignored
- [ ] CI validates Compose, builds, smokes, then pushes on the main branch
- [ ] Server has Docker Engine, deploy files, and secrets only on the host
- [ ] You know the rollback tag from the last good deploy
- [ ] TLS terminates at a reverse proxy (or platform edge), not as an afterthought
- [ ] You can explain build → registry → pull → up without looking it up

### How this chapter connects

| Earlier chapter | What you reuse here |
|-----------------|---------------------|
| 7 / 12 | Dockerfile + multi-stage for CI builds |
| 10 | Env/secrets — CI secrets + server `.env` |
| 11 | Compose as the deploy unit |
| 13 / 15 | Healthchecks, non-root, limits, scanning |
| 16 | BuildKit, registries, multi-arch, Watch, SBOM/signing orientation |

Next: **Lab 12** makes you run the CI steps locally, then optionally push. After that, the **Capstone (Chapter 18)** can include a real CI workflow as a stretch goal — you will already know the shape.


### Check yourself

1. Why build once and promote the same digest through staging and production?
2. Why does `compose.prod.yaml` use `image:` instead of `build:`?
3. Where should TLS terminate in the Lab 12 layout?


---

## 18. Capstone project

### Lab: `labs/13-capstone`

Build a small stack in this repo. A **day-one runnable baseline** (Compose + Node API) already lives in the capstone folder so you can `up` immediately — then **own** it (`CAPSTONE_OWN` in Lab 13): add routes, reshape Compose/Dockerfile, or add a proxy. Prefer editing that folder over leaving Lab 05 untouched (or restart from `labs/05-compose` if you want a clean room).

The baseline `compose.yaml` is intentionally softer than Lab 09 / `compose.prod.yaml`. Stopping after a green `/health` on the soft stack is not Capstone — own the product **and** validate (or adopt) the prod Compose habits.

**Goal:** Web API + Postgres + Redis that a teammate can tell is yours

Requirements:

1. `Dockerfile` for the API (multi-stage if you compile/build).
2. `compose.yaml` with `api`, `db`, `redis`.
3. Named volumes for Postgres.
4. `.env.example` documenting required variables (no real secrets).
5. Healthchecks on API and Postgres.
6. API connects using service hostnames `db` and `redis`.
7. `README` section: how to `up`, migrate (if any), and `down`.
8. At least two ownership changes from Lab 13’s `CAPSTONE_OWN` list (documented in the lab README).
9. Validate `compose.prod.yaml` with `IMAGE_REF` set, or fold at least one hardening habit from it into the stack you ship.

Stretch goals:

- Separate `compose.prod.yaml` with restart policies and resource limits (see Chapter 17)
- Nginx or Caddy reverse proxy in front of the API
- CI job from Lab 12 / Chapter 17: `docker compose config` + build + smoke + push

### Check yourself

1. Why is a green baseline `/health` not the Capstone finish line?
2. Name two `CAPSTONE_OWN` changes you could make.
3. Why validate `compose.prod.yaml` with `IMAGE_REF` set?


---

## 19. Cheat sheet

```bash
# Images
docker pull IMAGE
docker images
docker rmi IMAGE
docker build -t NAME:TAG .
docker history IMAGE

# Containers
docker run -d -p HOST:CONT --name NAME IMAGE
docker ps / docker ps -a
docker logs -f NAME
docker exec -it NAME sh
docker stop NAME && docker rm NAME
docker stats

# Volumes / networks
docker volume ls|create|inspect|rm
docker network ls|create|inspect|rm

# Compose
docker compose up -d --build
docker compose logs -f
docker compose exec SERVICE sh
docker compose --profile tools up -d
docker compose watch
docker compose down

# Supply chain (orientation)
docker buildx imagetools inspect IMAGE
# cosign verify IMAGE@sha256:...

# Cleanup
docker system df
docker system prune
```

---

## 20. Learning path checklist

### Beginner

- [ ] Explain containerization vs VMs vs Docker vs Kubernetes
- [ ] Describe namespaces and cgroups at a high level
- [ ] Complete `labs/01-isolation-basics`
- [ ] Explain image vs container vs Dockerfile
- [ ] Run, stop, remove containers; publish ports
- [ ] Read logs and `exec` into a container
- [ ] Write a simple Dockerfile and `docker build`
- [ ] Use `.dockerignore`

### Intermediate

- [ ] Named volumes + bind mounts
- [ ] User-defined networks + DNS by name
- [ ] Env files and 12-factor config (`labs/04-env-secrets`)
- [ ] Compose multi-service app
- [ ] Fix “db not ready” with healthchecks

### Advanced

- [ ] Multi-stage builds; shrink images
- [ ] Non-root user, healthchecks, restart policies
- [ ] Debug with `inspect`, `logs`, `stats`, ephemeral shells (`labs/10-debugging`)
- [ ] Scan images; BuildKit secrets; pin tags/digests (`labs/11-security`)
- [ ] Compose Watch, SBOM peek, or multi-arch inspect (`labs/14-advanced` / Chapter 16)
- [ ] Push/pull from a registry
- [ ] Complete Chapter 17 deploy checklist; finish `labs/12-ci-cd`
- [ ] Explain CI vs CD and a build → registry → pull → up path
- [ ] Complete the capstone stack (`labs/13-capstone`)

---

## Suggested weekly plan

| Day | Focus | Lab |
|-----|--------|-----|
| 1 | Isolation basics + hello workflow | `labs/01-isolation-basics`, `labs/02-hello` |
| 2 | Dockerfile + env/secrets | `labs/03-dockerfile`, `labs/04-env-secrets` |
| 3 | Compose basics | `labs/05-compose` |
| 4 | Networks & volumes | `labs/06-networks`, `labs/07-volumes` |
| 5 | Multi-stage + prod habits | `labs/08-multi-stage`, `labs/09-production` |
| 6 | Debug, security, Chapter 16 | `labs/10-debugging`, `labs/11-security`, `labs/14-advanced` |
| 7 | Deploy + CI/CD (special) | `labs/12-ci-cd` |
| 8–9 | Capstone | `labs/13-capstone` |

---

## Glossary

| Term | Definition |
|------|------------|
| Containerization | Packaging an app with its deps into an isolated unit on a shared kernel |
| Image | Read-only template (filesystem layers + config) used to start containers |
| Container | Running or stopped instance of an image, with a writable layer |
| Dockerfile | Recipe that tells Docker how to build an image |
| OCI | Open Container Initiative — standards for images and runtimes |
| Daemon | Background Docker engine (`dockerd`) |
| Layer | Immutable filesystem diff in an image |
| Tag | Mutable label for an image version |
| Digest | Immutable content hash of an image |
| Context | Files sent to daemon during `build` |
| Registry | Remote store for images |
| Volume | Docker-managed storage that survives `docker rm` |
| Bind mount | Host path mounted into a container (good for live-edit; UID pitfalls) |
| Compose | Tool and YAML format for multi-container apps on one host |
| Healthcheck | Probe Docker/Compose runs to decide if a container is healthy |
| Port publishing | `-p HOST:CONTAINER` so the host (or outside) can reach a container port |
| USER | Dockerfile instruction that sets the runtime user (prefer non-root) |
| 12-factor | Same image, different runtime config per environment |
| BuildKit | Modern Docker builder (cache mounts, build secrets, SBOM) |
| SBOM | Software Bill of Materials — list of what an image contains |
| Orchestrator | System that schedules containers across machines |
| Namespace | Linux isolation (pid, net, mnt, …) |
| cgroups | Linux resource limits (CPU, memory) |

---

## Next steps after this guide

1. Practice labs in order under `labs/` (Lab 04 with Chapter 10; Lab 12 for deploy/CI; Lab 13 for the capstone).
2. Re-run the Chapter 2 isolation examples until they feel obvious.
3. Containerize a real app you already know — then wire Chapter 17’s pipeline to it.
4. Read official docs: [https://docs.docker.com/](https://docs.docker.com/)
5. Reuse Lab 14’s Compose Watch loop day to day, then look at Dev Containers.
6. Harden CD: image scanning in CI, manual prod approvals, then multi-node Kubernetes (Pods, Deployments, Services).

---

*Created for the `rean-docker` learning project. Work chapter by chapter; prefer understanding over rushing commands.*
