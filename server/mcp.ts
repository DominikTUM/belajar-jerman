// MCP server (Streamable HTTP, stateless). Lets an AI assistant (e.g. Claude) act as a tutor:
// read the learner's state, track issues, run writing/conversation practice and update progress.
import { createHash, randomBytes } from 'node:crypto';
import type { Express, Request, Response } from 'express';
import { ObjectId } from 'mongodb';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { z } from 'zod';
import { GRAMMAR_BY_ID, LEVELS, type Level } from '../src/content/index.ts';
import { getBundle } from './content.ts';
import { lookup as dictLookup } from './dict.ts';
import { col } from './infra/mongo.ts';
import { rateLimit } from './infra/redis.ts';
import { searchVocabulary } from './infra/search.ts';
import {
  addWords,
  assessmentTask,
  recordAssessment,
  gradeWords,
  grammarOverview,
  learningStatus,
  listIssues,
  listWritingSessions,
  logIssue,
  logWritingSession,
  lookupLocal,
  updateIssue,
  vocabulary,
  weakSpots,
  writingTask,
} from './learning.ts';

export const hashToken = (t: string) => createHash('sha256').update(t).digest('hex');
export function newToken() {
  const token = `blj_${randomBytes(24).toString('base64url')}`;
  return { token, hash: hashToken(token), prefix: token.slice(0, 8) };
}

const json = (data: unknown) => ({ content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] });
const level = z.enum(LEVELS as unknown as [Level, ...Level[]]);

