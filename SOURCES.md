# 来源、署名与估计范围

## 地图几何

数据：© OpenStreetMap contributors，获取日期2026-12-11。

- [OpenStreetMap 署名与版权](https://www.openstreetmap.org/copyright)
- [Open Database License（ODbL）](https://opendatacommons.org/licenses/odbl/1-0/)
- [原始数据获取入口](https://api.openstreetmap.org/api/0.6/map?bbox=100.230,26.879,100.239,26.899)
- 原始数据保存在 `data/osm-20261211.xml`；提取的几何保存在 `map-data.js`。地图数据及其衍生数据库遵循ODbL。

主要对象：主潭 relation 1748149，得月楼 way 129476847，五孔桥 way 129476846，玉河连接线 way 995096376。五孔桥原始中文标签为“孔五桥”，界面使用“五孔桥”。

社区地图存在缺漏和误差。平面坐标以(100.23320,26.88766)为原点，使用局部等距近似，不标实时定位，也不与其他地图坐标系直接混叠。

## 外观与水系参考

照片仅作外观观察，没有作为项目贴图或录音资源复制到本仓库。

- [楼桥及象山斜向照片](https://ak-d.tripcdn.com/images/1i6163215ck2b3v4g4077.jpg?proc=source%2Ftrip)
- [Wikimedia：楼桥与雪山同框](https://commons.wikimedia.org/wiki/File:Black_Dragon_%E9%BB%91%E9%BE%99%E6%BD%AD_(5496141333).jpg)
- [中国数字科技馆《丽江之魂》](https://www.cdstm.cn/gallery/media/mkjx/sjyc/art/2018/art_26093c30d936418db70a534c12edc64a.html)：黑龙潭、玉河与古城水系关系。
- [丽江网《黑龙潭公园》](https://www.lijiang.cn/article/163225.html)：泉潭与下游关系。

象山轮廓另参照学习过程中提供的山脊与航拍截图；截图未包含在本仓库，不宣称它们是本项目拍摄或拥有版权的素材。

## 模型估计

楼阁高度、屋檐比例、中央五孔桥拱段、栏杆、象山地形、雪山峰形和植被分布是建模估计，没有使用文物测绘或DEM。五孔桥地图线位包含两侧连接段，不等同于桥拱净长。人物与水鸟数量为演示配置。

流向标记表达水系连接与总体方向，不代表实测流量、流速或完整水动力过程。合成伴音由Web Audio振荡器生成，不使用参考站录音或商业音乐。
