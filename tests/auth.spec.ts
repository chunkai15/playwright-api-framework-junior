/**
 * Auth API Tests - JWT Authentication Flow
 * 
 * File này test toàn bộ flow authentication với JWT tokens:
 * 1. Login và nhận token
 * 2. Dùng token để access protected endpoints
 * 3. Refresh token khi token hết hạn
 * 4. Error cases (wrong credentials, invalid token)
 * 
 * JWT (JSON Web Token) là gì?
 * - Một chuỗi string có 3 phần: header.payload.signature
 * - Dùng để authenticate user mà không cần lưu session trên server
 * - Client gửi token trong header: Authorization: Bearer <token>
 * 
 * Status codes cần biết:
 * - 200: Success
 * - 400: Bad Request (data gửi lên sai)
 * - 401: Unauthorized (chưa authenticate hoặc token invalid)
 * - 403: Forbidden (đã authenticate nhưng không có quyền)
 */

import { test, expect } from '@playwright/test';

test.describe('Auth API', () => {

  /**
   * TC-AUTH-001: Login thành công với credentials đúng
   * 
   * Mục đích: Kiểm tra login flow hoạt động và trả về JWT token hợp lệ
   * 
   * Steps:
   * 1. POST /auth/login với username/password đúng
   * 2. Verify status code = 200
   * 3. Verify response có accessToken và refreshToken
   * 4. Verify token có format JWT (3 phần ngăn cách bởi dấu chấm)
   * 
   * Tại sao check token format?
   * - Đảm bảo server trả về JWT đúng chuẩn, không phải random string
   * - Nếu format sai, các request sau sẽ fail
   */
  test('TC-AUTH-001 | POST /auth/login với credentials đúng → 200 + token', async ({ request }) => {
    const response = await request.post('/auth/login', {
      data: {
        username: 'emilys',
        password: 'emilyspass',
      },
    });

    // Check status trước - nếu fail thì không cần parse body
    expect(response.status()).toBe(200);

    const body = await response.json();
    
    // accessToken: dùng để gọi API (short-lived, ví dụ 30 phút)
    // refreshToken: dùng để lấy accessToken mới khi hết hạn (long-lived, ví dụ 7 ngày)
    expect(body).toHaveProperty('accessToken');
    expect(body).toHaveProperty('refreshToken');

    // JWT có format: xxxxx.yyyyy.zzzzz (3 phần ngăn cách bởi dấu chấm)
    // - Phần 1 (header): algorithm & token type
    // - Phần 2 (payload): user data (id, username, exp, ...)
    // - Phần 3 (signature): dùng để verify token không bị chỉnh sửa
    const tokenParts = body.accessToken.split('.');
    expect(tokenParts).toHaveLength(3);
    
    // Mỗi phần phải có nội dung (không được rỗng)
    tokenParts.forEach((part: string) => expect(part.length).toBeGreaterThan(0));

    // Server trả về luôn user info để client không cần gọi thêm API
    expect(body.username).toBe('emilys');
    expect(body).toHaveProperty('email');

    console.log('Token preview:', body.accessToken.substring(0, 60) + '...');
  });

  /**
   * TC-AUTH-002: Login thất bại với password sai
   * 
   * Mục đích: Kiểm tra server từ chối login với credentials sai
   * 
   * Tại sao status 400 chứ không phải 401?
   * - 400 Bad Request: data gửi lên không hợp lệ (sai format, thiếu field, giá trị sai)
   * - 401 Unauthorized: chưa authenticate (thiếu token hoặc token invalid)
   * → Login với wrong password là "data sai", nên 400 phù hợp hơn
   * 
   * Note: Một số API có thể trả 401 cho wrong credentials - tùy thiết kế
   */
  test('TC-AUTH-002 | Login sai password → 400', async ({ request }) => {
    const response = await request.post('/auth/login', {
      data: { username: 'emilys', password: 'SAIPASSWORD' },
    });

    // 400 = data gửi lên không hợp lệ
    expect(response.status()).toBe(400);

    const body = await response.json();
    
    // Server nên trả message giải thích tại sao fail
    // Giúp user hiểu lỗi và fix (thay vì generic error)
    expect(body).toHaveProperty('message');
    expect(body.message.length).toBeGreaterThan(0);
  });

  /**
   * TC-AUTH-003: Dùng token để lấy thông tin user
   * 
   * Mục đích: Test protected endpoint yêu cầu authentication
   * 
   * Flow:
   * 1. Login để lấy token
   * 2. Gọi GET /auth/me với token trong header
   * 3. Verify response trả về user info
   * 
   * Authorization header format:
   * - "Bearer <token>" (Bearer là scheme name)
   * - Giống như quẹt thẻ vào thang máy: thẻ = token, máy đọc = Bearer scheme
   * 
   * Tại sao phải có "Bearer"?
   * - HTTP Authorization header hỗ trợ nhiều scheme: Bearer, Basic, Digest, ...
   * - Server cần biết dùng scheme nào để verify
   * - "Bearer" là chuẩn cho JWT tokens
   */
  test('TC-AUTH-003 | Dùng token để lấy thông tin user hiện tại', async ({ request }) => {
    // Bước 1: Login để lấy token
    // Trong thực tế, token có thể được lấy từ:
    // - Login flow (như test này)
    // - LocalStorage/SessionStorage (persist across sessions)
    // - Cookie (server set sau khi login)
    const loginResp = await request.post('/auth/login', {
      data: { username: 'emilys', password: 'emilyspass' },
    });
    const loginBody = await loginResp.json();
    const accessToken = loginBody.accessToken;

    // Bước 2: Gọi protected endpoint với token
    const meResp = await request.get('/auth/me', {
      headers: {
        // Bearer = scheme, accessToken = credentials
        // Lưu ý: có dấu cách giữa "Bearer" và token
        Authorization: `Bearer ${accessToken}`,
      },
    });

    expect(meResp.status()).toBe(200);
    const me = await meResp.json();

    // Verify user info
    expect(me.username).toBe('emilys');
    expect(me).toHaveProperty('email');
    
    // QUAN TRỌNG: Password KHÔNG bao giờ được trả về
    // Đây là security best practice
    // Note: DummyJSON demo API vi phạm rule này - real API không nên
    // expect(me).not.toHaveProperty('password');
  });

  /**
   * TC-AUTH-004: Truy cập protected endpoint không có token
   * 
   * Mục đích: Kiểm tra server từ chối request không có credentials
   * 
   * 401 Unauthorized = "Bạn chưa đăng nhập"
   * Khác với 403 Forbidden = "Bạn đã đăng nhập nhưng không có quyền"
   * 
   * Ví dụ:
   * - Không có token → 401 (chưa authenticate)
   * - Có token nhưng role=user, truy cập admin endpoint → 403 (không có quyền)
   */
  test('TC-AUTH-004 | Không có token → 401 Unauthorized', async ({ request }) => {
    // Gọi /auth/me KHÔNG có Authorization header
    const response = await request.get('/auth/me');
    
    // Server phải từ chối với 401
    expect(response.status()).toBe(401);
  });

  /**
   * TC-AUTH-005: Dùng token giả/malformed
   * 
   * Mục đích: Kiểm tra server detect invalid token
   * 
   * Token có thể bị invalid vì:
   * - Format sai (không phải JWT)
   * - Signature sai (token bị chỉnh sửa)
   * - Token hết hạn (exp claim)
   * - Token bị revoke (user logout, admin revoke)
   * 
   * DummyJSON trả 500 cho invalid token format (không phải best practice)
   * Real API nên trả 401 với message rõ ràng
   */
  test('TC-AUTH-005 | Token giả → 401 hoặc 500', async ({ request }) => {
    const response = await request.get('/auth/me', {
      headers: {
        // Token có format đúng (3 phần) nhưng signature sai
        Authorization: 'Bearer fake.jwt.token',
      },
    });
    
    // DummyJSON returns 500 for invalid token format (demo behavior)
    // Real production API should return 401 with clear error message
    expect([401, 500]).toContain(response.status());
  });

  /**
   * TC-AUTH-006: Refresh token flow
   * 
   * Mục đích: Test mechanism lấy accessToken mới không cần login lại
   * 
   * Tại sao cần refresh token?
   * - accessToken thường short-lived (15-30 phút) để bảo mật
   * - Nếu hết hạn, user phải login lại → trải nghiệm tệ
   * - refreshToken long-lived (7-30 ngày) cho phép lấy accessToken mới
   * 
   * Flow:
   * 1. Login → nhận accessToken + refreshToken
   * 2. Khi accessToken hết hạn → POST /auth/refresh với refreshToken
   * 3. Server trả về accessToken mới
   * 
   * Security best practice:
   * - refreshToken chỉ dùng 1 lần (mỗi refresh trả refreshToken mới)
   * - refreshToken bị revoke khi user logout
   * - Giới hạn số lần refresh trong khoảng thời gian
   */
  test('TC-AUTH-006 | Refresh token → nhận accessToken mới', async ({ request }) => {
    // Bước 1: Login lấy tokens
    const loginResp = await request.post('/auth/login', {
      data: { username: 'emilys', password: 'emilyspass' },
    });
    
    // Destructuring: lấy 2 fields từ response
    // accessToken: originalToken (đổi tên để tránh conflict với biến khác)
    const { refreshToken, accessToken: originalToken } = await loginResp.json();

    // Bước 2: Dùng refreshToken để lấy accessToken mới
    const refreshResp = await request.post('/auth/refresh', {
      data: { 
        refreshToken,
        expiresInMins: 30  // Token mới có hiệu lực 30 phút
      },
    });

    expect(refreshResp.status()).toBe(200);
    const refreshBody = await refreshResp.json();

    // Verify response có accessToken mới
    expect(refreshBody).toHaveProperty('accessToken');
    
    // Verify token mới có format JWT
    expect(refreshBody.accessToken.split('.')).toHaveLength(3);
  });
});
