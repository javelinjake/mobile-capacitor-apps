import type { Migration } from './migrate'

/** The tables every project shares. No column is named after a source. */
export const ingestMigrations: Migration[] = [{
  id: 'ingest-001',
  statements: [
    `create table pipeline.source_records (
      source text not null,
      external_id text not null,
      kind text not null,
      payload jsonb not null,
      fetched_at timestamptz not null default now(),
      primary key (source, external_id)
    )`,
    `create table pipeline.source_facts (
      source text not null,
      subject_external_id text not null,
      relation text not null,
      object_external_id text not null,
      start_year int,
      end_year int,
      qualifiers jsonb not null default '{}',
      verdict text not null default 'asserts',
      source_url text,
      fetched_at timestamptz not null default now(),
      unique nulls not distinct (source, subject_external_id, relation, object_external_id, start_year)
    )`,
    `create table pipeline.entities (
      id text primary key,
      kind text not null,
      name text not null,
      aliases text[] not null default '{}',
      birth_date date,
      fame int,
      fame_source text,
      fame_override int check (fame_override between 1 and 100),
      meta jsonb not null default '{}',
      updated_at timestamptz not null default now()
    )`,
    `create table pipeline.entity_external_ids (
      source text not null,
      external_id text not null,
      entity_id text not null references pipeline.entities(id),
      primary key (source, external_id)
    )`,
    'create index on pipeline.entity_external_ids (entity_id)',
    `create table pipeline.match_review (
      source text not null,
      external_id text not null,
      candidate_id text references pipeline.entities(id),
      score numeric not null,
      status text not null default 'pending' check (status in ('pending', 'same', 'different')),
      primary key (source, external_id)
    )`,
    `create table pipeline.facts (
      id bigserial primary key,
      subject_id text not null references pipeline.entities(id),
      relation text not null,
      object_id text not null references pipeline.entities(id),
      start_year int,
      end_year int,
      qualifiers jsonb not null default '{}',
      source_count int not null default 0,
      status text not null default 'single' check (status in ('single', 'confirmed', 'conflict')),
      unique nulls not distinct (subject_id, relation, object_id, start_year)
    )`,
    'create index on pipeline.facts (relation, object_id)',
    'create index on pipeline.facts (relation, subject_id)',
    `create table pipeline.fact_claims (
      fact_id bigint not null references pipeline.facts(id) on delete cascade,
      source text not null,
      verdict text not null check (verdict in ('asserts', 'denies')),
      start_year int,
      end_year int,
      qualifiers jsonb not null default '{}',
      source_url text,
      fetched_at timestamptz not null default now(),
      primary key (fact_id, source)
    )`,
    `create table pipeline.fame_records (
      source text not null,
      entity_id text not null references pipeline.entities(id),
      raw numeric,
      fame int,
      fetched_at timestamptz not null default now(),
      primary key (source, entity_id)
    )`,
    `create table pipeline.pipeline_runs (
      id bigserial primary key,
      step text not null,
      source text,
      scope text,
      status text not null check (status in ('running', 'done', 'failed')),
      cursor jsonb,
      counts jsonb not null default '{}',
      error text,
      started_at timestamptz not null default now(),
      finished_at timestamptz
    )`,
  ],
}]
