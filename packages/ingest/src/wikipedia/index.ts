// Reading Wikipedia, for any sport: the client, wikitext templates and links, and wikitable grids. Rendered pages'
// tables are read by `@ld/ingest/wikipedia/html`, a subpath of its own so jsdom loads only where it is needed.
export * from './client'
export * from './tables'
export * from './wikitext'
