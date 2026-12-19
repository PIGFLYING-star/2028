-- 旧访问记录的坐标补全（按城市中心点；只补 coords 为空的记录）
-- 仅在确认旧数据城市后执行一次。
UPDATE site_visits SET latitude = 35.6762, longitude = 139.6503
  WHERE country = 'JP' AND city = 'Ebara' AND latitude IS NULL;
UPDATE site_visits SET latitude = 31.2304, longitude = 121.4737
  WHERE country = 'CN' AND city = 'Shanghai' AND latitude IS NULL;
UPDATE site_visits SET latitude = 30.5728, longitude = 104.0668
  WHERE country = 'CN' AND city = 'Chengdu' AND latitude IS NULL;
UPDATE site_visits SET latitude = 41.8500, longitude = -87.6500
  WHERE country = 'US' AND city = 'Chicago' AND latitude IS NULL;
