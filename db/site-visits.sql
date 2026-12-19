-- 站点访问统计
-- 由主站 /api/visit 写入，后台 /api/visits 读取。
-- 保留期由后台接口按 90 天清理。

CREATE TABLE IF NOT EXISTS site_visits (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  site TEXT NOT NULL,
  path TEXT NOT NULL DEFAULT '/',
  ip TEXT NOT NULL DEFAULT '',
  country TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  region TEXT NOT NULL DEFAULT '',
  latitude REAL,
  longitude REAL,
  asn TEXT NOT NULL DEFAULT '',
  as_organization TEXT NOT NULL DEFAULT '',
  referrer TEXT NOT NULL DEFAULT '',
  user_agent TEXT NOT NULL DEFAULT '',
  device TEXT NOT NULL DEFAULT '',
  browser TEXT NOT NULL DEFAULT '',
  os TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_site_visits_created
  ON site_visits (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_site_visits_site_created
  ON site_visits (site, created_at DESC);
