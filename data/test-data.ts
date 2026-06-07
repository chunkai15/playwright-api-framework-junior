/**
 * Test data tập trung cho toàn bộ test suite
 * 
 * Lợi ích:
 * - Dễ maintain: Đổi 1 chỗ, áp dụng mọi nơi
 * - Tránh hardcode: Giảm lỗi copy-paste
 * - Dễ đọc: Nhìn thấy ngay data test dùng gì
 * 
 * Khi nào nên tách:
 * - Khi có nhiều test dùng cùng data
 * - Khi data có thể thay đổi (như credentials, URLs)
 * - Khi cần test với nhiều bộ data khác nhau
 */

/**
 * Product IDs sử dụng trong tests
 * 
 * - exists: IDs chắc chắn tồn tại trong DummyJSON (stable data)
 * - notExists: IDs chắc chắn KHÔNG tồn tại
 * 
 * Tại sao không hardcode trực tiếp trong test?
 * → Nếu DummyJSON xóa product id=1, phải tìm và sửa ở nhiều nơi
 * → Với file này, chỉ sửa 1 chỗ
 */
export const productIds = {
  exists: [1, 2, 3],
  notExists: [999999],
};

/**
 * Credentials cho authentication tests
 * 
 * DummyJSON cung cấp demo credentials public:
 * - Username: emilys
 * - Password: emilyspass
 * 
 * Lưu ý: Đây là demo credentials, KHÔNG dùng cho production!
 * Trong thực tế, credentials nên:
 * - Lưu trong .env (không commit lên git)
 * - Lấy từ secret manager (AWS Secrets Manager, Azure Key Vault)
 */
export const credentials = {
  valid: { username: 'emilys', password: 'emilyspass' },
  invalid: { username: 'notauser', password: 'wrongpassword' },
};

/**
 * Search terms cho product search tests
 * 
 * - hasResults: Từ khóa chắc chắn có kết quả
 * - noResults: Từ khóa chắc chắn KHÔNG có kết quả
 * 
 * Quan trọng: Chọn từ khóa ổn định, không thay đổi theo thời gian
 */
export const searchTerms = {
  products: {
    hasResults: 'phone',      // DummyJSON có sản phẩm liên quan đến 'phone'
    noResults: 'zzznoresult', // Không có sản phẩm nào có từ này
  },
};

/**
 * Categories cho filter tests
 * 
 * DummyJSON có các categories cố định. Sử dụng:
 * - valid: Category chắc chắn tồn tại
 * - invalid: Category chắc chắn KHÔNG tồn tại
 */
export const categories = {
  valid: 'smartphones',
  invalid: 'nonexistent-category-xyz',
};

/**
 * Price ranges cho filter tests
 */
export const priceRanges = {
  min: 0,
  max: 10000,
};

/**
 * Pagination defaults
 */
export const pagination = {
  defaultLimit: 30,
  customLimit: 10,
  defaultSkip: 0,
};
