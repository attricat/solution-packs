import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { parse as parseYaml } from 'yaml';

const pack = new URL('../pack/', import.meta.url);
const blueprints = async () => Promise.all((await readdir(new URL('blueprints/', pack)))
  .map(async (file) => readFile(new URL(`blueprints/${file}`, pack), 'utf8')));
const lexicon = async () => JSON.parse(await readFile(new URL('workspace/lexicon.json', pack), 'utf8'));
const reference = (entry) => (entry.context ? `${entry.key}|${entry.context}` : entry.key);

test('every lexicon reference in a blueprint has a Polish entry, and every entry is used', async () => {
  const used = new Set((await blueprints()).flatMap((source) => [...source.matchAll(/{{([^}]*)}}/g)].map((match) => match[1])));
  const polish = new Set((await lexicon()).languages.find((language) => language.language === 'pl').entries.map(reference));
  assert.deepEqual([...used].filter((key) => !polish.has(key)), []);
  assert.deepEqual([...polish].filter((key) => !used.has(key)), []);
});

test('blueprint names have every plural category of each shipped language', async () => {
  const categories = { en: ['one', 'other'], pl: ['one', 'few', 'many', 'other'] };
  const { languages } = await lexicon();
  for (const source of await blueprints()) {
    const key = parseYaml(source).name.match(/^{{(.*)}}$/)[1];
    for (const { language, entries } of languages) {
      const forms = entries.filter((entry) => entry.key === key && entry.plural_category).map((entry) => entry.plural_category);
      assert.deepEqual(forms.sort(), [...categories[language]].sort(), `${language} plural forms of ${key}`);
    }
  }
});
