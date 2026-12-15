-- Tabuľka pre odoslané formuláre z webu (databáza D1).
CREATE TABLE IF NOT EXISTS formulare (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  cas TEXT NOT NULL,
  typ TEXT NOT NULL,
  email TEXT NOT NULL,
  predmet TEXT NOT NULL,
  text TEXT NOT NULL
);
