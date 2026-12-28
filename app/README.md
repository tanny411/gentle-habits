# Gentle Habits

A calm habit tracker. It works offline and keeps all data on the device.

## Run it

All commands run in this folder. The packages are in `node_modules`, and the npm cache is in `.npm-cache`.

| Command | Use |
|---|---|
| `npm run dev` | Start the app for development at http://localhost:5173. Changes show at once. The offline service worker is off in this mode. |
| `npm run build` | Make the final app in `dist/`. |
| `npm run preview` | Serve `dist/` at http://localhost:4173. The offline service worker is on in this mode. |

The dev and preview addresses are different, and each address has its own data. Use one address for daily use.

Add `?demo` to the address, for example http://localhost:4173/?demo, to see the app with 90 days of made-up data. Demo mode uses a separate database and does not use the data file. Therefore your real data does not change. To reset the demo data, delete the `gentle-habits-demo` database in Chrome DevTools (Application > IndexedDB).

## Put the app on a phone (GitHub Pages)

Android installs a web app only from an https address. GitHub Pages gives a free https address for a public repository.

The workflow `.github/workflows/pages.yml` builds the app on GitHub and publishes it at each push. The built files (`app/dist`) are not in the repository.

1. On GitHub, make a new **public** repository, for example `gentle-habits`. Leave it empty.
2. Push this repository to it.
3. On GitHub, open **Settings > Pages** and set **Source** to **GitHub Actions**.
4. Open the **Actions** tab and wait until "Publish to GitHub Pages" is finished. If it ran before step 3, start it again with **Run workflow**.
5. The app is at `https://<your-user-name>.github.io/gentle-habits/`.
6. On the phone, open that address in Chrome. Open the menu (⋮) and choose **Install app**. After that, the app works without internet.

To update the app, push the changes. The phone gets the new version the next time it opens the app with internet.

The data on the phone is separate from the data on the laptop. To copy it, use "Export a copy" on one device and "Import a copy" on the other.

## Where the data is

The main copy of the data is a JSON file on the laptop. You choose this file on the "Your data" page. The app saves every change to the file less than one second after the change. When the app opens, it reads the file and merges it into the browser database.

The browser database (IndexedDB) is only a working copy. If the browser data is cleared, open "Your data", choose "Use an existing data file" and select the same file. All the data comes back.

The data file uses the File System Access API. Chrome and Edge on desktop have this API. After a restart, Chrome can ask you to allow access to the file again. If Chrome shows "Allow on every visit", choose it.

## Images folder

Images are separate files in a folder that you choose on the "Your data" page. Photos are made smaller (1000 px, WebP) before they are saved.

The browser also keeps a copy of each image in the `imageBlobs` table. This copy is not in the data file or in exports. Therefore images still show while Chrome waits for your permission to use the folder.

The data file has only a record for each image. If a device has the record but not the image file, the app shows an empty space. To have the images on another device, copy the folder to that device and choose it in the app.

## Copy between devices

1. On one device, open "Your data" and choose "Export a copy". This saves a file such as `habits-2026-12-23.json`.
2. Move the file to the other device.
3. On the other device, choose "Import a copy".

The data file and an import both merge data in the same way. For each record, the copy with the newest `updatedAt` stays. Records that are only on one device stay.

## Data format

Each table is a list of records. Each record has:

- `id`: a permanent ID.
- `updatedAt`: the time of the last change, in milliseconds.
- `deleted`: `true` when the record was deleted. The record stays in the file, so the other device also deletes it on import.

