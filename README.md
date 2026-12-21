# ZenoCore Homelab — Infrastructure Documentation

**Maintainer:** Zeno  
**Node Hostname:** `zenocore.home.arpa`  
**Hypervisor:** Proxmox VE `9.x` (Debian Linux base)  
**Current Milestone:** Phase 4 Software Complete — `ZenoDesk HUD v2.6`, `Eri Core v2`, `Piper TTS`, & `Home Assistant`

---

## 1. Purpose & Objectives
`zenocore` is a zero-cost, self-hosted virtualization and networking lab built by repurposing idle consumer hardware. It serves as a practical sandbox for:
- Type-1 hypervisor administration (Proxmox VE, unprivileged LXC containers, snapshots, and automated `zstd` backups).
- Applied networking (Access Point bridging, static IP planning, Auto-MDI/MDI-X links, Wake-on-LAN, least-privilege `/32` VPN routing, and decoupled `Tailscale Serve` HTTPS).
- GitOps container deployment (`Docker Compose`, `.gitignore` secret hygiene, single-origin Nginx reverse proxies, custom kiosk HUDs, AI RAG orchestration, and local offline TTS).

---

## 2. Hardware Inventory

| Component | Specification | Notes |
| :--- | :--- | :--- |
| **Host Device** | Repurposed Laptop (`x86_64`) | Elevated open-mesh airflow (`46–52°C` normal); headless lid-closed |
| **CPU** | Intel Core i3 (8th Gen) | 2 Cores / 4 Threads; `VT-x`, `VT-d`, Intel Quick Sync |
| **RAM** | 8 GB DDR4-2400 SODIMM | Dual-channel (`4 GB` soldered + `4 GB` SODIMM slot) |
| **OS / VM Drive** | 128 GB NVMe SSD | `/dev/nvme0n1` — `ext4` (`local` & `local-lvm`) |
| **Bulk Storage** | 1 TB SATA HDD | `/dev/sda` — `/mnt/pve/storage-1tb` (`ext4`, `is_mountpoint=1`) |
| **NIC** | Gigabit Ethernet (`nic0`) | `r8169` driver; MAC `<redacted>`; WoL `g` enabled |
| **Power / Battery** | AC adapter + `~68%` health battery | `32.7 Wh` (~1.5–2 hr UPS) + `15%` auto-shutdown guard; surge-protected strip |
| **Desk Display** | Repurposed 8" Android Tablet | Debloated thin-client running fullscreen Kiosk Browser (`1280×800`) |

---

## 3. Virtualization & Deployed Services

| Layer / Service | Location | Purpose | Status |
| :--- | :--- | :--- | :--- |
| **Proxmox VE (`zenocore`)** | Bare-Metal Host (`192.168.x.50/24`) | Type-1 Hypervisor, storage & snapshots | Active |
| **`btop-tty1.service`** | Proxmox Host (`tty1`) | Unprivileged (`nobody`) live terminal telemetry screen | Active |
| **`battery-guard.sh`** | Proxmox Host (`/etc/cron.d`, 2m) | Discord power alerts + graceful shutdown if discharging `≤ 15%` | Active |
| **`hud-vitals.sh`** | Proxmox Host (`cron`, 1m) | Writes `/run/` host telemetry & pushes `vitals.json` via `pct push` | Active |
| **Weekly Backups (`vzdump`)** | Proxmox Host (`sun 03:00`) | Live LVM-thin `zstd` snapshots to `storage-1tb` (4W/2M prune) | Active |
| **`docker-core` (CT `100`)** | Ubuntu `24.04` LXC (`192.168.x.51/24`) | Unprivileged, `nesting=1`, `onboot=1`, Docker Engine | Active |
| **Uptime Kuma `v2`** | `stacks/phase1` (`:3001` / HTTPS `:8446`) | Monitoring, `homelab` Status Page API + Discord webhooks | Active |
| **n8n** | `stacks/phase1` (`:5678` / HTTPS `:8443`) | `Eri Core v2` (RAG + 3-way router), Weekly Consolidation, Morning Briefing, Wellness Sync | Active |
| **Memos `26.x`** | `stacks/second-brain` (`:5230` / HTTPS `:8445`) | Personal Second Brain (`SQLite` + `/api/memos` REST API) | Active |
| **ZenoDesk HUD `v2.6`** | `stacks/zenodesk-hud` (`:8085` / HTTPS `:8444`) | Custom 4-page Bento HUD (SVG gauges, sparklines, Pomodoro, `Ask Eri` frosted overlay, GitHub heatmap) | Active |
| **Piper TTS** | `stacks/voice` (`:10200`) | 100% local offline neural TTS (`Wyoming` protocol) | Active |
| **Home Assistant** | `stacks/smarthome` (`:8123`, host net) | Smart room hub integrated with local Piper TTS | Active |
| **Tailscale** | LXC (`c 10:200` `/dev/net/tun`) | WireGuard Mesh VPN, `/32` subnet router & decoupled `Tailscale Serve` HTTPS | Active |
| **Glance** | `stacks/dashboard` | Retired after `ZenoDesk HUD` launch (kept in repo for Phase 2 history) | Retired |

