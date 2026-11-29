const {
  default: makeWASocket,
  useMultiFileAuthState,
  DisconnectReason,
  downloadMediaMessage,
  fetchLatestBaileysVersion,
} = require('@whiskeysockets/baileys');
const pino = require('pino');
const readline = require('readline');
const { execFile } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const COMMAND = '/seslistiker';
const MAX_SECONDS = 10;
const MAX_STICKER_BYTES = 500 * 1024;
const START_TIME = Math.floor(Date.now() / 1000);
const logger = pino({ level: 'silent' });

function ask(q) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((r) => rl.question(q, (a) => { rl.close(); r(a.trim()); }));
}

function run(cmd, args) {
  return new Promise((resolve, reject) => {
    execFile(cmd, args, { maxBuffer: 1024 * 1024 * 10 }, (err, so, se) => {
      if (err) reject(new Error((se || err.message).slice(-300)));
      else resolve();
    });
  });
}

function unwrap(m) {
  if (!m) return m;
  return m.ephemeralMessage?.message || m.viewOnceMessage?.message || m.documentWithCaptionMessage?.message || m;
}

async function makeSticker(input, output) {
  for (const q of [50, 40, 30, 20, 10]) {
    await run('ffmpeg', [
      '-y', '-i', input, '-t', String(MAX_SECONDS), '-an',
      '-vf', 'fps=12,scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:-1:-1:color=0x00000000',
      '-c:v', 'libwebp', '-lossless', '0', '-quality', String(q),
      '-compression_level', '3', '-loop', '0', '-preset', 'default', output,
    ]);
    if (fs.statSync(output).size <= MAX_STICKER_BYTES) return;
  }
}

async function handle(sock, msg) {
  const jid = msg.key.remoteJid;
  const m = unwrap(msg.message);
  const text = (m.conversation || m.extendedTextMessage?.text || m.videoMessage?.caption || '').trim().toLowerCase();
  if (!text.startsWith(COMMAND)) return;

  // Video ya özündədir (caption), ya da cavab verilən mesajdadır
  let target = null;
  if (m.videoMessage) {
    target = msg;
  } else {
    const ctx = m.extendedTextMessage?.contextInfo;
    const q = unwrap(ctx?.quotedMessage);
    if (q?.videoMessage) {
      target = {
        key: { remoteJid: jid, id: ctx.stanzaId, fromMe: ctx.participant ? false : true, participant: ctx.participant },
        message: q,
      };
    }
  }
  if (!target) {
    await sock.sendMessage(jid, { text: 'Videoya cavab verib ' + COMMAND + ' yazın.' }, { quoted: msg });
    return;
  }

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'stiker-'));
  const input = path.join(tmp, 'in.mp4');
  const sticker = path.join(tmp, 'stiker.webp');
  const audio = path.join(tmp, 'sound.ogg');
  try {
    const buf = await downloadMediaMessage(target, 'buffer', {}, { logger, reuploadRequest: sock.updateMediaMessage });
    fs.writeFileSync(input, buf);

    await makeSticker(input, sticker);
    await sock.sendMessage(jid, { sticker: fs.readFileSync(sticker) }, { quoted: msg });

    try {
      await run('ffmpeg', ['-y', '-i', input, '-t', String(MAX_SECONDS), '-vn', '-c:a', 'libopus', '-b:a', '48k', audio]);
      if (fs.existsSync(audio) && fs.statSync(audio).size > 0) {
        await sock.sendMessage(jid, { audio: fs.readFileSync(audio), mimetype: 'audio/ogg; codecs=opus', ptt: true });
      }
    } catch (e) {
      console.log('Videoda səs yoxdur.');
    }
  } catch (e) {
    console.error(e);
    await sock.sendMessage(jid, { text: 'Xəta: ' + e.message.slice(0, 150) });
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

async function start() {
  const { state, saveCreds } = await useMultiFileAuthState('auth');
  const { version } = await fetchLatestBaileysVersion();
  const sock = makeWASocket({ version, auth: state, logger, printQRInTerminal: false, browser: ['Ubuntu', 'Chrome', '22.04.4'] });

  if (!sock.authState.creds.registered) {
    const phone = (process.env.PHONE_NUMBER || (await ask('WhatsApp nömrənizi ölkə kodu ilə yazın (məs. 994501234567): '))).replace(/\D/g, '');
    await new Promise((r) => setTimeout(r, 3000));
    const code = await sock.requestPairingCode(phone);
    console.log('\nGiriş kodu: ' + code);
    console.log('WhatsApp > Əlaqəli cihazlar > Cihaz əlavə et > "Telefon nömrəsi ilə qoşul" və bu kodu yazın.\n');
  }

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', ({ connection, lastDisconnect }) => {
    if (connection === 'open') console.log('Bot hazırdır. Videoya cavab verib ' + COMMAND + ' yazın.');
    if (connection === 'close') {
      const code = lastDisconnect?.error?.output?.statusCode;
      if (code === DisconnectReason.loggedOut) {
        console.log('Çıxış edilib. "auth" qovluğunu silib yenidən başladın.');
        process.exit(1);
      }
      console.log('Bağlantı kəsildi, yenidən qoşulur...');
      setTimeout(start, 3000);
    }
  });

  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify' && type !== 'append') return;
    for (const msg of messages) {
      if (!msg.message || !msg.key.fromMe) continue;          // yalnız sizin yazdığınız mesajlar
      if (Number(msg.messageTimestamp) < START_TIME - 30) continue; // köhnə mesajlar
      handle(sock, msg).catch((e) => console.error(e));
    }
  });
}

start();
