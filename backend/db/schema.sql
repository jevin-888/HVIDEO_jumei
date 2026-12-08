-- Database Schema for Jumei Project (MySQL)

-- 1. Users Table
CREATE TABLE IF NOT EXISTS users (
    _id INT AUTO_INCREMENT PRIMARY KEY,
    openid VARCHAR(255) UNIQUE NOT NULL,
    parent_id INT NULL,
    inviterOpenid VARCHAR(255),
    nickname VARCHAR(255),
    avatarUrl VARCHAR(512),
    gender TINYINT DEFAULT 0, -- 0: unknown, 1: male, 2: female
    phone VARCHAR(20),
    points INT DEFAULT 0,
    memberCode VARCHAR(20) UNIQUE DEFAULT NULL,
    status TINYINT DEFAULT 1, -- 0: disabled, 1: normal
    isVerifier TINYINT DEFAULT 0,
    isPointsAdmin TINYINT DEFAULT 0,
    createTime TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updateTime TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 2. Admins Table
CREATE TABLE IF NOT EXISTS admins (
    _id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    name VARCHAR(50),
    role VARCHAR(20) DEFAULT 'admin', -- 'super_admin', 'admin'
    department_id INT,
    avatar VARCHAR(512),
    status TINYINT DEFAULT 1, -- 1: active, 0: disabled
    createTime TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updateTime TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 3. Departments
CREATE TABLE IF NOT EXISTS departments (
    _id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description VARCHAR(255),
    parentId INT DEFAULT 0,
    sort INT DEFAULT 0,
    createTime TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4. Banners (Propaganda in old DB)
CREATE TABLE IF NOT EXISTS banners (
    _id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255),
    imgUrl VARCHAR(512) NOT NULL,
    link VARCHAR(512),
    sort INT DEFAULT 0,
    status TINYINT DEFAULT 1,
    type VARCHAR(20) DEFAULT 'home', -- 'home', 'activity', etc.
    createTime TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 6. Mall Info
CREATE TABLE IF NOT EXISTS mall_info (
    _id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255),
    logo VARCHAR(512),
    address VARCHAR(512),
    phone VARCHAR(20),
    description TEXT,
    images JSON, -- Store array of images
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    businessHours VARCHAR(100),
    createTime TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 7. Merchants
CREATE TABLE IF NOT EXISTS merchants (
    _id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    logo VARCHAR(512),
    images JSON,
    address VARCHAR(512),
    phone VARCHAR(20),
    category_id INT,
    floor VARCHAR(20),
    description TEXT,
    tags JSON,
    sort INT DEFAULT 0,
    isRecommended TINYINT DEFAULT 0,
    status TINYINT DEFAULT 1,
    createTime TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 8. Activities
CREATE TABLE IF NOT EXISTS activities (
    _id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    coverImage VARCHAR(512),
    startTime TIMESTAMP NULL,
    endTime TIMESTAMP NULL,
    location VARCHAR(255),
    description TEXT,
    content LONGTEXT,
    viewCount INT DEFAULT 0,
    isSignupRequired TINYINT DEFAULT 0,
    maxSignup INT DEFAULT 0,
    status TINYINT DEFAULT 1, -- 0: draft, 1: published
    createTime TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 9. Activity Signups
CREATE TABLE IF NOT EXISTS activity_signups (
    _id INT AUTO_INCREMENT PRIMARY KEY,
    activity_id INT NOT NULL,
    user_id INT NOT NULL, -- Ensure this matches users._id
    name VARCHAR(50),
    phone VARCHAR(20),
    status TINYINT DEFAULT 1, -- 0: pending, 1: confirmed, 2: cancelled, 3: verified
    createTime TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    verifyTime DATETIME NULL,
    verifyOpenid VARCHAR(255),
    INDEX idx_activity_user (activity_id, user_id)
);

-- 10. Special Products (Services/Products)
CREATE TABLE IF NOT EXISTS special_products (
    _id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    coverImage VARCHAR(512),
    images JSON,
    originalPrice DECIMAL(10, 2),
    specialPrice DECIMAL(10, 2),
    stock INT DEFAULT 0,
    sales INT DEFAULT 0,
    sort INT DEFAULT 0,
    startTime TIMESTAMP NULL,
    endTime TIMESTAMP NULL,
    description TEXT,
    merchant_id INT,
    status TINYINT DEFAULT 1,
    isRecommended TINYINT DEFAULT 0,
    createTime TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 11. Special Product Signups (Orders)
CREATE TABLE IF NOT EXISTS special_product_signups (
    _id INT AUTO_INCREMENT PRIMARY KEY,
    product_id INT NOT NULL,
    user_id INT NOT NULL,
    openid VARCHAR(255),
    merchant_id INT,
    orderNo VARCHAR(50) UNIQUE,
    price DECIMAL(10, 2),
    status TINYINT DEFAULT 0,
    paymentMethod VARCHAR(30), -- 0: pending, 1: paid, 2: used, 3: cancelled
    name VARCHAR(50),
    phone VARCHAR(20),
    verifyCode VARCHAR(20),
    payTime TIMESTAMP NULL,
    useTime TIMESTAMP NULL,
    createTime TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updateTime TIMESTAMP NULL ON UPDATE CURRENT_TIMESTAMP,
    verifyTime DATETIME NULL,
    verifyOpenid VARCHAR(255)
);

-- 12. Operation Logs
CREATE TABLE IF NOT EXISTS operation_logs (
    _id INT AUTO_INCREMENT PRIMARY KEY,
    admin_id INT,
    adminName VARCHAR(50),
    module VARCHAR(50),
    action VARCHAR(50),
    description TEXT,
    ip VARCHAR(50),
    params JSON, -- Store request params
    result JSON, -- Store operation result
    status TINYINT DEFAULT 1, -- 1: success, 0: fail
    createTime TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 13. Service Categories
CREATE TABLE IF NOT EXISTS service_categories (
    _id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    icon VARCHAR(512),
    sort INT DEFAULT 0,
    status TINYINT DEFAULT 1,
    createTime TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 14. Services
CREATE TABLE IF NOT EXISTS services (
    _id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    category_id INT,
    categoryName VARCHAR(100),
    price DECIMAL(10, 2),
    duration INT,
    showOnHome TINYINT NOT NULL DEFAULT 1,
    description TEXT,
    images JSON,
    sort INT DEFAULT 0,
    status TINYINT DEFAULT 1,
    createTime TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 15. Point Products
CREATE TABLE IF NOT EXISTS point_products (
    _id INT AUTO_INCREMENT PRIMARY KEY,
    category_id INT,
    categoryName VARCHAR(100),
    name VARCHAR(255) NOT NULL,
    image VARCHAR(512),
    images JSON,
    points INT NOT NULL,
    stock INT DEFAULT 0,
    exchangeCount INT DEFAULT 0,
    description TEXT,
    sort INT DEFAULT 0,
    status TINYINT DEFAULT 1,
    createTime TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 16. Point Exchange Records
CREATE TABLE IF NOT EXISTS point_exchange_records (
    _id INT AUTO_INCREMENT PRIMARY KEY,
    exchangeId VARCHAR(50) UNIQUE,
    verifyCode VARCHAR(20),
    user_id INT NOT NULL,
    product_id INT NOT NULL,
    productName VARCHAR(255),
    productImage VARCHAR(512),
    points INT NOT NULL,
    status TINYINT DEFAULT 0,
    paymentMethod VARCHAR(30), -- 0: pending, 1: completed
    name VARCHAR(50),
    phone VARCHAR(20),
    address VARCHAR(255),
    verifyOpenid VARCHAR(255),
    verifyTime TIMESTAMP NULL,
    remark TEXT,
    createTime TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updateTime TIMESTAMP NULL ON UPDATE CURRENT_TIMESTAMP
);

-- 17. User Points Log
CREATE TABLE IF NOT EXISTS user_point_logs (
    _id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    type TINYINT DEFAULT 1, -- 1: gain, 2: consume
    points INT NOT NULL,
    source VARCHAR(50), -- 'sign_in', 'exchange', 'order'
    description VARCHAR(255),
    operator_id INT, -- 操作人ID（积分管理员或核销员）
    operator_name VARCHAR(50), -- 操作人姓名
    receipt_image VARCHAR(512), -- 小票图片
    createTime TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 18. Service Orders
CREATE TABLE IF NOT EXISTS service_orders (
    _id INT AUTO_INCREMENT PRIMARY KEY,
    orderNo VARCHAR(50) UNIQUE,
    user_id INT NOT NULL,
    service_id INT,
    serviceName VARCHAR(255),
    serviceImage VARCHAR(512),
    servicePrice VARCHAR(100),
    repairman_id INT,
    repairmanName VARCHAR(50),
    repairmanPhone VARCHAR(20),
    repairmanSpecialty VARCHAR(100),
    amount DECIMAL(10, 2),
    status TINYINT DEFAULT 0,
    paymentMethod VARCHAR(30),
    appointmentTime TIMESTAMP NULL,
    contactName VARCHAR(50),
    contactPhone VARCHAR(20),
    address VARCHAR(512),
    images JSON,
    repairBeforeImage VARCHAR(512) NULL,
    repairAfterImage VARCHAR(512) NULL,
    managerOpenid VARCHAR(255),
    finalPrice DECIMAL(10, 2),
    review TEXT,
    rating DECIMAL(3, 2),
    completeTime TIMESTAMP NULL,
    remark TEXT,
    noticeVersion VARCHAR(32),
    noticeAcceptedAt DATETIME NULL,
    noticeSnapshot JSON,
    createTime TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updateTime TIMESTAMP NULL ON UPDATE CURRENT_TIMESTAMP
);

-- 19. Product Categories (For Point Products?)
CREATE TABLE IF NOT EXISTS product_categories (
    _id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    sort INT DEFAULT 0,
    status TINYINT DEFAULT 1,
    createTime TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 20. Roles (角色)
CREATE TABLE IF NOT EXISTS roles (
    _id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(50) NOT NULL,
    code VARCHAR(30) UNIQUE NOT NULL,
    description VARCHAR(255),
    permissions JSON,
    status TINYINT DEFAULT 1,
    sort INT DEFAULT 0,
    createTime TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updateTime TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 21. Menus (菜单)
CREATE TABLE IF NOT EXISTS menus (
    _id INT AUTO_INCREMENT PRIMARY KEY,
    parentId INT DEFAULT 0,
    title VARCHAR(100) NOT NULL,
    path VARCHAR(255),
    icon VARCHAR(50),
    sort INT DEFAULT 0,
    status TINYINT DEFAULT 1,
    createTime TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 22. Repairmen (维修师傅)
CREATE TABLE IF NOT EXISTS repairmen (
    _id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(50) NOT NULL,
    phone VARCHAR(20),
    password VARCHAR(255),
    specialty VARCHAR(100), -- 工种/专长
    status TINYINT DEFAULT 1, -- 1: active, 0: inactive
    createTime TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updateTime TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 22. System Config (系统配置 key-value)
CREATE TABLE IF NOT EXISTS system_config (
    _id INT AUTO_INCREMENT PRIMARY KEY,
    `key` VARCHAR(100) UNIQUE NOT NULL,
    value TEXT,
    description VARCHAR(255),
    createTime TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updateTime TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

