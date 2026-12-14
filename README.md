# 旅伴機票手帳｜台灣出發直飛全球 81 航點（含日本全 31 機場）× 五大旅行社比價

100% 零費用純靜態前端（Zero-Cost HTML/CSS/JS）＋ **GitHub Actions 每日台灣時間 09:00 自動更新** ＋ **GitHub Pages 免費公開託管**。

---

## 核心特色

- **台灣四大機場出發（147 班 100% 不中停直飛）**：涵蓋桃園 `TPE`（105 班）、高雄 `KHH`（24 班）、台中 `RMQ`（13 班）、松山 `TSA`（5 班），覆蓋全球 **81 個海外直飛航點**（含 **日本全 31 座營運直飛機場與九大分區篩選**）。
- **航空公司 × 台灣五大旅行社比價**：串接官網與易遊網、雄獅旅遊、可樂旅遊、東南旅遊、Trip.com 參考報價，支援廉航 20kg 來回託運一鍵加總重排、7 日低價便利貼與信用卡折扣試算。
- **零費用全自動更新管線**：
  - [`.github/workflows/auto-update-and-deploy.yml`](.github/workflows/auto-update-and-deploy.yml)：每天 `09:00`（台北時間 `UTC+8`）自動執行，亦支援手動一鍵觸發。
  - [`scripts/update_flights.py`](scripts/update_flights.py)：僅用 Python 標準函式庫，支援 **Travelpayouts Aviasales Data API v3**、**SerpApi Google Flights（含每日輪詢控管）** 與 **Google Sheets 公開 CSV**（零程式碼維護旅行社清倉票與折扣碼），並於基準日距今少於 14 天時自動順延日期。
  - [`scripts/validate_data.py`](scripts/validate_data.py)：嚴格檢查 `stops === 0`、價格與行李數學不變量後才自動提交更新並重新部署。

> [!NOTE]
> Amadeus Self-Service 開發者免費 API 已於 `2026-07-17` 正式停止服務，因此本專案自動更新模組已改用 2026 年可免費申請之 Travelpayouts Data API v3、SerpApi Google Flights（每月 250 次免費額度）與 Google Sheets CSV。

---

## 三步驟啟用 GitHub 自動更新與公開網址

1. **建立 Repository 並推送本專案**至 GitHub（分支名稱 `main`）。
2. **啟用 GitHub Pages**：前往 Repository 的 **Settings → Pages**，將 **Source** 切換為 **GitHub Actions**。
3. **設定免費 API／試算表 Secrets（可選，未設定也可正常運作與部署）**：
   前往 **Settings → Secrets and variables → Actions → New repository secret**，依需求新增：
   - `TRAVELPAYOUTS_TOKEN`（Travelpayouts Data API v3 免費 Token）
   - `SERPAPI_API_KEY`（SerpApi 免費帳號 Key，每月 250 次免綁卡；預設每日輪詢 6 條航線約每月 180 次）
   - `DEALS_SHEET_CSV_URL`（發佈為 CSV 的 Google Sheets 特價清倉連結，格式見 `data/templates/deals_template.csv`）
   - `PROMOS_SHEET_CSV_URL`（發佈為 CSV 的 Google Sheets 信用卡／折扣碼連結，格式見 `data/templates/promos_template.csv`）

設定完成後到 **Actions → Auto Update Flight Data & Deploy Pages → Run workflow** 手動執行一次，約 1 分鐘內即可獲得公開網址 `https://<你的帳號>.github.io/<儲存庫名稱>/`！
