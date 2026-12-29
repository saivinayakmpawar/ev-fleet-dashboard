// Ensures NODE_ENV=test is set before any module (notably src/config/env.ts)
// is imported, so the test suite always points at ev_fleet_test and never at
// the development database.
process.env.NODE_ENV = "test";
