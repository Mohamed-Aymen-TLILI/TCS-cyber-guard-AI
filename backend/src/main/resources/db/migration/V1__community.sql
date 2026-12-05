CREATE TABLE analysis (
    id UUID PRIMARY KEY,
    risk VARCHAR(10) NOT NULL CHECK (risk IN ('LOW','MEDIUM','HIGH','UNKNOWN')),
    threat VARCHAR(40) NOT NULL,
    synthetic BOOLEAN NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL
);
CREATE TABLE analysis_indicator (
    analysis_id UUID NOT NULL REFERENCES analysis(id) ON DELETE CASCADE,
    fingerprint CHAR(64) NOT NULL,
    PRIMARY KEY (analysis_id, fingerprint)
);
CREATE INDEX idx_indicator_fingerprint ON analysis_indicator(fingerprint);
CREATE TABLE community_report (
    id UUID PRIMARY KEY,
    analysis_id UUID NOT NULL UNIQUE REFERENCES analysis(id) ON DELETE CASCADE,
    canton VARCHAR(2),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL
);
CREATE INDEX idx_report_date ON community_report(created_at);
CREATE TABLE email_delivery (
    event_id UUID PRIMARY KEY,
    analysis_id UUID NOT NULL REFERENCES analysis(id) ON DELETE CASCADE
);
