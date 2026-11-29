# Videodan stiker Telegram botu

Videonu 10 saniyəlik WhatsApp formatlı animasiyalı stikerə (.webp) çevirir və videonun səsini ayrıca göndərir.

## 1. Bot token almaq
1. Telegram-da **@BotFather**-i açın, `/newbot` yazın.
2. Ad və istifadəçi adı verin (sonu `bot` ilə bitməlidir).
3. Verdiyi **token**-i kopyalayın (`123456:ABC...` kimi).

## 2. GitHub-a yükləmək
1. github.com-da hesab açın (yoxdursa), **New repository** düyməsi → ad yazın (məs. `stiker-bot`) → **Private** → Create.
2. Açılan səhifədə **"uploading an existing file"** linkinə basın.
3. Bu qovluqdakı 4 faylı sürüşdürün: `index.js`, `package.json`, `Dockerfile`, `.gitignore` → **Commit changes**.

## 3. Render-də işə salmaq
1. render.com-da GitHub ilə daxil olun.
2. **New + → Web Service** → GitHub reponuzu seçin.
3. **Language/Runtime: Docker** seçilməlidir (Dockerfile avtomatik tapılır). **Instance Type: Free**.
4. **Environment Variables** bölməsində əlavə edin:
   - `BOT_TOKEN` = BotFather-dən aldığınız token
   - (istəyə bağlı) `ALLOWED_IDS` = yalnız sizin Telegram ID-niz, başqaları işlədə bilməsin. ID-ni @userinfobot-dan öyrənə bilərsiniz.
5. **Create Web Service** → build 3-5 dəqiqə çəkir. Logda "Webhook quruldu" yazısını görsəniz hazırdır.

## 4. İstifadə
- Botun çatına video atın, yazı (caption) hissəsinə `/videodanstikere` yazın, və ya
- Göndərilmiş videoya cavab verib `/videodanstikere` yazın.

Bot sizə `stiker.webp` faylı və səs faylını göndərəcək. Stikeri WhatsApp-a əlavə etmək üçün: faylı yükləyin → **Sticker Maker** tətbiqində animasiyalı paketə əlavə edin → WhatsApp-a əlavə edin.

## Qeydlər
- Pulsuz planda bot 15 dəqiqə istifadə olunmayanda yatır, ilk mesaja cavab 30-60 saniyə gecikə bilər.
- Telegram botları 20 MB-dan böyük videoları yükləyə bilmir.
- WhatsApp stikerdə səsi dəstəkləmir, ona görə səs ayrıca fayl kimi gəlir.
