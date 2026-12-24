-- Jalankan SETELAH schema.sql. Perhatian: ulasan lama akan dihapus.
USE filmdb;
DROP TABLE IF EXISTS ulasan;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(40) NOT NULL UNIQUE,
  password_hash VARCHAR(100) NOT NULL,
  role ENUM('user','admin') NOT NULL DEFAULT 'user'
);

CREATE TABLE ulasan (
  id INT AUTO_INCREMENT PRIMARY KEY,
  film_id INT NOT NULL,
  user_id INT NOT NULL,
  nilai TINYINT NOT NULL CHECK (nilai BETWEEN 1 AND 10),
  komentar VARCHAR(1000) NOT NULL DEFAULT '',
  UNIQUE (film_id, user_id),
  FOREIGN KEY (film_id) REFERENCES film(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
