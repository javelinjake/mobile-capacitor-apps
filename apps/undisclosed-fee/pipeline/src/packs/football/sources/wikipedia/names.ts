// A person's name as Wikipedia gives it: the article's title, without the words that only tell two articles apart.

export const personName = (title: string) => title.replace(/\s*\([^()]*\)\s*$/, '').trim() || title
