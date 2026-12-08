-- Production-safe fixes for the current Express/MySQL architecture.
-- Run with: mysql -u <user> -p jumei < backend/db/production-fix-20260629.sql

USE jumei;

DELIMITER //

DROP PROCEDURE IF EXISTS add_column_if_missing//
CREATE PROCEDURE add_column_if_missing(
    IN table_name_in VARCHAR(64),
    IN column_name_in VARCHAR(64),
    IN column_definition_in TEXT
)
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = table_name_in
          AND COLUMN_NAME = column_name_in
    ) THEN
        SET @ddl = CONCAT('ALTER TABLE `', table_name_in, '` ADD COLUMN `', column_name_in, '` ', column_definition_in);
        PREPARE stmt FROM @ddl;
        EXECUTE stmt;
        DEALLOCATE PREPARE stmt;
    END IF;
END//

DROP PROCEDURE IF EXISTS add_index_if_missing//
CREATE PROCEDURE add_index_if_missing(
    IN table_name_in VARCHAR(64),
    IN index_name_in VARCHAR(64),
    IN index_definition_in TEXT
)
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM INFORMATION_SCHEMA.STATISTICS
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = table_name_in
          AND INDEX_NAME = index_name_in
    ) THEN
        SET @ddl = CONCAT('CREATE INDEX `', index_name_in, '` ON `', table_name_in, '` ', index_definition_in);
        PREPARE stmt FROM @ddl;
        EXECUTE stmt;
        DEALLOCATE PREPARE stmt;
    END IF;
END//

DELIMITER ;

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

CALL add_column_if_missing('roles', 'permissions', 'JSON NULL AFTER `description`');
CALL add_column_if_missing('roles', 'status', 'TINYINT DEFAULT 1 AFTER `permissions`');
CALL add_column_if_missing('roles', 'updateTime', 'TIMESTAMP NULL ON UPDATE CURRENT_TIMESTAMP AFTER `createTime`');

CALL add_column_if_missing('service_orders', 'paymentMethod', 'VARCHAR(30) NULL AFTER `status`');
CALL add_column_if_missing('service_orders', 'remark', 'TEXT NULL AFTER `paymentMethod`');
CALL add_column_if_missing('service_orders', 'managerOpenid', 'VARCHAR(255) NULL AFTER `images`');
CALL add_column_if_missing('service_orders', 'finalPrice', 'DECIMAL(10, 2) NULL AFTER `managerOpenid`');
CALL add_column_if_missing('service_orders', 'review', 'TEXT NULL AFTER `finalPrice`');
CALL add_column_if_missing('service_orders', 'rating', 'DECIMAL(3, 2) NULL AFTER `review`');
CALL add_column_if_missing('service_orders', 'completeTime', 'TIMESTAMP NULL AFTER `rating`');
CALL add_column_if_missing('service_orders', 'updateTime', 'TIMESTAMP NULL ON UPDATE CURRENT_TIMESTAMP AFTER `createTime`');
CALL add_column_if_missing('service_orders', 'repairman_id', 'INT NULL AFTER `servicePrice`');
CALL add_column_if_missing('service_orders', 'repairmanName', 'VARCHAR(50) NULL AFTER `repairman_id`');
CALL add_column_if_missing('service_orders', 'repairmanPhone', 'VARCHAR(20) NULL AFTER `repairmanName`');
CALL add_column_if_missing('service_orders', 'repairmanSpecialty', 'VARCHAR(100) NULL AFTER `repairmanPhone`');

CALL add_column_if_missing('repairmen', 'password', 'VARCHAR(255) NULL AFTER `phone`');
CALL add_column_if_missing('repairmen', 'specialty', 'VARCHAR(100) NULL AFTER `password`');
CALL add_column_if_missing('repairmen', 'status', 'TINYINT DEFAULT 1 AFTER `specialty`');
CALL add_column_if_missing('repairmen', 'updateTime', 'TIMESTAMP NULL ON UPDATE CURRENT_TIMESTAMP AFTER `createTime`');

CALL add_column_if_missing('point_exchange_records', 'exchangeId', 'VARCHAR(50) NULL AFTER `_id`');
CALL add_column_if_missing('point_exchange_records', 'verifyCode', 'VARCHAR(20) NULL AFTER `exchangeId`');
CALL add_column_if_missing('point_exchange_records', 'productName', 'VARCHAR(255) NULL AFTER `product_id`');
CALL add_column_if_missing('point_exchange_records', 'productImage', 'VARCHAR(512) NULL AFTER `productName`');
CALL add_column_if_missing('point_exchange_records', 'address', 'VARCHAR(255) NULL AFTER `phone`');
CALL add_column_if_missing('point_exchange_records', 'verifyOpenid', 'VARCHAR(255) NULL AFTER `address`');
CALL add_column_if_missing('point_exchange_records', 'verifyTime', 'TIMESTAMP NULL AFTER `verifyOpenid`');
CALL add_column_if_missing('point_exchange_records', 'remark', 'TEXT NULL AFTER `verifyTime`');
CALL add_column_if_missing('point_exchange_records', 'updateTime', 'TIMESTAMP NULL ON UPDATE CURRENT_TIMESTAMP AFTER `createTime`');

UPDATE point_exchange_records
SET verifyCode = CONCAT('VC', LPAD(_id, 4, '0'), UPPER(SUBSTRING(MD5(CONCAT(_id, COALESCE(exchangeId, ''), COALESCE(createTime, ''))), 1, 4)))
WHERE (verifyCode IS NULL OR verifyCode = '') AND status = 0;

CALL add_column_if_missing('special_product_signups', 'updateTime', 'TIMESTAMP NULL ON UPDATE CURRENT_TIMESTAMP AFTER `createTime`');
CALL add_column_if_missing('special_product_signups', 'verifyTime', 'DATETIME NULL AFTER `updateTime`');
CALL add_column_if_missing('special_product_signups', 'verifyOpenid', 'VARCHAR(255) NULL AFTER `verifyTime`');
CALL add_column_if_missing('activity_signups', 'verifyTime', 'DATETIME NULL AFTER `createTime`');
CALL add_column_if_missing('activity_signups', 'verifyOpenid', 'VARCHAR(255) NULL AFTER `verifyTime`');

CALL add_column_if_missing('users', 'parent_id', 'INT NULL AFTER `openid`');
CALL add_column_if_missing('users', 'inviterOpenid', 'VARCHAR(255) NULL AFTER `parent_id`');
CALL add_column_if_missing('users', 'memberCode', 'VARCHAR(20) NULL AFTER `points`');
CALL add_column_if_missing('users', 'status', 'TINYINT DEFAULT 1 AFTER `memberCode`');

CALL add_index_if_missing('point_exchange_records', 'idx_point_exchange_verifyCode', '(`verifyCode`)');
CALL add_index_if_missing('service_orders', 'idx_service_orders_repairman', '(`repairman_id`)');

DROP PROCEDURE IF EXISTS add_column_if_missing;
DROP PROCEDURE IF EXISTS add_index_if_missing;
