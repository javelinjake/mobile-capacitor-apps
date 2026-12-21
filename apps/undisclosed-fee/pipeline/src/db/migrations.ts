import type { Migration } from '@ld/ingest'

/** The game's tables: hand-checked lists, questions and their answers, and matchdays. */
export const feeMigrations: Migration[] = [{
  id: 'fee-001',
  statements: [
    `create table pipeline.lists (
      id text primary key,
      title text not null,
      member_kind text not null,
      template_id text not null,
      subject text,
      topic text not null,
      source_url text not null,
      notes text,
      checked_on date
    )`,
    `create table pipeline.list_members (
      list_id text not null references pipeline.lists(id) on delete cascade,
      entity_id text not null references pipeline.entities(id),
      detail jsonb not null default '{}',
      primary key (list_id, entity_id)
    )`,
    `create table pipeline.questions (
      id text primary key,
      template_id text not null,
      slot_values jsonb not null,
      slot_entities text[] not null default '{}',
      prompt text not null,
      topic text not null,
      answer_kind text not null,
      difficulty text check (difficulty in ('easy', 'medium')),
      status text not null default 'draft' check (status in ('draft', 'flagged', 'approved', 'scheduled', 'used', 'rejected', 'retired')),
      decided_by text,
      list_based boolean not null default false,
      flags text[] not null default '{}',
      sources text[] not null default '{}',
      notes text,
      generated_at timestamptz not null default now(),
      checked_at timestamptz,
      unique (template_id, slot_values)
    )`,
    `create table pipeline.question_answers (
      question_id text not null references pipeline.questions(id) on delete cascade,
      entity_id text not null references pipeline.entities(id),
      fact_ids bigint[] not null default '{}',
      list_id text,
      backed_by text[] not null default '{}',
      verified boolean not null default false,
      relevance int check (relevance between 1 and 5),
      relevance_source text check (relevance_source in ('data', 'ai', 'manual', 'default')),
      share numeric,
      share_source text check (share_source in ('estimated', 'observed')),
      primary key (question_id, entity_id)
    )`,
    `create table pipeline.matchdays (
      day date primary key,
      question_ids text[] not null check (array_length(question_ids, 1) = 5)
    )`,
  ],
}, {
  id: 'fee-002',
  statements: [
    // An answer a person added, and why. A share a person set is pinned: no step recalculates it.
    'alter table pipeline.question_answers add column manual boolean not null default false',
    'alter table pipeline.question_answers add column note text',
    'alter table pipeline.question_answers drop constraint question_answers_share_source_check',
    `alter table pipeline.question_answers add constraint question_answers_share_source_check check (share_source in ('estimated', 'observed', 'manual'))`,
    // An answer the data gives that a person took out: it stays out when the question is refreshed.
    `create table pipeline.question_exclusions (
      question_id text not null references pipeline.questions(id) on delete cascade,
      entity_id text not null references pipeline.entities(id),
      reason text,
      at timestamptz not null default now(),
      primary key (question_id, entity_id)
    )`,
    // Every change a person makes, with what it replaced, so it can be undone.
    `create table pipeline.review_log (
      id bigserial primary key,
      at timestamptz not null default now(),
      kind text not null,
      target text not null,
      action text not null,
      summary text not null,
      before jsonb,
      after jsonb,
      undone_at timestamptz
    )`,
    'create index on pipeline.review_log (kind, target)',
  ],
}, {
  id: 'fee-003',
  // Any sport: a matchday's size is the edition's (the game checks it on import), and a sport's own content may say hard.
  statements: [
    'alter table pipeline.matchdays drop constraint matchdays_question_ids_check',
    'alter table pipeline.matchdays add constraint matchdays_question_ids_check check (array_length(question_ids, 1) >= 1)',
    'alter table pipeline.questions drop constraint questions_difficulty_check',
    `alter table pipeline.questions add constraint questions_difficulty_check check (difficulty in ('easy', 'medium', 'hard'))`,
  ],
}]
