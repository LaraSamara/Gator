# Gator -- RSS Feed Aggregator CLI

Gator is a multi-user CLI application built with TypeScript, PostgreSQL,
and Drizzle ORM.

It allows users to:

-   Register and log in
-   Add RSS feeds
-   Follow and unfollow feeds
-   Continuously aggregate posts from RSS feeds
-   Browse the latest posts directly from the terminal

## Requirements

Before running Gator, make sure you have:

-   Node.js v22.15.0 (use NVM)
-   PostgreSQL (v16+ recommended)
-   npm
-   drizzle-kit

## Installation

### Clone the repository

git clone https://github.com/LaraSamara/Gator.git
cd gator

### Use the correct Node version

nvm use

### Install dependencies

npm install

## ▶ Running the CLI

npm run start `<command>`

## Available Commands

### User Management

Register: npm run start register `<username>`{=html}

Login: npm run start login `<username>`{=html}

List users: npm run start users

Reset database: npm run start reset

### Feed Management

Add a feed: npm run start addfeed "Feed Name" "Feed URL"

List feeds: npm run start feeds

Follow a feed: npm run start follow "Feed URL"

Unfollow a feed: npm run start unfollow "Feed URL"

See feeds you follow: npm run start following

### Aggregator

Start continuous aggregation: npm run start agg 1m

Press Ctrl+C to stop.

### Browse Posts

Show latest posts (default 2): npm run start browse

Show more posts: npm run start browse 10

## How It Works

-   Feeds are stored in PostgreSQL.
-   RSS feeds are fetched and parsed using fast-xml-parser.
-   Posts are stored in a posts table.
-   The aggregator runs in a loop and updates feeds periodically.
-   Users can browse posts from feeds they follow.

## Built With

-   TypeScript
-   PostgreSQL
-   Drizzle ORM
-   fast-xml-parser
-   Node.js
