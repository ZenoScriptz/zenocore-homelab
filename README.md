# ZenoCore Homelab — Infrastructure Documentation

**Maintainer:** Zeno  
**Node Hostname:** `zenocore.home.arpa`  
**Hypervisor:** Proxmox VE `9.x` (Debian Linux base)  
**Current Milestone:** Phase 1 Complete — LXC App Server, Docker Stack, Monitoring & Always-ON Mesh VPN  

---

## 1. Purpose & Objectives
`zenocore` is a zero-cost, self-hosted virtualization and networking lab built by repurposing idle laptop hardware. It serves as a practical sandbox for:
- Type-1 hypervisor administration (Proxmox VE, unprivileged LXC containers, and snapshots).
- Applied networking (Access Point bridging, static IP planning, Auto-MDI/MDI-X links, Wake-on-LAN, and least-privilege VPN subnet routing).
- GitOps-style container deployment (`Docker Compose`, `.gitignore` secret hygiene, monitoring, and workflow automation).

---

## 2. Hardware Inventory

| Component | Specification | Notes |
| :--- | :--- | :--- |
| **Host Device** | Repurposed Laptop (`x86_64`) | Elevated open-mesh airflow; headless lid-closed setup |
| **CPU** | Intel Core i3 (8th Gen) | 2 Cores / 4 Threads; `VT-x`, `VT-d`, Intel Quick Sync |
| **RAM** | 8 GB DDR4-2400 SODIMM | Dual-channel (`4 GB` soldered + `4 GB` SODIMM slot) |
| **OS / VM Drive** | 128 GB NVMe SSD | `/dev/nvme0n1` — `ext4` (`local` & `local-lvm`) |
| **Bulk Storage** | 1 TB SATA HDD | `/dev/sda` — `/mnt/pve/storage-1tb` (`ext4`) |
| **NIC** | Gigabit Ethernet (`nic0`) | `r8169` driver; MAC `<redacted>`; WoL `g` enabled |
| **Power / Battery** | AC adapter + `66.6%` health battery | `31.9 Wh / 47.9 Wh` — acts as ~1.5–2 hr brownout UPS |

---

## 3. Virtualization & Deployed Services

| Layer / Service | Container / Host | Purpose | Status |
| :--- | :--- | :--- | :--- |
| **Proxmox VE (`zenocore`)** | Bare-Metal Host (`192.168.x.50/24`) | Type-1 Hypervisor, storage & snapshots | Active |
| **`btop-tty1.service`** | Proxmox Host (`tty1`) | Unprivileged (`nobody`) live terminal telemetry screen | Active |
| **`docker-core` (CT `100`)** | Ubuntu `24.04` LXC (`192.168.x.51/24`) | Unprivileged, `nesting=1`, `onboot=1`, Docker Engine | Active |
| **Uptime Kuma `v2`** | Docker (`SQLite` volume) | Gateway & service uptime monitoring (`200 OK` / ICMP) | Active |
| **n8n** | Docker (`n8n_data` volume) | Self-hosted API & AI workflow automation engine | Active |
| **Tailscale** | LXC (`c 10:200` `/dev/net/tun`) | Encrypted WireGuard Mesh VPN + `/32` host subnet router | Active |

---

## 4. Network Architecture & Cabling

### Logical Topology
```text
[Primary ISP Fiber Gateway] (192.168.x.254/24 — Gateway & DHCP Pool)
          │
          ▼ (Cat5e/Cat6 Uplink)
[Primary Room Router] (Bridged / AP Mode — Full Gigabit)
          ├──► Admin Workstation (Wired / 5GHz Wi-Fi)
          └──► (Straight-Through Patch Cable ➔ WAN Port)
                    [Secondary AP Node] (Access Point Mode — DHCP Disabled)
                              └──► (Crossover Cable w/ Auto-MDIX ➔ LAN Port)
                                        [zenocore Proxmox Host] (192.168.x.50/24)
                                                  └──► [LXC 100: docker-core] (192.168.x.51/24)
                                                            ├──► Docker: Uptime Kuma / n8n
                                                            └──► Tailscale (/32 Route ➔ Host)
```

---

## 5. Configuration & Security Highlights

1. **Host & Firmware:** `UEFI`, `AHCI`, `Secure Boot` disabled, `VT-x/VT-d` & `Wake on LAN` enabled; headless lid-close policy configured in `/etc/systemd/logind.conf`.
2. **Physical Kiosk Hardening:** Created `/etc/systemd/system/btop-tty1.service` running `btop -t` as `nobody` (prevents unauthorized shell access from physical console).
3. **Storage & Repo Hygiene:** Configured `pve-no-subscription` updates; mounted `1 TB` `ext4` bulk storage; enforced `.gitignore` secret protection (`.env` stays strictly local on server).
4. **GitOps Deployment:** Docker Compose stacks stored in `stacks/phase1/` with `.env.example` templates and `openssl`-generated runtime encryption keys.
5. **Least-Privilege VPN Routing:** Passed `/dev/net/tun` safely into unprivileged LXC `100` and restricted Tailscale subnet advertisement to `/32` (`192.168.x.50/32`) to avoid home LAN routing loops while keeping remote management seamless.
6. **Backup Discipline:** Captured `phase1-baseline` Proxmox snapshot on CT `100` prior to live workflow development.

---

## 6. Operational Runbook (SOP)

- **Remote Power-On (Home LAN):** Trigger Wake-on-LAN (`Wake-ZenoCore.ps1` or mobile WoL app on home Wi-Fi); CT `100` auto-starts on boot (`onboot=1`).
- **Graceful Shutdown:** Always shut down from the hypervisor (`zenocore → Shutdown`) so LXC containers flush Docker/SQLite databases safely before power-off.
- **Snapshot Rule:** Take a Proxmox Snapshot before major container or firewall changes.
- **Security Hygiene:** Never commit plaintext credentials, API tokens, real public IPs, Tailscale tailnet IDs, or MAC addresses to public repositories.

---

## 7. Deployment Roadmap

- [x] **Phase 0:** Bare-metal Proxmox VE deployment, dual-drive storage, AP networking & Wake-on-LAN.
- [x] **Phase 1:** Ubuntu `24.04` LXC (`docker-core`), Docker Compose GitOps (`Uptime Kuma` + `n8n`), Tailscale `/32` VPN & `btop` physical telemetry.
- [ ] **Phase 2 (Monitoring Alerts, HTTPS & DNS):** Uptime Kuma webhook notifications + trusted HTTPS (`Tailscale Serve` / Reverse Proxy) + **AdGuard Home** DNS filtering.
- [ ] **Phase 3 (AI & Self-Hosted Apps):** First **n8n** API/AI workflows + personal media/backup services on `storage-1tb`.