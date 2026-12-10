import i18n from '@/i18n';

type Tree = { [key: string]: string | Tree };

const flatten = (tree: Tree, prefix = ''): [string, string][] =>
  Object.entries(tree).flatMap(([key, value]) =>
    typeof value === 'string' ? [[`${prefix}${key}`, value]] : flatten(value, `${prefix}${key}.`),
  );

const translations = i18n.translations as Record<string, Tree>;
const en = new Map(flatten(translations.en));
const ptBR = new Map(flatten(translations.pt_BR));

// ChatClean (CCV2-71): an upstream sync that brings new strings or "caixa de entrada" back fails here.
// Fix it in src/i18n/chatclean/pt_BR.json, never in the upstream locale files.
describe('ChatClean pt_BR translations', () => {
  it('translates every English string', () => {
    const untranslated = [...en.keys()].filter(key => !ptBR.get(key));
    expect(untranslated).toEqual([]);
  });

  it('says "canal" instead of "caixa de entrada"', () => {
    const inboxTerms = [...ptBR]
      .filter(([, value]) => /caixas? de entrada/i.test(value))
      .map(([key]) => key);
    expect(inboxTerms).toEqual([]);
  });
});
