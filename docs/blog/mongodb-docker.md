---
title: "MongoDB Docker Compose File Generator With a Login"
titleTemplate: false
description: "Make a MongoDB Docker Compose file with a login, a volume and a healthcheck, plus the matching connection string. Then upgrade to 9.0 without losing your data."
headline: "Run MongoDB in Docker for a self-hosted app"
date: "2026-11-28"
updated: "2027-01-01"
keyword: "mongodb docker"
faq: [{"q": "How do I run MongoDB in Docker?", "a": "Use the official mongo image with a named volume at /data/db, for example in a docker compose service, and set MONGO_INITDB_ROOT_USERNAME and MONGO_INITDB_ROOT_PASSWORD to create an admin user on first start."}, {"q": "Why does MongoDB say Authentication failed in Docker?", "a": "The root user from MONGO_INITDB_ROOT_USERNAME lives in the admin database. Add authSource=admin to the connection string when you connect to another database with it."}, {"q": "Do the MONGO_INITDB variables change an existing database?", "a": "No. The image only runs its init step when the data directory is empty. With an existing volume the variables are ignored."}, {"q": "Which MongoDB version should I use in Docker?", "a": "Write a version such as mongo:8.0 instead of latest. 8.0 gets updates until October 2029 and 9.0 until October 2031. 7.0 ends in August 2027. Check that your app's driver supports the version you pick."}]
---

# Run MongoDB in Docker for a self-hosted app

<p class="post-meta">By <a href="https://halit.org">Halit Sever</a> · <time datetime="2026-11-28">28 November 2026</time> · Updated <time datetime="2027-01-01">1 January 2027</time></p>

<p class="lead">Many self-hosted tools need a MongoDB server, and Docker is the easiest way to give them one that survives restarts and updates. This page makes the compose file and the connection string that goes with it, and explains the mistakes that cause most "Authentication failed" errors.</p>

## Make your compose file

<MongoCompose />

Save the first part as `compose.yaml` and run `docker compose up -d`. The login test prints `1` when everything fits. Odd characters in a password are the usual trap, because the two files need them written differently: a `$` is doubled in the compose file, while the connection string needs codes such as `%40` for `@`. The generator does both.

We ran the file below with MongoDB 7.0.48 for this post. For the generator, we had Docker Compose read 60 generated files with difficult passwords, and it got the right password every time. We did not start servers of version 8.0 and 9.0.

## What is in the file

```yaml
services:
  mongo:
    image: mongo:7
    restart: unless-stopped
    environment:
      MONGO_INITDB_ROOT_USERNAME: supadomain
      MONGO_INITDB_ROOT_PASSWORD: change-me
    ports:
      - "127.0.0.1:27017:27017"
    volumes:
      - mongo_data:/data/db
    healthcheck:
      test: ["CMD", "mongosh", "--quiet", "--eval", "db.adminCommand('ping').ok"]
      interval: 10s
      timeout: 5s
      retries: 5
      start_period: 20s

volumes:
  mongo_data:
```

