CREATE TABLE accounts (
  id TEXT PRIMARY KEY NOT NULL,
  google_sub TEXT UNIQUE,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
--> statement-breakpoint
CREATE TABLE sessions (
  digest TEXT PRIMARY KEY NOT NULL,
  owner TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  expires INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE lists (
  id TEXT PRIMARY KEY NOT NULL,
  owner TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK(length(trim(name)) BETWEEN 1 AND 100),
  day TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
--> statement-breakpoint
CREATE INDEX lists_owner ON lists(owner);
--> statement-breakpoint
CREATE TABLE items (
  id TEXT PRIMARY KEY NOT NULL,
  list_id TEXT NOT NULL REFERENCES lists(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK(length(trim(name)) BETWEEN 1 AND 100),
  category TEXT NOT NULL CHECK(category IN ('Aseo','Repisa','Refrigerador','Verdura','Fruta','Congelador','Mascotas','Snacks','Personal','Extra')),
  measure TEXT NOT NULL CHECK(length(trim(measure)) BETWEEN 1 AND 35),
  quantity INTEGER NOT NULL CHECK(quantity BETWEEN 1 AND 10000),
  price INTEGER CHECK(price BETWEEN 0 AND 100000000),
  offer INTEGER CHECK(offer BETWEEN 0 AND 100000000),
  pending INTEGER NOT NULL CHECK(pending IN (0,1)),
  done INTEGER NOT NULL DEFAULT 0 CHECK(done IN (0,1)),
  revision INTEGER NOT NULL DEFAULT 1,
  CHECK((pending=1 AND price IS NULL AND offer IS NULL) OR (pending=0 AND (price IS NOT NULL OR offer IS NOT NULL)))
);
--> statement-breakpoint
CREATE INDEX items_list ON items(list_id);
