/*
  姓名：zhuboxu | 学号：24001010206 | 时间：2026-11-30 | 大模型：GLM-5.3
  控制器层：数据库连接测试接口（错误映射为友好提示）
*/
const zhu_db_model = require('../models/zhu_dbModel');

function zhu_map_error(zhu_err) {
  if (!zhu_err) return '未知错误';
  if (zhu_err.code === 'ER_ACCESS_DENIED_ERROR') return '用户名或密码错误（MySQL 拒绝访问）';
  if (zhu_err.code === 'ECONNREFUSED') return '无法连接到 MySQL 服务，请确认 MySQL 已启动';
  if (zhu_err.code === 'ETIMEDOUT') return '连接超时，请检查主机地址';
  if (zhu_err.code === 'ENOTFOUND' || zhu_err.code === 'EAI_AGAIN') return '主机名无法解析，请检查主机地址';
  return zhu_err.message || '连接失败';
}

async function zhu_test_db(req, res) {
  const zhu_user = (req.body && req.body.zhu_user) || '';
  const zhu_pass = (req.body && req.body.zhu_pass) || '';
  const zhu_host = (req.body && req.body.zhu_host) || 'localhost';
  const zhu_db_name = process.env.DB_NAME || 'zhu_greenapple';

  if (!zhu_user || !zhu_pass) {
    return res.json({ code: 2, msg: '用户名和密码不能为空', data: null });
  }

  try {
    const zhu_result = await zhu_db_model.zhu_test_connection(zhu_user, zhu_pass, zhu_host, zhu_db_name);
    res.json({ code: 0, msg: '数据库连接成功', data: zhu_result });
  } catch (zhu_err) {
    console.error('[db-test] 连接失败：', zhu_err.code || '', zhu_err.message);
    res.json({ code: 1, msg: zhu_map_error(zhu_err), data: { zhu_error_code: zhu_err.code || null } });
  }
}

module.exports = { zhu_test_db };
