# 台灣出發長程直飛航線資料來源與驗證報告（北美・歐洲・紐澳中東）

- **資料查核日期**：`2026-12-06`
- **資料檔案**：`part_long_haul.json`
- **計價幣別**：新台幣（TWD，均為整數、經濟艙來回含稅票價基準，出發日 `2027-01-15`／回程日 `2027-01-25`）
- **涵蓋規模**：**28 個全球長程直飛航點**（北美 11 航點、歐洲 10 航點、紐澳與中東／太平洋 7 航點）、**43 筆 100% 真正不中停直飛（`stops === 0`）航班**、28 組 7 日彈性日期低價表、6 筆長程直飛旅行社促銷優惠、3 筆歐美長程高門檻信用卡／折扣碼規則。

---

## 一、真正不中停直飛（TRUE NON-STOP）嚴格查核說明

本資料集嚴格排除任何「同一航班編號但中途經停第三地」之航線，所有收錄之 43 筆航班皆透過 2026 年 11–12 月 Flightradar24、FlightAware、FlyTeam、FlightConnections 與航空公司官方時刻表確認為 **台北桃園（TPE）直飛目的地、全程 0 次經停**：

### 明確排除之中停航線
- ❌ **長榮航空 `BR67`（台北→倫敦）**：中停曼谷（BKK），非真正直飛，故倫敦線僅收錄華航不中停直飛 `CI81`。
- ❌ **長榮航空 `BR75`（台北→阿姆斯特丹）**：中停曼谷（BKK），非真正直飛，故阿姆斯特丹線僅收錄華航 `CI73` 與荷航 `KL808`（TPE→AMS 直飛段）。
- ❌ **長榮航空 `BR61`（台北→維也納）**：中停曼谷（BKK），已排除；維也納線僅收錄真正不中停直飛之華航 `CI63` 與長榮週三／五／日直飛班次 `BR65`。
- ❌ **中華航空台北→奧克蘭（`CI53` 延伸段）**：須中停布里斯本（BNE），已排除；奧克蘭線僅收錄紐西蘭航空直飛 `NZ78`（而 `CI53` 僅收錄於真正直飛之 `TPE → BNE` 航線）。

### 2025–2026 新開航／特殊直飛航線驗證
- ✅ **長榮航空 `BR50`（TPE → DFW 達拉斯）**：2025 年 10 月開航，2026 年 12 月實飛 B777-300ER 直飛（`19:45 → 19:05`）。來源：https://www.aeroroutes.com/eng/250422-br4q25dfw , https://www.flightradar24.com/data/flights/br50
- ✅ **星宇航空 `JX26`（TPE → PHX 鳳凰城）**：2026 年 1 月 15 日開航，2026 年 12 月實飛 A350-900 直飛（`20:45 → 17:55`）。來源：https://latestnews.starlux-airlines.com/en-VN/about-us/travel-advisories/advisories/latest-news/fly_to_PHX , https://www.trip.com/flights/status-jx026/
- ✅ **星宇航空 `JX101`（TPE → PRG 布拉格）**：2026 年 8 月 1 日開航，依星宇 2026 年 11 月官方時刻公告，2027 年 1–2 月每週一、三、五以 A350-900 直飛（`21:15 → 06:05+1`）。來源：https://www.starlux-airlines.com/en-TW/about-us/travel-advisories/advisories/latest-news/TPEPRG_timetable , https://www.flightradar24.com/data/flights/jx101
- ✅ **長榮航空 `BR65`（TPE → VIE 維也納）**：週三、五、日以 B787-9 直飛維也納不中停曼谷（`23:35 → 06:45+1`），2026 年 12 月實飛確認。來源：https://www.flightradar24.com/data/flights/br65
- ✅ **荷蘭皇家航空 `KL808`（TPE → AMS 阿姆斯特丹）**：該航班自馬尼拉起飛中停桃園後，**台北桃園（TPE）飛往阿姆斯特丹（AMS）航段為 100% 不中停直飛**（`00:50 → 08:35`，B787-9／B777-200ER），荷航台灣官網正式列為直飛航班。來源：https://www.klm.com.tw/en/information/bulletin-board/flight-schedule , https://www.flightradar24.com/data/playback/42b2b669
- ✅ **阿提哈德航空 `EY899`（TPE → AUH 阿布達比）**：2025 年 9 月 7 日開航，2026 年 12 月每日以 B787-9 直飛（`18:30 → 23:30`）。來源：https://www.etihadhub.com/en-ae/news/etihad-direct-to-taipei , https://www.trip.com/flights/status-ey899/
- ✅ **聯合航空 `UA166`（TPE → GUM 關島）**：2026 年 11–12 月以 B737-800 直飛（`11:15 → 17:10`）。來源：https://www.flightradar24.com/data/playback/42b85ff9 , https://info.flightmapper.net/flight/United_Airlines_UA_166

