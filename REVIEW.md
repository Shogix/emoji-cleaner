# Emoji Cleaner 0.1.18 — reviewer notes

## Build and permissions

Run `sh build.sh` with Info-ZIP installed. The XPI contains only the files from src. No dependencies are downloaded. Node.js is used for tests only.

The manifest requests storage for five boolean preferences and an optional language choice. The emojiView Experiment runs with unrestricted privileges. It accesses Thunderbird UI documents, the compose fields and the custom search term registry. Standard MailExtension APIs do not expose native subject rendering or custom search terms. No network calls, remote scripts or telemetry are included.

## Scope

- In src/view.js, watchSubjects and watchTooltips temporarily change rendered text and tooltip attributes. They retain originals in memory for restoration. Received messages are never rewritten.
- watchComposer updates the actual outgoing subject once for enabled reply and forward modes. It does not clear the dirty flag. Inspect the resulting subject before sending.
- registerEmojiFilter implements nsIMsgSearchCustomTerm. It reads mime2DecodedSubject without the body and uses IsntEmpty for presence and IsEmpty for absence. The registry retains an entry until restart. The detector is disconnected on unload and the entry reused on reload. Disable dependent filter rules before removing the add-on.
- watchEmojiEditor provides shortcuts on the Subject menu in FilterEditor.xhtml and local SearchDialog.xhtml. The filter name helper runs only in the filter editor. User-created rules may perform actions chosen in Thunderbird. The extension creates no rules or tags.
- getAPI observes document creation and visits existing windows. On cleanup it removes observers and listeners. Changes to display settings preserve active editor listeners.

## Manual verification

Use a test profile with one plain subject and one containing a parcel emoji. Open both dialogs before enabling the extension with all switches off. Confirm both positive and negative conditions in local search, then repeat with new windows. Check that existing criteria survive menu refresh, server search does not offer the shortcuts, and display switches do not duplicate menu entries. Save and reopen a manual filter with a harmless tag action. Verify naming with a blank and a custom name. Test disable and re-enable. The packaged tests use mocks and do not start Thunderbird.