function buildServer(uid: ObjectId, username: string) {
  const server = new McpServer(
    { name: 'belajar-jerman', version: '1.0.0' },
    {
      instructions:
        `Belajar Jerman is the German-learning app of ${username} (German A1–B1 for Indonesian speakers). ` +
        'The learner speaks Indonesian; explain in Indonesian (Bahasa Indonesia) unless asked otherwise, practise in German. Start with get_learning_status to know their level. ' +
        'Use mostly vocabulary the learner already knows (get_vocabulary status=known) for comprehensible input. ' +
        'Record recurring mistakes with log_issue, add useful new words with add_words_to_deck, update spaced repetition with grade_words, ' +
        'and finish every writing/conversation exercise with log_writing_session so progress is tracked in the app.',
    },
  );

  server.registerTool(
    'get_learning_status',
    {
      title: 'Lernstand abrufen',
      description: 'Overview of the learner: active CEFR levels, streak, reviews last 7 days, cards per deck/stage, vocabulary known per level, grammar lessons done, level test results, can-do checklist, open issues.',
      inputSchema: {},
      annotations: { readOnlyHint: true },
    },
    async () => json(await learningStatus(uid)),
  );

  server.registerTool(
    'get_weak_spots',
    {
      title: 'Schwachstellen',
      description: 'Items the learner struggles with: leeches (often forgotten cards), cards forgotten in the last 14 days, weak grammar lessons, weak sections in level tests, and open learning issues. Use this to plan targeted practice.',
      inputSchema: { limit: z.number().int().min(1).max(50).default(15) },
      annotations: { readOnlyHint: true },
    },
    async ({ limit }) => json(await weakSpots(uid, limit)),
  );

  server.registerTool(
    'get_vocabulary',
    {
      title: 'Wortschatz abrufen',
      description: 'List vocabulary with the learner\'s status. status=known → words the learner reliably knows (use these in conversations); learning → currently being learned; unstarted → not yet introduced.',
      inputSchema: { status: z.enum(['known', 'learning', 'unstarted', 'all']).default('known'), level: level.optional(), limit: z.number().int().min(1).max(500).default(150) },
      annotations: { readOnlyHint: true },
    },
    async (a) => json(await vocabulary(uid, a.status, a.level, a.limit)),
  );

  server.registerTool(
    'search_vocabulary',
    {
      title: 'Wortschatz durchsuchen',
      description: 'Full-text search (Elasticsearch) over the app vocabulary (German words and Indonesian meanings), incl. stemming and fuzzy matching.',
      inputSchema: { query: z.string().min(1) },
      annotations: { readOnlyHint: true },
    },
    async (a) => json(await searchVocabulary(a.query, 20)),
  );

  server.registerTool(
    'get_grammar_overview',
    {
      title: 'Grammatik-Übersicht',
      description: 'Grammar lessons with the learner\'s status (not started / learning / young / mature).',
      inputSchema: { level: level.optional() },
      annotations: { readOnlyHint: true },
    },
    async (a) => json(await grammarOverview(uid, a.level)),
  );

  server.registerTool(
    'get_grammar_lesson',
    {
      title: 'Grammatiklektion',
      description: 'Full grammar lesson (Indonesian explanation in Markdown, German examples, exercises) by id from get_grammar_overview. Use it to explain grammar consistently with the app.',
      inputSchema: { id: z.string() },
      annotations: { readOnlyHint: true },
    },
    async ({ id }) => {
      const g = GRAMMAR_BY_ID.get(id);
      return g ? json(g) : json({ error: `Lektion ${id} nicht gefunden` });
    },
  );

  server.registerTool(
    'lookup_word',
    {
      title: 'Wort nachschlagen',
      description: 'Look up a word: app vocabulary, article/plural/principal parts, example sentences, and the online dictionary (Wiktionary, English) as fallback.',
      inputSchema: { word: z.string().min(1) },
      annotations: { readOnlyHint: true },
    },
    async (a) => {
      const local = lookupLocal(a.word);
      const online = local.entries.length ? null : await dictLookup('de', a.word.trim()).catch(() => null);
      return json({ ...local, online });
    },
  );

  server.registerTool(
    'add_words_to_deck',
    {
      title: 'Wörter zu den Karten hinzufügen',
      description: 'Add words (e.g. new words from a conversation) to the learner\'s spaced-repetition cards. Meanings should be Indonesian.',
      inputSchema: { words: z.array(z.object({ word: z.string().describe('German word, nouns with article'), meaning: z.string().describe('Indonesian meaning'), note: z.string().optional() })).min(1).max(50) },
    },
    async (a) => json(await addWords(uid, a.words)),
  );

  server.registerTool(
    'grade_words',
    {
      title: 'Wortverwendung bewerten',
      description: 'Update spaced repetition for words the learner used or was tested on during the session. correct=false schedules the word again soon.',
      inputSchema: {
        results: z.array(z.object({ word: z.string(), correct: z.boolean(), productive: z.boolean().optional().describe('true if the learner produced the word (default), false if only recognized') })).min(1).max(50),
      },
    },
    async (a) => json(await gradeWords(uid, a.results)),
  );

  server.registerTool(
    'log_issue',
    {
      title: 'Lernthema festhalten',
      description: 'Record a learning issue (recurring mistake or topic to work on). Same open title is merged and its occurrence count increased. Shown to the learner in the app under "Schreiben & Themen".',
      inputSchema: {
        category: z.enum(['grammar', 'vocabulary', 'spelling', 'pronunciation', 'register', 'word-order', 'articles-cases', 'verbs', 'other']),
        title: z.string().min(3).max(120).describe('Short Indonesian title, e.g. "Akusativ setelah preposisi für/durch/ohne"'),
        detail: z.string().max(2000).optional().describe('Indonesian explanation of the rule'),
        example: z.string().max(300).optional().describe('Concrete mistake, e.g. "*ich habe gegangen → ich bin gegangen"'),
      },
    },
    async (a) => json(await logIssue(uid, { lang: 'de', ...a }, 'mcp')),
  );

  server.registerTool(
    'list_issues',
    {
      title: 'Lernthemen auflisten',
      description: 'List the learner\'s recorded learning issues.',
      inputSchema: { status: z.enum(['open', 'resolved']).optional() },
      annotations: { readOnlyHint: true },
    },
    async (a) => json(await listIssues(uid, a.status)),
  );

  server.registerTool(
    'update_issue',
    {
      title: 'Lernthema aktualisieren',
      description: 'Mark an issue as resolved (learner now masters it) or reopen it, optionally updating the explanation.',
      inputSchema: { id: z.string(), status: z.enum(['open', 'resolved']).optional(), detail: z.string().optional() },
    },
    async (a) => json({ ok: await updateIssue(uid, a.id, a) }),
  );

  server.registerTool(
    'get_writing_task',
    {
      title: 'Schreibaufgabe holen',
      description:
        'Get material for writing practice. mode=translation returns sentences with reference translations (direction id-to-de, de-to-id or both). mode=free-writing returns topic suggestions; mode=conversation returns guidelines plus the learner\'s known vocabulary. Run the exercise in the chat, then call log_writing_session.',
      inputSchema: {
        mode: z.enum(['translation', 'free-writing', 'conversation']),
        direction: z.enum(['id-to-de', 'de-to-id', 'both']).default('both'),
        level,
        count: z.number().int().min(1).max(20).default(6),
      },
      annotations: { readOnlyHint: true },
    },
    async (a) => json(await writingTask(uid, a.mode, a.direction, a.level, a.count)),
  );

  server.registerTool(
    'log_writing_session',
    {
      title: 'Schreib-/Konversationssitzung speichern',
      description: 'Save the result of a writing, translation or conversation session so it appears in the learner\'s progress. Include concrete mistakes with corrections and Indonesian explanations.',
      inputSchema: {
        mode: z.enum(['translation', 'free-writing', 'conversation']),
        direction: z.enum(['id-to-de', 'de-to-id', 'both']).optional(),
        level: level.optional(),
        score: z.number().int().min(0).max(100).describe('Overall performance 0–100'),
        summary: z.string().max(2000).describe('Short Indonesian summary of the session'),
        strengths: z.array(z.string()).default([]),
        mistakes: z.array(z.object({ original: z.string(), correction: z.string(), explanation: z.string().optional(), category: z.string().optional() })).default([]),
        newWords: z.array(z.string()).default([]),
        exchanges: z.number().int().optional().describe('Number of learner messages/sentences'),
      },
    },
    async (a) => json({ id: await logWritingSession(uid, { lang: 'de', ...a }) }),
  );

  server.registerTool(
    'get_writing_history',
    {
      title: 'Bisherige Schreibsitzungen',
      description: 'Previous writing/conversation sessions with scores and mistakes – use to track improvement over time.',
      inputSchema: { limit: z.number().int().min(1).max(50).default(10) },
      annotations: { readOnlyHint: true },
    },
    async (a) => json(await listWritingSessions(uid, a.limit)),
  );

  server.registerTool(
    'get_level_assessment',
    {
      title: 'Schreibprüfung (Niveautest) holen',
      description:
        'Writing part of a CEFR level test (especially C1/C2, where multiple choice is not sufficient): returns writing prompts, the target level descriptor and a 5-criterion rubric (0–5 each). Let the learner write without help, then rate and call record_level_assessment.',
      inputSchema: { level },
      annotations: { readOnlyHint: true },
    },
    async (a) => json(await assessmentTask(uid, a.level)),
  );

  server.registerTool(
    'record_level_assessment',
    {
      title: 'Schreibprüfung speichern',
      description: 'Store the rated writing part of a level test. Each criterion 0–5 (3 = level reached). Shown in the app next to the objective test result.',
      inputSchema: {
        level,
        criteria: z.object({
          task: z.number().int().min(0).max(5),
          coherence: z.number().int().min(0).max(5),
          vocabulary: z.number().int().min(0).max(5),
          grammar: z.number().int().min(0).max(5),
          register: z.number().int().min(0).max(5),
        }),
        feedback: z.string().max(4000).describe('Indonesian feedback for the learner'),
        wordCount: z.number().int().optional(),
        mistakes: z.array(z.object({ original: z.string(), correction: z.string(), explanation: z.string().optional() })).optional(),
      },
    },
    async (a) => json(await recordAssessment(uid, a)),
  );

  // ---------- Prompts ----------
  server.registerPrompt(
    'level_assessment',
    { title: 'Ujian menulis', description: 'Schreibteil eines Niveautests mit Bewertung nach GER-Kriterien', argsSchema: { level: z.string() } },
    ({ level: lv }) => ({
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text:
              `Prüfe meinen schriftlichen Ausdruck auf Niveau ${lv} (Deutsch). Hol dir mit get_level_assessment Aufgabe und Bewertungsraster. ` +
              'Gib mir die Aufgabe, hilf mir beim Schreiben NICHT. Bewerte danach jedes Kriterium (0–5) mit Begründung auf Indonesisch, liste die wichtigsten Fehler mit Korrektur, ' +
              'speichere mit record_level_assessment und halte wiederkehrende Fehler mit log_issue fest.',
          },
        },
      ],
    }),
  );

  server.registerPrompt(
    'tutor',
    { title: 'Sesi tutor', description: 'Personalisierte Lernsitzung basierend auf dem Lernstand', argsSchema: { focus: z.string().optional() } },
    ({ focus }) => ({
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text:
              'Sei mein Deutschtutor. Rufe zuerst get_learning_status und get_weak_spots auf. ' +
              `${focus ? `Schwerpunkt: ${focus}. ` : ''}Schlag mir dann eine 15-minütige Einheit vor (Wiederholung schwacher Punkte, ein Grammatikthema, kurze Schreibübung). ` +
              'Erkläre auf Indonesisch, übe auf Deutsch. Halte Fehler mit log_issue fest und speichere am Ende mit log_writing_session.',
          },
        },
      ],
    }),
  );

  server.registerPrompt(
    'writing_practice',
    {
      title: 'Latihan menulis',
      description: 'Übersetzen in beide Richtungen oder freies Schreiben mit Korrektur',
      argsSchema: { direction: z.enum(['id-to-de', 'de-to-id', 'both']).optional(), level: z.string().optional() },
    },
    ({ direction, level: lv }) => ({
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text:
              `Ich möchte Deutsch schreiben üben (Richtung: ${direction ?? 'both'}). ` +
              `Hol dir mit get_writing_task (mode=translation${lv ? `, level=${lv}` : ''}) Sätze und gib sie mir einzeln. ` +
              'Nach jeder Antwort: richtig/falsch, korrigierte Version, kurze Erklärung auf Indonesisch. ' +
              'Danach eine freie Schreibaufgabe. Am Ende: log_writing_session, grade_words für geübte Wörter, log_issue für wiederkehrende Fehler.',
          },
        },
      ],
    }),
  );

  server.registerPrompt(
    'conversation_practice',
    {
      title: 'Latihan percakapan',
      description: 'Freies Gespräch auf Deutsch mit Korrekturen',
      argsSchema: { topic: z.string().optional() },
    },
    ({ topic }) => ({
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text:
              `Lass uns auf Deutsch schreiben${topic ? ` über: ${topic}` : ''}. ` +
              'Hol dir zuerst get_learning_status und get_writing_task (mode=conversation). Sprich auf meinem Niveau mit vor allem bekannten Wörtern. ' +
              'Korrigiere meine Fehler kurz nach jeder Nachricht (die korrigierte Fassung fett, Erklärung auf Indonesisch), stell dann eine Anschlussfrage. ' +
              'Wenn ich „selesai“ schreibe: Zusammenfassung, log_writing_session, neue Wörter mit add_words_to_deck, Fehler mit log_issue.',
          },
        },
      ],
    }),
  );

  return server;
}

