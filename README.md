# ZenoCore Homelab — Infrastructure Documentation

**Maintainer:** Zeno  
**Node Hostname:** `zenocore.home.arpa`  
**Hypervisor:** Proxmox VE `9.x` (Debian Linux base)  
**Current Milestone:** Phase 3 Complete — AI Quick Capture, Trusted HTTPS, Weekly Backups & Custom Bento HUD

---

## 1. Purpose & Objectives
`zenocore` is a zero-cost, self-hosted virtualization and networking lab built by repurposing idle consumer hardware. It serves as a practical sandbox for:
- Type-1 hypervisor administration (Proxmox VE, unprivileged LXC containers, snapshots, and automated backups).
- Applied networking (Access Point bridging, static IP planning, Auto-MDI/MDI-X links, Wake-on-LAN, least-privilege `/32` VPN routing, and `Tailscale Serve` HTTPS).
- GitOps container deployment (`Docker Compose`, `.gitignore` secret hygiene, Nginx reverse-proxy token injection, API integrations, custom kiosk HUDs, and event-driven alerting).

---

## 2. Hardware Inventory

| Component | Specification | Notes |
| :--- | :--- | :--- |
| **Host Device** | Repurposed Laptop (`x86_64`) | Elevated open-mesh airflow (`45°C` idle); headless lid-closed |
| **CPU** | Intel Core i3 (8th Gen) | 2 Cores / 4 Threads; `VT-x`, `VT-d`, Intel Quick Sync |
| **RAM** | 8 GB DDR4-2400 SODIMM | Dual-channel (`4 GB` soldered + `4 GB` SODIMM slot) |
| **OS / VM Drive** | 128 GB NVMe SSD | `/dev/nvme0n1` — `ext4` (`local` & `local-lvm`) |
| **Bulk Storage** | 1 TB SATA HDD | `/dev/sda` — `/mnt/pve/storage-1tb` (`ext4`, `is_mountpoint=1`) |
| **NIC** | Gigabit Ethernet (`nic0`) | `r8169` driver; MAC `<redacted>`; WoL `g` enabled |
| **Power / Battery** | AC adapter + `66.6%` health battery | `31.9 Wh` (~1.5–2 hr UPS) + `15%` auto-shutdown guard |
| **Desk Display** | Repurposed 8" Android Tablet | Debloated thin-client running fullscreen Kiosk Browser |

---

## 3. Virtualization & Deployed Services

| Layer / Service | Location | Purpose | Status |
| :--- | :--- | :--- | :--- |
| **Proxmox VE (`zenocore`)** | Bare-Metal Host (`192.168.x.50/24`) | Type-1 Hypervisor, storage & snapshots | Active |
| **`btop-tty1.service`** | Proxmox Host (`tty1`) | Unprivileged (`nobody`) live terminal telemetry screen | Active |
| **`battery-guard.sh`** | Proxmox Host (`cron`, 2m) | Graceful auto-shutdown if discharging at `≤ 15%` | Active |
| **Weekly Backups (`vzdump`)** | Proxmox Host (`sun 03:00`) | Live LVM-thin `zstd` snapshots to `storage-1tb` (4W/2M prune) | Active |
| **`docker-core` (CT `100`)** | Ubuntu `24.04` LXC (`192.168.x.51/24`) | Unprivileged, `nesting=1`, `onboot=1`, Docker Engine | Active |
| **Uptime Kuma `v2`** | `stacks/phase1` (`:3001`) | Gateway & service uptime monitoring + Discord webhooks | Active |
| **n8n** | `stacks/phase1` (`:5678` / HTTPS `:8443`) | Self-hosted API & AI workflow automation engine | Active |
| **Memos** | `stacks/second-brain` (`:5230`) | Fast personal note & idea capture (`SQLite` + REST API) | Active |
| **Glance** | `stacks/dashboard` (`:8080`) | Single-column kiosk dashboard + live Memos API widget | Active |
| **ZenoDesk HUD** | `stacks/zenodesk-hud` (`:8085` / HTTPS `:8444`) | Custom 4-page Bento tablet HUD + Nginx `/api/memos` proxy | Active |
| **Tailscale** | LXC (`c 10:200` `/dev/net/tun`) | Encrypted WireGuard Mesh VPN, `/32` subnet router & `Tailscale Serve` HTTPS | Active |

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
                                                            ├──► Docker: Kuma / n8n / Memos / Glance / ZenoDesk HUD
                                                            └──► Tailscale (/32 Route + Serve HTTPS)
5. Configuration & Security Highlights
Host & Firmware: UEFI, AHCI, Secure Boot disabled, VT-x/VT-d & Wake on LAN enabled; headless lid-close policy (/etc/systemd/logind.conf).
24/7 Resilience: Verified 45°C idle thermals; deployed defensive cron script (/usr/local/sbin/battery-guard.sh) to prevent brownout filesystem corruption.
Physical Kiosk Hardening: btop-tty1.service runs as unprivileged nobody (no open root shell on console).
GitOps & Secret Hygiene: .gitignore blocks .env, glance.yml, and private keys. ZenoDesk HUD injects MEMOS_TOKEN server-side via Nginx envsubst templates, while personal metrics & location settings stay strictly in client-side localStorage.
Least-Privilege VPN & TLS Routing: /dev/net/tun passed into unprivileged LXC 100 with Tailscale subnet routing restricted to /32 (192.168.x.50/32) and decoupled Tailscale Serve HTTPS ports (:8443 ➔ :5678, :8444 ➔ :8085) to prevent boot-time port collisions.
Event-Driven Monitoring: Uptime Kuma dispatches real-time outbound webhook alerts to a private Discord channel with zero inbound firewall ports opened.
Backup Discipline: Captured milestone snapshots on CT 100 (phase1-baseline through phase3-https-complete) plus automated Sunday 03:00 zstd live snapshots to storage-1tb (is_mountpoint=1 safety lock, keep-weekly=4, keep-monthly=2).
6. Deployment Roadmap

Phase 0: Bare-metal Proxmox VE, dual-drive storage, AP networking & Wake-on-LAN.

Phase 1: Ubuntu 24.04 LXC (docker-core), Docker Compose GitOps (Uptime Kuma + n8n), Tailscale /32 VPN & btop telemetry.

Phase 2: 24/7 brownout protection, Second Brain (Memos), 8" Kiosk Dashboard (Glance + custom CSS + Memos API), and Discord webhook alerts.

Phase 3 (Automation, AI, Backups & Custom HUD):

AI-assisted Quick Capture (iOS Shortcut ➔ n8n ➔ Gemini Flash Lite ➔ Memos + Discord, exported in workflows/).

Trusted HTTPS (Tailscale Serve) & weekly automated vzdump backups to storage-1tb.

ZenoDesk HUD v1 — Custom 4-page swipeable Bento web app (HTML/Tailwind/JS + Nginx proxy).

Phase 4 (HUD v2 & Smart Room Voice):

ZenoDesk HUD v2: Live zenocore telemetry + Apple Health / watch sync via n8n webhook.

Hands-free room voice assistant ("Eri": Home Assistant + openWakeWord + Piper TTS + LLM API).