---

## 二、價格資料誠實性分級說明

### 1. 實測觀察報價（Exact Observed Official & Market Quotes，2026-12-06 檢索）

| 航線 / 航空公司 | 來源平台 | 實測經濟艙來回含稅起價（TWD） | 來源網址 |
| --- | --- | --- | --- |
| 台北 ⇄ 洛杉磯（星宇 `JX2`） | 星宇航空官網 | **TWD 30,870** | https://www.starlux-airlines.com/flights/en/flights-from-taipei-to-los-angeles |
| 台北 ⇄ 洛杉磯（長榮 `BR12`） | 長榮航空官網 | **TWD 31,908** | https://flights.evaair.com/en/flights-from-taipei-to-los-angeles |
| 台北 ⇄ 舊金山（星宇 `JX12`） | 星宇航空官網 | **TWD 30,374** | https://www.starlux-airlines.com/flights/en-tw/flights-from-taipei-to-san-francisco |
| 台北 ⇄ 舊金山（長榮 `BR18`） | 長榮航空官網 | **TWD 30,590** | https://flights.evaair.com/en-tw/flights-from-taipei-to-san-francisco |
| 台北 ⇄ 舊金山（市場最低參考） | Expedia 台灣 | **NT$23,752 – NT$24,603 起** | https://www.expedia.com.tw/lp/flights/tpe/sfo/taipei-to-san-francisco |
| 台北 ⇄ 西雅圖（達美 `DL68`） | Expedia 台灣 | **NT$23,176** | https://www.expedia.com.tw/en/lp/flights/tpe/sea/taipei-to-seattle |
| 台北 ⇄ 西雅圖（長榮 `BR26`） | 長榮航空官網 | **TWD 29,595** | https://flights.evaair.com/en/flights-from-taipei-to-seattle |
| 台北 ⇄ 西雅圖（星宇 `JX32`） | 星宇航空官網 | **TWD 30,678** | https://www.starlux-airlines.com/flights/en/flights-from-taipei-to-seattle |
| 台北 ⇄ 安大略（星宇 `JX10`） | 星宇航空官網 | **TWD 30,870** | https://www.starlux-airlines.com/flights/en/flights-from-taipei-to-ontario |
| 台北 ⇄ 紐約甘迺迪（華航 `CI12`） | 中華航空官網 | **TWD 37,515** | https://flights.china-airlines.com/en-tw/flights-from-taipei-to-new-york |
| 台北 ⇄ 紐約甘迺迪（長榮 `BR32`） | 長榮航空官網 | **TWD 43,879** | https://flights.evaair.com/en/flights-from-taipei-to-new-york |
| 台北 ⇄ 芝加哥（長榮 `BR56`） | 長榮航空官網 | **TWD 49,383** | https://flights.evaair.com/en/flights-from-taipei-to-chicago |
| 台北 ⇄ 休士頓（長榮 `BR52`） | 長榮航空官網 | **TWD 53,078** | https://flights.evaair.com/en-tw/flights-from-taipei-to-houston |
| 台北 ⇄ 達拉斯（長榮 `BR50`） | 長榮航空官網 | **TWD 48,049** | https://flights.evaair.com/en/flights-from-taipei-to-dallas |
| 台北 ⇄ 鳳凰城（星宇 `JX26`） | 星宇航空官網 | **TWD 32,292** | https://www.starlux-airlines.com/flights/en/flights-from-taipei-to-phoenix |
| 台北 ⇄ 溫哥華（長榮 `BR10`） | 長榮航空官網 | **TWD 35,208**（市場最低參考 NT$23,130 起） | https://flights.evaair.com/en/flights-from-taipei-to-vancouver |
| 台北 ⇄ 多倫多（長榮 `BR36`） | 長榮航空官網 | **TWD 50,779** | https://flights.evaair.com/en/flights-from-taipei-to-toronto |
| 台北 ⇄ 倫敦希斯洛（華航 `CI81`） | 中華航空官網 | **TWD 37,624** | https://flights.china-airlines.com/en-tw/flights-from-taipei-to-london |
| 台北 ⇄ 巴黎戴高樂（長榮 `BR87`） | 長榮航空官網 | **TWD 38,314** | https://flights.evaair.com/en/flights-from-taipei-to-paris |
| 台北 ⇄ 阿姆斯特丹（荷航 `KL808`） | 荷蘭皇家航空官網 | **TWD 32,281** | https://www.klm.com.tw/en-tw/flights-from-taipei-to-amsterdam |
| 台北 ⇄ 法蘭克福（華航 `CI61`） | 中華航空官網 | **TWD 38,263**（2027/02 起 TWD 35,483） | https://flights.china-airlines.com/en-tw/flights-from-taipei-to-frankfurt |
| 台北 ⇄ 維也納（長榮 `BR65`） | 長榮航空官網 | **TWD 36,514** | https://flights.evaair.com/en-tw/flights-from-taipei-to-vienna |
| 台北 ⇄ 米蘭（長榮 `BR95`） | 長榮航空官網 | **TWD 34,474** | https://flights.evaair.com/en/flights-from-taipei-to-milan |
| 台北 ⇄ 慕尼黑（長榮 `BR71`） | 長榮航空官網 | **TWD 39,305** | https://flights.evaair.com/en/flights-from-taipei-to-munich |
| 台北 ⇄ 伊斯坦堡（土航 `TK25`） | 土耳其航空官網 | **2027/01 起 TWD 24,021**（Flycheap Club TWD 24,497） | https://www.turkishairlines.com/en-tw/flights-from-taipei-to-istanbul |
| 台北 ⇄ 雪梨（華航 `CI51`） | Google Flights / 華航官網 | **直飛 TWD 29,550 起**（2027/02 起 TWD 28,264） | https://flights.china-airlines.com/en-tw/flights-from-taipei-to-sydney |
| 台北 ⇄ 墨爾本（華航 `CI57`） | 中華航空官網 | **TWD 30,008 – 32,565 起** | https://flights.china-airlines.com/en-tw/flights-from-taipei-to-melbourne |
| 台北 ⇄ 布里斯本（長榮 `BR315`） | 長榮航空官網 | **TWD 27,113** | https://flights.evaair.com/en/flights-from-taipei-to-brisbane |
| 台北 ⇄ 奧克蘭（紐航 `NZ78`） | Flycheap Club / Expedia | **跨年/1月區間 TWD 27,220 起** | https://flycheapclub.com/en/from-taipei/destinations/AKL/ |
| 台北 ⇄ 杜拜（阿聯酋 `EK367`） | 雄獅 ITF / Skyscanner | **雄獅 ITF TWD 29,025 起**（Skyscanner 最低 NT$23,667 起） | https://www.liontravel.com/category/zh-tw/index , https://www.skyscanner.com.tw/airline/airline-emirates-ek.html |
| 台北 ⇄ 阿布達比（阿提哈德 `EY899`） | 阿提哈德航空官網 | **TWD 22,829** | https://www.etihad.com/en-tw/flights/flights-from-taipei |
| 台北 ⇄ 關島（聯合 `UA166`） | KAYAK 台灣 | **NT$15,408 起**（平均 NT$18,308） | https://www.tw.kayak.com/%E8%88%AA%E7%8F%AD/%E5%8F%B0%E7%81%A3-TW0/%E9%97%9C%E5%B3%B6-GU0 |

