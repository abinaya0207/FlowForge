CREATE TABLE notification_reads (
    user_id UUID NOT NULL REFERENCES users(id),
    event_id BIGINT NOT NULL REFERENCES activity_events(id),
    read_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, event_id)
);
