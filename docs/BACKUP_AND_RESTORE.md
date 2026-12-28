# Backup and restore

## Team mode

Everything is in one file, `kad-elevate.sqlite`, in `KAD_DATA_DIR`: accounts, progress, evidence, articles, documents, settings and the audit log.

**Make a copy.** Safe while the service runs. The copy is checked before the command reports success.

```bash
npm run team:backup
```

It goes to the folder `backups` beside the database. To choose a folder and keep the last 30 copies:

```bash
npm run team:backup -- /secure/folder --keep 30
```

Schedule it once a day, for example with cron. In Docker:

```bash
docker compose -f deploy/docker-compose.yml exec academy node backend/backup.mjs --keep 30
```

Copy the files to another machine. They hold personal data, so store them encrypted and limit who can read them. Do not copy `kad-elevate.sqlite` itself while the service runs: recent changes are still in a second file.

**Restore.** Stop the service first. The command refuses to work while it still answers.

```bash
npm run team:restore -- /secure/folder/kad-elevate-2027-01-15T02-00-00-000Z.sqlite --yes
```

Without `--yes` it only shows what is inside. The replaced database is kept beside the new one with the ending `.replaced-…`. Delete it when everything works.

**Practise.** Every month run a drill. It only reads the live database, restores a copy into a temporary folder, starts the service on it twice, compares schema, rows and links, and deletes the copy:

```bash
npm run team:drill
```

To look at a restored copy yourself:

```bash
KAD_DATA_DIR=tmp/restore-test npm run team:restore -- /secure/folder/kad-elevate-2027-01-15T02-00-00-000Z.sqlite --yes
```

```bash
KAD_DATA_DIR=tmp/restore-test KAD_TEAM_PORT=3100 npm run team
```

## Personal mode

The record exists only in the browser. **Settings → Export backup** writes a JSON file, and **Import backup** reads it on another device. Files of releases 1, 2 and 3 still open. A second copy in the browser (IndexedDB) repairs a damaged record, but clearing the browser data removes both.

In Team mode the same export saves what never leaves the device: notes, drafts, reflections and self-ratings.
