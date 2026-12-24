CREATE TABLE restaurant_tables (
  id SERIAL PRIMARY KEY,
  restaurant_id INTEGER NOT NULL REFERENCES restaurants(id),
  table_number INTEGER NOT NULL CHECK (table_number > 0),
  qr_token TEXT NOT NULL UNIQUE,
  UNIQUE (restaurant_id, table_number)
);