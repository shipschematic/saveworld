-- SAVE THE WORLD — D1 initial model (ticket 12, spec §4.6/§4.7).
--
-- Relational mirror of the domain contract in src/domain/schemas.ts:
-- scalar/filterable fields are columns, attribution is flattened to
-- attr_* columns (preserved verbatim), and genuinely nested composites
-- and arrays (reported quantities, funding/money, key statistics,
-- documented response, links/programmes, decision history, id arrays)
-- are JSON TEXT. See worker/mapping.ts for the column-choice rationale.
-- Booleans are INTEGER 0/1. Dates are ISO-8601 TEXT as in the contract.

CREATE TABLE IF NOT EXISTS dataset_meta (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  kind TEXT NOT NULL,
  label TEXT NOT NULL,
  captured_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS crises (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  status TEXT NOT NULL,
  region_ids TEXT NOT NULL,
  countries TEXT NOT NULL,
  latitude REAL,
  longitude REAL,
  location_precision TEXT,
  location_label TEXT,
  started_at TEXT,
  last_significant_development_at TEXT,
  severity_level TEXT NOT NULL,
  severity_basis TEXT NOT NULL,
  severity_confidence TEXT NOT NULL,
  affected_people TEXT NOT NULL,
  key_statistics TEXT NOT NULL,
  editorial_featured INTEGER NOT NULL DEFAULT 0,
  publication_status TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  attr_source_ids TEXT NOT NULL,
  attr_published_at TEXT NOT NULL,
  attr_retrieved_at TEXT NOT NULL,
  attr_reviewed_at TEXT NOT NULL,
  attr_confidence TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS crisis_updates (
  id TEXT PRIMARY KEY,
  crisis_id TEXT NOT NULL REFERENCES crises(id),
  headline TEXT NOT NULL,
  description TEXT NOT NULL,
  development_at TEXT NOT NULL,
  publication_status TEXT NOT NULL,
  verification_status TEXT NOT NULL,
  attr_source_ids TEXT NOT NULL,
  attr_published_at TEXT NOT NULL,
  attr_retrieved_at TEXT NOT NULL,
  attr_reviewed_at TEXT NOT NULL,
  attr_confidence TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS needs (
  id TEXT PRIMARY KEY,
  crisis_id TEXT NOT NULL REFERENCES crises(id),
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  geographic_scope TEXT NOT NULL,
  urgency_level TEXT NOT NULL,
  response_phase TEXT NOT NULL,
  reported_quantity TEXT NOT NULL,
  reported_unmet_requirement TEXT NOT NULL,
  documented_response TEXT NOT NULL,
  attr_source_ids TEXT NOT NULL,
  attr_published_at TEXT NOT NULL,
  attr_retrieved_at TEXT NOT NULL,
  attr_reviewed_at TEXT NOT NULL,
  attr_confidence TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS organizations (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  organization_type TEXT NOT NULL,
  registration_jurisdiction TEXT,
  official_website_url TEXT NOT NULL,
  public_contact_email TEXT,
  geographic_operations TEXT NOT NULL,
  focus_areas TEXT NOT NULL,
  accountability_links TEXT NOT NULL,
  programmes TEXT NOT NULL,
  publication_status TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  attr_source_ids TEXT NOT NULL,
  attr_published_at TEXT NOT NULL,
  attr_retrieved_at TEXT NOT NULL,
  attr_reviewed_at TEXT NOT NULL,
  attr_confidence TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS trust_assessments (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id),
  classification TEXT NOT NULL,
  assessed_at TEXT NOT NULL,
  review_expires_at TEXT,
  evidence_ids TEXT NOT NULL,
  reviewer TEXT NOT NULL,
  explanation TEXT NOT NULL,
  decision_history TEXT NOT NULL,
  attr_source_ids TEXT NOT NULL,
  attr_published_at TEXT NOT NULL,
  attr_retrieved_at TEXT NOT NULL,
  attr_reviewed_at TEXT NOT NULL,
  attr_confidence TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS organization_crisis_relationships (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id),
  crisis_id TEXT NOT NULL REFERENCES crises(id),
  role TEXT NOT NULL,
  geographic_area TEXT NOT NULL,
  focus_areas TEXT NOT NULL,
  evidence_ids TEXT NOT NULL,
  status TEXT NOT NULL,
  last_confirmed_at TEXT NOT NULL,
  attr_source_ids TEXT NOT NULL,
  attr_published_at TEXT NOT NULL,
  attr_retrieved_at TEXT NOT NULL,
  attr_reviewed_at TEXT NOT NULL,
  attr_confidence TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS donation_appeals (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id),
  crisis_id TEXT REFERENCES crises(id),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  appeal_type TEXT NOT NULL,
  purpose TEXT NOT NULL,
  official_destination_url TEXT NOT NULL,
  destination_verification_status TEXT NOT NULL,
  destination_last_checked_at TEXT,
  status TEXT NOT NULL,
  processing_model TEXT NOT NULL,
  reporting_urls TEXT NOT NULL,
  funding TEXT NOT NULL,
  attr_source_ids TEXT NOT NULL,
  attr_published_at TEXT NOT NULL,
  attr_retrieved_at TEXT NOT NULL,
  attr_reviewed_at TEXT NOT NULL,
  attr_confidence TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS opportunities (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  organization_id TEXT NOT NULL REFERENCES organizations(id),
  crisis_id TEXT REFERENCES crises(id),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  opportunity_type TEXT NOT NULL,
  participation_mode TEXT NOT NULL,
  skills TEXT NOT NULL,
  location_label TEXT,
  eligibility TEXT NOT NULL,
  required_qualifications TEXT NOT NULL,
  time_commitment TEXT NOT NULL,
  safety_and_training_requirements TEXT NOT NULL,
  application_url TEXT,
  verification_status TEXT NOT NULL,
  status TEXT NOT NULL,
  closing_at TEXT,
  last_checked_at TEXT,
  attr_source_ids TEXT NOT NULL,
  attr_published_at TEXT NOT NULL,
  attr_retrieved_at TEXT NOT NULL,
  attr_reviewed_at TEXT NOT NULL,
  attr_confidence TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sources (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  source_type TEXT NOT NULL,
  publisher TEXT NOT NULL,
  url TEXT NOT NULL,
  description TEXT NOT NULL,
  reliability_classification TEXT NOT NULL,
  is_official_source INTEGER NOT NULL DEFAULT 0,
  applicable_geographic_scope TEXT NOT NULL,
  attr_source_ids TEXT NOT NULL,
  attr_published_at TEXT NOT NULL,
  attr_retrieved_at TEXT NOT NULL,
  attr_reviewed_at TEXT NOT NULL,
  attr_confidence TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS evidence_records (
  id TEXT PRIMARY KEY,
  source_id TEXT NOT NULL REFERENCES sources(id),
  related_entity_type TEXT NOT NULL,
  related_entity_id TEXT NOT NULL,
  claim TEXT NOT NULL,
  geographic_scope TEXT NOT NULL,
  verification_status TEXT NOT NULL,
  confidence TEXT NOT NULL,
  published_at TEXT NOT NULL,
  retrieved_at TEXT NOT NULL,
  original_reference_url TEXT
);

CREATE TABLE IF NOT EXISTS impact_records (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id),
  crisis_id TEXT REFERENCES crises(id),
  programme_name TEXT NOT NULL,
  category TEXT NOT NULL,
  result TEXT NOT NULL,
  reporting_period_starts_at TEXT NOT NULL,
  reporting_period_ends_at TEXT NOT NULL,
  verification_status TEXT NOT NULL,
  evidence_ids TEXT NOT NULL,
  remaining_challenges TEXT NOT NULL,
  published_at TEXT NOT NULL,
  attr_source_ids TEXT NOT NULL,
  attr_published_at TEXT NOT NULL,
  attr_retrieved_at TEXT NOT NULL,
  attr_reviewed_at TEXT NOT NULL,
  attr_confidence TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS stories (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  body TEXT NOT NULL,
  category TEXT NOT NULL,
  crisis_id TEXT REFERENCES crises(id),
  organization_ids TEXT NOT NULL,
  media_references TEXT NOT NULL,
  publication_status TEXT NOT NULL,
  published_at TEXT,
  attr_source_ids TEXT NOT NULL,
  attr_published_at TEXT NOT NULL,
  attr_retrieved_at TEXT NOT NULL,
  attr_reviewed_at TEXT NOT NULL,
  attr_confidence TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_crises_publication_status ON crises(publication_status);
CREATE INDEX IF NOT EXISTS idx_crises_status ON crises(status);
CREATE INDEX IF NOT EXISTS idx_crisis_updates_crisis_id ON crisis_updates(crisis_id);
CREATE INDEX IF NOT EXISTS idx_needs_crisis_id ON needs(crisis_id);
CREATE INDEX IF NOT EXISTS idx_organizations_publication_status ON organizations(publication_status);
CREATE INDEX IF NOT EXISTS idx_trust_assessments_organization_id ON trust_assessments(organization_id);
CREATE INDEX IF NOT EXISTS idx_relationships_organization_id ON organization_crisis_relationships(organization_id);
CREATE INDEX IF NOT EXISTS idx_relationships_crisis_id ON organization_crisis_relationships(crisis_id);
CREATE INDEX IF NOT EXISTS idx_appeals_organization_id ON donation_appeals(organization_id);
CREATE INDEX IF NOT EXISTS idx_appeals_crisis_id ON donation_appeals(crisis_id);
CREATE INDEX IF NOT EXISTS idx_appeals_status ON donation_appeals(status);
CREATE INDEX IF NOT EXISTS idx_opportunities_organization_id ON opportunities(organization_id);
CREATE INDEX IF NOT EXISTS idx_opportunities_crisis_id ON opportunities(crisis_id);
CREATE INDEX IF NOT EXISTS idx_opportunities_status ON opportunities(status);
CREATE INDEX IF NOT EXISTS idx_evidence_source_id ON evidence_records(source_id);
CREATE INDEX IF NOT EXISTS idx_evidence_related ON evidence_records(related_entity_type, related_entity_id);
CREATE INDEX IF NOT EXISTS idx_impacts_organization_id ON impact_records(organization_id);
CREATE INDEX IF NOT EXISTS idx_impacts_crisis_id ON impact_records(crisis_id);
CREATE INDEX IF NOT EXISTS idx_stories_publication_status ON stories(publication_status);
CREATE INDEX IF NOT EXISTS idx_stories_crisis_id ON stories(crisis_id);