Start it with `docker compose up -d`. What each part does, per the [official image's documentation](https://hub.docker.com/_/mongo):

- **`image: mongo:7`** pins the major version. Avoid `latest`: it now means 9.0, and MongoDB does not support going from 7.0 to 9.0 in one step. [How to upgrade](#upgrade-to-8-0-or-9-0) is below.
- **`MONGO_INITDB_ROOT_USERNAME` and `_PASSWORD`** create a root user in the `admin` database and turn on authentication. Without them, the server accepts anyone who can reach the port.
- **`127.0.0.1:27017:27017`** publishes the port on the host's loopback only. An app on the same host can connect; the internet cannot. Many examples use `27017:27017`, which opens the database to every network the machine is on. If the app runs in the same compose file, drop `ports` entirely and use the service name as the host.
- **`mongo_data:/data/db`** keeps the database in a named volume, so `docker compose down` and image updates do not delete it.
- **The healthcheck** runs `mongosh` inside the container. `ping` works without credentials, so the check needs no password in the file.

## The connection string

For an app on the host:

```bash
MONGODB_URI="mongodb://supadomain:change-me@localhost:27017/supadomain?authSource=admin"
```

`authSource=admin` matters. The root user lives in `admin`, and without the parameter the driver tries to log in to the database in the path. In the test, the same command with and without it, run with the `mongosh` that ships in the image, gave:

```text
$ docker compose exec mongo mongosh --quiet \
    "mongodb://supadomain:change-me@localhost:27017/supadomain?authSource=admin" --eval 'db.getName()'
supadomain
$ docker compose exec mongo mongosh --quiet \
    "mongodb://supadomain:change-me@localhost:27017/supadomain" --eval 'db.getName()'
MongoServerError: Authentication failed.
```

The `supadomain` database did not exist beforehand; MongoDB creates a database on the first write. If the password contains `@`, `:` or `/`, percent-encode it in the URI.

## Start-up order

On a fresh volume the image starts a temporary server, creates the user, then restarts into the real one. In the test, the healthcheck already reported `healthy` during that first phase, and a connection made right then was refused; a second try a few seconds later worked. With `depends_on: { mongo: { condition: service_healthy } }` an app can still start a moment too early on the very first boot, so let it retry its database connection instead of exiting.

## Upgrade to 8.0 or 9.0

Version 7.0 gets updates [until 31 August 2027](https://endoflife.date/mongodb), 8.0 until October 2029 and 9.0 until October 2031. MongoDB goes one step at a time: [9.0 needs data from 8.0 or 8.3](https://www.mongodb.com/docs/manual/release-notes/9.0-upgrade-standalone/), and [8.0 needs data from 7.0](https://www.mongodb.com/docs/manual/release-notes/8.0-upgrade-standalone/). So from 7.0 to 9.0 you stop at 8.0 on the way.

1. Make a [backup](#backups) and copy it off the machine.
2. Check that your app's MongoDB driver supports the new version.
3. Change `mongo:7` to `mongo:8.0` and run `docker compose up -d`. The volume stays.
4. Use your app for a while. Then log in with `mongosh` and finish the step:

```js
db.adminCommand({ setFeatureCompatibilityVersion: "8.0", confirm: true })
```

5. For 9.0, repeat steps 1 to 4 with `9.0` in both places.

The command in step 4 makes going back harder, which is why MongoDB advises waiting before you run it. These steps follow MongoDB's upgrade notes; we have not run them for this post.

## Common errors

| Error | Usual cause |
| --- | --- |
| `Authentication failed` | Missing `authSource=admin`, or the volume was created earlier with another password. |
| Changed the password variable, old password still works | The init step only runs on an empty data directory. Change the password with `db.changeUserPassword()` in `mongosh`, or start over with a new volume. |
| `ECONNREFUSED 127.0.0.1:27017` from another container | Inside a container, `localhost` is the container itself. Use the service name, such as `mongo:27017`. |
| Warning about AVX, or the container stops at once | MongoDB 5.0 and later [needs a processor with AVX](https://www.mongodb.com/docs/manual/administration/production-notes/). Some virtual machines hide it; choose the CPU type `host` in the settings of the machine. |
| Data gone after `docker compose down -v` | `-v` removes named volumes. Leave it off. |

## Backups

`mongodump` ships in the image. To write an archive to the host:

```bash
docker compose exec -T mongo mongodump \
  --uri "mongodb://supadomain:change-me@localhost:27017/?authSource=admin" \
  --archive --gzip > mongo-$(date +%F).archive.gz
```

Restore with `mongorestore --archive --gzip` the same way, reading the file from stdin. Both directions were run for this post: one test document went out and came back. Copy the archive off the machine; a backup on the same disk does not help when the disk fails.

## Using it with Supadomain

[Supadomain](/) keeps everything in MongoDB: domains, dates from RDAP, the Slack webhook URL and the admin account. The [getting started guide](/guide/getting-started) asks for a reachable MongoDB and a `MONGODB_URI` in `.env`; the compose file above provides both. The [configuration reference](/guide/configuration#what-is-stored-in-mongodb) lists what is stored, which is also what your backup contains, including the webhook URL in plain text.

## FAQ

### How do I run MongoDB in Docker?

Use the official mongo image with a named volume at /data/db, for example in a docker compose service, and set MONGO_INITDB_ROOT_USERNAME and MONGO_INITDB_ROOT_PASSWORD to create an admin user on first start.

### Why does MongoDB say Authentication failed in Docker?

The root user from MONGO_INITDB_ROOT_USERNAME lives in the admin database. Add authSource=admin to the connection string when you connect to another database with it.

### Do the MONGO_INITDB variables change an existing database?

No. The image only runs its init step when the data directory is empty. With an existing volume the variables are ignored.

### Which MongoDB version should I use in Docker?

Write a version such as mongo:8.0 instead of latest. 8.0 gets updates until October 2029 and 9.0 until October 2031. 7.0 ends in August 2027. Check that your app's driver supports the version you pick.

## Related posts

- [How to get a Slack webhook URL](/blog/slack-webhook-url)
- [A free WHOIS API: query RDAP as JSON](/blog/whois-api)
- [Domain status codes: clientTransferProhibited and the rest](/blog/domain-status-codes)
- [All posts](/blog/)
