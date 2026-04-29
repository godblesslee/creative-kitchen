# 创意厨房预约小程序 PRD v1.1

---

## 一、产品概览

| 项目 | 说明 |
|------|------|
| **产品名称** | 创意厨房预约 |
| **可预约设备** | 3 台 — 风炉（热风循环烤箱）、平炉（传统面火底火）、发酵箱 |
| **目标用户** | 数字游民社区入住成员 |
| **核心价值** | 避免设备使用冲突，一眼看清何时能用，3 步完成预约 |

---

## 二、用户角色

| 角色 | 权限 |
|------|------|
| **普通用户** | 查看预约、预约设备、取消自己的预约、查看规则 |
| **管理员** | 以上全部 + 强制取消他人预约 + 封禁/解封用户 + 设备维护开关 + 配置参数 |

---

## 三、功能列表

| 编号 | 功能 | 优先级 | 用户 | 管理员 |
|------|------|--------|------|--------|
| F01 | 微信一键登录 | P0 | ✅ | ✅ |
| F02 | 设备列表 + 今日概览 | P0 | ✅ | ✅ |
| F03 | 日历时间轴 | P0 | ✅ | ✅ |
| F04 | 预约流程（含冲突检测） | P0 | ✅ | ✅ |
| F05 | 我的预约 + 取消 | P0 | ✅ | ✅ |
| F06 | 使用规则展示 | P1 | ✅ | ✅ |
| F07 | 预约配置 | P0 | — | ✅ |
| F08 | 强制取消他人预约 | P0 | — | ✅ |
| F09 | 封禁/解封用户 | P0 | — | ✅ |
| F10 | 设备维护状态开关 | P1 | — | ✅ |
| F11 | 过期自动清理 | P1 | 系统 | 系统 |
| F12 | 历史记录 | P2 | ✅ | ✅ |
| F13 | 排队等候 | P3 | — | — |
| F14 | 预约提醒通知 | P3 | — | — |

---

## 四、预约规则（可后台配置）

| 规则项 | 默认值 | 可配置 |
|--------|--------|--------|
| 单次最长时长 | **2 小时** | ✅ |
| 单次最短时长 | 30 分钟 | ✅ |
| 单日最多预约次数 | **2 次** | ✅ |
| 预约窗口 | 当天 ~ 未来 7 天 | ✅ |
| 时段粒度 | 30 分钟 | ✅ |
| 同设备同时段 | 不允许多重预约 | 不可改 |

---

## 五、页面结构

```
首页 (pages/index)
├── 日期切换栏
├── 设备卡片 × 3
│   ├── 当前状态（空闲/预约中/维护中）
│   ├── 今日已占用时段简要列表
│   └── 按钮 [立即预约]
└── 底部导航：首页 | 我的预约 | 管理(仅管理员) | 规则

预约页 (pages/book)
├── 设备名称 + 日期选择
├── 时间轴（横向滚动，6:00 ~ 22:00）
│   ├── 红色块 = 他人已约（显示昵称）
│   ├── 蓝色块 = 我的预约
│   ├── 灰色块 = 设备维护/不可用
│   ├── 绿色 = 可点击预约
│   └── 橙色 = 已达今日上限/时段冲突
├── 时长选择器（滑块，0.5h ~ 2h）
├── 冲突/上限实时提示
└── 按钮 [确认预约]

我的预约 (pages/mine)
├── 列表（按时间倒序）
│   ├── 设备名 | 日期 | 时间段 | 状态
│   └── [取消]（仅未来未开始的可取消）
└── 空状态：暂无预约

管理员页 (pages/admin)
├── 预约管理
│   ├── 所有设备的全部预约列表
│   ├── 按设备/用户筛选
│   └── [强制取消]
├── 用户管理
│   ├── 用户列表
│   ├── [封禁] — 弹出选择：临时（天数）/ 永久
│   └── [解封]
├── 设备管理
│   ├── 设备列表
│   └── [维护中] / [恢复可用] 开关
└── 参数配置
    ├── 单次最大时长（小时）
    ├── 单日最大次数
    ├── 预约窗口天数
    └── 时段粒度（分钟）

规则页 (pages/rules)
├── 设备使用说明
│   ├── 风炉：热风循环原理 / 适合烤饼干、泡芙、马卡龙
│   ├── 平炉：传统面火底火 / 适合烤面包、蛋糕、披萨
│   └── 发酵箱：温湿度控制 / 适合面团发酵
└── 厨房公约摘要
```

---

## 六、数据库设计

