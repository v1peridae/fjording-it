---
title: Writing a README people actually read
author: Fjording team
description: A bad README is one of the biggest reasons projects get sent back. Here's how to write a good one.
order: 7
stitch: v
color: brown
---

## What's a README?

It's the README.md file in your repo that explains your project to whoever opens it. It's the first thing a reviewer sees, so it's your first impression. They've seen a thousand projects, so make yours stand out!

## What to put in it

1. **What it is.** The name, then one sentence about what it does for someone who's never heard of it. "This is my Fjording project!" doesn't tell them anything.
2. **A picture.** Put a screenshot or GIF of it working right under that. People skim.
3. **A link to try it.** Make it easy to find, even if it's already in your demo field.
4. **How to run it.** The exact steps, including what to install first. If it takes more than three commands, see what you can cut.
5. **What you used.** Languages, frameworks, tools.
6. **How you made it.** What was hard and how you got past it. This is the fun part!
7. **How much AI you used, and for what.** Be honest about it.

For hardware, add how to build it, with photos or renders.

## Please write it yourself

You know your project better than any AI does. READMEs that read like nobody wrote them get sent back. If you're not sure what to say, answer three questions: what is it, why did you make it, and how did you make it?

Also, delete any leftover template text like "bootstrapped with...". It's an instant giveaway.

## A template to start from

```
# Project name

One sentence about what it does.

![GIF of it working](demo.gif)

**[Try it here](https://your-demo-link)**

## How to run it
1. Clone the repo
2. Install dependencies: `npm install`
3. Start it: `npm run dev`

## How I made it
What I used, and the hardest part.

## Why
What made me want to build this.

## AI use
AI helped me with ____.
```

One more trick: find an open-source project you like and look at the first few lines of its README. The good ones tend to look alike, because that layout works.

*Based on the [Horizons README guide](https://guides.horizons.hackclub.com/guides/readme-guide/) and [Stardance's README guide](https://stardance.hackclub.com/guides/great_readme).*
