---
type: Reference
title: Sharing on ChromeOS
description: How Web Share, WhatsApp, email and Messenger Kids behave when shared from a web page in Chrome.
tags: [sharing, chromeos, web-share]
generated: { by: "claude-code/claude-opus-5-5", at: "2026-12-21T02:00:00Z" }
---

# Web Share API

* `navigator.share({ files, text, title })` with a PNG file is supported in Chrome on ChromeOS (and Android, Windows, macOS). Check first with `navigator.canShare({ files })`.
* It must be called from a user gesture (a click or key press), so the share card is generated before the Share button becomes active.
* On ChromeOS it opens the system **share sheet**. That lists installed web and Android apps that accept images, which can include WhatsApp and **Messenger Kids** if the Android app is installed on that Chromebook, plus Nearby Share and Gmail.

# Fallbacks the game always offers

| Target | Method | Limitations |
|--------|--------|-------------|
| WhatsApp | `https://wa.me/?text=<encoded>` opens WhatsApp Web or the app with the message pre-filled. | Text only; the picture is saved first so it can be attached. |
| Email | `mailto:?subject=..&body=..` | Text only; the picture is saved first so it can be attached. |
| Messenger Kids | No web link exists. Use the share sheet (when the Android app is installed) or **Save picture** and attach it in the app. | |
| Save picture | Download the PNG (`<a download>`). | |
| Copy picture | `navigator.clipboard.write([new ClipboardItem({'image/png': blob})])` | Needs a user gesture; then paste into any chat. |

# School-managed Chromebooks

School-managed devices may block apps or the share sheet by policy. The Save/Copy fallbacks still work.
