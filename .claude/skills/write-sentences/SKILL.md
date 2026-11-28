---
name: write-sentences
description: Write and link a batch of Gaelic sentences for Tartan Talk content, e.g. a W-PREP-COVERAGE wave or any task that adds to content/sentences/. Covers finding gaps with npm run coverage, drafting gd | en lines, linking with npm run link-sentences, building, auditing ambiguous token links, and the known traps. Use before writing any sentences.
---

# Write sentences (Tartan Talk)

Sentences are what turn bare words into memories, so they must be on-topic, natural, and linked to the right items. This skill comes from W-PREP-COVERAGE (#87 to #92), learning `sentences-from-generator-script`. Read `.claude/skills/research-sources/SKILL.md` too: sentences are AI drafts (`review: generated`) unless they come from a licence-compatible source.

## 1. Find the gaps
```sh
npm run coverage -- --topic <topic-id>   # one topic; omit --topic for all
```
It prints sentences per preposition form (columns `1sg 2sg 3sg-m 3sg-f 1pl 2pl 3pl`), with `*` on cells below the target of 2. Only on-topic sentences count. Never fill a gap with another topic's sentence.

## 2. Get the vocabulary
List the topic's words (and check a word exists) from `src/content/generated/lexemes.json` before drafting. Build only from existing lexemes and forms. If a sentence needs a missing word, rewrite the sentence rather than adding untracked words.

## 3. Draft in the scratchpad
One file per topic, never in the repo:
```
file: prep-<topic-id>        # writes content/sentences/prep-<topic-id>.yaml
tags: topic:<topic-id>
# comments are fine
Fhuair mi litir bhuaithe. | I got a letter from him.
```
- Write 2 sentences for each cell below target. Vary subject and object (`Thug mi … dhut`, not `Thug thu … dhut`).
- Use the per-preposition constructions in `content/SOURCES.md` ("Preposition coverage"). Add new ones there.
- Grammar to watch: lenition after `mo`, `do`, `a` (his) and feminine nouns (`sìde mhath`); the dative after the article (`air a' chòcaire`); `t-` before masculine vowel nouns (`an t-uisge`).
- Natural English: `Tha Gàidhlig agam` is "I speak Gaelic".

## 4. Link
```sh
npm run link-sentences -- <draft>
npm run content
```
The linker stops on any word it can't link or could link two ways. Fix each one:
- `word{lex:id}` or `word{form:id}` to pick the link. Plurals and verbal nouns link to their lemma (`oileanaich{lex:oileanach}`, `iarraidh{lex:iarr}`).
- Do not use `{-}` for a real word. Rewrite the sentence instead.
- It skips a sentence whose `gd` already exists in any file. Write a replacement so the cell still reaches 2.
- To redo a file, delete it, run `npm run content`, then link again. Linking appends.

## 5. Audit the links (always, before committing)
The linker's rules can be wrong. List each ambiguous spelling with the word after it, and read every line:
```sh
TOPIC=<topic-id> node - <<'JS'
const s=require("./src/content/generated/sentences.json");const c={};
for(const x of s){if(!x.id.startsWith("sent:prep-"+process.env.TOPIC))continue;x.tokens.forEach((t,i)=>{
if(["air","ann","anns","às","leis","ris","do","aig","a","a'"].includes(t.text.toLowerCase())){
const k=t.text+" "+t.itemId+" before "+(x.tokens[i+1]?.text);c[k]=(c[k]||0)+1}})}console.log(c)
JS
```
Use a heredoc, as here: inside `node -e '…'` the `a'` ends the shell quote.
A bare preposition (`lex:air`) should come before an article, noun or possessive. A form (`form:air.3sg-m`) should end its phrase, or come before a pronoun or another form. Then rerun `npm run coverage -- --topic <topic-id>` and expect 0 cells below target.

## 6. Known traps
- **`is toigh / is fuath leis` + noun:** the noun is what is liked, so `leis` is the form. Write `leis{form:le.3sg-m}`.
- **`air a` + noun** (`air a seanmhair`): `a` is both "her/his" and a particle, so write `air{lex:air}`.
- **Existing sentences mislink** `ris` and `leis` as bare prepositions. Do not copy them.
- **Text must match tokens:** `tests/unit/content/sentenceText.test.ts` fails if `gd` contains link syntax or differs from its tokens. Never hand-edit `gd` without the tokens.
- **`fàilte`** links to `lex:phrase-failte` (the greeting "Welcome"), because the lexicon has no separate noun. That is expected for `cuir fàilte air`.
- **Bundle size:** content is in the main chunk. If `npm run build` reports an asset over the Workbox limit (8 MiB in `vite.config.ts`), stop and raise it with the user. Do not just raise the limit again.

## 7. Ship
- Note new constructions and likely review queries in `content/SOURCES.md`.
- Commit the YAML with the regenerated `src/content/generated/sentences.json`.
- Use `ship-pr`: lint, typecheck, test, build, e2e. Two topics per PR.
