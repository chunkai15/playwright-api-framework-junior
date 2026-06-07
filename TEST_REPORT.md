# Test Execution Report

Generated: 2026-06-07

## Summary

- **Total Tests**: 35
- **Passed**: 35 (100%)
- **Failed**: 0
- **Duration**: ~3.1 seconds
- **Status**: ? All tests passing

## Test Breakdown by File

### first-test.spec.ts (1 test)
- ? GET /products/1 – nhan ve product voi id = 1

### products.spec.ts (13 tests)
- ? TC-001 | GET /products tr? v? danh sách có dúng shape
- ? TC-002 | GET /products/:id tr? v? dúng product
- ? TC-003 | GET /products/:id v?i id không t?n t?i ? 404
- ? TC-004 | Pagination limit=10 tr? v? dúng 10 items
- ? TC-005 | Pagination skip=10 b? qua 10 items d?u
- ? TC-006 | Pagination skip + limit không overlap
- ? TC-007 | Sort by price ascending
- ? TC-008 | Sort by price descending
- ? TC-009 | Sort by title alphabetically
- ? TC-010 | Search q=phone tr? v? k?t qu? liên quan
- ? TC-011 | Search không tìm th?y ? products r?ng
- ? TC-012 | Filter by category
- ? TC-013 | GET /products/categories tr? v? danh sách categories

### auth.spec.ts (6 tests)
- ? TC-AUTH-001 | POST /auth/login v?i credentials dúng ? 200 + token
- ? TC-AUTH-002 | Login sai password ? 400
- ? TC-AUTH-003 | Dùng token d? l?y thông tin user hi?n t?i
- ? TC-AUTH-004 | Không có token ? 401 Unauthorized
- ? TC-AUTH-005 | Token gi? ? 401 ho?c 500
- ? TC-AUTH-006 | Refresh token ? nh?n accessToken m?i

### mutations.spec.ts (10 tests)
- ? TC-MUT-001 | POST /products/add t?o product m?i ? 201
- ? TC-MUT-002 | POST /products/add v?i data thi?u required fields
- ? TC-MUT-003 | PUT /products/:id update toàn b? product
- ? TC-MUT-004 | PUT /products/:id v?i id không t?n t?i ? 404
- ? TC-MUT-005 | PATCH /products/:id update m?t ph?n
- ? TC-MUT-006 | PATCH vs PUT - hi?u khác bi?t
- ? TC-MUT-007 | DELETE /products/:id xóa product
- ? TC-MUT-008 | DELETE /products/:id v?i id không t?n t?i ? 404
- ? TC-MUT-009 | Hi?u r?ng DummyJSON không persist data
- ? TC-MUT-010 | POST /carts/add v?i auth token

### refactored.spec.ts (5 tests)
- ? TC-REF-001 | S? d?ng test data t? file
- ? TC-REF-002 | S? d?ng helper d? check sort
- ? TC-REF-003 | S? d?ng credentials t? test data
- ? TC-REF-004 | Search v?i data t? file
- ? TC-REF-005 | Test v?i ID không t?n t?i

## Coverage by Phase

### Phase 1: Setup & First Test ?
- Project setup complete
- TypeScript configuration
- Playwright configuration
- Environment variables
- First test working

### Phase 2: GET Endpoints ?
- Basic GET operations
- Pagination (limit, skip, validation)
- Sorting (multiple fields, directions)
- Search functionality
- Category filtering
- Response shape validation

### Phase 3: Auth & Mutations ?
- JWT authentication flow
- Token-based authorization
- POST (create) operations
- PUT (full update) operations
- PATCH (partial update) operations
- DELETE operations
- Error handling (400, 401, 404)

### Phase 4: Refactoring ?
- Centralized test data
- Helper functions
- Code reusability
- Better maintainability

## API Endpoints Tested

- GET /products
- GET /products/:id
- GET /products/search
- GET /products/category/:category
- GET /products/categories
- POST /auth/login
- POST /auth/refresh
- GET /auth/me
- POST /products/add
- PUT /products/:id
- PATCH /products/:id
- DELETE /products/:id
- POST /carts/add

## Test Quality Metrics

- ? No skipped tests
- ? No flaky tests
- ? All tests independent
- ? Proper async/await usage
- ? Type checking on responses
- ? Status code validation
- ? Response body validation
- ? Error case coverage

## Execution Environment

- Base URL: https://dummyjson.com
- Timeout: 30 seconds per test
- Retries: 0 (local), 1 (CI)
- Parallel execution: Enabled
- Reporter: HTML + List
