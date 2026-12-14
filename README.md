# ZenoCore Homelab — Infrastructure Documentation

**Maintainer:** Zeno  
**Node Hostname:** `zenocore.home.arpa`  
**Hypervisor:** Proxmox VE `9.x` (Debian Linux base)  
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
| **Host Device** | Repurposed Laptop (`x86_64`) | Headless lid-closed configuration |
| **CPU** | Intel Core i3 (8th Gen) | 2 Cores / 4 Threads; `VT-x`, `VT-d`, Intel Quick Sync |
| **RAM** | 8 GB DDR4-2400 SODIMM | Dual-channel (~1.64 GiB used at idle) |
| **OS / VM Drive** | 128 GB NVMe SSD | `/dev/nvme0n1` — `ext4` (`local` & `local-lvm`) |
| **Bulk Storage** | 1 TB SATA HDD | `/dev/sda` — `/mnt/pve/storage-1tb` (`ext4`) |
| **NIC** | Gigabit Ethernet (`nic0`) | `r8169` driver; MAC `<redacted>`; WoL `g` enabled |
| **Power / Battery** | AC adapter + `66.6%` health battery | `31.9 Wh / 47.9 Wh` — acts as short brownout UPS |

---

## 3. Network Architecture & Cabling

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
```

### IP Addressing & Link Verification
| Device | Role / Mode | IPv4 Scheme | Link Speed | Notes |
| :--- | :--- | :--- | :--- | :--- |
| **ISP Gateway** | Primary Gateway / DHCP | `192.168.x.254` | Gigabit | Dynamic pool `.100+` |
| **Secondary AP** | Access Point (`AP Mode`) | DHCP Client | 100 Mbps | Bridges lab node cleanly |
| **zenocore (`vmbr0`)** | Proxmox Host (Static) | `192.168.x.50/24` | `100Mb/s Full` | `0` RX/TX errors (`ip -s link`) |
| **Admin Workstation** | Management Client | DHCP Client | Gigabit / 5GHz | Web UI, SSH & WoL trigger |

---

## 4. Configuration & Hardening Log

1. **Firmware Tuning:** Verified `UEFI` boot, `SATA Mode: AHCI`, disabled `Secure Boot`, and enabled `Intel VT-x`, `VT-d`, and `Wake on LAN`.
2. **Headless Configuration (`/etc/systemd/logind.conf`):** Configured `HandleLidSwitch=ignore`, `HandleLidSwitchExternalPower=ignore`, and `HandleLidSwitchDocked=ignore`; restarted `systemd-logind`.
3. **APT Repositories:** Disabled paid enterprise repos; configured official `pve-no-subscription` repository and verified package updates (`TASK OK`).
4. **Storage Provisioning:** Wiped legacy `/dev/sda` partitions and mounted `1 TB` `ext4` Directory storage at `/mnt/pve/storage-1tb`.
5. **Network Isolation Fix:** Switched secondary router to Access Point Mode (eliminating rogue DHCP), wired via WAN port, and validated `100Mb/s Full Duplex` with `0` packet errors over Auto-MDI/MDI-X crossover link.
6. **Wake-on-LAN Automation:** Created persistent `/etc/systemd/system/wol.service` (`ethtool -s nic0 wol g`) and deployed a local PowerShell UDP Port 9 Magic Packet launcher.
7. **Battery Health Audit:** Verified `66.6%` capacity (`31.9 Wh`); confirmed no native kernel charge-limit sysfs threshold on host firmware, mitigating degradation via graceful idle shutdowns rather than unverified out-of-tree kernel modules.

---

## 5. Operational Runbook (SOP)

- **Remote Power-On (WoL):** Connect AC power to `zenocore` and trigger the local Magic Packet launcher (`~30s` boot to Web UI).
- **Graceful Shutdown:** Shut down cleanly via Proxmox Web UI or CLI (`poweroff`) prior to disconnecting AC power.
- **Snapshot Rule:** Take a Proxmox Snapshot before testing unfamiliar Linux, firewall, or Docker configurations.
- **Thermal Care:** Maintain clearance around intake/exhaust vents; operate strictly on hard, non-fabric surfaces.
- **Security Hygiene:** Never commit plaintext credentials, API tokens, real public IPs, MAC addresses, or physical location details to public repositories.

---

## 6. Deployment Roadmap

- [x] **Phase 0:** Bare-metal Proxmox VE deployment, dual-drive storage, AP networking, Wake-on-LAN, battery audit & documentation.
- [ ] **Phase 1 (Core Container + Remote Access):** Ubuntu `24.04` LXC + **Docker** + **Tailscale** (private mesh VPN access).
- [ ] **Phase 2 (Monitoring & DNS):** **Uptime Kuma** (service/node monitoring) + **AdGuard Home** (local DNS filtering).
- [ ] **Phase 3 (Self-Hosted Apps & Backups):** Private media/git/automation services + scheduled backups to `storage-1tb`.
