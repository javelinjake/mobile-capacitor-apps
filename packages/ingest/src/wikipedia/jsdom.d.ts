// jsdom ships no types and @types/jsdom is not in the catalog: the generator needs only this much of it.
declare module 'jsdom' {
  export class JSDOM {
    constructor(html: string)
    window: { document: Document }
  }
}
