import Piii from "piii";
import piiiFilters from "piii-filters";
import { createFilter } from "toxibr";

const piii = new Piii({ filters: Object.values(piiiFilters) });
const toxibr = createFilter({
  blockLinks: false,
  blockPhones: true,
  blockDigitsOnly: true,
  blockEmojis: false
});

const suggestiveTerms = [
  "safada",
  "safado",
  "safadinha",
  "safadinho",
  "safadinhas",
  "safadinhos",
  "gostosa",
  "gostoso",
  "sensual",
  "sexy",
  "putinha",
  "putinho",
  "puta",
  "puto",
  "nudes",
  "pelada",
  "pelado",
  "tesuda",
  "tesudo",
  "novinha",
  "novinho"
];

const numberWords = new Set([
  "uma",
  "duas",
  "dois",
  "tres",
  "quatro",
  "cinco",
  "seis",
  "sete",
  "oito",
  "nove",
  "dez",
  "onze",
  "doze",
  "treze",
  "quatorze",
  "catorze",
  "quinze",
  "dezesseis",
  "dezasseis",
  "dezessete",
  "dezassete",
  "dezoito",
  "dezenove",
  "vinte",
  "trinta",
  "quarenta",
  "cinquenta",
  "sessenta",
  "setenta",
  "oitenta",
  "noventa",
  "cem",
  "cento",
  "duzentos",
  "trezentos",
  "quatrocentos",
  "quinhentos",
  "seiscentos",
  "setecentos",
  "oitocentos",
  "novecentos",
  "mil",
  "milhao",
  "milhoes",
  "bilhao",
  "bilhoes"
]);

function normalizeText(text: string): string {
  return text
    .normalize("NFKC")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase();
}

function containsFlexibleTerm(normalized: string, terms: Iterable<string>): boolean {
  return Array.from(terms).some((term) => {
    const flexibleTerm = [...term].join("[^a-z]*");
    return new RegExp(`(?:^|[^a-z])${flexibleTerm}(?:$|[^a-z])`).test(normalized);
  });
}

function hasSuggestiveTerm(text: string): boolean {
  return containsFlexibleTerm(normalizeText(text), suggestiveTerms);
}

function containsPersonalContactInfo(text: string): boolean {
  const normalized = normalizeText(text);
  const words = normalized.match(/[a-z]+/g) || [];
  const spelledNumberWords = words.filter((word) => numberWords.has(word) || word === "um");
  const hasNumberContext = /\b(?:numero|telefone|celular|whats(?:app)?|zap|contato|me chama|me liga)\b/.test(normalized);
  const hasSpelledNumber = spelledNumberWords.length > 1 ||
    (spelledNumberWords.length === 1 && (spelledNumberWords[0] !== "um" || hasNumberContext)) ||
    containsFlexibleTerm(normalized, numberWords);
  return (
    /\p{N}/u.test(normalized) ||
    normalized.includes("@") ||
    /\b(?:instagram|insta)\b/.test(normalized) ||
    /\barroba\b/.test(normalized) ||
    hasSpelledNumber
  );
}

export function isOffensiveMessage(text: string): boolean {
  return (
    piii.has(text) ||
    !toxibr(text).allowed ||
    hasSuggestiveTerm(text) ||
    containsPersonalContactInfo(text)
  );
}

export function isSuggestiveNickname(nickname: string): boolean {
  return piii.has(nickname) || hasSuggestiveTerm(nickname);
}