```sql
-- ============ 设备表 ============
devices (
  id           TEXT PRIMARY KEY,        -- uuid
  name         TEXT NOT NULL,           -- "风炉" / "平炉" / "发酵箱"
  description  TEXT,                    -- 设备简介
  status       INT DEFAULT 1,           -- 1=可用 0=维护中
  sort_order   INT DEFAULT 0,           -- 首页排序
  created_at   TIMESTAMP
)

-- ============ 用户表 ============
users (
  id           TEXT PRIMARY KEY,        -- uuid
  openid       TEXT UNIQUE NOT NULL,    -- 微信 openid
  nickname     TEXT,                    -- 微信昵称
  avatar       TEXT,                    -- 微信头像 URL
  role         INT DEFAULT 0,           -- 0=普通用户 1=管理员
  ban_status   INT DEFAULT 0,           -- 0=正常 1=临时封禁 2=永久封禁
  ban_until    TIMESTAMP NULL,          -- 临时封禁到期时间
  created_at   TIMESTAMP
)

-- ============ 预约表 ============
bookings (
  id           TEXT PRIMARY KEY,        -- uuid
  device_id    TEXT NOT NULL,           -- FK → devices.id
  user_id      TEXT NOT NULL,           -- FK → users.id
  date         DATE NOT NULL,           -- 预约日期
  start_time   TIME NOT NULL,           -- 开始时间
  end_time     TIME NOT NULL,           -- 结束时间
  status       INT DEFAULT 1,           -- 1=已预约 2=已取消 3=管理员取消
  canceled_by  TEXT NULL,               -- 取消操作人 user_id
  created_at   TIMESTAMP,
  updated_at   TIMESTAMP
)

-- ============ 配置表 ============
configs (
  key          TEXT PRIMARY KEY,        -- "max_duration" / "max_daily" / "booking_window" / "slot_minutes"
  value        TEXT NOT NULL,           -- 配置值
  updated_by   TEXT,                    -- 操作人
  updated_at   TIMESTAMP
)

-- ============ 操作日志表 ============
admin_logs (
  id           TEXT PRIMARY KEY,
  admin_id     TEXT NOT NULL,           -- FK → users.id
  action       TEXT NOT NULL,           -- cancel_booking / ban_user / unban_user / toggle_maintenance / update_config
  target_id    TEXT,                    -- 被操作对象 id
  detail       TEXT,                    -- 操作详情 JSON
  created_at   TIMESTAMP
)
```

---

## 七、核心业务逻辑

### 7.1 预约流程

```
1. 用户选择设备 → 选择日期
2. 系统加载当日该设备时间轴
3. 用户点击空白时间点 → 设置开始时间
4. 用户滑动选择时长（显示预计结束时间）
5. 实时检测：冲突 / 超时 / 超次 / 封禁
6. 全部通过 → 确认预约
```

### 7.2 冲突检测

同设备同日同时段有交集即为冲突。

### 7.3 管理员操作

- 强制取消预约（需填写原因）
- 封禁用户（临时 N 天 / 永久）
- 设备维护状态切换
- 参数配置（即时生效）
- 所有操作记录日志

---

## 八、云函数列表 (15 个)

| 云函数 | 说明 |
|--------|------|
| login | 微信登录，获取 openid |
| getDevices | 获取设备列表 + 状态 |
| getDailySchedule | 获取某天某设备预约时间轴 |
| createBooking | 创建预约（全校验） |
| cancelBooking | 取消预约 |
| getMyBookings | 我的预约列表 |
| adminCancelBooking | 管理员强制取消 |
| adminBanUser | 封禁用户 |
| adminUnbanUser | 解封用户 |
| adminToggleMaintenance | 设备维护开关 |
| adminUpdateConfig | 更新配置 |
| adminGetLogs | 操作日志 |
| autoUnban | 定时：自动解封 |
| cleanExpired | 定时：清理过期预约 |
| getConfig | 获取配置 |

---

## 九、一期范围

- ✅ 3 台设备预约 + 冲突检测
- ✅ 单次最长 2h / 单日最多 2 次（可配置）
- ✅ 管理员强制取消 / 封禁解封 / 维护开关 / 操作日志
- ✅ 规则页 + 设备说明

---

## 十、开发排期

| 阶段 | 工作量 |
|------|--------|
| 注册 + 备案 | 0.5 天 + 等 1-3 周 |
| 云开发搭建 | 0.5 天 |
| 云函数开发 | 2.5 天 |
| 前端开发 | 4 天 |
| 联调测试 | 1 天 |
| 上线 | 0.5 天 |
| **合计** | **8.5 天** |