| Table | Contents |
|---|---|
| `groups` | Times of day, such as Morning, with a start time. |
| `categories` | Topics, such as Physical health, with an icon and a colour. |
| `habits` | A habit, its group, category, week days (0 is Sunday) and backups. `hidden: true` removes the habit from Today and Rest days. `groupIds` is a list of times of day. An empty list means any time. Two or more times give one Done for each time. `dayOrder` and `dayOrders` hold the places on the day view. `target` and `unit` make the habit a counter, for example 8 glasses. `kind: 'mood'` makes it a mood habit. |
| `resources` | Notes, links, books and events. `ownerId` is the ID of a habit, a category, a routine or a routine step. |
| `routines` | A list of `steps` (`id`, `name`, `detail`) for chosen week days. `habitId` is the habit card it shows on, or `null`. `groupIds` is an optional list of times of day. An empty list means "same as the habit". When any routine of a habit has its own times, each routine shows at each of its times with its own Done. `dayOrders` holds its places on the day view. `optional: true` means it does not count for the streak or the percentages. |
| `steplogs` | Checked routine steps for one day. The ID is `routineId:YYYY-MM-DD`. `done` is a list of step IDs. Step checks do not change the streak. |
| `images` | A record for each image of a habit, a routine or a routine step (`ownerId`). `file` is the file name in the images folder. The image data is not in this table. |
| `skips` | Planned rest. `habitId` is a habit ID, or `all` for every habit. |
| `checkins` | One record for each habit and day, with the ID `habitId:YYYY-MM-DD`. A habit with time slots has one record for each slot and day, with the ID `habitId:YYYY-MM-DD:routineId@time`. The routine ID is empty for a time of the habit itself. `status` is `done`, `backup`, `skip` or `progress`. `count` is the count of a counter habit. `mood` (1 to 5, from 😞 Awful to 😄 Great) and `note` are the mood and the note of a mood habit. |

The export file has `schemaVersion`. The current version is 5. When the format changes, do these three things:

1. Add 1 to `SCHEMA_VERSION` in `src/lib/db.js`.
2. Add a `db.version(N).upgrade(...)` step in `src/lib/db.js`. It changes the data in the browser.
3. Add the same change to `src/lib/migrations.js`. It changes old export files and data files when they are read.

- Version 2 renamed `exercises` to `steps` in routines.
- Version 3 gave each routine step an ID and added the `steplogs` and `images` tables. Old steps get the ID `routineId-s0`, `routineId-s1` and so on. Therefore two devices give the same IDs to the same old steps.
- Version 4 moved the image data out of the `images` records and into the images folder.
- Version 5 changed `groupId` to the list `groupIds` on habits and routines, and added the time to the IDs of check-ins for timed routines.

## Streak rules

- `done` and `backup` add one day to the streak.
- A day that is not scheduled does not change the streak. A planned rest day and "Not today" also do not change it.
- A scheduled day with no check-in breaks the streak. Today does not break the streak until the day is over.
- A hidden habit gets no check-ins. Therefore its streak breaks while it is hidden.
- Streak freezes: a habit earns one freeze for every 7 days done. There is no limit to how many are saved. A missed planned day uses a freeze, if there is a streak to keep, a saved freeze, and fewer than 2 were used in that week (Monday to Sunday). Then the streak continues, but the missed day does not add to the streak or to the 7 days for the next freeze. Rest days and "Not today" days do not use a freeze. Freezes are computed from the history each time and are not saved, so all devices agree. The rules are in `streakInfo` in `src/lib/logic.js`.
- A mood habit is done on a day when a mood is chosen. Every mood counts the same for the streak. A mood habit has one time of day and no backups.
- A counter habit is done on a day when the count reaches the target. A day below the target counts as a part, for example 6 of 8. If the target changes, past days are measured against the new target.
- A habit with time slots is done on a day when all of that day's slots are done. A check-in for the whole day, from before the habit had slots, still counts for all of that day. A time with "Not today" does not count. Progress shows the part of the times that were done.

## Day view helpers

- Step timers: a step with a time in its text, for example "2 min" or "1:30", has a ⏱ button. When the timer ends, the step is checked and a bell plays. Only one timer runs at a time.
- Celebrations: emojis and a short sound when a habit is done, and a bigger one when a whole time of day is done. The sounds are made with the Web Audio API, so there are no sound files. When a habit earns a streak freeze, a large 🧊 and a message show in the middle of the screen. The Settings page turns animations and sounds on or off for this device.
- Plan tomorrow: in the evening, the day view offers a short screen to choose what to rest from tomorrow. It adds one-day rest days.
- Hide done: a switch on the day view that hides finished items.

## Progress page

- Each habit row shows one square for each day: done, backup, not done or rest day.
- The rows can be grouped by time of day or by category.
- Each group row shows how much of the group was done on each day. A darker colour means more habits were done.
- The percentage counts only the days when a habit was planned. Rest days are not counted. Today is counted only when it is complete.
- Hidden habits are not shown and are not counted.

The calculations are in `src/lib/stats.js`.
