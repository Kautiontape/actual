BEGIN TRANSACTION;

CREATE TABLE gift_ideas
  (id TEXT PRIMARY KEY,
   category TEXT,
   title TEXT,
   url TEXT,
   note TEXT,
   amount INTEGER,
   bought_year INTEGER,
   paid INTEGER,
   transaction_id TEXT,
   added_by TEXT,
   created_at TEXT,
   tombstone INTEGER DEFAULT 0);

CREATE TABLE gift_people
  (id TEXT PRIMARY KEY,
   included INTEGER,
   done_year INTEGER,
   tombstone INTEGER DEFAULT 0);

COMMIT;
