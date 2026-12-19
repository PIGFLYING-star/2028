-- 访客画像地图字段（已有数据库执行一次）
-- latitude / longitude 来自 Cloudflare request.cf；asn / as_organization 用于运营商画像。
ALTER TABLE site_visits ADD COLUMN latitude REAL;
ALTER TABLE site_visits ADD COLUMN longitude REAL;
ALTER TABLE site_visits ADD COLUMN asn TEXT NOT NULL DEFAULT '';
ALTER TABLE site_visits ADD COLUMN as_organization TEXT NOT NULL DEFAULT '';
