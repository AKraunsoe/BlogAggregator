# Blog Aggregator

## Setup

1. Install dependencies:
   ```
   npm install
   ```

2. Install `psql` (PostgreSQL client):
   - On Windows (native), install PostgreSQL from https://www.postgresql.org/download/windows/ and make sure `psql` is in your PATH.
   - On WSL, install the client with:
     ```bash
     sudo apt update
     sudo apt install postgresql-client
     ```
   - setup a password for your database:
     ```
     sudo passwd postgres
     ```
   - Enter the postgress database so that you can create the database.
     ```
     sudo -u postgres psql
     ```
   - Create a database called gator:    
     ```
     CREATE DATABASE gator;
     ```

3. Create the config file named `.gatorconfig.json` in your home directory.
   - On Windows (native): `C:\Users\<your-user>\.gatorconfig.json`
   - On WSL: `~/.gatorconfig.json`
   - The program reads the config from the current user home directory, so if you run it in WSL use the WSL home path and if you run it on Windows use the Windows home path.

4. The config file is the `gatorconfig` file for this project. Example contents:
   ```json
   {
     "db_url": "postgres://user:password@host:port/database",
     "current_user_name": ""
   }
   ```
   - `db_url` is required.
   - `current_user_name` is optional; it is set automatically when you run `register` or `login`.

## Running the app

Use the main script with `npm run start --` in a terminal and then the command name.

```
npm run start -- <command> [args]
```

You can also run the file directly with `tsx`:

```
npx tsx ./src/index.ts <command> [args]
```

## Available CLI commands

- `register <username>`
  - Create a new user and log in as that user.

- `login <username>`
  - Set the current user in `.gatorconfig.json` so future commands run as that user.

- `reset`
  - Remove all users from the database. Use with care.

- `users`
  - List all users and show which one is currently active.

- `agg <interval>`
  - Start the feed aggregator loop.
  - `interval` must be a time string like `1s`, `30s`, `1m`, or `1h`.
  - Example: `npm start -- agg 1m`

- `addfeed <name> <url>`
  - Add a new feed and follow it as the current user. It throws an error if no user is logged in.
  - Example: `npm start -- addfeed "My Blog" https://example.com/feed.xml`

- `feeds`
  - List all feeds in the database.

- `follow <url>`
  - Follow an existing feed by URL for the current user. It throws an error if no user is logged in

- `following`
  - List the feeds the current user is following. It throws an error if no user is logged in

- `unfollow <url>`
  - Stop following a feed by URL for the current user. It throws an error if no user is logged in

- `browse [limit]`
  - Show the most recent posts for the current user. It throws an error if no user is logged in
  - `limit` is optional and defaults to `2`.

## NPM helper scripts

- `npm run migrate`
  - Run database migrations with `drizzle-kit migrate`.

- `npm run generate`
  - Generate Drizzle ORM types with `drizzle-kit generate`.

## Notes

- The config file must be named `.gatorconfig.json`.
- When running in WSL, place the file in `~/.gatorconfig.json`.
- When running on Windows, place it in `%USERPROFILE%\.gatorconfig.json`.
- If you see an error about missing `db_url`, verify your config file is valid JSON and uses the `db_url` field.
