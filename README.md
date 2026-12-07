# 岁寒三友 · Winter Trio

[![Release](https://img.shields.io/github/v/release/52Lxcloud/monitor-winter-trio?style=flat-square&color=b5382a)](https://github.com/52Lxcloud/monitor-winter-trio/releases/latest)
[![License](https://img.shields.io/github/license/52Lxcloud/monitor-winter-trio?style=flat-square&color=4a6b4e)](LICENSE)
[![Monitor](https://img.shields.io/badge/Monitor-%E6%8E%A2%E9%92%88%E4%B8%BB%E9%A2%98-3d6478?style=flat-square)](https://github.com/monitor-probe/monitor)

[Monitor](https://github.com/monitor-probe/monitor) 写意水墨主题，宣纸玄墨双色，竹 · 梅 · 松三境自由切换。

![岁寒三友](screenshots/cover.png)

## 岁寒三友

| 形态 | 画景与夜月 | 右侧内容 |
|---|---|---|
| **竹 · 墨竹手卷** | 浓淡墨竹、微风落叶 · 满月 | 留白赏画与竖排题跋 |
| **梅 · 红梅舆图** | 四隅红梅、孤舟渔火 · 钩月 | 全球平铺水墨舆图（点按朱砂印筛选） |
| **松 · 苍松态势** | 中峰孤松、云海仙鹤 · 弦月寒星 | 集群水位弧环、三网晴雨与负荷前沿 |

| 宣纸 | 玄墨 |
|---|---|
| ![墨竹宣纸](screenshots/cover.png) | ![墨竹玄墨](screenshots/scene-bamboo-dark.png) |
| ![红梅宣纸](screenshots/scene-plum.png) | ![红梅玄墨](screenshots/scene-plum-dark.png) |
| ![苍松宣纸](screenshots/scene-pine.png) | ![苍松玄墨](screenshots/scene-pine-dark.png) |

## 安装

- **GitHub 安装（推荐）**：在 Monitor 后台「主题」页填入仓库地址即可安装并一键更新：
  ```text
  https://github.com/52Lxcloud/monitor-winter-trio
  ```
- **手动安装**：从 [Releases](https://github.com/52Lxcloud/monitor-winter-trio/releases/latest) 下载 `theme.tar.gz` 上传。

## 配置亮点

在面板主题设置中可按需调整，均公开可读：

- **外观**：默认配色（宣纸 / 玄墨 / 系统）、默认形态（竹 / 梅 / 松）、竹影疏密、画卷题跋、页首公告与页脚文字。
- **费用**：CNY / USD 主货币与实时汇率（可关闭第三方请求）。
- **三网延迟**：在 Monitor 后台「延迟」添加含 `电信`、`联通`、`移动` 的探测任务即可自动展示，也可手动指定探测点与 1 / 6 / 24 小时范围。

## 开发

```bash
npm ci
npm run demo                                        # 内置 30 节点本地预览
MONITOR_HUB=https://hub.example.com npm run dev     # 连接真实 hub 调试
npm run build && npm run lint && npm test           # 构建、检查与测试
npm run pack                                        # 打包 theme.tar.gz
```

## 许可

基于 [MIT](LICENSE) 开源，参考了 [monitor-theme-Glyphscape](https://github.com/Ethan2258/monitor-theme-Glyphscape)，第三方声明见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。
