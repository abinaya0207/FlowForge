ALTER TABLE users ADD COLUMN auth_version BIGINT NOT NULL DEFAULT 0;

CREATE TABLE revoked_sessions (
    fingerprint CHAR(64) PRIMARY KEY,
    expires_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX revoked_sessions_expiry_idx ON revoked_sessions (expires_at);

CREATE TABLE auth_rate_counters (
    scope CHAR(64) NOT NULL,
    minute BIGINT NOT NULL,
    attempts INTEGER NOT NULL,
    PRIMARY KEY (scope, minute)
);
CREATE INDEX auth_rate_counters_expiry_idx ON auth_rate_counters (minute);
