# ZenoCore Homelab — Infrastructure Documentation

**Maintainer:** Zeno  
**Node Hostname:** `zenocore.home.arpa`  
**Hypervisor:** Proxmox VE `9.3.1` (Debian 13 `trixie` / Kernel `7.0.14-30-pve`)  
**Management URL:** `https://192.168.254.50:8006`  
**Current Milestone:** Phase 0 Complete — Bare-Metal Hypervisor, Storage, AP Networking & Wake-on-LAN  

---

## 1. Purpose & Objectives
`zenocore` is a zero-cost, self-hosted virtualization and networking lab built by repurposing idle laptop hardware. It serves as a practical sandbox for:
- Type-1 hypervisor administration (Proxmox VE, KVM VMs, and LXC containers).
- Applied networking (Access Point bridging, static IP planning, Auto-MDI/MDI-X links, Wake-on-LAN, reverse proxies, DNS, and VPNs).
- Self-hosting monitoring, backup, and developer productivity tools.

---

## 2. Hardware Inventory

| Component | Specification | Notes |
| :--- | :--- | :--- |
| **Host Device** | Acer Aspire 5 (`A514-52K`) | Tucked behind monitor; headless lid-closed setup |
| **CPU** | Intel Core i3-8130U @ 2.20 GHz | 2 Cores / 4 Threads; `VT-x`, `VT-d`, Intel Quick Sync |
| **RAM** | 8 GB DDR4-2400 SODIMM | 2 of 2 slots populated (~1.64 GiB used at idle) |
| **OS / VM Drive** | 128 GB WD NVMe SSD (`SN520`) | `/dev/nvme0n1` — `ext4` (`local` & `local-lvm`) |
| **Bulk Storage** | 1 TB WD Blue SATA HDD (`WD10SPZX`) | `/dev/sda` — `/mnt/pve/storage-1tb` (`ext4`) |
| **NIC** | Realtek Gigabit Ethernet (`nic0`) | `r8169` driver; MAC `f4:69:d5:xx:xx:ee`; WoL `g` enabled |
| **Power / Battery** | AC adapter + `66.6%` health battery | `31.9 Wh / 47.9 Wh` — acts as ~1.5–2 hr brownout UPS |

---

## 3. Network Architecture & Physical Cabling

### Logical & Physical Topology
```text
[1F Globe Fiber Router] (192.168.254.254/24 — Primary Gateway & DHCP .100+)
          │
          ▼ (Cat5e/Cat6 Uplink)
[2F Gigabit Room Router] (Bridged / AP Mode — Full Gigabit / 800 Mbps)
          ├──► Admin Workstation (ASUS Vivobook — Wired / 5GHz Wi-Fi)
          └──► (Straight-Through Patch Cable ➔ WAN Port)
                    [TP-Link TL-WR820N] (Access Point Mode — DHCP Disabled)
                              └──► (Crossover Cable w/ Auto-MDIX ➔ LAN 1)
                                        [zenocore Proxmox Host] (192.168.254.50/24)
```

### IP Addressing & Link Verification
| Device | Role / Mode | IPv4 Address | Link Speed | Notes |
| :--- | :--- | :--- | :--- | :--- |
| **1F Globe Router** | Primary Gateway / DHCP | `192.168.254.254` | Gigabit | Assigns `.100`+ |
| **TP-Link `TL-WR820N`** | Access Point (`AP Mode`) | `192.168.254.118` (DHCP) | 100 Mbps | Bridges `zenocore` cleanly |
| **zenocore (`vmbr0`)** | Proxmox Host (Static) | `192.168.254.50/24` | `100Mb/s Full` | `0` RX/TX errors (`ip -s link`) |
| **ASUS Vivobook** | Admin Client | `192.168.254.113` | Gigabit / 5GHz | Web UI, SSH & WoL trigger |

---

## 4. Configuration & Hardening Log

1. **BIOS Tuning (`InsydeH2O`):** Verified `UEFI` boot, `SATA Mode: AHCI`, disabled `Secure Boot`, and enabled `Intel VT-x`, `VT-d`, `F12 Boot Menu`, and `Wake on LAN`.
2. **Headless Configuration (`/etc/systemd/logind.conf`):** Uncommented `HandleLidSwitch=ignore`, `HandleLidSwitchExternalPower=ignore`, and `HandleLidSwitchDocked=ignore`; restarted `systemd-logind`.
3. **APT Repositories:** Disabled paid `pve-enterprise` repos; added official `pve-no-subscription` (`trixie`) repo (`apt-get update` verified `TASK OK`).
4. **Storage Provisioning:** Wiped legacy `/dev/sda` partitions and mounted `1 TB` `ext4` Directory storage at `/mnt/pve/storage-1tb`.
5. **Network Isolation Fix:** Switched `TL-WR820N` to Access Point Mode (disabling rogue DHCP), wired via WAN port, and validated `100Mb/s Full Duplex` with `0` packet errors over Auto-MDI/MDI-X crossover link.
6. **Wake-on-LAN Automation:** Created persistent `/etc/systemd/system/wol.service` (`ethtool -s nic0 wol g`) and deployed a local PowerShell UDP Port 9 Magic Packet launcher (`Wake-ZenoCore.ps1`).
7. **Battery Health Audit:** Verified `66.6%` capacity (`31.9 Wh`); confirmed no native `charge_control_end_threshold` interface on `A514-52K`, so battery longevity is preserved via overnight shutdown/unplugging rather than out-of-tree kernel modules.

---

## 5. Operational Runbook (SOP)

- **Remote Power-On (WoL):** Ensure AC charger is plugged into `zenocore`, then run `Wake-ZenoCore.ps1` on the admin laptop (`~30s` boot time to Web UI).
- **Graceful Shutdown:** Always shut down cleanly via Proxmox Web UI (`zenocore → Shutdown`) or CLI (`poweroff`) and unplug AC power overnight when idle.
- **Snapshot Rule:** Take a Proxmox Snapshot before testing unfamiliar Linux, firewall, or Docker configurations.
- **Thermal Care:** Maintain clearance behind the monitor for intake/exhaust airflow and avoid placing hardware on soft fabrics.
- **Security Hygiene:** Never commit plaintext passwords, API tokens, full MAC addresses, or personal emails into repository documentation.

---

## 6. Deployment Roadmap

- [x] **Phase 0:** Bare-metal Proxmox VE 9.3, dual-drive storage, AP networking, Wake-on-LAN, battery audit & documentation.
- [ ] **Phase 1 (Core Container + Remote Access):** Ubuntu `24.04` LXC + **Docker** + **Tailscale** (secure access from OJT).
- [ ] **Phase 2 (Monitoring & DNS):** **Uptime Kuma** (node/router uptime monitor) + **AdGuard Home** (network-wide ad blocking).
- [ ] **Phase 3 (Self-Hosted Apps & Backups):** **Immich** / **Gitea** / **n8n** + scheduled Proxmox backups to `storage-1tb`.
