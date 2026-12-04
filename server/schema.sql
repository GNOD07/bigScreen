-- 大屏配置表：一条记录对应一个整屏
-- id          大屏唯一标识（前端 ScreenConfig.id）
-- name        大屏名称，列表展示用
-- config_json 整屏配置 JSON 文本（ScreenConfig 序列化结果）
-- updated_at  最近更新时间，ISO 8601 字符串
CREATE TABLE IF NOT EXISTS screens (
  id TEXT PRIMARY KEY,
  name TEXT,
  config_json TEXT,
  updated_at TEXT
);
