---
title: How to ship without getting sent back
author: Fjording team
description: The checklist reviewers use, and the mistakes that send projects back most often.
order: 6
stitch: k
color: green
---

## What shipping means

Shipping means making your project public and sending it to a person for review. A project that only lives on your laptop can't be shipped, however cool it is. Once it's approved, your hours count toward Norway and pay out {{THREADS_PER_HOUR}} threads each.

## The checklist

Every software project needs:

{{SHIP_CHECKLIST_SOFTWARE}}

Hardware projects also need:

{{SHIP_CHECKLIST_HARDWARE}}

You also need a banner image and a short description on the project, and at least {{MIN_SHIP_HOURS}} of new time since the project's last ship.

## Put your demo somewhere that stays up

The reviewer needs to open your project without you sitting next to them. That means a link that works any time, not `localhost`, which only exists while your laptop is on.

- **Websites and web games:** GitHub Pages, Vercel, Netlify, itch.io or Hack Club Nest are all free.
- **Desktop and mobile apps:** attach your builds to a GitHub Release. Drive links and random file hosts tend to get sent back.
- **Python scripts:** bundle them into something people can run, or host them on the web.
- **Apps that are hard to install:** add a short video of the app working, so the reviewer can see it.
- **Hardware:** photos or a video of it working, or renders if it isn't built yet.

Before you ship, open your demo in a private browser window. If it asks you to sign in or shows an error, a reviewer will see that too.

## What gets projects sent back

Reviewers across Hack Club programs see the same few problems again and again:

- A README that's missing the basics. See [Writing a README people actually read](/guides/readme).
- A demo that's broken, or only runs on your computer.
- The whole project committed in one go. Lots of small commits show how it grew.
- A project you made before, shipped again without real new work.
- Hackatime projects that don't belong to this project.

## After you ship

A person looks at your repo, your demo, your journal and your hours. They can approve your hours, approve fewer of them, ask for changes, or reject the ship. Whatever they decide, their note appears on your project's timeline. If they ask for changes, fix things up and ship again.
