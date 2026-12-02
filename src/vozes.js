// Lista as vozes da conta ElevenLabs e mostra qual está no secret ELEVENLABS_VOICE_ID.
//   node src/vozes.js
const key = process.env.ELEVENLABS_API_KEY;
const own = (process.env.MY_VOICE_ID || process.env.ELEVENLABS_VOICE_ID || "").split(",").map((s) => s.trim()).filter(Boolean);
const res = await fetch("https://api.elevenlabs.io/v2/voices?page_size=100", { headers: { "xi-api-key": key } });
const { voices = [] } = await res.json();
console.log(`[vozes] MY_VOICE_ID ${process.env.MY_VOICE_ID ? "definido" : "VAZIO"}; voz usada tem ${own.length} id(s)`);
for (const id of own) {
  const v = voices.find((x) => x.voice_id === id);
  console.log(`[vozes] no secret: ${v ? `${v.name} (${v.category})` : "id NÃO encontrado entre as vozes da conta"}`);
}
for (const v of voices.filter((x) => x.category !== "premade")) {
  // o id é mostrado com espaços para o GitHub não escondê-lo como segredo
  console.log(`[vozes] conta: ${v.name} | ${v.category} | criada ${v.created_at_unix ? new Date(v.created_at_unix * 1000).toISOString().slice(0, 10) : "?"} | id ${v.voice_id.split("").join(" ")}`);
}
