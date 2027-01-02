---
title: How to ship without getting sent back
author: Fjording team
description: What you need before you ship, and the mistakes that get projects sent back.
order: 6
stitch: k
color: green
---

## What does shipping mean?

Shipping means making your project public and sending it in for review. If it only lives on your laptop, it can't be shipped, no matter how cool it is. Once it's approved, your hours count toward Norway and you get {{THREADS_PER_HOUR}} threads for each one.

## Before you ship

Every software project needs:

{{SHIP_CHECKLIST_SOFTWARE}}

Hardware projects also need:

{{SHIP_CHECKLIST_HARDWARE}}

Your project also needs a banner image, a short description, and at least {{MIN_SHIP_HOURS}} of new time since you last shipped it.

## Your demo has to work without you

The reviewer is going to open your project on their own, so the demo needs a link that always works. `localhost` doesn't count, since it's gone the moment your laptop is off.

- **Websites and web games:** host them for free on GitHub Pages, Vercel, Netlify, itch.io or Hack Club Nest.
- **Desktop apps:** zip your build and put it on a GitHub Release. Google Drive links and random file hosts get sent back.
- **Mac apps:** say whether it's for Apple Silicon or Intel, and tell people how to open an unsigned app (right click, then Open).
- **Python scripts:** turn them into something people can run, with PyInstaller for example, or put them on the web. A folder of .py files isn't a demo.
- **Android apps:** put the APK on a GitHub Release.
- **iOS apps:** add a video of it working, since most reviewers can't install it.
- **Hardware:** include your schematics, PCB files, firmware and a parts list (BOM), plus photos or renders.

Before you hit ship, open your demo in a private window. If it wants you to log in or throws an error, the reviewer will see that too.

## Why projects get sent back

Reviewers across Hack Club see the same problems over and over:

- The README is missing the basics, or reads like an AI wrote it. See [Writing a README people actually read](/guides/readme).
- The demo is broken, or only works on your computer.
- The whole project is one giant commit. Lots of small commits show how it grew.
- It's a project you already shipped somewhere else, with no real new work.
- Hackatime projects are linked that don't belong to it.

## What happens next

A person looks at your repo, your demo, your stitches and your hours. They can approve your hours, approve fewer of them if they can't see the work behind them, ask for changes, or reject the ship. Either way, you'll see their note on your project's timeline. If they ask for changes, fix them and ship again.

*Based on [Macondo's "What is shipping?"](https://macondo.hackclub.com/docs/what-is-shipping) and the [Horizons shipping guide](https://guides.horizons.hackclub.com/guides/shipping-guide/).*
