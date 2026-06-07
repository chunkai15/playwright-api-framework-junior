/**
 * Kiểm tra array đã sort đúng chưa
 * 
 * @param array - Mảng các object cần kiểm tra
 * @param field - Tên field để sort (ví dụ: 'price', 'title')
 * @param order - Thứ tự sort: 'asc' (tăng dần) hoặc 'desc' (giảm dần)
 * @returns Object với:
 *   - ok: true nếu sort đúng
 *   - ok: false + at + values nếu sort sai tại vị trí nào đó
 * 
 * @example
 * const result = isSorted(products, 'price', 'asc');
 * expect(result.ok, `Sort sai tại index ${result.at}: ${result.values}`).toBe(true);
 */
export function isSorted(
  array: any[],
  field: string,
  order: 'asc' | 'desc'
): { ok: boolean; at?: number; values?: [any, any] } {
  for (let i = 0; i < array.length - 1; i++) {
    const curr = array[i][field];
    const next = array[i + 1][field];
    const isWrong = order === 'asc' ? curr > next : curr < next;

    if (isWrong) {
      // Trả về vị trí lỗi và giá trị để dễ debug
      return { ok: false, at: i, values: [curr, next] };
    }
  }
  return { ok: true };
}

/**
 * Tạo tên unique tránh conflict giữa các test runs
 * 
 * @param prefix - Tiền tố cho tên (ví dụ: 'Product', 'User')
 * @returns String unique với timestamp
 * 
 * @example
 * const name = uniqueName('Product'); // 'Product_1717123456789'
 */
export function uniqueName(prefix: string): string {
  return `${prefix}_${Date.now()}`;
}

/**
 * Kiểm tra string có format JWT không
 * 
 * JWT có 3 phần ngăn cách bởi dấu chấm:
 * - Header (base64)
 * - Payload (base64)  
 * - Signature (base64)
 * 
 * @param token - String cần kiểm tra
 * @returns true nếu có format JWT, false nếu không
 * 
 * @example
 * expect(isJwt(body.accessToken)).toBe(true);
 */
export function isJwt(token: string): boolean {
  if (!token || typeof token !== 'string') return false;
  const parts = token.split('.');
  // JWT phải có đúng 3 phần, mỗi phần không rỗng
  return parts.length === 3 && parts.every(p => p.length > 0);
}

/**
 * Kiểm tra xem một giá trị có phải là boolean thực sự không
 * 
 * Quan trọng: Kiểm tra type, không chỉ truthy
 * Vì "true" (string) cũng truthy nhưng không phải boolean
 * 
 * @param value - Giá trị cần kiểm tra
 * @returns true nếu là boolean, false nếu không
 * 
 * @example
 * // ❌ Không đủ: "true" (string) cũng pass
 * expect(todo.completed).toBeTruthy();
 * 
 * // ✅ Đủ: kiểm tra TYPE thực sự
 * expect(isBoolean(todo.completed)).toBe(true);
 */
export function isBoolean(value: any): boolean {
  return typeof value === 'boolean';
}

/**
 * Delay execution một khoảng thời gian
 * 
 * Hữu ích khi cần wait giữa các requests hoặc test timing
 * 
 * @param ms - Số milliseconds cần delay
 * @returns Promise resolve sau khoảng thời gian
 * 
 * @example
 * await delay(1000); // Đợi 1 giây
 */
export function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Lấy ngày hiện tại theo format ISO
 * 
 * @returns String ngày theo format YYYY-MM-DD
 * 
 * @example
 * const today = getCurrentDate(); // '2026-06-07'
 */
export function getCurrentDate(): string {
  return new Date().toISOString().split('T')[0];
}
