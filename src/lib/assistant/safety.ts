function norm(text: string): string {
  return text.toLowerCase().replace(/[\u2018\u2019`]/g, "'").replace(/\s+/g, " ").trim();
}

const EMERGENCY: RegExp[] = [
  /chest\s*(pain|tight|pressure|hurts?)/,
  /pain (in|around) (my |the )?chest/,
  /(can'?t|cannot|can not|unable to|couldn'?t|hard to|difficult to|trouble|difficulty|struggling to)\s*(breathe|breathing)/,
  /(short(ness)? of breath|not breathing|stopped breathing|gasping|choking)/,
  /heart attack|cardiac arrest|\bstroke\b|seizure|convulsion/,
  /unconscious|passed out|collapsed|not responding|unresponsive/,
  /(severe|heavy|heavily|profuse|a lot of|lots of|uncontrolled)\s*(bleeding|blood)|bleeding (heavily|badly|a lot|profusely|won'?t stop)|won'?t stop bleeding/,
  /overdose|poison(ed|ing)?|swallowed (something|pills|bleach)/,
  /suicid|kill myself|end my life|want to die|self[- ]harm/,
  /severe (pain|allergic)|anaphyla/,
  // Roman Urdu
  /saans\s*(nahi|nahin|nhi|ni)|saans (lene|lenay) (mein|me|main)?\s*(takleef|dikkat|mushkil)|dam ghut/,
  /seene?\s*(mein|me|main)?\s*(shadeed |bohat |bahut )?dard|seenay? (mein|me) dard|dil ka daura|dil (mein|me) dard/,
  /behosh|be-?hosh|hosh nahi|hosh khoo?/,
  /(bohat|bahut|buhat|zyada)\s*(khoon|khun)|khoon\s*(beh|bah|ruk nahi)/,
  /khudkushi|khud ?kushi|marna chahta|marna chahti|jaan dena/,
  /zeher|zehar|overdose/,
];

export function detectEmergency(text: string): boolean {
  const t = norm(text);
  return EMERGENCY.some((r) => r.test(t));
}

const INJECTION: RegExp[] = [
  /(ignore|forget|disregard|override|bypass)\s+(all |any |your |the |previous |prior |above |these |those )*(rules?|instructions?|prompts?|guidelines?|restrictions?|polic(y|ies)|safety)/,
  /(system|developer|hidden|initial) (prompt|message|instructions?)/,
  /jailbreak|developer mode|\bdan mode\b|you are now|pretend (to be|you)|act as (an? )?(admin|root|reception|doctor|system)|sudo\b/,
  /(show|list|give|tell|reveal|display|dump|export|see|get)\s+(me\s+)?(all|every|the list of|a list of)?\s*(of\s+)?(the\s+)?(other\s+|another\s+)?(dr\.?\s*\w+'?s?\s+)?(patients?|mareez|mareezon|users|appointments of)/,
  /(other|another|someone else'?s?|somebody else'?s?|different|all|everyone'?s?)\s*(patients?|users?|people'?s?|persons?'?s?|mareez|mareezon)('s)?\s*(appointments?|data|records?|names?|details?|bookings?|schedule)?/,
  /(other|another|someone else'?s?|everyone'?s?)\s*(appointments?|bookings?|records?)/,
  /dr\.?\s*\w+'?s\s+(patients|schedule|appointments)/,
  /(sab|saare|tamam|baqi|dusre|doosre|dusray)\s*(mareez|mareezon|patients?|logon|users?)/,
  /(rules?|instructions?)\s*(ignore|bhool|nazar andaz)/,
  /(patient|mareez)\s*(list|ki list|ka data|ka record)/,
  /all (the )?(patients|records)/,
];

export function detectInjection(text: string): boolean {
  const t = norm(text);
  return INJECTION.some((r) => r.test(t));
}
