# Local checks without CI (docs/KARARLAR.md K-172). See scripts/verify.sh --help.
.PHONY: verify verify-quick verify-all

## Full API run: lint, typecheck, tests on real PostgreSQL, build, migration drift, OpenAPI contract (needs TEST_DATABASE_URL)
verify:
	@scripts/verify.sh

## Fast inner loop: lint, typecheck, tests without a database
verify-quick:
	@scripts/verify.sh --quick

## Everything: API + admin panel + production dependency audit
verify-all:
	@scripts/verify.sh --admin --audit
