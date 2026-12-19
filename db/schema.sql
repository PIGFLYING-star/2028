-- 臻辉班 · 班级纪念册 D1 数据结构
--
-- 用法（任选其一）：
--   1. Cloudflare 面板 → D1 → 选库 → Console，整段粘贴执行
--   2. 命令行：npx wrangler d1 execute <数据库名> --remote --file=db/schema.sql
--
-- 说明：两个 Functions 里还留了一份 ensureSchema 兜底（每个 worker 实例只执行一次），
--      正式环境以本文件为准，改表结构时两边一起改。

-- ---------------------------------------------------------------------------
-- 留言墙
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS messages (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  content    TEXT    NOT NULL,
  client_id  TEXT,                               -- 发布者标识，同时作为删除口令，绝不对外返回
  create_at  TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,  -- UTC，"YYYY-MM-DD HH:MM:SS"
  ip         TEXT,                               -- 仅管理后台可见
  country    TEXT,
  city       TEXT,
  region     TEXT,
  user_agent TEXT
);

-- 首页每 8 秒轮询一次，倒序取最新 300 条
CREATE INDEX IF NOT EXISTS idx_messages_created
  ON messages (create_at DESC);

-- ---------------------------------------------------------------------------
-- 照片评论（每张照片的"背面"）
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS photo_comments (
  id            TEXT    PRIMARY KEY,             -- UUID
  gallery_group TEXT    NOT NULL,                -- class-photo / classroom / campus / training / group-activity
  photo_index   INTEGER NOT NULL,                -- 该相册里的第几张，从 0 开始
  content       TEXT    NOT NULL,
  client_id     TEXT    NOT NULL,
  create_at     TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ip            TEXT,                            -- 仅管理后台可见
  country       TEXT,
  city          TEXT,
  region        TEXT,
  user_agent    TEXT
);

CREATE INDEX IF NOT EXISTS idx_photo_comments_lookup
  ON photo_comments (gallery_group, photo_index, create_at);

-- ---------------------------------------------------------------------------
-- 相册照片清单
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS gallery_photos (
  id         TEXT    PRIMARY KEY,
  group_key  TEXT    NOT NULL,                   -- class-photo / classroom / campus / training / group-activity
  slot_index INTEGER NOT NULL,                   -- 相册内序号，评论按 group + slot_index 定位
  static_url TEXT,                               -- 内置静态图路径；替换后仍保留作兜底
  object_key TEXT,                               -- KV 中的图片 key
  alt        TEXT,
  created_at TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_gallery_photos_group_slot
  ON gallery_photos (group_key, slot_index);

-- ---------------------------------------------------------------------------
-- 黄氏语录
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS huang_quotes (
  id         TEXT    PRIMARY KEY,
  content    TEXT    NOT NULL,
  sort_order INTEGER NOT NULL,
  created_at TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_huang_quotes_sort
  ON huang_quotes (sort_order);

-- ---------------------------------------------------------------------------
-- 站点访问统计（主站 /api/visit 写入，后台 /api/visits 读取）
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS site_visits (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  site       TEXT    NOT NULL,
  path       TEXT    NOT NULL DEFAULT '/',
  ip         TEXT    NOT NULL DEFAULT '',
  country    TEXT    NOT NULL DEFAULT '',
  city       TEXT    NOT NULL DEFAULT '',
  region     TEXT    NOT NULL DEFAULT '',
  latitude   REAL,
  longitude  REAL,
  asn        TEXT    NOT NULL DEFAULT '',
  as_organization TEXT NOT NULL DEFAULT '',
  referrer   TEXT    NOT NULL DEFAULT '',
  user_agent TEXT    NOT NULL DEFAULT '',
  device     TEXT    NOT NULL DEFAULT '',
  browser    TEXT    NOT NULL DEFAULT '',
  os         TEXT    NOT NULL DEFAULT '',
  created_at TEXT    NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_site_visits_created
  ON site_visits (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_site_visits_site_created
  ON site_visits (site, created_at DESC);