async function authenticate(req: Request): Promise<{ uid: ObjectId; username: string } | null> {
  const header = req.get('authorization');
  const token = header?.startsWith('Bearer ') ? header.slice(7).trim() : typeof req.params.token === 'string' ? req.params.token : null;
  if (!token) return null;
  const t = await col.tokens().findOneAndUpdate({ tokenHash: hashToken(token) }, { $set: { lastUsed: new Date() }, $inc: { useCount: 1 } });
  if (!t) return null;
  const u = await col.users().findOne({ _id: t.userId });
  return u ? { uid: u._id, username: u.username } : null;
}

export function registerMcp(app: Express) {
  const handler = async (req: Request, res: Response) => {
    try {
      const auth = await authenticate(req);
      if (!auth) {
        res.status(401).json({ jsonrpc: '2.0', error: { code: -32001, message: 'Ungültiges oder fehlendes Token' }, id: null });
        return;
      }
      if (!(await rateLimit(`mcp:${auth.uid}`, 120, 60))) {
        res.status(429).json({ jsonrpc: '2.0', error: { code: -32002, message: 'Zu viele Anfragen' }, id: null });
        return;
      }
      if (req.method !== 'POST') {
        res.status(405).set('Allow', 'POST').json({ jsonrpc: '2.0', error: { code: -32000, message: 'Method not allowed (stateless server)' }, id: null });
        return;
      }
      await getBundle();
      const server = buildServer(auth.uid, auth.username);
      const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
      res.on('close', () => {
        transport.close();
        server.close();
      });
      await server.connect(transport);
      await transport.handleRequest(req, res, req.body);
    } catch (e) {
      console.error('[mcp]', e);
      if (!res.headersSent) res.status(500).json({ jsonrpc: '2.0', error: { code: -32603, message: 'Interner Fehler' }, id: null });
    }
  };
  app.all('/mcp', handler);
  app.all('/mcp/:token', handler);
}
