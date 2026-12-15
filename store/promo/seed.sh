#!/bin/sh
# Seeds the simulator's Sarfa database with a sample December for the promo video.
# usage: seed.sh <udid> <en|ru>
set -eu
UDID="$1"; LANG_CODE="$2"
xcrun simctl terminate "$UDID" tj.sarfa.app 2>/dev/null || true
DATA="$(xcrun simctl get_app_container "$UDID" tj.sarfa.app data)"
DB="$DATA/Documents/SQLite/sarfa.db"
T=1765000000000
if [ "$LANG_CODE" = en ]; then CUR=USD
  R="
  ('income',3200,'salary','i_salary','2026-12-01',$T+1),
  ('expense',480,'apartment rent','e_rent','2026-12-01',$T+2),
  ('expense',45,'phone bill','e_bills','2026-12-01',$T+3),
  ('saving',400,'emergency fund',NULL,'2026-12-01',$T+4),
  ('expense',28,'fuel','e_trans','2026-12-03',$T+5),
  ('income',650,'freelance project','i_free','2026-12-05',$T+6),
  ('expense',64.5,'groceries','e_groc','2026-12-05',$T+7),
  ('expense',32,'pharmacy','e_health','2026-12-05',$T+8),
  ('expense',18,'flowers','e_other','2026-12-05',$T+9),
  ('expense',22,'coffee with friends','e_food','2026-12-09',$T+10),
  ('expense',52.3,'supermarket','e_groc','2026-12-11',$T+11),
  ('expense',38,'dinner at a restaurant','e_food','2026-12-14',$T+12),
  ('expense',41,'market','e_groc','2026-12-14',$T+13),
  ('expense',15.49,'netflix','e_bills','2026-12-14',$T+14),
  ('expense',14,'taxi','e_trans','2026-12-14',$T+15),
  ('saving',400,'emergency fund',NULL,'2026-11-01',$T-1),
  ('income',3200,'salary','i_salary','2026-11-01',$T-2),
  ('expense',480,'apartment rent','e_rent','2026-11-01',$T-3),
  ('expense',210,'groceries','e_groc','2026-11-10',$T-4)"
  GOAL='New laptop'; GOALAMT=1500; B_GROC=250; B_FOOD=120; B_TRANS=80
else CUR=TJS
  R="
  ('income',6500,'Зарплата','i_salary','2026-12-01',$T+1),
  ('expense',2200,'Аренда квартиры','e_rent','2026-12-01',$T+2),
  ('expense',85,'Телефон','e_bills','2026-12-01',$T+3),
  ('saving',800,'На отпуск',NULL,'2026-12-01',$T+4),
  ('expense',120,'Бензин','e_trans','2026-12-03',$T+5),
  ('income',1200,'Фриланс проект','i_free','2026-12-05',$T+6),
  ('expense',340,'Продукты','e_groc','2026-12-05',$T+7),
  ('expense',95,'Аптека','e_health','2026-12-05',$T+8),
  ('expense',60,'Цветы','e_other','2026-12-05',$T+9),
  ('expense',45,'Кофе с друзьями','e_food','2026-12-09',$T+10),
  ('expense',260,'Супермаркет','e_groc','2026-12-11',$T+11),
  ('expense',180,'Ужин в ресторане','e_food','2026-12-14',$T+12),
  ('expense',210,'Базар','e_groc','2026-12-14',$T+13),
  ('expense',99,'Подписка','e_bills','2026-12-14',$T+14),
  ('expense',35,'Такси','e_trans','2026-12-14',$T+15),
  ('saving',800,'На отпуск',NULL,'2026-11-01',$T-1),
  ('income',6500,'Зарплата','i_salary','2026-11-01',$T-2),
  ('expense',2200,'Аренда квартиры','e_rent','2026-11-01',$T-3),
  ('expense',900,'Продукты','e_groc','2026-11-10',$T-4)"
  GOAL='Отпуск'; GOALAMT=5000; B_GROC=1200; B_FOOD=500; B_TRANS=300
fi
sqlite3 "$DB" <<SQL
DELETE FROM records; DELETE FROM overrides; DELETE FROM recurring;
DELETE FROM sqlite_sequence WHERE name IN ('records','recurring');
INSERT INTO records (kind, amount, label, category_id, date, created_at) VALUES $R;
UPDATE categories SET budget = 0;
UPDATE categories SET budget = $B_GROC WHERE id = 'e_groc';
UPDATE categories SET budget = $B_FOOD WHERE id = 'e_food';
UPDATE categories SET budget = $B_TRANS WHERE id = 'e_trans';
INSERT OR REPLACE INTO settings (key, value) VALUES ('lang','$LANG_CODE'),('currency','$CUR'),('pro','1'),('goal_name','$GOAL'),('goal_amount','$GOALAMT');
DELETE FROM settings WHERE key = 'lock';
PRAGMA wal_checkpoint(TRUNCATE);
SQL
sqlite3 "$DB" "select key,value from settings; select count(*) from records;"
