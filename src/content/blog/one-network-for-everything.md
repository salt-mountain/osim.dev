---
title: "One Network for Everything I Own"
date: 2026-12-22T09:00:00-05:00
description: "How I replaced port forwarding with one private network across machines in different states, and what I checked along the way."
linkedin: "https://www.linkedin.com/posts/goranosim_tailscale-homelab-wireguard-share-7540998886065369088-wJUM/"
hero:
  src: "/images/blog/one-network-hero.webp"
  video: "/images/blog/one-network-hero.mp4"
  alt: "A laptop on a hotel desk shows a home office over remote desktop. Through the window, teal lines connect points across the United States at night."
ogImage:
  src: "/images/blog/one-network-og.jpg"
  alt: "A laptop on a hotel desk shows a home office over remote desktop. Through the window, teal lines connect points across the United States at night."
---

## Machines all over the map

I've lived in several different places over the last 10 years alone, including 4 different states. Along the way, I've bought and set up computers or other machines and devices in each location. Right now that list of devices looks like:

- In Denver:
  - shiny new desktop
  - Raspberry Pi, still in its box
- In Virginia:
  - Windows desktop
  - Synology NAS
  - Intel NUC mini PC
  - Raspberry Pi serving DNS via [Pi-hole](https://github.com/pi-hole/pi-hole) and [Unbound](https://github.com/NLnetLabs/unbound)
- In South Carolina:
  - Windows desktop
  - Intel NUC mini PC
- In the cloud:
  - two VPS instances, used for different purposes

In addition to this, I've also got an Apple laptop that I'm typing this post on as well as my phone, both of which travel with me.

What I wanted was simple to say and annoying to do: reach and manage any of those machines from wherever I happen to be. Remote into a desktop, open the NAS admin page, SSH into the mini PC, check on the Pi when the house's internet "stops working". All of it without being on the same Wi-Fi.

There's also a second reason. As the most tech-savvy kid in an immigrant family, I'm the family's free tech support 😄, and these days that support happens from hundreds or thousands of miles away.

For a long time, my answer to both was port forwarding.

## The trouble with port forwarding

Port forwarding tells your home router "when someone on the internet knocks on this port, send them to this machine inside". It works, and it's how a lot of homelabbing setups start. It's also a promise, and an advertisement, to the whole internet that something is listening at your house's public IP address.

When I finally sat down and looked at the router at the Virginia house, I found three forwards:

- One for a media server, so I could stream from the NAS while away.
- One for a WireGuard VPN container, which I set up once and stopped using because it kept breaking my remote management.
- One for SFTP to the NAS, used for previous backup efforts.

In the wake of AI discovering new vulnerabilities every single day, several of these containers, services and applications had security patches and notices I hadn't been able to act on, because I couldn't reach the devices to apply them. The NAS was one of them: it had a critical vulnerability, since patched. The NAS's connection logs showed no logins between my last visit in April and when I started this project, which was a relief, but "nobody got in" is a much weaker statement than "nobody could have". Every forward is a bet that the software behind it has no exploitable bug, today or ever. I made the same argument in my [RSS post](/blog/reclaiming-my-feed/): the fix that covers every future vulnerability is to keep the internet from reaching the app at all.

## What Tailscale does

[Tailscale](https://tailscale.com/) builds a private network, which it calls a `tailnet`, out of your own devices, wherever they are. Under the hood it's [WireGuard](https://www.wireguard.com/): every device gets a key pair, and traffic between two devices is encrypted end to end. Tailscale's servers handle the parts that are a pain to do by hand: handing out keys, telling each device where its peers are, and helping two machines behind two different home routers find a direct path to each other. They never see what my devices send each other, and if I ever want to stop relying on them, [Headscale](https://github.com/juanfont/headscale) is an open-source version of that server I could run myself.

Both sides connect _out_, so neither router has to accept an incoming connection and there's nothing to forward. When a direct path isn't possible, traffic goes through one of Tailscale's relays (called [DERP](https://tailscale.com/kb/1232/derp-servers)) instead. It's slower, but it still works and is still encrypted end to end.

Every device gets an address in `100.64.0.0/10`, a range reserved for [carrier-grade NAT](https://en.wikipedia.org/wiki/Carrier-grade_NAT) that's never routed on the public internet, plus a name you can use instead of the address. Here's my tailnet, with the names and addresses changed:

| Name             | Address       | Tags                       | What it is                                          |
| ---------------- | ------------- | -------------------------- | --------------------------------------------------- |
| `laptop`         | `100.64.0.1`  |                            | MacBook, goes everywhere with me                    |
| `phone`          | `100.64.0.2`  |                            | iPhone                                              |
| `home-pc`        | `100.64.0.3`  |                            | Windows desktop where I live                        |
| `va-pc`          | `100.64.0.4`  |                            | Windows desktop at the Virginia house               |
| `nas`            | `100.64.0.5`  |                            | Synology NAS at the Virginia house                  |
| `mini-pc`        | `100.64.0.6`  |                            | Linux mini PC at the Virginia house                 |
| `dns-pi`         | `100.64.0.7`  |                            | Raspberry Pi running Pi-hole, same house            |
| `sc-pc`          | `100.64.0.8`  |                            | Windows desktop at the South Carolina house         |
| `sc-mini-pc`     | `100.64.0.9`  |                            | Mini PC at the South Carolina house                 |
| `vps-1`          | `100.64.0.10` | `tag:saltrss`              | The VPS that runs my RSS reader, among other things |
| `vps-2`          | `100.64.0.11` |                            | Another VPS                                         |
| `uncles-desktop` | `100.64.1.1`  | `tag:family-member-device` | My uncle's Windows desktop                          |
| `moms-laptop`    | `100.64.1.2`  | `tag:family-member-device` | My mom's Windows laptop                             |

From the laptop on a hotel Wi-Fi, `ssh mini-pc` just works.

## Setting it up, machine by machine

Most of the installs were boring, in the good way: install the app or run the install script, sign in, done. A few needed extra care.

**Windows desktops.** I'd used tools like [RustDesk](https://rustdesk.com/) for remote support before, but Windows already has Remote Desktop built in, and using it means one less third-party app. The problem is in making this reachable - I don't want to expose the Remote Desktop port to the internet and open myself (or my family) up to future vulnerabilities or brute force attempts. I wanted to expose RDP only to other machines on the mesh.

Windows makes this easier than I expected. Remote Desktop's firewall rules can be limited by both where a connection comes from and which network adapter it arrives on. So I turned Remote Desktop on, required Network Level Authentication, and changed the existing rules to accept only Tailscale addresses on the Tailscale adapter:

```powershell
Set-NetFirewallRule -DisplayGroup "Remote Desktop" `
  -RemoteAddress 100.64.0.0/10,fd7a:115c:a1e0::/48 `
  -InterfaceAlias Tailscale
```

Both conditions have to match. A machine on the same home Wi-Fi gets nothing, and neither does anything on the internet, even if a router forward ever came back.

Two other things matter for a machine you can't walk up to. Tailscale has to be set to **Run unattended**, so it stays connected at the Windows login screen after a reboot, not only once someone signs in. And if the PC signs in with a Microsoft account and a PIN, Remote Desktop wants the account's real password, not the PIN. That one cost me a few confused minutes.

**Linux (the mini PCs and the VPSs).** The one-line install script, then `tailscale up`. The mini PC used to run a media server, a VPN container, a reverse proxy and its own Pi-hole. I deleted all of them so it starts clean for what's coming next.

**The Synology NAS.** Synology's package works, with two catches from [Tailscale's Synology docs](https://tailscale.com/kb/1131/synology):

- On DSM 7 the package can't create a network interface on its own, so the NAS only accepts connections and can't start them. A small boot task that runs `tailscale configure-host` fixes that, and it has to run again after each package update.
- [Tailscale SSH](https://tailscale.com/docs/features/tailscale-ssh) doesn't run on it, so I still use DSM's own SSH. From outside the house, it's only reachable over the tailnet.

**The Raspberry Pi.** This one runs Pi-hole, the DNS server and ad blocker for the whole house, which makes it the machine I most want to reach when something breaks. The only special step is `--accept-dns=false`:

```sh
curl -fsSL https://tailscale.com/install.sh | sh
sudo tailscale up --accept-dns=false
```

Without that flag, Tailscale may point the Pi's own DNS settings at something that points back at the Pi.

**Key expiry.** By default a device's login expires after a while, and someone has to sign in on it again. That's fine for a laptop and terrible for a NAS on the other side of the country, so I turned off key expiry for the machines that never move. Those machines stay trusted until I remove them, so if one ever goes missing, I'll delete it from the admin console first.

## Checking that it's direct

A tailnet can seem to work fine while it sends everything through a relay. Tailscale has three commands to check, which I ran from the mini PC in Virginia towards my desktop in Denver:

```sh
tailscale ping -c 10 home-pc
tailscale status
tailscale netcheck
```

`tailscale ping` shows how each reply arrived. `via DERP(...)` means a relay; an address and port means a direct path. Mine answered directly, in about 43 ms across the country, and `tailscale status` said `active; direct`.

`tailscale netcheck` explains why. It reported UDP working and a NAT that doesn't change ports per destination, which is the easy kind of NAT for this. It also showed that UPnP and NAT-PMP are off on the router, so the router isn't quietly opening ports either. Tailscale didn't need a single port forward to get a direct connection.

## Removing the port forwards and keeping things patched

With everything reachable over the tailnet, I deleted all three port forwards. The Virginia house's router now forwards nothing at all. SFTP to the NAS still works from anywhere, but only from my own devices, over Tailscale.

That leaves the patching problem from earlier. Yes, I could have turned on automatic updates before I left, and on some machines I had. Windows updates itself, and the Linux machines now run `unattended-upgrades` for security fixes, with the ones that can afford a minute of downtime rebooting themselves at night when an update needs it.

But automatic updates only cover the easy part. Most of what I've done since setting up the tailnet needed a person:

- Updating Pi-hole with its own updater, after reading the release notes for breaking changes.
- Running extended SMART tests on the NAS drives and changing how often it scrubs its data.
- Signing a Windows 10 machine up for extended security updates, which it won't do on its own.
- Checking that containers come back after a reboot, before letting a machine reboot itself.

What the tailnet gives me is a way onto every machine when something needs a human, without leaving a door open for everyone else.

## Letting family in, but not too far

Adding my uncle's desktop and my mom's laptop to the tailnet solved the reach problem for tech support, but it created a new one. By default, everything on a tailnet can talk to everything else. I don't want a family laptop that runs who-knows-what being able to reach my NAS or my servers.

Tailscale's answer is tags and an access policy. Each family machine joins with a tag, `tag:family-member-device`, instead of as one of my own devices. Then the policy decides who can reach what. Anything the policy doesn't allow is blocked, so the rules are short:

```jsonc
"tagOwners": {
	"tag:family-member-device": ["autogroup:admin"],
},

"grants": [
	// My own devices can reach each other.
	{
		"src": ["autogroup:member"],
		"dst": ["autogroup:self"],
		"ip":  ["*"],
	},
	// My devices can reach family devices, for Remote Desktop and support.
	{
		"src": ["autogroup:member"],
		"dst": ["tag:family-member-device"],
		"ip":  ["*"],
	},
	// No grant starts from tag:family-member-device, so family devices
	// can't open a connection to anything, not even each other.
],
```

A tagged device belongs to the tag, not to me, so it's not part of `autogroup:self` and gets nothing from the first rule. When I connect to my mom's laptop, the replies come back fine, because they're part of a connection I started.

Tailscale also lets you write tests into the policy, and the admin console refuses to save any change that breaks them:

```jsonc
"tests": [
	{
		// tag:saltrss is the VPS that runs my RSS reader.
		"src":  "tag:family-member-device",
		"deny": ["tag:saltrss:22", "tag:saltrss:443"],
	},
],
```

To add a family machine, I generate an auth key in the admin console with the tag already attached, and use it when installing Tailscale on their machine. It joins as a family device from the start, without ever being one of mine.

## Two decisions I made on purpose

**No subnet router.** Tailscale can act as a gateway to a whole home network, so devices that can't run Tailscale become reachable too. I don't need that just yet: every machine I care about runs Tailscale itself. All three houses also use the same common home address range, so routing one house's network into the tailnet would clash with the others'. Talking to machines by name avoids the problem completely.

**Local traffic stays local.** The mini PC reads the NAS over the house's own network, not over the tunnel. They're in the same room, so there's no reason to wrap that traffic in WireGuard and send it through anything else. That will matter for the backups I'm planning, which can run from the mini PC straight to the cloud.

## How fast is it?

I ran [iperf3](https://iperf.fr/) between the mini PC and my desktop in Denver, over the tailnet:

| Direction          | Speed    |
| ------------------ | -------- |
| Denver to Virginia | 244 Mbps |
| Virginia to Denver | 72 Mbps  |

The first number is fine. The second is well below what either internet connection can do, so I dug a little. It isn't the mini PC: its CPU stayed under 30% during the test, and Tailscale itself never passed 15%. The test reported over 1,800 retransmitted packets, which points to packet loss on the path out of the Virginia house. It doesn't block anything I'm planning, because backups will go from that house straight to the cloud, not to me. It's on my list to retest at a quieter time.

## What's next

The tailnet sets up a few things I'll write about separately:

- **Backups that leave the house.** Encrypted before upload, with irreplaceable files in one place and the large, replaceable media in a much cheaper archive tier.
- **Getting my photos back.** Pulling them out of iCloud and Google onto the NAS, and running [Immich](https://immich.app/) on the mini PC.

If you're still forwarding ports for remote access, I'd recommend taking an evening to see how many you could close. If you've solved any of the above differently, I'd like to hear about it. Leave a comment below or reply on LinkedIn.
