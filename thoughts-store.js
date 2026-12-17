import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.join(__dirname, 'data');
const STORE_PATH = path.join(DATA_DIR, 'thoughts-data.json');

function ensureStore() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    fs.writeFileSync(STORE_PATH, JSON.stringify({ questions: [], responses: [] }, null, 2), 'utf8');
  }
}

function readStore() {
  ensureStore();
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    return {
      questions: Array.isArray(parsed.questions) ? parsed.questions : [],
      responses: Array.isArray(parsed.responses) ? parsed.responses : []
    };
  } catch (err) {
    console.error('[ThoughtsStore] Failed to parse thoughts-data.json:', err.message);
    return { questions: [], responses: [] };
  }
}

function writeStore(data) {
  ensureStore();
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_PATH);
}

export function getQuestions() {
  return readStore().questions;
}

export function addQuestion({ text, placeholder = '', required = true }) {
  const cleanText = String(text || '').trim();
  if (!cleanText) {
    throw new Error('Question text is required.');
  }
  const store = readStore();
  const question = {
    id: crypto.randomUUID(),
    text: cleanText,
    placeholder: String(placeholder || '').trim(),
    required: Boolean(required),
    createdAt: new Date().toISOString()
  };
  store.questions.push(question);
  writeStore(store);
  return question;
}

export function deleteQuestion(id) {
  const store = readStore();
  const prevLen = store.questions.length;
  store.questions = store.questions.filter((q) => q.id !== id);
  if (store.questions.length === prevLen) {
    return false;
  }
  writeStore(store);
  return true;
}

export function addResponse({ eventName, date, name, phone, email, answers }) {
  const store = readStore();
  const entry = {
    id: crypto.randomUUID(),
    eventName: String(eventName).trim(),
    date: String(date).trim(),
    name: String(name).trim(),
    phone: String(phone).trim(),
    email: String(email).trim(),
    answers: Array.isArray(answers) ? answers : [],
    submittedAt: new Date().toISOString()
  };
  store.responses.unshift(entry);
  writeStore(store);
  return entry;
}

export function getResponses() {
  const responses = readStore().responses;
  return responses.sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt));
}
