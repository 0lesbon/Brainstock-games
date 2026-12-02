// Vinheta de encerramento do @now.noticias (gerada UMA vez e guardada em marca/vinheta.mp4).
//   node src/vinheta.js [--out out/vinheta/vinheta.mp4] [--sem-voz] [--voz-arquivo marca/vinheta-voz.mp3]
// Logo NOW entra com zoom, a bolinha vermelha "acende" e pulsa, aparece "@now.noticias · Segue pra mais"
// e a sua voz diz "Siga para não perder nenhuma." (marca/vinheta-voz.mp3, recortada de um vídeo) por cima de um whoosh.
// appendVinheta() cola a vinheta no fim de qualquer vídeo pronto.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
import { pickVoice, narrate } from "./tts.js";

const W = 1080;
const H = 1920;
const FPS = 30;
const VOICE_AT = 0.55; // segundo em que a voz começa

function ff(args) {
  execFileSync("ffmpeg", ["-y", "-hide_banner", "-loglevel", "error", ...args], { stdio: "inherit" });
}
const probe = (f) => Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).toString().trim());

const HTML = (accent) => `<!doctype html><html><head><meta charset="utf-8"><style>
html,body{margin:0;width:${W}px;height:${H}px;overflow:hidden;background:#0b0f19}
#bg{position:absolute;inset:0;background:radial-gradient(circle at 50% 46%,#1c2234 0%,#121726 38%,#0a0d16 100%)}
#glow{position:absolute;left:50%;top:44%;width:1400px;height:1400px;margin:-700px 0 0 -700px;border-radius:50%;
  background:radial-gradient(circle,${accent}33 0%,transparent 60%);opacity:0}
#logo{position:absolute;left:0;right:0;top:640px;text-align:center;font-family:Inter,'Inter Display',sans-serif}
#now{display:inline-block;position:relative;left:-60px;font-weight:900;font-size:330px;letter-spacing:-12px;color:#fff;line-height:1}
#dot{position:absolute;right:-118px;top:2px;width:96px;height:96px;border-radius:50%;background:${accent}}
.ring{position:absolute;right:-142px;top:-22px;width:144px;height:144px;border-radius:50%;border:12px solid ${accent};box-sizing:border-box;opacity:0}
#sub{margin-top:40px;font-weight:800;font-size:76px;letter-spacing:30px;color:${accent};padding-left:30px}
#cta{position:absolute;left:0;right:0;top:1330px;text-align:center;font-family:Inter,sans-serif}
#handle{display:inline-block;background:#fff;color:#0b0f19;font-weight:800;font-size:64px;padding:22px 46px;border-radius:999px}
#follow{margin-top:34px;color:#e5e7eb;font-weight:700;font-size:58px}
#follow b{color:${accent}}
</style></head><body><div id="bg"></div><div id="glow"></div>
<div id="logo"><div id="now">NOW<div class="ring" id="r1"></div><div class="ring" id="r2"></div><div id="dot"></div></div><div id="sub">NOTÍCIAS</div></div>
<div id="cta"><div id="handle">@now.noticias</div><div id="follow">Siga pra não perder <b>nenhuma</b> ➜</div></div>
<script>
const $=(id)=>document.getElementById(id);
const cl=(x)=>Math.max(0,Math.min(1,x));
const out=(x)=>1-Math.pow(1-cl(x),3);
const back=(x)=>{x=cl(x);const c=1.9;return 1+(c+1)*Math.pow(x-1,3)+c*Math.pow(x-1,2)};
window.render=(t,T)=>{
  const a=out(t/0.45);
  $('now').style.transform='scale('+(1.45-0.45*a)+')';
  $('now').style.opacity=a; $('now').style.filter='blur('+((1-a)*18)+'px)';
  const d=back((t-0.32)/0.35); $('dot').style.transform='scale('+d+')';
  $('glow').style.opacity=out((t-0.32)/0.5)*(0.75+0.25*Math.sin(t*6));
  [['r1',0.45],['r2',1.05]].forEach(([id,s])=>{const p=((t-s)%1.2+1.2)%1.2/1.2;const on=t>=s;
    $(id).style.opacity=on?(1-p)*0.8:0; $(id).style.transform='scale('+(0.7+p*1.3)+')';});
  const s=out((t-0.5)/0.45); $('sub').style.opacity=s; $('sub').style.letterSpacing=(60-30*s)+'px';
  const h=back((t-0.85)/0.4); $('handle').style.transform='translateY('+((1-h)*80)+'px) scale('+(0.85+0.15*h)+')'; $('handle').style.opacity=cl((t-0.85)/0.2);
  const f=out((t-1.1)/0.4); $('follow').style.opacity=f; $('follow').style.transform='translateY('+((1-f)*40)+'px)';
};
</script></body></html>`;

