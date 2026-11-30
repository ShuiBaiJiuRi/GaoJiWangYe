/*
  姓名：zhuboxu | 学号：24001010206 | 时间：2026-11-30 | 大模型：GLM-5.3
  模型层：MySQL 连接测试（mysql2/promise），并确保项目数据库存在
*/
const mysql = require('mysql2/promise');

async function zhu_test_connection(zhu_user, zhu_pass, zhu_host, zhu_db_name) {
  const zhu_conn = await mysql.createConnection({
    host: zhu_host,
    user: zhu_user,
    password: zhu_pass,
    connectTimeout: 8000,
    allowPublicKeyRetrieval: true
  });

  try {
    // 确保项目数据库存在（utf8mb4 支持中文）
    await zhu_conn.query('CREATE DATABASE IF NOT EXISTS ?? DEFAULT CHARACTER SET utf8mb4', [zhu_db_name]);

    const [zhu_ver_rows] = await zhu_conn.query('SELECT VERSION() AS zhu_version');
    const [zhu_db_rows] = await zhu_conn.query('SHOW DATABASES');
    const zhu_databases = zhu_db_rows
      .map(function (r) { return r.Database; })
      .filter(function (n) { return ['information_schema', 'performance_schema', 'sys'].indexOf(n) === -1; });

    return {
      zhu_version: zhu_ver_rows[0].zhu_version,
      zhu_database: zhu_db_name,
      zhu_databases: zhu_databases
    };
  } finally {
    await zhu_conn.end();
  }
}

module.exports = { zhu_test_connection };