### 2. 航線層級跨通路參考報價（Route-Level Reference Quotes）
針對上述實測官網票價，搭配台灣主要旅行社（易遊網、雄獅、可樂、東南、Trip.com）之跨平台價差（長程線通常與官網落差約 TWD 200–700），以及部分未公開直接標價之華航／星宇特定航線（如 `CI8`、`CI4`、`CI22`、`CI24`、`CI32`、`CI73`、`CI63`、`CI75`、`CI67`、`JX101`、`CI53`），依據同航線競品官方實測價與市場行情合理建構參考比價數值；`datePrices` 反映平日（週二至週四）與週末（週六高點）之真實波幅，並嚴格確保 `2027-01-15` 與當日最低 `basePrice` 一致。

---

## 三、長程航班時刻與執飛機型查核來源

- **北美線（LAX / SFO / SEA / ONT / JFK / ORD / IAH / DFW / PHX / YVR / YYZ）**：
  - FlyTeam (`https://flyteam.jp/en/airline_route/tpe_lax/flight_schedule`, `tpe_sea`, `tpe_ont`, `tpe_jfk`)
  - Flightradar24 & FlightAware (`BR12`, `BR18`, `CI4`, `JX12`, `UA872`, `BR26`, `CI22`, `JX32`, `DL68`, `BR32`, `CI12`, `BR56`, `BR52`, `BR50`, `JX26`, `BR10`, `CI32`, `BR36`)