---

## 4. Network Architecture

```text
[Primary ISP Fiber Gateway] (192.168.x.254/24 — Gateway & DHCP Pool)
          │
          ▼ (Cat5e/Cat6 Uplink)
[Primary Room Router] (Bridged / AP Mode — Full Gigabit)
          ├──► Admin Workstation & 8" Kiosk Tablet (Wired / Wi-Fi)
          └──► (Straight-Through Patch Cable ➔ WAN Port)
                    [Secondary AP Node] (Access Point Mode — DHCP Disabled)
                              └──► (Crossover Cable w/ Auto-MDIX ➔ LAN Port)
                                        [zenocore Proxmox Host] (192.168.x.50/24)
                                                  └──► [LXC 100: docker-core] (192.168.x.51/24)
                                                            ├──► Docker: Kuma / n8n / Memos / HUD / Piper / HA
                                                            └──► Tailscale (/32 Route + Serve HTTPS :8443–:8446)

Hope OJT is going smoothly! Best 5-minute remote win right now is Docs & Repo Hygiene—locking in everything you finished over the weekend cleanly on GitHub.
Step 1: Update Public README.md (100% Sanitized)
Open README.md in VS Code (Ctrl+A, Ctrl+V, Ctrl+S):
Markdown
# ZenoCore Homelab — Infrastructure Documentation

**Maintainer:** Zeno  
**Node Hostname:** `zenocore.home.arpa`  
**Hypervisor:** Proxmox VE `9.x` (Debian Linux base)  
**Current Milestone:** Phase 4 Software Complete — `ZenoDesk HUD v2.6`, `Eri Core v2`, `Piper TTS`, & `Home Assistant`

---

## 1. Purpose & Objectives
`zenocore` is a zero-cost, self-hosted virtualization and networking lab built by repurposing idle consumer hardware. It serves as a practical sandbox for:
- Type-1 hypervisor administration (Proxmox VE, unprivileged LXC containers, snapshots, and automated `zstd` backups).
- Applied networking (Access Point bridging, static IP planning, Auto-MDI/MDI-X links, Wake-on-LAN, least-privilege `/32` VPN routing, and decoupled `Tailscale Serve` HTTPS).
- GitOps container deployment (`Docker Compose`, `.gitignore` secret hygiene, single-origin Nginx reverse proxies, custom kiosk HUDs, AI RAG orchestration, and local offline TTS).

---

## 2. Hardware Inventory

| Component | Specification | Notes |
| :--- | :--- | :--- |
| **Host Device** | Repurposed Laptop (`x86_64`) | Elevated open-mesh airflow (`46–52°C` normal); headless lid-closed |
| **CPU** | Intel Core i3 (8th Gen) | 2 Cores / 4 Threads; `VT-x`, `VT-d`, Intel Quick Sync |
| **RAM** | 8 GB DDR4-2400 SODIMM | Dual-channel (`4 GB` soldered + `4 GB` SODIMM slot) |
| **OS / VM Drive** | 128 GB NVMe SSD | `/dev/nvme0n1` — `ext4` (`local` & `local-lvm`) |
| **Bulk Storage** | 1 TB SATA HDD | `/dev/sda` — `/mnt/pve/storage-1tb` (`ext4`, `is_mountpoint=1`) |
| **NIC** | Gigabit Ethernet (`nic0`) | `r8169` driver; MAC `<redacted>`; WoL `g` enabled |
| **Power / Battery** | AC adapter + `~68%` health battery | `32.7 Wh` (~1.5–2 hr UPS) + `15%` auto-shutdown guard; surge-protected strip |
| **Desk Display** | Repurposed 8" Android Tablet | Debloated thin-client running fullscreen Kiosk Browser (`1280×800`) |

---

## 3. Virtualization & Deployed Services

| Layer / Service | Location | Purpose | Status |
| :--- | :--- | :--- | :--- |
| **Proxmox VE (`zenocore`)** | Bare-Metal Host (`192.168.x.50/24`) | Type-1 Hypervisor, storage & snapshots | Active |
| **`btop-tty1.service`** | Proxmox Host (`tty1`) | Unprivileged (`nobody`) live terminal telemetry screen | Active |
| **`battery-guard.sh`** | Proxmox Host (`/etc/cron.d`, 2m) | Discord power alerts + graceful shutdown if discharging `≤ 15%` | Active |
| **`hud-vitals.sh`** | Proxmox Host (`cron`, 1m) | Writes `/run/` host telemetry & pushes `vitals.json` via `pct push` | Active |
| **Weekly Backups (`vzdump`)** | Proxmox Host (`sun 03:00`) | Live LVM-thin `zstd` snapshots to `storage-1tb` (4W/2M prune) | Active |
| **`docker-core` (CT `100`)** | Ubuntu `24.04` LXC (`192.168.x.51/24`) | Unprivileged, `nesting=1`, `onboot=1`, Docker Engine | Active |
| **Uptime Kuma `v2`** | `stacks/phase1` (`:3001` / HTTPS `:8446`) | Monitoring, `homelab` Status Page API + Discord webhooks | Active |
| **n8n** | `stacks/phase1` (`:5678` / HTTPS `:8443`) | `Eri Core v2` (RAG + 3-way router), Weekly Consolidation, Morning Briefing, Wellness Sync | Active |
| **Memos `26.x`** | `stacks/second-brain` (`:5230` / HTTPS `:8445`) | Personal Second Brain (`SQLite` + `/api/memos` REST API) | Active |
| **ZenoDesk HUD `v2.6`** | `stacks/zenodesk-hud` (`:8085` / HTTPS `:8444`) | Custom 4-page Bento HUD (SVG gauges, sparklines, Pomodoro, `Ask Eri` frosted overlay, GitHub heatmap) | Active |
| **Piper TTS** | `stacks/voice` (`:10200`) | 100% local offline neural TTS (`Wyoming` protocol) | Active |
| **Home Assistant** | `stacks/smarthome` (`:8123`, host net) | Smart room hub integrated with local Piper TTS | Active |
| **Tailscale** | LXC (`c 10:200` `/dev/net/tun`) | WireGuard Mesh VPN, `/32` subnet router & decoupled `Tailscale Serve` HTTPS | Active |
| **Glance** | `stacks/dashboard` | Retired after `ZenoDesk HUD` launch (kept in repo for Phase 2 history) | Retired |

---

## 4. Network Architecture

```text
[Primary ISP Fiber Gateway] (192.168.x.254/24 — Gateway & DHCP Pool)
          │
          ▼ (Cat5e/Cat6 Uplink)
