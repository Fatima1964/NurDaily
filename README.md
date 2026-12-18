# Nūr Daily

Nūr Daily is a bilingual, responsive Quran study application. Its timetable, reading, lessons, practice, journal and reminders run in the browser. The Worker serves the app and stores signed-in profiles in D1 with per-account revision checks.

## Build and check

Use Node 24 and Python 3. Run `python3 scripts/build.py`, then `npm test`. Build output is self-contained. Add versioned migrations to drizzle and keep older migrations unchanged. The upgrade suite exercises the Worker against a disposable SQLite database. It also runs the learning and scheduling functions with isolated example records.

## Learner data

The public site uses ChatGPT sign-in for optional account storage. Guest profiles stay on the current browser. Copying a guest or restoring a backup creates a new profile. Unsent changes remain associated with the signed-in account. Resolve conflicting revisions by exporting the local copy before reloading the server record. The optional journal lock uses Web Crypto with a passphrase-derived key, random salt and a fresh IV for each save. The passphrase is never sent to the Worker. There is no passphrase reset. Older unencrypted backups and other copies are separate.

## Scheduling

The browser and calendar Worker share the rules in ui/routine.js. Times follow local wall time. A user-entered prayer and offset apply to the selected day. No automatic prayer calculation or busy-calendar access occurs. Reminders run while the app is open. For closed-app alerts, use a 7- or 30-day calendar file or create a private feed from a signed-in profile. The rolling 42-day feed is read-only and exposes meeting times and labels to whoever holds the link. Only its digest is stored. Importing a calendar file creates a snapshot. Calendar clients decide feed refresh frequency, alarm handling and device delivery. No independent background push service is configured.

## Content and review

The 30-day path includes 12 lessons and 18 applied reflection stories. The listening library also includes three standalone stories. Original educational explanations and scenarios are drafts awaiting qualified Islamic review. The Sources page exports a review packet with verse references, bilingual lesson material, questions, scenarios, notes, and the daily selections. Original summaries are distinct from the online Quran text and translations. Stories, lessons and the illustrated reading activities use bilingual synthetic narration. The narrator never reads Arabic Quran verses. Recorded recitations and online editions come from Al Quran Cloud. Six local surahs and a cache of previously loaded public passages support reading offline where service workers and browser storage are available. Audio needs a network connection.

Before promoting a formal curriculum, complete qualified editorial review and test real account synchronization, subscribed calendar delivery, Arabic voices and offline restarts on the target phones.

## Listening, review and family sessions

Full-surah playback uses a persistent HTML audio element and the selected reciter. Al Quran Cloud supplies streamed recordings. QuranicAudio is a fallback for full surahs. Verse-by-verse playback advances on the audio ended event. Playback after locking the screen depends on the device, connection and browser. Only a local position per adult profile is saved. A profile reset clears this position.

Nūr Kids offers supervised shared reading in English or Arabic. Back to Nūr Daily returns to Today from the garden and all story pages. The tab retains the flowers for each level separately until cleared or closed. The arithmetic question guards only Clear garden. There is no parental lock. The adult should stay present. The device voice is an optional backup after a narration download error. It reads only the authored text. Recitation uses recorded audio. The review export includes the nine new stories. The two reading levels have independent story text and questions. The early reader uses shorter sentences. Each illustrated story pairs the reference and bundled Arabic with a separate educational meaning, a fictional example and a question. An individual verse stops after one recording by default. The full-surah player remains available. No third-party endorsement is implied.

Old journal symbols map to their original text labels. Choosing a word is optional. Choosing the same word twice or using Clear removes the selection.


## Narration

The English voice is Heart (Kokoro-82M, af_heart). The Arabic voice is Kareem (Piper ar_JO-kareem-medium). The packaged audio files contain only the app's authored teaching material. Neither model runs in the browser. An explicit fallback after a failed download uses browser speech synthesis. Files load on request. The player and recitation stream are mutually exclusive.

Use the #narrators link to compare the two versions of Lina's story. Adult speed preferences belong to the profile. A child's setting lasts through the supervised session. The younger stories already have slower delivery. To revise wording, regenerate the corresponding files and timings. Check the two reading levels and variant question order. Update the sorted narrationScripts() SHA-256 digest in scripts/narration.sha256 only after matching the new audio to the script.

## Nūr Kids recitation

Open #recite directly, select Listen & recite in the Kids menu or garden, or open the chooser on a story's Ayah tab. Opening from a story begins at its fixed reference. Changing the passage leaves the story and its reflection intact. Choices are temporary, independent of adult playback history and rewards. There is no microphone access, speech recognition or grading.

Practice pauses after the selected number of readings of each ayah and waits for a child to proceed. Unchecking Pause for my turn plays the chosen interval in order and stops at its final ayah. Recitation uses the [Al Quran Cloud CDN](https://alquran.cloud/cdn) with Mishary Alafasy recordings at 128 kbps, retrying at 64 kbps for the same ayah. Audio requires connectivity.

The Arabic practice text is [Tanzil Project](https://tanzil.net/) Uthmani 1.1. The original unmodified XML retains its attribution and license. Source: https://tanzil.net/pub/download/index.php?marks=true&sajdah=true&quranType=uthmani&outType=xml . Use the numbered ayah text attribute for each recording. The separate chapter opening attribute is not an additional numbered ayah. To update, check https://tanzil.net/updates/ and verify the indexing and original file digest before changing the build check. The Amiri Quran typeface is distributed with its Open Font License under ui/assets. The service worker caches these public resources on demand.

## Courtyard design

The home screen keeps the original courtyard photograph. The transparent canvas draws swallows, sunlight and reflections in the photograph’s coordinate system. The pause button saves a device preference. Reduced motion disables both the canvas loop and decorative CSS animation. The dashboard and story menu use the same local illustration assets in both languages.

The English interface uses DM Sans and Fraunces. The Arabic interface uses Noto Sans Arabic and Noto Naskh Arabic. Quran passages use Amiri Quran. The font license texts are in ui/fonts and ui/assets. Keep the versioned asset URLs in ui/index.html and ui/sw.js in sync. Test narrow screens, right-to-left reading, large text, reduced motion and return navigation before publishing.
