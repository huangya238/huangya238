# 圆弧衣柜生成器 · Radius Wardrobe

[![点击调整衣柜尺寸](../assets/wardrobe-lab.svg)](https://huangya238.github.io/huangya238/sketchup-wardrobe-generator/index.html)

**[在线调尺寸 ↗](https://huangya238.github.io/huangya238/sketchup-wardrobe-generator/index.html)**　·　[默认图纸](preview.svg)　·　[SketchUp 导入脚本](import_wardrobe.rb)

## 先试三种尺寸

选择 2.1 米三门、2.4 米四门或 3.2 米五门。拖动滑块或输入毫米数，调整柜宽、柜高、进深、圆弧半径和门扇数。立体图能调整观察角度，正立面标出柜宽、柜高、端柜宽和每扇占宽，俯视图标出外圆弧半径。封面是设计示意，几何尺寸以图纸为准。

- 选好视角，点「下载当前视图」保存 SVG。图纸可放大查看。
- 点「导出建模数据」保存 JSON，再按下方步骤导入 SketchUp。无需 Python，也可解压整个仓库后直接打开本目录的 `index.html` 离线操作。
- 若门扇占宽超出范围，页面保留上一次有效预览，暂停导出并提示修改。端柜与门板的具体计算见参数表下方。

[wardrobe.json](wardrobe.json) 是默认尺寸的示例，包含 19 个部件。

## 用 Python 批量生成

使用 Python 3.9 或更高版本，仅依赖标准库。在项目目录中执行以下命令。

```bash
python wardrobe.py
python wardrobe.py --width 2100 --height 2250 --depth 550 --radius 180 --doors 3 --out compact
```

分别打开 `output/preview.svg` 和 `compact/preview.svg` 对比。每个目录还包含一份 `wardrobe.json`，适合导入下方的 SketchUp 脚本。重复使用相同输出目录会覆盖这两份文件。

| 参数 | 默认值 | 可选范围 |
| --- | ---: | ---: |
| `--width` 柜宽 | 2400 mm | 1200–4200 |
| `--height` 柜高 | 2480 mm | 1800–3000 |
| `--depth` 柜深，拉手额外突出 20 mm | 600 mm | 450–800 |
| `--radius` 外圆弧半径 | 200 mm | 90–350 |
| `--doors` 直面门扇数 | 4 | 2–8 |

端柜宽度取 420 mm 和「半径 + 100 mm」中的较大值。其余空间由直面柜门平分，每扇占宽限制在 260–720 mm，门板左右各缩进 2 mm。以默认示例计算，每扇占宽 495 mm，门板净宽 491 mm。

## 导入 SketchUp 桌面版

1. 在空白模型中打开 Ruby 控制台，执行以下两行。选择本项目的 `import_wardrobe.rb`。

   ```ruby
   path = UI.openpanel('选择导入脚本', nil, '*.rb')
   load path if path
   ```

2. 从扩展程序菜单选择「导入圆弧衣柜…」，选择生成的 `wardrobe.json`。
3. 查看原点附近的「圆弧衣柜」群组。每次导入都新增一组，比较多个方案时先移开上一组。一次撤销可以移除当次导入。

导入器按毫米读取平面多边形和拉伸高度。弧面按 24 段近似，开放格、门板和拉手分别成组。柜体内部以简化实体表示，未计算五金安装、开门碰撞或拆单尺寸。示例使用虚拟尺寸，仅供方案比较。

## 验证

```bash
python -m unittest -v
node --test geometry.test.js drawing.test.js
```

浏览器端与 Python 使用同样的毫米坐标和部件结构，JavaScript 测试使用 Node.js 20 或以上版本运行。测试覆盖三套尺寸、零件轮廓方向、模型边界、门缝、非法参数和 SVG 解析。Ruby 导入器尚未在 SketchUp 桌面版实测。
