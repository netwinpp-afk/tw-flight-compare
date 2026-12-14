============================================================
旅伴機票手帳｜台灣出發直飛全球 81 航點 × 五大旅行社比價
零費用公開發布指南（純靜態 HTML，無任何後端或 API 費用）
============================================================

這個資料夾（與 tw-flight-compare-deploy.zip）內含完整單一獨立網頁 `index.html`
（已內嵌 CSS 樣式、SVG 手繪插畫、85 座機場與 147 班直飛航線完整資料）。

只要將此檔免費部署至任一靜態網站託管服務，知道公開連結的人就能直接開啟並分享特定篩選網址：

【方法一：Netlify Drop（最快約 10 秒・免寫程式・免設專案）】
1. 打開 https://app.netlify.com/drop
2. 將 `export/` 資料夾（或裡面的 `index.html`）直接拖曳進瀏覽器視窗
3. 等待數秒上傳完成，即會自動產生 `https://隨機名稱.netlify.app` 公開連結
   （登入免費 Netlify 帳號可保留連結永久有效與自訂子網域）

【方法二：Cloudflare Pages Direct Upload（永久免費・不限流量）】
1. 登入 Cloudflare Dashboard -> Workers & Pages -> Create -> Pages -> Upload assets
2. 輸入專案名稱，直接上傳 `tw-flight-compare-deploy.zip` 或 `export/` 資料夾
3. 完成後即可獲得全球 CDN 加速的 `https://專案名.pages.dev` 公開網址

【方法三：GitHub Pages + Actions 自動更新（推薦・每日免費自動更新）】
1. 將專案推送至 GitHub Repository（或解壓 `tw-flight-compare-github-repo.zip` 上傳）
2. 於 Settings -> Pages 將 Source 設為 `GitHub Actions`
3. 每日台灣時間 09:00 自動執行機票更新與部署；如需設定免費 API Key 請見 README.md
