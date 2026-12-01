/* Playwright webServer 子进程：常驻静态服 */
const { startStaticServer } = require('./static-server.cjs');
const port = +(process.env.GF_E2E_PORT || 4173);
startStaticServer(port).then(({ baseURL }) => {
  console.log('E2E static at', baseURL);
}).catch((e) => {
  console.error(e);
  process.exit(1);
});