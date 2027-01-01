# 花蓮縣教育輿情與正向亮點戰情中心

GitHub Pages 瀏覽器版。首頁為 index.html，不需要 Apps Script、試算表或 Google 登入。請使用 HTTPS 網站開啟，並允許載入 Tailwind CSS、Font Awesome 與字型資源。

## 使用

1. 首次按「本機管理」，自行設定至少 12 字元的專用密碼。這只限制本機介面操作，無法控管其他人的瀏覽器。訪客可看同一瀏覽器內的事件與週報。請使用個人裝置，勿存敏感或可識別學生的資料。
2. 在「海巡收錄」輸入標題、平台和摘要，或從系統設定匯入原試算表 Events 分頁匯出的 CSV（首列含 Title）。重複網址或相同標題會略過。地圖及排名依事件內容估計，關鍵字判讀須經人工確認。
3. 選擇週報日期後可產生本機摘要、列印或複製。AI 需在設定中指定可信任且允許網站來源跨域請求的 HTTPS 服務，支援 Ollama 或 OpenAI 相容介面。啟用後按下 AI 功能會將相關事件送到該服務。金鑰只暫存在分頁記憶體，重整或登出後清除。
4. 事件、週報、關鍵字與近期瀏覽紀錄存於同一瀏覽器的 localStorage，沒有跨裝置同步。請定期在系統設定下載 JSON 備份，清除網站資料將失去本機紀錄。備份不含密碼與金鑰，請勿上傳到公開儲存庫。
5. 訂閱更新讀取網站的 news.json。可在電腦執行 python3 collect.py 產生公開新聞標題和連結，或由 GitHub Actions 執行。瀏覽器排程只在頁面開啟時重新讀取網站資料。訂閱不是社群帳號登入爬取，也不會上傳本機資料。

## 部署

在 Settings → Pages 選擇 GitHub Actions 作為發佈來源，於 Actions 手動執行 Pages 工作流程。若未安裝工作流程，也可選 Deploy from a branch → main → /(root) 直接發佈。此時可自行更新 news.json。網站只需 index.html、catalog.js、local.js 與 news.json。
