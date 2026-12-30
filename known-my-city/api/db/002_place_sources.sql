-- Places can also come from Overture Maps.
ALTER TABLE businesses DROP CONSTRAINT businesses_source_check;
ALTER TABLE businesses ADD CONSTRAINT businesses_source_check CHECK (source IN ('direct','partner','public_record','openstreetmap','overture'));
