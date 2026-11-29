# Səsli stiker WhatsApp botu (Termux)

## 1. Termux quraşdırın
Play Store-dan yox, **F-Droid** və ya **GitHub (termux-app releases)** saytından yükləyin.

## 2. Termux-da bu əmrləri bir-bir yazın
```
pkg update -y && pkg upgrade -y
pkg install -y nodejs-lts ffmpeg git
termux-setup-storage
```

## 3. Faylları qoyun
`index.js` və `package.json` fayllarını telefonda Downloads qovluğuna yükləyin, sonra:
```
mkdir ~/bot && cd ~/bot
cp ~/storage/downloads/index.js ~/storage/downloads/package.json .
npm install
node index.js
```

## 4. Giriş
- Nömrənizi ölkə kodu ilə yazın (məs. `994501234567`).
- Bot 8 simvollu kod verəcək.
- WhatsApp > **Əlaqəli cihazlar** > **Cihaz əlavə et** > **Telefon nömrəsi ilə qoşul** və kodu yazın.
- Termux-da "Bot hazırdır" yazısını gözləyin.

## 5. İstifadə
WhatsApp-da **özünüzə yazın** (Mesajlar özünüzə / "You" söhbəti):
1. Videonu özünüzə atın.
2. Videoya cavab verib `/seslistiker` yazın.
(Və ya videonu göndərərkən yazı hissəsinə `/seslistiker` yazın.)

Bot stikeri və dərhal ardınca videonun səsini səsli mesaj kimi göndərir.

## Növbəti dəfə
```
cd ~/bot && node index.js
```
Termux açıq qalmalıdır. Telefonun batareya ayarlarında Termux üçün "məhdudiyyətsiz" seçin, yoxsa Android onu söndürə bilər.

## Qeydlər
- WhatsApp stikerin içində səs saxlamır, ona görə səs ayrıca gəlir.
- Bot yalnız SİZİN yazdığınız `/seslistiker` mesajlarına cavab verir.
- Qeyri-rəsmi kitabxanadır, nadir hallarda WhatsApp hesaba məhdudiyyət qoya bilər.
