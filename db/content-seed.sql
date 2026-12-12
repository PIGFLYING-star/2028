-- 臻辉班 · 相册与语录初始数据
-- 在已执行 db/schema.sql 的主站 D1 中执行：
--   npx wrangler d1 execute <数据库名> --remote --file=db/content-seed.sql
-- 或在 Cloudflare D1 Console 整段粘贴执行。

INSERT OR IGNORE INTO gallery_photos (id, group_key, slot_index, static_url, alt) VALUES
  ('static-class-photo-0', 'class-photo', 0, '/assets/img/class01.webp', '班级合影 · 第 1 张'),
  ('static-class-photo-1', 'class-photo', 1, '/assets/img/class01-2.webp', '班级合影 · 第 2 张'),
  ('static-class-photo-2', 'class-photo', 2, '/assets/img/class01-3.webp', '班级合影 · 第 3 张'),
  ('static-classroom-0', 'classroom', 0, '/assets/img/class02.webp', '课堂学习 · 第 1 张'),
  ('static-classroom-1', 'classroom', 1, '/assets/img/class02-2.webp', '课堂学习 · 第 2 张'),
  ('static-classroom-2', 'classroom', 2, '/assets/img/class02-3.webp', '课堂学习 · 第 3 张'),
  ('static-classroom-3', 'classroom', 3, '/assets/img/class02-4.webp', '课堂学习 · 第 4 张'),
  ('static-classroom-4', 'classroom', 4, '/assets/img/class02-5.webp', '课堂学习 · 第 5 张'),
  ('static-campus-0', 'campus', 0, '/assets/img/class03.webp', '校园活动 · 第 1 张'),
  ('static-campus-1', 'campus', 1, '/assets/img/class03-2.webp', '校园活动 · 第 2 张'),
  ('static-campus-2', 'campus', 2, '/assets/img/class03-3.webp', '校园活动 · 第 3 张'),
  ('static-campus-3', 'campus', 3, '/assets/img/class03-4.webp', '校园活动 · 第 4 张'),
  ('static-campus-4', 'campus', 4, '/assets/img/class03-5.webp', '校园活动 · 第 5 张'),
  ('static-campus-5', 'campus', 5, '/assets/img/class03-6.webp', '校园活动 · 第 6 张'),
  ('static-training-0', 'training', 0, '/assets/img/class04.webp', '操场训练 · 第 1 张'),
  ('static-training-1', 'training', 1, '/assets/img/class04-2.webp', '操场训练 · 第 2 张'),
  ('static-training-2', 'training', 2, '/assets/img/class04-3.webp', '操场训练 · 第 3 张'),
  ('static-training-3', 'training', 3, '/assets/img/class04-4.webp', '操场训练 · 第 4 张'),
  ('static-group-activity-0', 'group-activity', 0, '/assets/img/class05.webp', '集体活动 · 第 1 张'),
  ('static-group-activity-1', 'group-activity', 1, '/assets/img/class05-2.webp', '集体活动 · 第 2 张'),
  ('static-group-activity-2', 'group-activity', 2, '/assets/img/class05-3.webp', '集体活动 · 第 3 张'),
  ('static-group-activity-3', 'group-activity', 3, '/assets/img/class05-4.webp', '集体活动 · 第 4 张'),
  ('static-group-activity-4', 'group-activity', 4, '/assets/img/class05-5.webp', '集体活动 · 第 5 张');

INSERT OR IGNORE INTO huang_quotes (id, content, sort_order) VALUES
  ('q-01', '要动要扣要摸打报告！', 0),
  ('q-02', '综合优秀，全班辉煌。', 1),
  ('q-03', '人无我有，人有我优，人优我特。', 2),
  ('q-04', '在高考前不要怕错，怕的是你不出错。', 3),
  ('q-05', '哦吼吼，还是你们更厉害哟，嘎。', 4),
  ('q-06', '我还能说什么呢，我已经无话可说。', 5),
  ('q-07', '上课听了不等于听懂了；听懂了不等于学会了；学会了不等于能运用了。', 6),
  ('q-08', '同学们，有些错是可以弥补的，但是有些错是弥补不了的。', 7),
  ('q-09', '不要脱口而出，不要脱手而作。', 8),
  ('q-10', '大胆质疑，小心求证。', 9);