async function renderFrames(dir, duration, accent) {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  await page.setContent(HTML(accent));
  await page.evaluate(() => document.fonts.ready);
  const n = Math.round(duration * FPS);
  for (let i = 0; i < n; i++) {
    await page.evaluate(([t, T]) => window.render(t, T), [i / FPS, duration]);
    await page.screenshot({ path: path.join(dir, `f${String(i).padStart(4, "0")}.png`) });
  }
  await browser.close();
}

// Whoosh sintetizado (ruído rosa filtrado com fade) + um "tum" grave quando a bolinha acende
function makeWhoosh(out) {
  ff([
    "-f", "lavfi", "-i", "anoisesrc=d=0.9:c=pink:a=0.6:r=44100",
    "-f", "lavfi", "-i", "sine=f=58:d=0.6:r=44100",
    "-filter_complex",
    "[0:a]highpass=f=300,lowpass=f=5200,afade=t=in:st=0:d=0.45:curve=exp,afade=t=out:st=0.45:d=0.45,volume=0.55[w];" +
      "[1:a]afade=t=out:st=0:d=0.55:curve=exp,volume=0.9,adelay=320|320[b];" +
      "[w][b]amix=inputs=2:normalize=0,aformat=sample_rates=44100:channel_layouts=stereo[a]",
    "-map", "[a]", out,
  ]);
}

export async function buildVinheta({ cfg, outMp4, withVoice = true, voiceFile = null, text = "Siga para não perder nenhuma." }) {
  const dir = path.join(path.dirname(outMp4), "vinheta-tmp");
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });

  let voiceMp3 = null;
  let duration = 3;
  if (voiceFile) {
    voiceMp3 = voiceFile; // frase já gravada (ex.: marca/vinheta-voz.mp3): não gasta ElevenLabs
    duration = Math.max(3, VOICE_AT + probe(voiceMp3) + 0.6);
  } else if (withVoice) {
    voiceMp3 = path.join(dir, "voz.mp3");
    const voice = pickVoice(cfg.voice, 0);
    await narrate(text, cfg.voice, voiceMp3, voice);
    console.log(`[vinheta] voz: ${voice.name}`);
    duration = Math.max(3, VOICE_AT + probe(voiceMp3) + 0.6);
  }
  await renderFrames(dir, duration, cfg.profile.accentColor || "#E11D48");
  const whoosh = path.join(dir, "whoosh.wav");
  makeWhoosh(whoosh);

  const inputs = ["-framerate", String(FPS), "-i", path.join(dir, "f%04d.png"), "-i", whoosh];
  let mix = "[1:a]apad[a]";
  if (voiceMp3) {
    inputs.push("-i", voiceMp3);
    const ms = Math.round(VOICE_AT * 1000);
    mix = `[2:a]aformat=sample_rates=44100:channel_layouts=stereo,adelay=${ms}|${ms},volume=1.0[v];[1:a][v]amix=inputs=2:normalize=0:duration=longest,apad[a]`;
  }
  ff([
    ...inputs,
    "-filter_complex", mix, "-map", "0:v", "-map", "[a]",
    "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", "-r", String(FPS),
    "-c:a", "aac", "-b:a", "192k", "-ar", "44100", "-ac", "2",
    "-t", duration.toFixed(2), "-movflags", "+faststart", outMp4,
  ]);
  fs.rmSync(dir, { recursive: true, force: true });
  return { duration };
}

// Cola a vinheta no fim de um vídeo pronto (sobrescreve o arquivo).
export function appendVinheta(videoMp4, vinhetaMp4) {
  if (!vinhetaMp4 || !fs.existsSync(vinhetaMp4)) return false;
  const tmp = videoMp4.replace(/\.mp4$/, "-com-vinheta.mp4");
  const norm = (i) => `[${i}:v]scale=${W}:${H},fps=${FPS},setsar=1,format=yuv420p[v${i}];[${i}:a]aformat=sample_rates=44100:channel_layouts=stereo[a${i}]`;
  ff([
    "-i", videoMp4, "-i", vinhetaMp4,
    "-filter_complex", `${norm(0)};${norm(1)};[v0][a0][v1][a1]concat=n=2:v=1:a=1[v][a]`,
    "-map", "[v]", "-map", "[a]",
    "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p", "-r", String(FPS),
    "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", tmp,
  ]);
  fs.renameSync(tmp, videoMp4);
  return true;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const outIdx = args.indexOf("--out");
  const outMp4 = path.resolve(outIdx >= 0 ? args[outIdx + 1] : "out/vinheta/vinheta.mp4");
  fs.mkdirSync(path.dirname(outMp4), { recursive: true });
  const cfg = JSON.parse(fs.readFileSync(new URL("../config.json", import.meta.url)));
  const vIdx = args.indexOf("--voz-arquivo");
  const voiceFile = vIdx >= 0 ? path.resolve(args[vIdx + 1]) : null;
  const { duration } = await buildVinheta({ cfg, outMp4, withVoice: !args.includes("--sem-voz"), voiceFile });
  console.log(`[vinheta] ${outMp4} (${duration.toFixed(1)}s)`);
}
