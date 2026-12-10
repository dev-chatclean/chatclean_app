// ChatClean (CCV2-69): the upstream translations name Chatwoot and its cloud host. Rebrand them once
// at load, so the locale files stay identical to upstream and keep merging cleanly.
const BRAND_NAME = 'ChatClean';
const BRAND_HOST = 'chat.chatclean.com.br';

const brand = value => {
  if (typeof value === 'string') {
    return value.replace(/app\.chatwoot\.com/g, BRAND_HOST).replace(/chatwoot/gi, BRAND_NAME);
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, brand(item)]));
  }
  return value;
};

export const brandTranslations = translations => brand(translations);
