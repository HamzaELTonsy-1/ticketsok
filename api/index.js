
module.exports = async (req, res) => {
  const { default: handler } = await import("../server/api/index.js");
  return handler(req, res);
};
