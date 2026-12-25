# HBO MAX Helper

在 HBO Max 網頁版同時顯示兩種語言的字幕，並加上音量增益、下一集按鈕，以及取消控制列出現時的畫面變暗。

[English](#english)

## 功能

- **雙語字幕**：主字幕和副字幕各選一種語言，也可以只開其中一種。可選的語言以該影片實際提供的字幕為準。
- **字幕樣式**：兩種字幕可分別調整大小、顏色、底色和底色透明度，也能調整整體高度。控制列出現時，字幕會自動上移。
- **音量增益**：最高放大到 5 倍，適合對白太小聲的影片。
- **下一集按鈕**：直接跳到片尾，由 HBO Max 接著播放下一集。
- **畫面不變暗**：移除控制列出現時蓋在畫面上的暗色遮罩。

設定會自動儲存，下次開啟時套用。

## 安裝

1. 在瀏覽器安裝 [Tampermonkey](https://www.tampermonkey.net/)。
2. 安裝腳本：
   - **Greasy Fork**：在腳本頁面按「安裝此腳本」。
   - **GitHub**：打開 `hbomax-helper.user.js`，按「Raw」，再到 Tampermonkey 的畫面確認安裝。
3. 重新整理 HBO Max 頁面。

如果 Tampermonkey 詢問是否允許連線到 `max.com`，請允許。瀏覽器無法直接下載字幕時，腳本會改用這個方式。

## 使用方式

1. 播放任一影片。
2. 點播放器控制列上由腳本加入的齒輪按鈕，打開設定面板。
3. 選擇主字幕和副字幕的語言。

不需要先開啟 HBO Max 原生的字幕。

## 常見問題

**語言選單一直顯示「建立中」**

重新整理頁面，等影片開始播放後再打開面板。如果還是一樣，請按 F12 打開 Console，回報時附上 `[DualSub]` 開頭的訊息。

**原生字幕不見了**

腳本會隱藏原生字幕，避免和雙語字幕重疊。想用原生字幕時，請在 Tampermonkey 停用這個腳本，再重新整理頁面。

**設定突然變回預設值**

設定依網域分開儲存，所以 `play.hbomax.com` 和 `www.hbomax.com` 的設定不會共用。

**音量增益沒有作用**

瀏覽器要等使用者操作過頁面才允許處理音訊，請先在頁面上點一下。增益開太大可能會破音。

**如何清除所有設定**

在 HBO Max 頁面按 F12 打開 Console，貼上以下指令，再重新整理頁面：

```js
Object.keys(localStorage)
  .filter((k) => k.startsWith("hbo_helper_"))
  .forEach((k) => localStorage.removeItem(k));
```

## 限制

- 只支援網頁版，不支援手機、電視或桌面 App。
- 只能顯示 HBO Max 為該影片提供的字幕，不會自動翻譯。
- HBO Max 改版後，部分功能可能會失效。

## 隱私

腳本不會收集或上傳資料。設定只存在你的瀏覽器裡，字幕直接從 HBO Max 的伺服器下載。

## 更新紀錄

### 1.5.1

- 修正語言名稱過長時，下拉選單超出設定面板的問題。
- 修正在 Console 執行 `hboResetSettings()` 無法清除設定的問題。

### 1.5.0

- 修正 HBO Max 更改字幕網址後，語言選單無法載入的問題。
- 語言清單改為直接讀取影片的播放清單，不用先開原生字幕。
- 選好語言後一次載入整部影片的字幕，快轉時不會缺字幕。
- 換集時會確認字幕屬於目前的影片。
- 可以只開副字幕。

## 聲明

這是非官方的個人作品，與 HBO Max 及 Warner Bros. Discovery 無關。使用時需要有效的 HBO Max 訂閱。

---

## English

Shows subtitles in two languages at once on the HBO Max website. It also adds a volume boost and a next-episode button, and stops the picture from dimming when the player controls appear.

### Features

- **Dual subtitles**: pick a primary and a secondary language, or use just one. The choices are the subtitles HBO Max provides for that video.
- **Subtitle styling**: set size, color, background color and background opacity for each language, plus the overall height. Subtitles move up when the controls appear.
- **Volume boost**: up to 5x.
- **Next episode**: jumps to the end of the video so that HBO Max plays the next one.
- **No dimming**: removes the dark overlay behind the player controls.

### Install

1. Install [Tampermonkey](https://www.tampermonkey.net/).
2. Install the script from its Greasy Fork page, or open `hbomax-helper.user.js` on GitHub and click **Raw**.
3. Reload HBO Max. If Tampermonkey asks for access to `max.com`, allow it.

### Usage

Play a video, click the gear button that the script adds to the player controls, and choose your two languages. You don't need to turn on the native subtitles first. The settings panel is in Traditional Chinese: 主字幕 is primary and 副字幕 is secondary.

### Notes

- The script hides the native subtitles. To use them, disable the script and reload the page.
- Settings are stored in your browser, separately for each domain. The script collects no data.
- It works on the website only, and it doesn't translate subtitles.
- If the language menu stays on 建立中 (loading), reload the page. When reporting a problem, include the console messages that start with `[DualSub]`.

This is an unofficial project, not affiliated with HBO Max or Warner Bros. Discovery. An active HBO Max subscription is required.
