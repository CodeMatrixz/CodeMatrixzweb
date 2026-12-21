CREATE TABLE business_intake (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('enquiry', 'application')),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  experience INTEGER,
  address TEXT,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'reviewed')),
  created_at TEXT NOT NULL
);

--> statement-breakpoint

CREATE INDEX business_intake_order ON business_intake (created_at DESC, id DESC);

--> statement-breakpoint

CREATE TABLE application_resume (
  intake_id TEXT NOT NULL REFERENCES business_intake (id),
  part INTEGER NOT NULL,
  data TEXT NOT NULL,
  PRIMARY KEY (intake_id, part)
);
