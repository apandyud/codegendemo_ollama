const { createProxyMiddleware } = require('http-proxy-middleware');
const { env } = require('process');

const target = 'http://localhost:8000'

const context =  [
    "/api/ai/stream",
    "/api/examples"
];

module.exports = function(app) {
  const appProxy = createProxyMiddleware(context, {
    proxyTimeout: 10000,
    target: target,
    secure: false,
    headers: {
      Connection: 'Keep-Alive'
    }
  });

  app.use(appProxy);
};
