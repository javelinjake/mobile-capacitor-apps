-- One database per api app, plus a *_test database for its integration tests. Generated from
-- tooling/apps/apps.config.json by create-app (tooling/cms/lib/databases.ts); a test checks the two agree.
-- This file only runs when the volume is first created. For an app added later, run:
--   docker exec ld-mobile-postgres createdb -U payload <name> && docker exec ld-mobile-postgres createdb -U payload <name>_test
CREATE DATABASE template;
CREATE DATABASE template_test;
CREATE DATABASE pixel_pitch;
CREATE DATABASE pixel_pitch_test;
CREATE DATABASE undisclosed_fee;
CREATE DATABASE undisclosed_fee_test;
CREATE DATABASE undisclosed_fee_rugby;
CREATE DATABASE undisclosed_fee_rugby_test;
CREATE DATABASE undisclosed_fee_motorsport;
CREATE DATABASE undisclosed_fee_motorsport_test;
CREATE DATABASE mother_dough;
CREATE DATABASE mother_dough_test;