- **歐洲線（LHR / CDG / AMS / FRA / VIE / FCO / MXP / MUC / PRG / IST）**：
  - Flightradar24 (`CI81`, `BR87`, `CI73`, `KL808`, `CI61`, `CI63`, `BR65`, `CI75`, `BR95`, `BR71`, `CI67`, `JX101`, `TK25`)
  - FlightConnections (`tpe-to-fra`, `tpe-to-vie`, `tpe-to-prg`, `tpe-to-ist`)
  - STARLUX 官方布拉格時刻表公告 (`https://www.starlux-airlines.com/en-TW/about-us/travel-advisories/advisories/latest-news/TPEPRG_timetable`)
- **紐澳中東線（SYD / MEL / BNE / AKL / DXB / AUH / GUM）**：
  - Flightradar24 & Trip.com (`CI51`, `CI57`, `BR315`, `CI53`, `NZ78`, `EK367`, `EY899`, `UA166`)

---

## 四、長程傳統航空免費託運行李規範查核

所有長程直飛航班均為傳統航空（`type: "traditional"`，`checkedBaggageIncluded: true`，`baggageAddonPrice: 0`）：
- **長榮航空（BR）、中華航空（CI）、星宇航空（JX）長程線經濟艙**：**2 件 × 23kg（共 46kg）** + 7kg 手提。來源：https://www.evaair.com/zh-tw/fly-prepare/baggage/free-baggage/checked-baggage/ , https://www.china-airlines.com/tw/zh/prepare-for-the-fly/information/baggage/checked-baggage , https://www.starlux-airlines.com/zh-TW/check-in-fly/baggage-information/general/checked-baggage/weight-and-dimension-restrictions-for-each-checked-baggage
- **聯合航空（UA）**：台北－關島經濟艙專案均含 **2 件 × 23kg（46kg）**（來源：https://www.travel4u.com.tw/flight/airline/campaign/UA/18/ ）；台北－舊金山基本經濟艙含 **1 件 23kg**（標準經濟艙含 2 件 46kg，來源：https://www.united.com/zh-hant/hk/fly/travel/inflight/basic-economy.html ）。
- **達美航空（DL）**：台北－西雅圖基本經濟艙含 **1 件 23kg**（主艙含 2 件 46kg）。
- **荷蘭皇家航空（KL）**：台北－阿姆斯特丹標準經濟艙含 **1 件 23kg** + 12kg 手提。
- **土耳其航空（TK）／阿聯酋航空（EK）**：台北長程經濟艙計重制含 **30kg** 託運（阿聯酋 Saver/Flex 25–30kg）。
- **阿提哈德航空（EY）**：經濟艙 Value 含 **25kg** 託運。
- **紐西蘭航空（NZ）**：經濟艙 Seat+Bag 含 **1 件 23kg** 託運。

---

## 五、長程直飛旅行社促銷與信用卡優惠來源

- **雄獅旅遊「星宇航空年末最大檔」／「聯合航空贈貴賓室券」／「阿聯酋 ITF 旅展」／「星展卡友折 $900」**：https://event.liontravel.com/zh-tw/campaign/hotsale/earlybird , https://event.liontravel.com/zh-tw/starlux-airlines/activity
- **易遊網「中華航空全球優惠」／「澳洲早鳥」**：https://flight.eztravel.com.tw/activity/china-airlines-CI/ , https://flight.eztravel.com.tw/tickets-tpe-bne
- **可樂旅遊「2026 機票促銷攻略｜長榮／華航／星宇歐美直飛」**：https://www.colatour.com.tw/webDM/airticket/promotion/holidays/sale.html
- **中國信託旅遊玩家「美加長程早鳥再折 $1,000」**：https://www.ctbcbank.com/content/dam/minisite/long/creditcard/TravelPlayer/stroke.html
- **東南旅遊 × 滙豐信用卡 `26HSFIT1` 5% OFF（最高折 $1,000）**：https://carolblog.tw/settour-promo-code/
