<p align="center"><img src="src/Emoji-Cleaner.svg" width="96" height="96" alt="Emoji Cleaner"></p>

# Emoji Cleaner for Thunderbird

**Emojis are fine. Just not in my subject lines.**

[Français](README.fr.md) · [Releases](https://github.com/Shogix/emoji-cleaner/releases) · [Report a bug](https://github.com/Shogix/emoji-cleaner/issues)

Tired of spammy subject lines cluttered with emojis? Emoji Cleaner hides them in Thunderbird while leaving the original messages untouched.

| Original subject | With cleaning enabled |
| --- | --- |
| 📦 Delivery confirmed ✅ | Delivery confirmed |
| Re: 🔥 Weekend sale | Re: Weekend sale |
| Invoice #1234 — 50% off | Invoice #1234 — 50% off |

## Choose where to clean

Open **Add-ons and Themes → Extensions → Emoji Cleaner → Options**. Five switches control the message list, subject tooltips, the reading pane, replies and forwards. Each switch has a live preview. The options page is available in English and French.

- **Reading** — Only the display changes. Leave tooltip cleaning off to see the original subject when Thunderbird shows a tooltip.
- **Replying and forwarding** — When enabled, cleaning changes the outgoing subject once, as the window opens. You can edit it before sending. New messages and reopened drafts are left alone.
- **Emoji-only subjects** — If cleaning would leave an empty subject or just a recognized reply or forward prefix, the original stays visible.

## Find messages with emojis

Open **Search Messages** with Ctrl+Shift+F (⌘+Shift+F on Mac). Turn off server search and choose **Subject → contains emojis** or **does not contain emojis**. You can also select **Subject (Emoji Cleaner)** directly. The search checks the original subject, even when emojis are hidden.

The same condition is available in **Tools → Message Filters**. Choose your own action, such as applying a tag. Emoji Cleaner creates no rules automatically. Disable rules that use this condition before removing the extension.

## Install

1. Check [Releases](https://github.com/Shogix/emoji-cleaner/releases) for a downloadable `.xpi`. If none is available, build one from the source below.
2. In Thunderbird, open **Add-ons and Themes**, click the gear and select **Install Add-on From File**.
3. Select the XPI and review the permission prompt.

If the options button stays grey after an update, switch to **Themes** and back to **Extensions**.

## Why does Thunderbird ask for full access?

The extension uses Thunderbird’s privileged Experiment API to change the native subject display and add a custom search condition. This grants broad access to Thunderbird and your computer. The code runs locally, stores preferences and makes no external connections. It includes no analytics or tracking. [Read the technical notes](REVIEW.md) or [inspect the implementation](src/view.js).

## Build and test

The manifest specifies Thunderbird 128 as the minimum. The extension relies on internal UI components, so compatibility can vary between versions.

Run `sh build.sh` from the repository root with Info-ZIP installed. The XPI appears in `dist/`. No JavaScript dependencies are required. To run the simulated tests with Node.js 22 or later, use the following shell command.

```sh
for test in test-*.cjs; do node "$test" || exit 1; done
```

When reporting a bug, include your Thunderbird version, operating system, view mode and a fictional sample subject. Please remove personal details from screenshots.

## Acknowledgements

Concept, design and testing by François Constantineau. ChatGPT assisted with implementation and documentation. Google Gemini provided additional code review.

[Mozilla Public License 2.0](LICENSE)
