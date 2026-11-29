const { Telegraf } = require('telegraf');
const { execFile } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');

const TOKEN = process.env.BOT_TOKEN;
if (!TOKEN) {
  console.error('BOT_TOKEN təyin edilməyib.');
  process.exit(1);
}

const COMMAND = 'videodanstikere';
const MAX_SECONDS = 10;
const MAX_STICKER_BYTES = 500 * 1024;
// İstəsəniz yalnız özünüz istifadə edin: ALLOWED_IDS=123456789,987654321
const ALLOWED = (process.env.ALLOWED_IDS || '').split(',').map((s) => s.trim()).filter(Boolean);

const bot = new Telegraf(TOKEN);

function run(cmd, args) {
  return new Promise((resolve, reject) => {
    execFile(cmd, args, { maxBuffer: 1024 * 1024 * 10 }, (err, stdout, stderr) => {
      if (err) reject(new Error((stderr || err.message).slice(-300)));
      else resolve();
    });
  });
}

async function makeSticker(input, output) {
  // Ölçü 500 KB-dan kiçik olana qədər keyfiyyəti azaldır
  for (const q of [50, 40, 30, 20, 10]) {
    await run('ffmpeg', [
      '-y', '-i', input, '-t', String(MAX_SECONDS), '-an',
      '-vf', 'fps=15,scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:-1:-1:color=0x00000000',
      '-c:v', 'libwebp', '-lossless', '0', '-quality', String(q),
      '-compression_level', '6', '-loop', '0', '-preset', 'default', output,
    ]);
    if (fs.statSync(output).size <= MAX_STICKER_BYTES) return;
  }
}

async function handleVideo(ctx, fileId) {
  if (ALLOWED.length && !ALLOWED.includes(String(ctx.from.id))) return;

  await ctx.reply('Hazırlanır, bir az gözləyin...');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'stiker-'));
  const input = path.join(tmp, 'in.mp4');
  const sticker = path.join(tmp, 'stiker.webp');
  const audio = path.join(tmp, 'sound.ogg');

  try {
    const link = await ctx.telegram.getFileLink(fileId);
    const res = await fetch(link.href);
    fs.writeFileSync(input, Buffer.from(await res.arrayBuffer()));

    await makeSticker(input, sticker);
    await ctx.replyWithDocument({ source: sticker, filename: 'stiker.webp' }, {
      caption: 'Stiker hazırdır. Sticker Maker-ə əlavə edib WhatsApp-a atın.',
    });

    try {
      await run('ffmpeg', ['-y', '-i', input, '-t', String(MAX_SECONDS), '-vn', '-c:a', 'libopus', '-b:a', '48k', audio]);
      if (fs.existsSync(audio) && fs.statSync(audio).size > 0) {
        await ctx.replyWithDocument({ source: audio, filename: 'sound.ogg' }, { caption: 'Səs faylı' });
        await ctx.replyWithVoice({ source: audio });
      }
    } catch (e) {
      await ctx.reply('Videoda səs tapılmadı.');
    }
  } catch (e) {
    console.error(e);
    await ctx.reply('Xəta baş verdi: ' + e.message.slice(0, 200));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

bot.start((ctx) =>
  ctx.reply('Salam! Mənə video göndərin və yazı (caption) hissəsinə /' + COMMAND + ' yazın. Ya da videoya cavab verib /' + COMMAND + ' yazın.')
);

// Video + caption
bot.on(['video', 'animation', 'video_note'], async (ctx) => {
  const caption = (ctx.message.caption || '').trim().toLowerCase();
  if (!caption.startsWith('/' + COMMAND)) return;
  const m = ctx.message;
  const media = m.video || m.animation || m.video_note;
  await handleVideo(ctx, media.file_id);
});

// Videoya cavab + əmr
bot.command(COMMAND, async (ctx) => {
  const r = ctx.message.reply_to_message;
  const media = r && (r.video || r.animation || r.video_note);
  if (!media) return ctx.reply('Videoya cavab verib /' + COMMAND + ' yazın.');
  await handleVideo(ctx, media.file_id);
});

const PORT = process.env.PORT || 10000;
const BASE_URL = process.env.RENDER_EXTERNAL_URL;

if (BASE_URL) {
  // Render: webhook rejimi (yatan bot mesaj gələndə oyanır)
  const secretPath = '/tg-' + TOKEN.split(':')[1].slice(0, 16);
  const handler = bot.webhookCallback(secretPath);
  http
    .createServer((req, res) => {
      if (req.url === secretPath) return handler(req, res);
      res.writeHead(200);
      res.end('ok');
    })
    .listen(PORT, async () => {
      await bot.telegram.setWebhook(BASE_URL + secretPath);
      console.log('Webhook quruldu, port ' + PORT);
    });
} else {
  bot.launch();
  console.log('Polling rejimi.');
}
