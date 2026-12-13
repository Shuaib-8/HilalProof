---
title: Browser checks must scroll before clicking and cover every screen at both widths
date: 2026-12-13
category: workflow-issues
module: frontend
problem_type: workflow_issue
component: testing_framework
severity: medium
applies_when:
  - Driving the app with the agent-browser CLI to check a change
  - Claiming something about layout, such as "no sideways scrolling"
  - A click in a scripted check reports success but the screen does not change
tags: [agent-browser, browser-testing, responsive, screenshots, false-pass]
---

# Browser checks must scroll before clicking and cover every screen at both widths

## Context

The app has no end-to-end test suite. Changes are checked by driving a built copy, or the
live site, with the `agent-browser` CLI and reading back what is on screen. Twice in one
session that produced a wrong result that was reported as fact:

- "No sideways scrolling on a phone" was claimed after measuring only the verdict screen. The
  confirm screen was 484 px wide in a 390 px window.
- A check that the title returns to the landing screen "failed", although the feature worked.
  The click had been sent while the header was scrolled off screen.

Both came from the method, not from the app.

## Guidance

**Scroll the target into view, then click its coordinates.** `agent-browser find ... click`
and `agent-browser click` report "Done" for a target that is outside the window, and nothing
happens. Find the element in the page, scroll it to the centre, and press the mouse there:

```bash
B="agent-browser --session check"
into(){ $B eval "(()=>{const e=$1;if(!e)return 'MISSING';e.scrollIntoView({block:'center',behavior:'instant'});const r=e.getBoundingClientRect();return Math.round(r.x+r.width/2)+' '+Math.round(r.y+r.height/2)})()" | tr -d '"'; }
hit(){ local p; p=$(into "$1"); [ "$p" = MISSING ] && { echo "MISSING $1"; return 1; }; $B mouse move $p >/dev/null; $B mouse down >/dev/null; $B mouse up >/dev/null; $B wait ${2:-1300} >/dev/null; }
btn(){ hit "[...document.querySelectorAll('button')].find(b=>b.innerText.includes('$1'))" $2; }
```

`hit` prints `MISSING` when the element is not on the page, so a selector that matches
nothing shows up in the output and is not mistaken for a click.

**After every step, read back what the page now shows.** Print the heading and the layout
width for each screen, so a step that silently did nothing is visible on the next line:

```bash
shot(){ $B eval 'scrollTo(0,0)' >/dev/null; echo "$1: $($B eval 'document.querySelector("h1").innerText+" | width "+document.documentElement.scrollWidth+"/"+innerWidth')"; $B screenshot --full "$OUT/$1.png" >/dev/null; }
```

A heading that does not match the step just taken means the step failed. A `scrollWidth`
larger than `innerWidth` means the screen scrolls sideways.

**Run the whole flow at both widths before making a layout claim.** The flow has three
screens (landing, confirm, verdict) and several verdict variants. Loop the same steps over
`1280 900` and `390 844` and measure each screen. One measured screen says nothing about the
others.

**Look at the screenshots.** The width check does not see a cut-off placeholder, a label
that is too small, or text in the wrong colour. Those were found by reading the pictures.

## Why This Matters

A check that passes without having run is worse than no check, because its result gets
repeated to the person deciding whether to merge or deploy. Each of the two false results
above cost a further round of work to find and correct.

## When to Apply

- Any scripted browser check of this app, local or against the live site.
- Before writing "works at phone width", "no overflow" or "all screens pass" in a pull
  request or a report.

## Examples

A place search that returns nothing looks like this in the output. The `MISSING` line and the
unchanged verdict on the next line both show that the step did not do what the script
expected, where a plain click would have printed "Done":

```text
desktop-5-place-search: "Confirm the time and place | width 1265/1280"
MISSING document.querySelector('li button')
desktop-6-impossible: "Inconclusive | width 1265/1280"
```

## Related

- `docs/screenshots/` holds full-page pictures of each screen at both widths.
