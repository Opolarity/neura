/**
 * Lo que el bot entendió de un archivo del cliente (neura-chatbot, src/media):
 * la transcripción de un audio o lo que vio en una imagen. Se guarda como texto
 * del mensaje, entre marcadores que el bot necesita literales: se traducen acá,
 * al mostrarlos.
 */
const VOICE = /^\s*\[nota de voz transcrita\]\s*/i;
const SEEN = /\[LO_QUE_SE_VE:\s*([^\]]*)\]/gi;
/** El texto que el cliente escribió junto al archivo. */
const CAPTION = /\[TEXTO_CON_(?:EL_ARCHIVO|LA_IMAGEN):\s*"([\s\S]*?)"\]/gi;
const FILE = /\[El cliente envió un archivo\]/gi;

export interface BotReading {
  kind: "transcript" | "image";
  text: string;
}

export const READING_LABEL: Record<BotReading["kind"], string> = {
  transcript: "Transcripción",
  image: "Lo que vio el bot",
};

export const splitBotReading = (message: string): { text: string; reading: BotReading | null } => {
  if (VOICE.test(message)) {
    return { text: "", reading: { kind: "transcript", text: message.replace(VOICE, "").trim() } };
  }
  const seen: string[] = [];
  const captions: string[] = [];
  const text = message
    .replace(CAPTION, (_, caption: string) => {
      captions.push(caption.trim());
      return "";
    })
    .replace(SEEN, (_, what: string) => {
      seen.push(what.trim());
      return "";
    })
    .replace(FILE, "")
    .trim();
  return {
    text: [text, ...captions].filter(Boolean).join("\n"),
    reading: seen.length ? { kind: "image", text: seen.join(" ") } : null,
  };
};
