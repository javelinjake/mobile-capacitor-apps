# Legal and licensing position: football facts from third-party sources in a commercial trivia game (UK studio, worldwide distribution, as of December 2026)

Researcher's notes. Not legal advice. Research date: 4 December 2026.

Verification key used in the findings below:
- (R) = the page was retrieved and read in this session.
- (S) = taken from a search-engine extract of the page in this session; the page itself was not opened (or would not open).
- (NR) = canonical primary source cited from established knowledge; NOT retrieved in this session. Treat as needing a check before quoting.

Pages that could not be opened at all: API-Football terms (bot-verification wall, HTTP 403), football-data.org terms (404 on every URL tried), EUR-Lex judgment pages (returned empty), Springer article on player data (login redirect), Bird & Bird CV-Online note (402).

---

## 1. Copyright in facts (UK, EU, US)

### Takeaway
In all three systems a bare fact ("X played for Y from 1994 to 1998") is not protected by copyright; only an original selection or arrangement of a compilation, or original prose, can be. A game that stores facts as its own structured records and writes its own question wording does not copy protected expression, so copyright is the least of the risks. The real exposure is the separate UK/EU database right (section 2) and contract (section 3).

### Cited Findings
- US: *Feist Publications v Rural Telephone* (1991) is the authority that facts are not copyrightable and that a compilation is protected only in its original selection and arrangement; "sweat of the brow" does not earn copyright. Wikimedia's legal note summarises it as "factual data is not protected by copyright", so extracting facts is generally not infringing while copying an entire protected database likely is — [Wikilegal/Database Rights, last edited 2 Nov 2025](https://meta.wikimedia.org/wiki/Wikilegal/Database_Rights) (R); judgment at [Feist, 499 U.S. 340](https://supreme.justia.com/cases/federal/us/499/340/) (NR).
- The US has no sui generis database right in uncreative collections of facts — [Wikipedia: Database right](https://www.wikipedia.org/wiki/Database_right) (S); [Wikilegal/Database Rights](https://meta.wikimedia.org/wiki/Wikilegal/Database_Rights) (R).
- A major US stats site says the same of its own content: "copyright law is clear that facts cannot be copyrighted, so you are free to reuse facts found on this site in accordance with copyright laws" (while forbidding scraping and substitute databases by contract) — [Sports Reference, "SR and Data Use"](https://www.sports-reference.com/data_use.html) (R).
- EU/UK: in *Football Dataco v Yahoo! UK* (CJEU C-604/10, 1 March 2012) the Court held the English and Scottish football fixture lists were not protected by database copyright. Protection needs the "author's own intellectual creation" in the selection or arrangement; effort and skill in creating the data, or labour and skill alone, are not enough — [CMS, "Yahoo! wins European leg"](https://cms.law/en/gbr/legal-updates/yahoo!-wins-european-leg-on-protection-of-football-fixture-lists) (S); [Kluwer Copyright Blog, "Football Dataco: skill and labour is dead"](https://legalblogs.wolterskluwer.com/copyright-blog/football-dataco-skill-and-labour-is-dead/) (S); [SCL, "No database copyright protection for fixture lists"](https://scl.org/?p=2521) (S); judgment [C-604/10 on EUR-Lex](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:62010CJ0604) (NR, page returned empty).
- The referring English court was the Court of Appeal in *Football Dataco v Yahoo* [2010] EWCA Civ 1380 — [National Archives](https://caselaw.nationalarchives.gov.uk/ewca/civ/2010/1380) (S).
- *Infopaq* (CJEU C-5/08, 2009) is the source of the EU "author's own intellectual creation" originality standard that *Football Dataco* applied to databases; it appears in the list of cases cited in the Law Gazette report of *Football Dataco* — [Law Gazette](https://www.lawgazette.co.uk/law/intellectual-property/64780.article) (S); judgment [C-5/08 on EUR-Lex](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:62008CJ0005) (NR).
- UK statute: a database is original for copyright "if, and only if" its selection or arrangement is the author's own intellectual creation — [CDPA 1988 s.3A](https://www.legislation.gov.uk/ukpga/1988/48/section/3A) (NR).
- Recital 45 of the Database Directive, quoted by the Court of Appeal, says the sui generis right "does not in any way constitute an extension of copyright protection to mere facts or data"; Jacob LJ read it as "there is no protection for the underlying data as such" — [Football Dataco v Stan James/Sportradar [2013] EWCA Civ 27, paras 22-24](https://caselaw.nationalarchives.gov.uk/ewca/civ/2013/27) (R).

### Inferences
- Individual career facts carry no copyright anywhere the app is sold. Copying a source's prose (Wikipedia sentences, a site's written biographies), or reproducing a source's creative table structure wholesale, is where copyright could bite; storing normalised facts and writing original questions avoids it.
- "No copyright in facts" does not answer the database-right or contract questions. The same fact can be free to take from one place and unlawful to take in bulk from another.

### Gaps
- I did not open the *Feist*, *Infopaq* or *Football Dataco v Yahoo* judgment texts; holdings above rest on secondary summaries plus established knowledge. Pin cites should be checked before the final report quotes them.
- Whether the UK courts would still apply the *Infopaq* standard unchanged post-Brexit was not researched in depth (see section 2 on the status of CJEU case law).

---

## 2. The sui generis database right (UK and EU)

### Takeaway
The UK and EU each protect the maker's substantial investment in obtaining, verifying or presenting database contents against extraction or re-utilisation of a substantial part, even where every item is an unprotectable fact; English courts have upheld this for football data specifically. Since 1 January 2021 the UK and EU rights are separate and each protects only its own makers, and neither protects a database made by a purely US maker. Whether a few thousand players' career records is a "substantial part" of a large database is unsettled and fact-dependent: it turns on the investment behind the part taken, not on the share of rows.

### Cited Findings

**How the right works**
- EU: Directive 96/9/EC gives a right to whoever takes "the initiative and the risk of investing" in obtaining, verifying or presenting contents; infringement is extraction or re-utilisation of "all or a substantial part", "evaluated qualitatively and/or quantitatively"; "repeated and systematic extraction" of insubstantial parts is also prohibited — [Wikilegal/Database Rights](https://meta.wikimedia.org/wiki/Wikilegal/Database_Rights) (R); text of [Directive 96/9/EC](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:31996L0009) (NR).
- UK: the right is in the Copyright and Rights in Databases Regulations 1997 (SI 1997/3032) — [legislation.gov.uk](https://www.legislation.gov.uk/uksi/1997/3032) (NR for regs 12-17, 19-20; reg 18 was retrieved, below). From established knowledge of those regulations: the right lasts 15 years from completion or first publication and a substantial change that amounts to a substantial new investment starts a new term (reg 17); "substantial" means substantial in quantity, quality or both (reg 12); repeated and systematic extraction of insubstantial parts can amount to a substantial part (reg 16(2)).
- Post-Brexit qualification: for databases created on or after 1 January 2021, "Only UK citizens, residents, and businesses are eligible for database rights in the UK", and UK makers get no new right in the EEA; rights existing before 1 January 2021 (UK- or EEA-held) "will continue to exist in the UK and EEA for the rest of their duration" — [UK IPO guidance, "Sui generis database rights"](https://www.gov.uk/guidance/sui-generis-database-rights) (R).
- Reg 18 as amended from 31 December 2020 (SI 2019/605): database right does not subsist unless the maker (or a joint maker) was, at the material time, a UK national or habitually resident in the UK, a body incorporated under UK law with its central administration or principal place of business in the UK (or registered office in the UK with operations linked on an ongoing basis to the UK economy), or the Isle of Man equivalents — [SI 1997/3032 reg 18](https://www.legislation.gov.uk/uksi/1997/3032/regulation/18) (R).

**Does it protect a US-made database (for example Sports Reference)?**
- The Directive "only protects databases created by EEA citizens or residents, or EEA-based corporations"; databases made outside the EEA are not protected under it — [Wikilegal/Database Rights](https://meta.wikimedia.org/wiki/Wikilegal/Database_Rights) (R).
- The UK test in reg 18 lists only UK (and Isle of Man) makers — [reg 18](https://www.legislation.gov.uk/uksi/1997/3032/regulation/18) (R).
- Sports Reference relies on contract instead: its terms bar automated access that harms performance and bar using its statistics "to create any database, archive, or other data store that competes with or constitutes a material substitute" for its services "or by the Site's Data Providers", and it adds that for some datasets "our licenses completely preclude any redistribution of the data" — [Sports Reference data use page](https://www.sports-reference.com/data_use.html) (R).

**Key cases**
- *British Horseracing Board v William Hill* (CJEU C-203/02, 9 Nov 2004) and the three *Fixtures Marketing* cases (including C-444/02 v OPAP), decided together: investment in "obtaining" means seeking out existing independent materials and collecting them; it does not cover resources used to create the materials. Football fixture lists and BHB's runners-and-riders lists were by-products of creating the data, so got no (or no relevant) protection. Substantial part is assessed quantitatively (volume taken relative to the whole) and qualitatively (scale of investment in the part taken); the intrinsic value of the data is irrelevant — [CMS, "Database rights – surprising judgment from the ECJ"](https://cms.law/en/gbr/legal-updates/database-rights-surprising-judgment-from-the-european-court-of-justice) (S); [5RB case note](https://www.5rb.com/?p=5151) (S); [Law Society of Scotland Journal](https://lawscot.org.uk/members/journal/issues/vol-49-issue-12/are-all-bets-off-for-bhb/) (S); [EDRi, "no legal protection for spin-off databases"](https://edri.org/our-work/edrigramnumber2-22databases/) (S); judgment [C-203/02](https://eur-lex.europa.eu/legal-content/EN/ALL/?uri=CELEX%3A62002CJ0203) (NR, page returned empty). The Court of Appeal then found for William Hill: [2005] EWCA Civ 863 — [National Archives](https://caselaw.nationalarchives.gov.uk/ewca/civ/2005/863) (S); [CMS note](https://cms.law/en/gbr/legal-updates/database-rights-recent-judgment-from-the-court-of-appeal) (S).
- The Court of Appeal quotes BHB at [71]: "A quantitatively negligible part of the contents of a database may in fact represent" a substantial part in qualitative terms, and states "The test thus depends on the scale of the investment in obtaining verification or presentation of what was extracted" — [[2013] EWCA Civ 27, paras 83-84](https://caselaw.nationalarchives.gov.uk/ewca/civ/2013/27) (R).
- *Football Dataco v Sportradar* (CJEU C-173/11, 18 Oct 2012): sending data from a server in one state to users in another is re-utilisation in the state of the targeted public, so a rights holder can sue where users are targeted; locating the server abroad does not avoid the right — [Lexology](https://www.lexology.com/library/detail.aspx?g=f38bc234-cf29-4cd3-87c5-1919e1a91f4d) (S); [Pinsent Masons](https://www.pinsentmasons.com/out-law/news/online-publishers-liable-for-database-infringement-in-target-countries-not-just-country-of-data-host-says-cjeu) (S); judgment [C-173/11](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:62011CJ0173) (S).
- *Football Dataco v Stan James / Sportradar* [2013] EWCA Civ 27 (on appeal from Floyd J, [2012] EWHC 1185 (Ch)): database right subsists in the "Football Live" database of live match facts (goals, scorers, times) gathered by paid analysts at grounds. Recording a fact that happened on the pitch is obtaining pre-existing data, not creating it: "She is creating a record of data elements, not the elements themselves" (para 57). The Court thought it "wholly improbable that such a database was not within the intended scope of protection" (para 46). The Court reversed the judge and held that even the reduced, goals-only feed was a substantial part, because "if you wanted universal and reliable coverage you would still have to have reliable people at every ground" (paras 86-88). Sportradar and the bookmaker Stan James were joint tortfeasors with the UK users whose computers received the data; Stan James "is in reality responsible for the punter's infringement" (paras 96-100, 106) — [[2013] EWCA Civ 27](https://caselaw.nationalarchives.gov.uk/ewca/civ/2013/27) (R); High Court judgment at [[2012] EWHC 1185 (Ch)](https://caselaw.nationalarchives.gov.uk/ewhc/ch/2012/1185) (S); commentary [Pinsent Masons on the High Court ruling](https://www.pinsentmasons.com/out-law/news/high-court-breaks-down-application-of-database-rights-for-factual-data-recorded-from-football-games) (S), [Managing IP](https://www.managingip.com/article/b1kc1w63ng9d6r/court-backs-database-owner-in-live-football-data-case) (S), [CMS "The final score on database rights"](https://cms.law/en/gbr/legal-updates/the-final-score-on-database-rights) (S).
- *Innoweb v Wegener* (CJEU C-202/12, 2013): a meta-search engine that queried a protected database in real time and re-presented results re-utilised a substantial part — [IFJ summary](https://www.ifj.org/media-centre/news/detail/category/authors-rights/article/use-of-meta-search-engine-for-data-scraping-infringes-eu-database-right-decides-cjeu) (S).
- *Ryanair v PR Aviation* (CJEU C-30/14, 15 Jan 2015): where a database has neither copyright nor database right, the Directive's mandatory user exceptions do not apply, so the owner is free to restrict use by contract, subject to national contract law. The contract binds only parties to it — [Pinsent Masons](https://www.pinsentmasons.com/out-law/news/website-operators-can-prohibit-screen-scraping-of-unprotected-data-via-terms-and-conditions-says-eu-court-in-ryanair-case) (S); [Kluwer Copyright Blog](https://legalblogs.wolterskluwer.com/copyright-blog/ryanair-ltd-v-pr-aviation-bv-contracts-rights-and-users-in-a-low-cost-database-law/) (S); [Gowling WLG](https://gowlingwlg.com/en/insights-resources/articles/2015/ryanair-flying-high-at-the-cjeu) (S).
- *77m v Ordnance Survey* [2019] EWHC 3007 (Ch): a geospatial start-up that used OS address data beyond its licence infringed database right; substantial investment in verifying data sufficed, the scale of use made it a substantial part, and exceeding the licence removed the lawful-user defence. Described as a "rare" database right judgment — [SCL](https://www.scl.org/10735-high-court-judgment-in-rare-database-right-case/) (S); [National Archives](https://caselaw.nationalarchives.gov.uk/ewhc/ch/2019/3007) (S); [Pinsent Masons, "Ruling flags risk facing data licensees"](https://www.pinsentmasons.com/out-law/news/ruling-flags-risk-facing-data-licensees) (S).
- *CV-Online Latvia v Melons* (CJEU C-762/19, 3 June 2021): extraction/re-utilisation of a substantial part by a specialist search engine can be prohibited only "provided that they have the effect of depriving that person of income intended to enable him or her to redeem the cost of that investment" (para 37); a "fair balance" must be struck with users' and competitors' access to information (para 41), and "the main criterion for balancing the legitimate interests at stake must be the potential risk" to the investment (para 44). Commentators Husovec and Derclaye say detriment to investment is "now the centre of the inquiry into the infringement test" and claimants will have to prove it — [Kluwer Copyright Blog, 17 June 2021](https://legalblogs.wolterskluwer.com/copyright-blog/access-to-information-and-competition-concerns-enter-the-sui-generis-rights-infringement-test-the-cjeu-redefines-the-database-right/) (R); judgment text at [ICLR](https://www.iclr.co.uk/document/2021002793/casec76219/html) (S).

**Status of CJEU case law in the UK**
- CJEU decisions made after the end of the transition period (31 Dec 2020), such as *CV-Online* (June 2021), do not bind UK courts, which "may have regard" to them — [European Union (Withdrawal) Act 2018 s.6](https://www.legislation.gov.uk/ukpga/2018/16/section/6/data.htm?view=plain) (S); [Herbert Smith Freehills Kramer note on interpretation rules](https://www.hsfkramer.com/ja/notes/litigation/2024-09/retained-eu-law-%28or--assimilated-law-%29--new-rules-on-interpretation-and-new-reference-procedures-from-1-october) (S).
- Pre-2021 CJEU decisions (BHB, Fixtures Marketing, Football Dataco, Ryanair) remain binding on lower UK courts as retained/assimilated case law; the Supreme Court and Court of Appeal can depart from them when it appears right to do so. Sources disagree on whether the reformulated departure test in s.6 of the Retained EU Law (Revocation and Reform) Act 2023 has been commenced — [Macfarlanes](https://www.macfarlanes.com/what-we-think/in-depth/2023/retained-eu-law-act-receives-royal-assent) (S); [Gowling WLG, "Uncertainty over legal certainty"](https://gowlingwlg.com/en-gb/insights-resources/articles/2024/uncertainty-over-legal-certainty) (S); contrast [Osborne Clarke](https://osborneclarke.com/node/23997) (S).

### Inferences
- The fixture-list cases do not help a taker of career data. Fixtures were unprotected because the leagues *created* them. Career histories, squads and managerial spells are pre-existing facts that a compiler *obtains and verifies*, which is exactly what the Court of Appeal protected in *Stan James*. A commercial football database built by a UK or EEA maker through paid collection and checking should be assumed to carry database right.
- "Is a few thousand players substantial?" has no bright-line answer. Quantitatively, a few thousand out of several hundred thousand player records is a small share. Qualitatively, the question is the investment behind the records taken, and *Stan James* shows a thin slice (goals only) can be substantial where it cost real money to obtain reliably. Career spans for famous players are cheap to obtain per record, which points toward insubstantial; but they are also what a paid provider spends on verifying. Separately, pulling small amounts repeatedly and systematically until they add up is caught by Art 7(5)/reg 16(2). A solicitor's view is warranted before relying on "insubstantial part".
- Geography cuts in a complicated way for a UK studio selling worldwide:
  - UK-made database (for example a UK provider's): UK right applies; no new EU right for content made after 2020.
  - EEA-made database (for example a German or Dutch site or API): EU right applies; in the UK only the pre-2021 database right continues. A database updated continuously since 2021 by an EEA maker has an unclear UK position.
  - US-made database: no database right in the UK or EU; contract and (thin) copyright only.
  - Because the app is distributed to EU users, shipping a dataset that embodies a substantial part of an EEA-made database is arguably "re-utilisation" targeted at the EU public under *Sportradar* (C-173/11), wherever the studio or its servers sit.
- Provenance is the practical defence. The right attaches to taking from a particular database, not to the fact. The same fact sourced from an open or unprotected source is free. Keeping per-fact source records lets the studio show where each fact came from.
- A US site that republishes data licensed from a UK/EEA provider may be a conduit for that provider's database right ("Site's Data Providers" in Sports Reference's terms hints at this). Scraping the US site does not necessarily launder the right.
- *CV-Online* helps defendants in the EU (a trivia game does not obviously stop a stats provider recouping its investment, since it is not a substitute product), but UK courts need not follow it, so the older, stricter BHB/Stan James approach is the safer assumption for UK exposure.

### Gaps
- No UK or CJEU database-right judgment from 2022-2026 was found in two targeted searches; I cannot say none exists. The last decisions located are *77m* (2019) and *CV-Online* (2021). No UK case applying or rejecting *CV-Online* was found.
- No decided case was found on database right in historical career/biographical football data, or on a quiz or game as the infringing use. The football cases concern fixtures and live match data used by betting and media companies.
- Whether a game that shows facts one question at a time "re-utilises" a substantial part (as opposed to bundling the data in the app binary, which more clearly makes it available) is untested.
- Regs 12-17 and 19-20 of SI 1997/3032 and the Directive articles were not re-read in this session.
- Current commencement status of REUL Act 2023 s.6 is disputed between sources and was not resolved.

---

## 3. Contract: website terms and API terms

### Takeaway
API terms accepted at sign-up are ordinary binding contracts, and their restrictions on storage, commercial use and redistribution are enforceable regardless of whether the data is protected by any IP right (*Ryanair*). Browse-only website terms are weaker: enforceability depends on notice and assent, there is no settled UK authority for automated scrapers, and US courts have split. For a small developer the realistic consequences are key revocation, IP blocking, a cease-and-desist letter and an app-store complaint, with damages or an injunction to delete the data possible but rare.

### Cited Findings
- *Ryanair v PR Aviation*: where no copyright or database right subsists, the site owner may impose contractual limits on use of its data, subject to national law; such limits bind only contracting parties — [Pinsent Masons](https://www.pinsentmasons.com/out-law/news/website-operators-can-prohibit-screen-scraping-of-unprotected-data-via-terms-and-conditions-says-eu-court-in-ryanair-case) (S); [Kluwer Copyright Blog](https://legalblogs.wolterskluwer.com/copyright-blog/ryanair-ltd-v-pr-aviation-bv-contracts-rights-and-users-in-a-low-cost-database-law/) (S).
- UK browsewrap: commentary says it is "open to debate" whether a footer-linked set of terms binds a user absent actual or constructive notice, and the site owner would need compelling evidence; a UK scraping guide says it is not aware of a UK ruling settling how notice applies to an automated collector that never sees the link — [Lexology, "Web crawling and scraping data"](https://www.lexology.com/library/detail.aspx?g=ff2eaf8c-57bf-4f6c-b9c9-461d60fcd754) (S); [UK Data Services compliance guide 2026](https://ukdataservices.co.uk/blog/articles/web-scraping-compliance-uk-guide) (S, a commercial vendor's guide, low authority).
- *hiQ v LinkedIn* (N.D. Cal.): after the Ninth Circuit's ruling that scraping public pages was not "without authorization" under the CFAA, LinkedIn won summary judgment on breach of contract in November 2022; the case ended in December 2022 with a stipulated $500,000 judgment against hiQ, a permanent injunction and an order to delete scraped data and code — [Morgan Lewis](https://www.morganlewis.com/blogs/sourcingatmorganlewis/2022/12/linkedin-v-hiq-landmark-data-scraping-suit-provides-guidance-to-data-scrapers-and-web-operators) (S); [Proskauer](https://newmedialaw.proskauer.com/2022/12/08/hiq-and-linkedin-reach-proposed-settlement-in-landmark-scraping-case/) (S); [ZwillGen](https://www.zwillgen.com/alternative-data/hiq-v-linkedin-wrapped-up-web-scraping-lessons-learned/) (S).
- *Meta v Bright Data* (N.D. Cal., 23 Jan 2024): Meta's terms "do not apply to and prohibit Bright Data's scraping of publicly available data while logged off"; a logged-out scraper is a visitor, not a "user". Meta dismissed its remaining claim and waived appeal on 23 Feb 2024 — [TechCrunch, 24 Jan 2024](https://techcrunch.com/2024/01/24/court-rules-in-favor-of-a-web-scraper-bright-data-which-meta-had-used-and-then-sued) (S); [TechCrunch, 26 Feb 2024](https://techcrunch.com/2024/02/26/meta-drops-lawsuit-against-web-scraping-firm-bright-data-that-sold-millions-of-instagram-records/) (S); [Farella Braun + Martel](https://www.fbm.com/technology/publications/major-decision-affects-law-of-scraping-and-online-data-collection-meta-platforms-v-bright-data/) (S).
- *X Corp v Bright Data* (N.D. Cal., 9 May 2024): contract claims over scraping and selling public content dismissed as pre-empted by federal copyright law; a district-court ruling described by commentators as a novel, broad view — [Skadden](https://skadden.com/insights/publications/2024/05/district-court-adopts-broad-view) (S); [Davis Polk](https://www.davispolk.com/index%2ephp/insights/client-update/recent-district-court-decision-casts-doubt-terms-use-barring-data-scraping) (S).
- Example of website terms aimed at exactly this use: Sports Reference forbids, without written permission, automated access "in a manner that adversely impacts site performance", and forbids using "any statistics or data" to create a database or service that "competes with or constitutes a material substitute"; it states "you should not create websites or tools based on data you scrape", will block offending IPs, and quotes a $5,000 minimum for custom data — [Sports Reference](https://www.sports-reference.com/data_use.html) (R).
- Realistic remedies seen in the sources:
  - Account/key suspension: API-Football "may block any account in the event of non-payment, non-compliance with our regulations on the use of our data or these terms" — [API-Football terms](https://www.api-football.com/terms) (S).
  - Termination and indemnity: Sportmonks may terminate immediately for unlawful use or abuse (art 4.2, 8.1) and the user "shall be liable to Sportmonks for any direct or indirect loss, damage, and costs (including legal costs)" (art 4.7) — [Sportmonks Terms of Service](https://www.sportmonks.com/terms-of-service/) (R).
  - Data destruction with certification: Sportradar requires "destruction and sanitization of all data and databases" and written certification within 90 days of termination (s 7.4) — [Sportradar developer terms, last updated 13 Nov 2026](https://developer.sportradar.com/terms-and-conditions) (R).
  - Injunction, deletion and money judgment: *hiQ* (above); database-right liability for exceeding a licence: *77m* — [Pinsent Masons](https://www.pinsentmasons.com/out-law/news/ruling-flags-risk-facing-data-licensees) (S).
  - App-store lever: Apple guideline 5.2.2 says if an app "uses, accesses, monetizes access to, or displays content from a third-party service, ensure that you are specifically permitted to do so under the service's terms of use. Authorization must be provided upon request", and 5.2 says an app "may be removed" for using content without permission — [App Store Review Guidelines](https://developer.apple.com/app-store/review/guidelines/) (R). Google Play bars apps that infringe IP rights — [Google Play Intellectual Property policy](https://support.google.com/googleplay/android-developer/answer/9888072) (R).
- Governing law is the provider's, not the developer's: Sportmonks is Dutch law and courts (art 13); Sportradar's developer terms are New York law (s 16); API-Football's terms are French law — [Sportmonks](https://www.sportmonks.com/terms-of-service/) (R); [Sportradar](https://developer.sportradar.com/terms-and-conditions) (R); [API-Football](https://www.api-football.com/terms) (S).

### Inferences
- The strength order of contract risk is: signed/paid API agreement (clearly binding, identity known, logs exist) > free API key with click-accept terms (binding) > logged-in website account > logged-out scraping of a public site (weakest in contract, but still exposed to database right in the UK/EU, IP blocks, and any tort theories).
- Apple 5.2.2 converts a private contract breach into a distribution risk. A provider does not need to sue in France or the Netherlands; a complaint to Apple asking the developer to show authorisation is cheap and effective. This is probably the most realistic serious consequence for a small studio.
- A small developer using an API within its paid tier but outside the terms (for example, permanent storage where storage is prohibited) is easy to identify, because the provider holds the account, billing identity and request logs. A scraper is harder to identify but has no licence defence at all.
- If a contract forbids keeping data after termination, a quiz bank derived from that data is contractually dependent on the subscription continuing unless the terms carve out derived works.

### Gaps
- No English judgment was found deciding whether browse-only website terms bind a scraper. The general English rule that terms need reasonable notice before or at contracting is hornbook law but was not sourced here.
- No reported UK case was found of a sports-data provider suing a small app developer for breach of API terms; the consequence ranking is inferred from terms and from larger disputes.
- The Ryanair scraping litigation in other courts (Ireland, US) was named in the brief but not researched.
- Computer Misuse Act 1990 exposure for scraping that bypasses technical blocks was not researched.

---

## 4. API licence patterns in published sports-data terms

### Takeaway
Published terms differ sharply on the one point that matters most to a stored quiz bank: whether data may be kept in the developer's own database and whether anything survives termination. TheSportsDB expressly permits local storage and commercial apps on a named plan; Sportmonks' published terms prohibit storage without written consent and, read literally, limit use to non-commercial purposes; Sportradar's self-serve terms are a non-commercial trial with destruction on termination. API-Football's terms, the provider this pipeline currently targets, could not be opened, so its storage and derived-data position is unverified.

### Cited Findings

**TheSportsDB** (terms headed "Last updated: 04/12/2026"; a search-engine extract showed an earlier "01/07/2025" version) — [TheSportsDB Terms of use](https://www.thesportsdb.com/docs_terms_of_use.php) (R)
- Content use: "You can scrape, copy and modify content returned from the API using the official end points... Please do not scrape our website."
- Local caching: "You may import data from our official API endpoints and store it locally, including in your application's database or cache... Your use of cached data is subject to the same subscription plan, image licensing and third-party rights requirements".
- Free tier: for developing and testing; "Publishing an app that uses the API on an app store requires the paid plan appropriate to the app's use."
- Commercial: "Commercial apps and services that use TheSportsDB API data require a Small Business subscription... $20 per month. Commercial use includes apps with paid downloads, subscriptions or memberships, in-app purchases, advertising or sponsorship."
- Attribution: "We do not require attribution for TheSportsDB API data, but we appreciate a credit".
- Third-party rights: "You cannot use third-party content in the API unless you have the owner's permission or are legally permitted to do so"; a Creative Commons flag "does not clear third-party trademark, privacy or publicity rights, or imply endorsement by a team, league or athlete"; artwork marked unknown "must not be used in app store submissions or publicly".
- Resale: "You cannot resell our API in any way without specific permission."
- No clause on deleting data at termination was present in the page text.
- The operator is "TheDataDB Ltd".

**Sportmonks** (undated; footer ©2026) — [Sportmonks Terms of Service](https://www.sportmonks.com/terms-of-service/) (R, read twice; quotes as rendered by the fetch tool and worth confirming on the page)
- Art 6.1: the Sportmonks database is its intellectual property.
- Art 6.2: "Reproduction, transfer, distribution, or storage of Sportmonks' services or data is prohibited" without prior written consent, including redistribution through APIs and MCP servers.
- Art 6.3: "Use of data and/or other materials from Sportmonks is permitted only for personal and non-commercial purposes."
- Art 5.4: "Reselling the data without Sportmonks' prior consent is prohibited." Art 5.6: data and services "may only be used by the User for a single domain."
- Art 6.4/6.6: logos, profile pictures and videos belong to third parties; the user must obtain rights and credit owners.
- No clause on deletion at termination; governed by Dutch law (art 13).

**Sportradar** (developer portal terms, "Last Updated: November 13, 2026") — [Sportradar Terms and Conditions](https://developer.sportradar.com/terms-and-conditions) (R)
- Trial is "non-commercial use of the Service provided by the Company to prospective customers" (s 1.14); "Customer is not authorized, and agrees not to, use the Products in connection with any commercial use" (s 3.1).
- No copying, modifying or making derivative works of the Products (s 2.2(i)); may not remove notices or attributions (s 2.2(v)).
- Display requirement: "include on the Properties a 'powered by Sportradar' logo" (s 2.12), plus a trademark disclaimer in the customer's own terms (s 2.9.1).
- Termination: "destruction and sanitization of all data and databases", with written certification within 90 days (s 7.4).
- No use "in a betting, gaming, gambling, or wagering capacity" without written approval (s 8, s 2.10). New York law (s 16).

**API-Football / API-Sports** — [API-Football terms](https://www.api-football.com/terms) (S only; the page sits behind a bot-verification wall and returned 403 to every method tried)
- Some sports data "may be subject to intellectual property rights or commercial restrictions imposed by third parties, including leagues, federations, or event organizers", and the user "is responsible for verifying and obtaining any necessary authorizations or licenses before using or publishing that data."
- May block an account for "non-compliance with our regulations on the use of our data or these terms of use".
- Disclaims liability for losses from use or termination of the service; French law governs.

**football-data.org** — [General Terms and Conditions](https://api.football-data.org/register) (S only; the URL returned 404 when opened); [API policies](https://docs.football-data.org/general/v4/policies.html) (R)
- Terms show "last updated: June 1, 2018". Clause 7.1 requires the attribution "Football data provided by the Football-Data.org API" in the app or website.
- The policies page covers rate limits only: 100 requests per 24 hours unauthenticated, 10 requests/minute on the free plan, 30 and 60 on paid plans.

**Other providers seen in passing**
- FootyStats: API data may be retrieved and stored in your own database; reselling or redistributing raw API data is not permitted — [FootyStats API FAQ](https://footystats.org/api/documentations/faq) (S).
- TheStatsAPI: bars caching or storing data beyond what is reasonably necessary to operate the application, and bulk redistribution as a dataset — [TheStatsAPI terms](https://www.thestatsapi.com/terms) (S).

**Which clauses matter for stored, derived quiz questions**
- Apple requires that the app be "specifically permitted" to use a third-party service's content under that service's terms, with authorisation on request — [Apple guideline 5.2.2](https://developer.apple.com/app-store/review/guidelines/) (R).

### Inferences
- For a game whose asset is a permanent bank of derived facts, the clauses to check in order are: (1) is commercial use allowed on the plan held; (2) is local/permanent storage allowed, or only caching "as necessary"; (3) is there a delete-on-termination clause, and does it reach derived data; (4) are "derivative works" or "derived data" defined and restricted; (5) is the app a "redistribution" of the data (bundling the dataset in the app binary looks more like redistribution than serving questions from a server); (6) attribution or logo display duties; (7) single-domain or single-property limits; (8) governing law.
- Of the terms actually read, only TheSportsDB's grants storage and commercial app use in clear words at a published price, and it has no delete-on-termination clause. Its data is community-contributed, so accuracy and its own upstream provenance are separate questions.
- Sportmonks' art 6.2 and 6.3, taken literally, make a commercial app with a stored question bank a breach unless written consent is obtained. The literal "personal and non-commercial" wording sits oddly with a company that sells commercial plans, so the practical answer is to get written consent or a plan-specific licence by email before relying on it.
- Sportradar's self-serve terms are unusable for this purpose; a commercial Sportradar licence is a negotiated enterprise contract.
- Nearly every provider pushes third-party rights (league, player, logo) back onto the developer. A paid API licence clears the provider's own database right and contract, not league or player claims.
- No provider's terms read here expressly address "facts learned from the API and re-expressed as quiz questions". That silence is a reason to ask each shortlisted provider in writing, and to keep the reply.

### Gaps
- API-Football's full terms (storage, caching, derived data, termination, commercial use by plan) could not be read. This is the most important unanswered item because the pipeline already has an API-Football adapter. Someone should open the terms in a normal browser, save a dated copy, and if storage is not expressly permitted, ask API-Sports in writing.
- football-data.org's full terms could not be read; only the 2018 date and the attribution clause are confirmed, and only from a search extract.
- TheSportsDB date "04/12/2026" is ambiguous (4 December or 12 April); either way the terms were revised in 2026 and differ from older third-party descriptions.
- Sportmonks quotes came through a summarising fetch tool that limits quotation length; the full sub-clauses were not seen verbatim.
- Stats Perform/Opta, Transfermarkt, Soccerway and SportsDataIO terms were not read.

---

## 5. Open licences (CC0, CC BY-SA 4.0, ODbL, CC BY-NC)

### Takeaway
CC0 data (Wikidata) carries no attribution or share-alike duty and is the cleanest source for a commercial game. CC BY-SA and ODbL duties bite when a substantial portion of a licensed database is reused: under CC BY-SA 4.0 the game's own database can become share-alike "adapted material" (the database, not its individual contents), and under ODbL a derived question database that is publicly used must itself be offered under ODbL. Bare facts that attract no copyright or database right fall outside CC licences altogether, but relying on that for bulk extraction from Wikipedia is an unsettled judgment call.

### Cited Findings
- Wikidata: "All structured data in the main, property and lexeme namespaces is made available under the Creative Commons CC0 License"; text in other namespaces is CC BY-SA 4.0 — [Wikidata:Licensing](https://www.wikidata.org/wiki/Wikidata:Licensing) (S).
- CC0 waives copyright and related rights, expressly including database rights, to the extent the affirmer holds them; it does not waive trade mark or patent rights and gives no warranty about third-party rights — [CC0 1.0 legal code](https://creativecommons.org/publicdomain/zero/1.0/legalcode) (NR).
- Wikidata's community asks for, but does not require, attribution — [Wikidata:Licensing and related discussion](https://www.wikidata.org/wiki/User:Lydia_Pintscher_%28WMDE%29/CC-0) (S).
- Informal concern on OpenStreetMap lists that CC0 cannot clear database rights belonging to third parties whose data was imported into Wikidata, so some Wikidata content may not be clean in the EU/UK — [OSM-talk, Nov 2017](https://lists.openstreetmap.org/pipermail/talk/2017-November/079496.html) (S, mailing-list opinion, not authority).
- Wikipedia text is under CC BY-SA (and GFDL for older content); the two duties are attribution and share-alike — [Wikimedia license information](https://download.wikipedia.com/legal.html) (S, shows 3.0; Wikimedia moved to CC BY-SA 4.0 in 2023 per its [Terms of Use](https://foundation.wikimedia.org/wiki/Policy:Terms_of_Use), NR); [Phabricator T193728](https://phabricator.wikimedia.org/T193728) (S).
- CC 4.0 and database rights — [Creative Commons wiki, "4.0/Sui generis database rights"](https://wiki.creativecommons.org/4.0/Sui_generis_database_rights) (R):
  - 4.0 licences cover sui generis database rights (SGDR) alongside copyright; earlier versions did not.
  - Attribution applies when all or a substantial portion of the contents is publicly shared.
  - "Adapted Material is created when all or a substantial portion of the database contents is extracted and reused" in a database in which the reuser has SGDR; under ShareAlike the reuser must share alike "your rights to that other database (but not the database contents)".
  - Taking one element does not involve a substantial portion and needs no SGDR permission; a report that summarises contents without republishing the elements does not depend on database rights.
  - If a database has no SGDR, only copyright matters; if there is no copyright either, it may be used without restriction under the CC licence.
  - Under NonCommercial licences, extraction and reuse must be non-commercial where SGDR applies.
- The corresponding licence text is s 4 of the legal code, and attribution may be given "in any reasonable manner based on the medium, means, and context" (s 3(a)(2)) — [CC BY-SA 4.0 legal code](https://creativecommons.org/licenses/by-sa/4.0/legalcode) (NR).
- Wikimedia's own legal note: facts are unprotected; keep extraction "to a minimum" and limited to unprotected material such as facts and short phrases; the EU right protects only EEA makers — [Wikilegal/Database Rights](https://meta.wikimedia.org/wiki/Wikilegal/Database_Rights) (R).
- ODbL — [ODbL 1.0 text](https://opendatacommons.org/licenses/odbl/1-0/) (NR for the clause text); community readings at [OSM wiki, Open Data License/Use Cases](https://wiki.openstreetmap.org/wiki/Open_Data_License/Use_Cases) (S) and [OSM legal-talk](https://lists.openstreetmap.org/pipermail/legal-talk/2009-March/002201.html) (S):
  - Share-alike attaches to a "Derivative Database", and is triggered when it, or a "Produced Work" made from it, is publicly used.
  - A Produced Work needs a notice saying it was made from the ODbL database (s 4.3) but need not itself be share-alike.
  - A "Collective Database" that merely sits alongside ODbL data does not make the other data ODbL.
  - ODbL is drafted to operate as a contract as well as a licence of copyright and database right, so it purports to bind even where no IP right exists (s 2.1, NR).
- Attribution in a mobile app, as providers describe it: football-data.org prescribes a fixed credit line in the app or website (clause 7.1) — [football-data.org terms](https://api.football-data.org/register) (S); TheSportsDB advises "Make credits accessible in your app" and keeping an item-by-item record of source, creator, licence and version — [TheSportsDB terms](https://www.thesportsdb.com/docs_terms_of_use.php) (R); Sportradar requires an on-screen "powered by" logo — [Sportradar terms](https://developer.sportradar.com/terms-and-conditions) (R).

### Inferences
- Wikidata (CC0) is the lowest-obligation source: no attribution, no share-alike, commercial use allowed. A voluntary "Data from Wikidata" credit costs nothing and is good practice. Residual risk is data quality and the theoretical third-party-rights point, not licence compliance.
- Can share-alike attach to the game's question database? Under CC BY-SA 4.0, yes in principle, but only if (a) a substantial portion of a database's contents is taken and (b) the source actually has copyright or SGDR in what was taken. The Wikimedia Foundation is a US entity, so on the reg 18 / Art 11 analysis Wikipedia as a whole probably has no UK/EU database right; what remains is copyright in prose and possibly in the selection/arrangement of particular tables. Extracting bare facts (club, years) and re-expressing them arguably needs no licence at all. This is a reasoned position, not a decided one, and the more of Wikipedia's structure and wording is copied, the weaker it gets.
- If share-alike did attach under CC BY-SA 4.0, it attaches to the studio's rights in the database, not to the app's code or art, and does not make individual facts proprietary to anyone. The practical cost would be having to let others reuse the question database under CC BY-SA.
- ODbL is stricter for this use case: a question bank built from an ODbL dataset is a Derivative Database, shipping it in a public app is public use, and the studio would have to offer that database (or a method of recreating it) under ODbL. The game UI would be a Produced Work needing a notice. An ODbL source therefore means accepting an open question database.
- CC BY-NC sources are not usable in a commercial app (ads, IAP or paid download all make it commercial). The argument that bare facts need no licence applies here too, but deliberately mining an NC-licensed dataset for a commercial product invites a dispute for little gain.
- Attribution in practice: a "Credits / Data sources" screen reachable from Settings, naming each source, its licence and a link, plus the same in the store listing or website, satisfies the "reasonable manner" standard for a medium where per-question credits are impractical. Where a provider prescribes exact wording or a logo, use it verbatim.

### Gaps
- No case law was found on whether share-alike binds a database of facts extracted from Wikipedia, or on CC BY-SA/ODbL enforcement against a game.
- The CC0, CC BY-SA 4.0 and ODbL legal texts and Wikimedia's current Terms of Use were not re-read in this session.
- Whether individual Wikipedia editors or WikiProjects in the UK/EEA could claim database right in career-statistics tables was not found addressed anywhere.
- Licences of specific open football datasets (for example openfootball, RSSSF, Kaggle sets, StatsBomb open data) were outside this task and not checked.

---

## 6. Names and likeness: passing off, data protection, group licensing, publicity rights, store rules

### Takeaway
Using real players' names and career facts as text in quiz questions, with no photos, badges or implied endorsement, is low-risk under UK passing-off law (there is no image right as such) and is supported in the US by the fantasy-sports decisions. Player names and career facts are personal data under UK GDPR, so the studio needs a lawful basis (legitimate interests) and a privacy notice, but the long-threatened Project Red Card claims were aimed at betting and data companies and, per a May 2026 law-firm note, were never filed. App-store rules bite on logos, photos, and trade marks in names and metadata rather than on names in question text.

### Cited Findings

**UK passing off and image rights**
- English law has no free-standing image right; public figures rely on passing off, which needs goodwill, a misrepresentation (for example of endorsement) and damage — [HMRC Capital Gains Manual CG68455](https://gov.uk/hmrc-internal-manuals/capital-gains-manual/cg68455) (S); *Fenty v Arcadia* [2015] EWCA Civ 3 — [judgment](https://www.judiciary.uk/wp-content/uploads/2015/01/fenty-others-v-arcadia-others1.pdf) (S).
- *Irvine v Talksport*: a doctored photo implying a racing driver endorsed a radio station was actionable false endorsement; no common field of activity is needed — [5RB](https://www.5rb.com/?p=5278) (S).

**Data protection and Project Red Card**
- Performance data such as appearances and goals "clearly relates to identifiable players and therefore falls within the definition of personal data under the GDPR"; public availability does not change that but weighs in a legitimate-interests assessment ("the extent to which it is in the public domain"). Media organisations may rely on the journalism exemption; others must show lawful processing. Special category data (health, biometric, racial) is prohibited unless an Article 9 condition applies — [CMS, "The future of sports data: Project Red Card and performance data", 26 Aug 2021](https://cms.law/en/gbr/legal-updates/the-future-of-sports-data-project-red-card-and-performance-data) (R).
- Project Red Card is led by the Global Sports Data and Technology Group (Russell Slade, Jason Dunlop), based on UK GDPR/DPA 2018, and targeted betting, gaming and data-processing companies; reports give about 850 players, letters before action to 17 firms and about 150 prospective defendants — [Farrer & Co](https://www.farrer.co.uk/news-and-insights/project-red-card/) (S); [DAC Beachcroft](https://www.dacbeachcroft.com/en/What-we-think/Sports-data-mining-Project-Red-Card) (S); [Computer Weekly](https://www.computerweekly.com/news/366622859/Footballers-object-to-processing-of-performance-data) (S). Other reports give "over 1,400" sportspeople and "over £400m" — [Gambling Insider](https://www.gamblinginsider.com/?p=54550) (S).
- Status in 2026: Lewis Silkin (28 May 2026) says Project Red Card "never ended up filing claims, but showed the potential impact of collective action" — [Lewis Silkin, "Wearable technology in elite sport"](https://www.lewissilkin.com/insights/2026/05/28/wearable-technology-in-elite-sport-legal-considerations) (S). A 2026 academic article says the matter "remains at the pre-litigation stage" with no formal proceedings — [Springer, s10991-026-09418-3](https://link.springer.com/article/10.1007/s10991-026-09418-3) (S). Contradicted by [Livida, March 2026](https://livida.com/en/project-red-card-the-fight-for-footballers-data-rights/) (S), which describes the litigation as ongoing; that source is weaker and no court filing was found.
- Damages hurdle: commentators tied the claims' viability to *Lloyd v Google*, where the question was whether "loss of control" of data alone supports damages — [CMS](https://cms.law/en/gbr/legal-updates/the-future-of-sports-data-project-red-card-and-performance-data) (R). The Supreme Court decided *Lloyd v Google* [2021] UKSC 50 against the claimant in November 2021 — [UK Supreme Court case page](https://www.supremecourt.uk/cases/uksc-2019-0213) (NR).
- FIFPRO has published guidelines on the collection, storage and use of player data — [Legal 500](https://www.legal500.com/intelligence/global/privacy/the-international-federation-of-footballers'-unions-fifpro-has-provided-guidelines-which-finally-addresses-the-collection-storage-and-use-of-player-data) (S).

**Group licensing of names in games**
- FIFPRO Commercial Enterprises B.V. pools mandates from national unions to license active players' names and likenesses collectively for digital entertainment — [FIFPRO Commercial](https://www.fifpro.org/who-we-are/commercial) (S). Konami's renewed deal covers name, image and likeness of players from nearly 60 markets — [FIFPRO, July 2025](https://fifpro.org/en/articles/2025/07/fifpro-and-konami-extend-e-football-agreement-renewing-commitment-to-innovation-and-welfare) (S).
- Ibrahimovic and Bale publicly questioned in 2020 whether FIFPRO could license their likeness to EA; EA also takes rights through clubs and competitions — [Freshfields](https://technologyquotient.freshfields.com/post/102gpgj/foul-play-ibrahimovic-and-the-role-of-digital-likeness-in-sports-video-games) (S); [Freeths](https://www.freeths.co.uk/2021/05/27/zlatan-fires-shots-at-ea-games-and-fifapro-drawing-attention-to-the-world-of-image-rights) (S).

**US right of publicity**
- *C.B.C. Distribution v MLB Advanced Media* (8th Cir. 2007): a fantasy operator's unlicensed use of players' names and statistics was protected; "the players' right of publicity must give way to CBC's First Amendment right"; cert. denied 2008 — [opinion](https://ecf.ca8.uscourts.gov/opndir/07/10/063357P.pdf) (S); [Loeb](https://www.loeb.com/zh-hans/insights/publications/2007/10/cbc-distribution--marketing-inc-v-major-league-b__) (S).
- *Daniels v FanDuel* (Indiana Supreme Court 2018, answering the 7th Circuit): Indiana's statutory newsworthiness exception covers fantasy operators' use of college players' names, pictures and statistics — [Indiana Supreme Court](https://law.justia.com/cases/indiana/supreme-court/2018/18s-cq-134.html) (S); [7th Cir.](https://law.justia.com/cases/federal/appellate-courts/ca7/17-3051/17-3051-2018-11-29.html) (S); [O'Melveny](https://www.omm.com/insights/alerts-publications/murphy-and-athletes-publicity-rights/) (S).
- Counter-current: in *Hart v Electronic Arts* (3d Cir. 2013) a realistic avatar of a college athlete in a video game was not transformative and not shielded; circuits use at least three different tests and the line "remains muddled" — [Cardozo AELJ article](https://cardozoaelj.com/wp-content/uploads/2020/02/CONRAD_ARTICLE.pdf) (S); [Crowell](https://www.crowell.com/en/insights/client-alerts/sports-stars-take-on-video-game-makers-right-of-publicity-or-first-amendment-the-supreme-court-may-decide) (S).

**App store rules**
- Apple 5.2.1: "Don't use protected third-party material such as trademarks, copyrighted works, or patented ideas in your app without permission, and don't include misleading, false, or copycat representations, names, or metadata". 2.3.7: do not pack metadata "with trademarked terms, popular app names". 4.1(c): no use of "another developer's icon, brand, or product name in your app's icon or name". 2.3.9: secure rights to all materials in icons, screenshots and previews — [App Store Review Guidelines](https://developer.apple.com/app-store/review/guidelines/) (R). The retrieved text contains no rule on real people's names in gameplay.
- Google Play: no apps that infringe IP; listed examples of copyright violations include "College and professional sports team logos" and "Professional images of public figures"; trade mark infringement is unauthorised use "likely to cause confusion" as to source — [Google Play Intellectual Property policy](https://support.google.com/googleplay/android-developer/answer/9888072) (R).

**How existing quiz apps handle it (anecdotal)**
- Logo-quiz listings on Google Play carry notices that logos are trade marks of their owners; one developer says it omitted some English clubs because of strict rights enforcement and claims fair use for low-resolution logos — [Football Clubs Logo Quiz listing mirror](https://soccer-logos-quiz.andro.io/) (S); [Play listing](https://play.google.com/store/apps/details?id=com.mtapps.quiz.football_clubs_quiz&hl=en_US) (S).
- One developer reported three quiz apps removed from Google Play, including one with "FIFA" in the title, and suspected a trade mark complaint — [Solar2D forum](https://forums.solar2d.com/t/google-play-account-terminated/326400) (S, self-reported and old).

### Inferences
- Text-only use of names in questions and answers does not misrepresent endorsement, so passing off is unlikely. Risk rises if a named player's name or face is used in the app icon, store screenshots, ads, or anything that reads as "featuring X".
- UK GDPR applies to the studio as a controller of living players' data. The sensible posture: document a short legitimate-interests assessment (public career facts, low intrusion, expected use), list the processing in the privacy policy, pay the ICO data protection fee if not exempt, and be ready to handle an objection or correction request. Avoid injury/health, ethnicity, religion and criminal-record facts, which are special-category or similarly sensitive. Whether the "special purposes" exemption covers a quiz game is doubtful and should not be relied on.
- Project Red Card is a weak threat to a quiz game: its targets were companies monetising granular performance and tracking data for betting; it has produced no judgment in five-plus years; and *Lloyd v Google* makes mass claims for mere loss of control difficult. It still matters as a signal that players' representatives regard data about them as theirs to license.
- FIFPRO licences are bought for likeness-heavy simulations. No source found suggests text-only trivia apps take or need one. The existence of a licensing market does not itself create a legal right in the UK to stop factual text use of a name.
- For the US market, *C.B.C.* and *Daniels* concern a closely analogous product (a game built on names and factual records) and came out for the operator; *Hart* shows the risk begins when a product recreates the person's likeness. Trivia about historical facts sits on the *C.B.C.* side. Publicity law is state law and varies.
- Other countries the app reaches (for example Germany, France, Brazil) have stronger personality rights than the UK. A text-only factual quiz is still at the low end, but this was not researched.

### Gaps
- No case was found, in the UK or US, about a trivia or quiz product's use of athletes' names; the position is inferred from fantasy-sports, video-game and endorsement cases.
- No source was found on PFA (as distinct from FIFPRO) group licensing terms or on whether the PFA has ever challenged a quiz product.
- Project Red Card status rests on one law-firm aside and one unread academic article against one contrary blog; no primary statement from GSDT and no court record was found.
- Google Play's Impersonation policy text and Apple guideline text after 5.2.5 were not retrieved.
- The UK Data (Use and Access) Act 2025's effect on legitimate interests, and ICO guidance specific to public-figure data, were not researched.
- Personality-rights law outside the UK and US was not researched.

---

## 7. Trade marks: club and competition names

### Takeaway
Referring to clubs and competitions by name inside questions is referential use that trade mark law tolerates when done honestly; the exposure is in the app's name, icon, screenshots, keywords and advertising, where a club, league or FIFA mark can suggest an official or licensed product and where both stores have their own rules. Disclaimers help with perception but did not save the defendant in the leading football case.

### Cited Findings
- Statutory limit: a registered mark is not infringed by use of signs that are descriptive of characteristics of goods or services, or by use of the mark to identify or refer to the proprietor's own goods or services, provided the use accords with honest practices in industrial or commercial matters — [Trade Marks Act 1994 s.11(2)](https://www.legislation.gov.uk/ukpga/1994/26/section/11) (S for the older wording and the honest-practices proviso; the current post-2019 wording of s.11(2)(c) is NR).
- The honest-practices defence is fact-sensitive and can fail: a 2026 note on *Banham Patent Locks v Rogers* reports it was unavailable where the advertised service itself involved infringement — [Lewis Silkin, 14 April 2026](https://www.lewissilkin.com/insights/2026/04/14/on-your-marks-defence-of-honest-commercial-practices-is-inapplicable-where-trade-102mpkj) (S).
- *Arsenal v Reed* (CJEU C-206/01): a stallholder sold unofficial Arsenal-branded goods with notices that they were not official and argued the marks were badges of allegiance, not origin; the case went to the CJEU on whether such use infringes — [CJEU press release](https://curia.europa.eu/en/actu/communiques/cp02/info/cp0242en.htm) (S); [CITMA, "Badge of origin or mark of allegiance?"](https://citma.shorthandstories.com/multi-issue-magazine-fashion/with-our-blogs/football-clubs-and-trade-marks-badge-of-origin-or-mark-of-allegiance/index.html) (S). The outcome was that the use was held to infringe despite the disclaimers (CJEU 2002; Court of Appeal 2003) — established knowledge, NR.
- Club names that are place names are weak marks alone: Liverpool FC failed to register "LIVERPOOL" for certain goods and services because of its geographical significance — [A&O Shearman, "IP Rights in Football: Avoiding an own-goal"](https://www.aoshearman.com/en/insights/ip-rights-in-football-avoiding-an-own-goal) (S).
- The Premier League holds registrations for its name and logo and enforces them internationally — [Justia, US Reg. No. 5577934](https://trademarks.justia.com/869/13/premier-86913385.html) (S); [WIPR, "Premier League keeps TM in play"](https://www.worldipreview.com/trademark/premier-league-keeps-tm-in-play) (S).
- Store rules on names and metadata: Apple 5.2.1, 2.3.7 and 4.1(c); Google's trade mark policy turns on likelihood of confusion — [Apple](https://developer.apple.com/app-store/review/guidelines/) (R); [Google Play](https://support.google.com/googleplay/android-developer/answer/9888072) (R).
- Anecdote of a quiz app with "FIFA" in its title being removed from Google Play — [Solar2D forum](https://forums.solar2d.com/t/google-play-account-terminated/326400) (S, self-reported).

### Inferences
- In-question use ("Which clubs has X played for?" → "Arsenal", "Chelsea") uses the names to refer to the real clubs, not to brand the game. It is hard to see as use "in relation to" the studio's goods, and it would in any case fall within referential/descriptive use with honest practices.
- App title, icon, subtitle, keywords and ads are different: "Premier League Quiz", "Champions League Trivia" or "World Cup Quiz 2026" put a third party's registered mark in the trade-mark position. FIFA, UEFA and the Premier League are active enforcers, and a store takedown needs only a complaint, not a judgment. Generic descriptors ("football quiz", "top-flight", "English football") plus the game's own distinctive brand avoid this.
- Badges, kits, competition logos and official fonts are both copyright works and trade marks; the brief's text-only approach removes the largest single risk category that Google's policy calls out by name.
- A "not affiliated with or endorsed by any club, league or governing body" notice in the store description and About screen is standard and worth having, but *Arsenal v Reed* shows it is not a defence by itself.
- Competition nicknames and old competition names in questions ("First Division", "European Cup") are historical facts and carry the same low in-question risk.

### Gaps
- No decided case was found on club or competition names used descriptively in a quiz or trivia product, in any jurisdiction.
- FIFA's, UEFA's and the Premier League's own brand-use guidelines were not found or read; FIFA's tournament-specific guidelines (including for the 2026 World Cup) would be the document to check before any tournament-themed marketing.
- The current text of TMA 1994 s.11(2)(c) and the *Arsenal v Reed* outcome were not re-verified from primary sources in this session.
- US nominative fair use and EU trade mark positions were not separately researched.

---

## 8. Practical risk ranking of source types for this use

### Takeaway
Ranked from lowest to highest legal risk for a stored bank of derived quiz facts: CC0 open data; a paid API whose terms expressly allow storage and commercial apps; CC BY-SA sources used for facts only with attribution; share-alike database licences (ODbL) where an open question bank is acceptable; a paid API used outside its terms; and scraping a UK/EEA commercial database against its terms. Layered on every option are the same residual risks from player data protection and trade-mark use in marketing, which the choice of data source does not remove.

### Cited Findings
- CC0 structured data from Wikidata needs no attribution or share-alike — [Wikidata:Licensing](https://www.wikidata.org/wiki/Wikidata:Licensing) (S).
- A provider can expressly allow storage and commercial app use: TheSportsDB permits storing API data "in your application's database or cache" and commercial apps on its Small Business plan, with no attribution required — [TheSportsDB terms](https://www.thesportsdb.com/docs_terms_of_use.php) (R).
- A provider can expressly forbid it: Sportmonks prohibits "storage" without written consent and limits use to "personal and non-commercial purposes" in its published terms — [Sportmonks](https://www.sportmonks.com/terms-of-service/) (R); Sportradar's self-serve terms bar commercial use and require destruction on termination — [Sportradar](https://developer.sportradar.com/terms-and-conditions) (R).
- Paid APIs do not clear third-party rights: API-Football says the user must obtain "any necessary authorizations or licenses" from leagues and others — [API-Football terms](https://www.api-football.com/terms) (S); TheSportsDB says the same of third-party content — [TheSportsDB](https://www.thesportsdb.com/docs_terms_of_use.php) (R).
- Using licensed data beyond the licence is database-right infringement as well as breach of contract (*77m v Ordnance Survey*) — [Pinsent Masons](https://www.pinsentmasons.com/out-law/news/ruling-flags-risk-facing-data-licensees) (S).
- Football data collected by investment is protected by database right in England even though each item is a fact, and a thin slice can be a substantial part (*Football Dataco v Stan James/Sportradar*) — [[2013] EWCA Civ 27](https://caselaw.nationalarchives.gov.uk/ewca/civ/2013/27) (R).
- A US-made site has no UK/EU database right but restricts scraping and substitute databases by contract — [reg 18](https://www.legislation.gov.uk/uksi/1997/3032/regulation/18) (R); [Sports Reference](https://www.sports-reference.com/data_use.html) (R).
- Scraping against terms has ended in a money judgment, injunction and deletion order in the US (*hiQ*), though logged-out scraping of public pages has also been held outside the site's contract (*Meta v Bright Data*) — [Morgan Lewis](https://www.morganlewis.com/blogs/sourcingatmorganlewis/2022/12/linkedin-v-hiq-landmark-data-scraping-suit-provides-guidance-to-data-scrapers-and-web-operators) (S); [TechCrunch](https://techcrunch.com/2024/01/24/court-rules-in-favor-of-a-web-scraper-bright-data-which-meta-had-used-and-then-sued) (S).
- Apple can require proof that the app is "specifically permitted" to use a third-party service's content — [Apple 5.2.2](https://developer.apple.com/app-store/review/guidelines/) (R).
- Wikimedia's own advice for importing third-party data: prefer openly licensed content with a database-right waiver; otherwise avoid taking a substantial part, keep extraction minimal, and avoid bots on EEA/UK databases — [Wikilegal/Database Rights](https://meta.wikimedia.org/wiki/Wikilegal/Database_Rights) (R).

### Inferences
Ranking (lowest risk first), with the reason and the main residual exposure. This table is the researcher's synthesis, not a sourced finding.

| Rank | Source type | Why it sits here | Main residual exposure |
|---|---|---|---|
| 1 | CC0 open data (Wikidata) | No copyright, database-right or contract restriction asserted; no attribution or share-alike duty; storage and derivation unrestricted | Data quality; theoretical third-party rights in imported data; player data protection |
| 2 | Paid API used within terms that expressly allow storage and commercial apps | Clear contractual permission; provider's own database right licensed; can show authorisation to Apple | Terms can change; delete-on-termination clauses; third-party rights pushed onto developer; provider's own upstream provenance |
| 3 | CC BY-SA 4.0 (Wikipedia), facts only, with attribution | Facts are outside copyright; US maker so probably no UK/EU database right; attribution is easy | Unsettled whether bulk extraction of table structure triggers share-alike on the question database; do not copy prose |
| 4 | ODbL or other share-alike database licences | Lawful and commercial-friendly, but the derived question bank must be offered under the same licence when publicly used | Loss of exclusivity over the question database; notice duties |
| 5 | Paid or free API used outside its terms (storage where barred, commercial use on a non-commercial tier, keeping data after cancelling) | Clear breach of a binding contract by an identifiable account holder; if the provider is a UK/EEA maker, also database-right infringement (*77m*) | Key revocation, demand to delete, indemnity clauses, complaint to app stores, foreign governing law |
| 6 | Scraping a commercial site against its terms | No licence at all. If the maker is UK/EEA: database-right exposure on the *Stan James* reasoning plus contract. If the maker is US: contract and blocking only, with weaker enforceability when logged out | Injunction and deletion (*hiQ*), IP blocks, app-store complaint, joint liability reasoning; CC BY-NC data used commercially belongs in this tier too |

Further inferences:
- Within rank 6 the jurisdiction of the database maker matters more than the size of the take. Scraping a German or UK commercial football database is materially riskier than scraping a US one, because only the former carries database right in the studio's home market and in the EU.
- A hybrid is the defensible design: take the backbone of facts from CC0 (rank 1), use a properly licensed API (rank 2) for verification or gap-filling within its terms, record the source of every stored fact, and never let a restricted source be the only provenance for a fact that ships.
- Independent verification changes the legal character of a fact. A fact first seen in a restricted source but then confirmed and recorded from an open one is hard to characterise as extracted from the restricted database, though using a protected database systematically as the finding aid for what to look up is not risk-free.
- Things to take to a solicitor rather than decide in-house: (a) whether a planned extract from any UK/EEA commercial database is a "substantial part"; (b) any API contract where storage, derived data or termination is silent or adverse; (c) the UK GDPR legitimate-interests assessment and privacy notice for player data; (d) any app name, icon or campaign that uses a league, competition or club name; (e) whether bulk Wikipedia table extraction triggers share-alike.

### Gaps
- The ranking is a synthesis; no source ranks these options for a trivia game, and no enforcement statistics for small developers were found.
- API-Football, the source the pipeline already integrates, cannot be placed at rank 2 or rank 5 until its storage, commercial-use and termination terms are read.
- Likelihood of enforcement (as opposed to legal exposure) against a small studio is unknown; the only evidence is anecdotal store removals and litigation between much larger parties.
- Insurance, indemnities from providers, and limitation of liability were not researched.
