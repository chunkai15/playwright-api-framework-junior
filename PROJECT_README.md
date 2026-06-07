# Playwright API Testing Framework - Junior Level

This project implements a comprehensive Playwright API testing framework following the learning plan in `plan.md`.

## Structure

```
.
+-- tests/
¦   +-- first-test.spec.ts      # Phase 1: Basic GET test
¦   +-- products.spec.ts         # Phase 2: GET endpoints (pagination, sort, filter, search)
¦   +-- auth.spec.ts             # Phase 3: Authentication with JWT
¦   +-- mutations.spec.ts        # Phase 3: POST/PUT/PATCH/DELETE operations
¦   +-- refactored.spec.ts       # Phase 4: Using helpers and test data
+-- data/
¦   +-- test-data.ts             # Centralized test data
+-- utils/
¦   +-- helpers.ts               # Reusable helper functions
+-- playwright.config.ts         # Playwright configuration
+-- tsconfig.json                # TypeScript configuration
+-- .env                         # Environment variables

## Setup

```bash
npm install
```

## Run Tests

```bash
# Run all tests
npx playwright test

# Run specific test file
npx playwright test tests/products.spec.ts

# Run with UI mode
npx playwright test --ui

# View HTML report
npx playwright show-report reports/html
```

## Test Coverage

- **35 tests** covering:
  - Basic GET requests (1 test)
  - Products API: pagination, sorting, filtering, search (13 tests)
  - Authentication: login, token validation, refresh (6 tests)
  - Mutations: POST, PUT, PATCH, DELETE (10 tests)
  - Refactored tests with helpers (5 tests)

## Key Learning Points

1. **Phase 1**: Setup, async/await, first test
2. **Phase 2**: GET endpoints with query parameters
3. **Phase 3**: Authentication flow and mutations
4. **Phase 4**: Data organization and helper functions

All tests pass against DummyJSON API.