[Primary Room Router] (Bridged / AP Mode — Full Gigabit)
          ├──► Admin Workstation & 8" Kiosk Tablet (Wired / Wi-Fi)
          └──► (Straight-Through Patch Cable ➔ WAN Port)
                    [Secondary AP Node] (Access Point Mode — DHCP Disabled)
                              └──► (Crossover Cable w/ Auto-MDIX ➔ LAN Port)
                                        [zenocore Proxmox Host] (192.168.x.50/24)
                                                  └──► [LXC 100: docker-core] (192.168.x.51/24)
                                                            ├──► Docker: Kuma / n8n / Memos / HUD / Piper / HA
                                                            └──► Tailscale (/32 Route + Serve HTTPS :8443–:8446)
5. Configuration & Security Highlights
Host & Firmware: UEFI, AHCI, Secure Boot disabled, VT-x/VT-d & Wake on LAN enabled; headless lid-close policy (/etc/systemd/logind.conf).
24/7 Resilience: Verified 46–52°C normal thermals; deployed /usr/local/sbin/battery-guard.sh (brownout guard) and /usr/local/sbin/hud-vitals.sh (RAM-only /run/ writes with explicit PATH for cron).
Physical Kiosk Hardening: btop-tty1.service runs as unprivileged nobody (no open root shell on console).
GitOps & Secret Hygiene: .gitignore blocks .env, glance.yml, runtime data/, and private keys. ZenoDesk HUD acts as a single-origin Nginx gateway (/api/memos with envsubst MEMOS_TOKEN, /api/kuma/*, /api/eri, and no-store cache headers); personal settings live strictly in localStorage.
Least-Privilege VPN & Reboot-Proof TLS: /dev/net/tun passed into unprivileged LXC 100 with Tailscale subnet routing restricted to /32 (192.168.x.50/32) and decoupled Tailscale Serve HTTPS ports (:8443–:8446) to prevent daemon boot collisions.
Event-Driven Monitoring & Alerts: Segregated outbound Discord webhooks (#alerts, #ideas, #reminders) with zero inbound firewall ports opened.
Backup Discipline: Captured progressive CT 100 snapshots (phase1-baseline through phase4-voice-ha) plus verified Sunday 03:00 automated zstd backups to storage-1tb (is_mountpoint=1, keep-weekly=4, keep-monthly=2).
6. Deployment Roadmap

Phase 0: Bare-metal Proxmox VE, dual-drive storage, AP networking & Wake-on-LAN.

Phase 1: Ubuntu 24.04 LXC (docker-core), Docker Compose GitOps (Uptime Kuma + n8n), Tailscale /32 VPN & btop telemetry.

Phase 2: 24/7 brownout protection, Second Brain (Memos), 8" Kiosk Dashboard (Glance, later retired), and Discord webhook alerts.

Phase 3 (Automation, AI, Backups & Custom HUD):

Eri Core v2: 3-way Gemini intent router (Ideas, Reminders 
→
→
 #reminders + native Apple Reminders, RAG Q&A over Memos spoken via Siri Voice 4 + Retry On Fail).

Reboot-proof Tailscale Serve HTTPS (:8443–:8446) & verified weekly vzdump backups to storage-1tb.

ZenoDesk HUD v2.6: 4-page Bento HUD (SVG gauges, ping sparklines, Pomodoro timer, frosted Ask Eri overlay, #goals spotlight, live vitals, Intervals.icu wellness sync).

Automated 7:00 AM Daily Morning Briefing & Sunday 10:00 PM Eri Weekly Consolidation (#memory-core).

Phase 4A (Software Base — ₱0): Local offline Piper TTS (Wyoming :10200) + Home Assistant (:8123).

Phase 4B (Future Hardware): USB Desk Mic + Speaker (openWakeWord hands-free "Hey Eri") & budget smart bulbs/plugs.

Future 1TB HDD Expansion: Immich (private iPhone photo backup) or Jellyfin / NAS.