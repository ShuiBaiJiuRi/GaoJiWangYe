/*
  姓名：zhuboxu | 学号：24001010206 | 时间：2026-12-04 | 大模型：GLM-5.3
  统一 JSON 响应工具：zhu_ok 成功(code=0)、zhu_err 失败(code 非 0)
*/

function zhu_ok(zhu_res, zhu_msg, zhu_data) {
  return zhu_res.json({
    code: 0,
    msg: zhu_msg,
    data: zhu_data === undefined ? null : zhu_data
  });
}

function zhu_err(zhu_res, zhu_code, zhu_msg, zhu_data) {
  return zhu_res.json({
    code: zhu_code,
    msg: zhu_msg,
    data: zhu_data === undefined ? null : zhu_data
  });
}

module.exports = { zhu_ok, zhu_err };
