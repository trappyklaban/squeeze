const path = require('node:path');
const { rcedit } = require('rcedit');

exports.default = async function afterPack(context) {
  if (context.electronPlatformName !== 'win32') return;

  const exePath = path.join(context.appOutDir, `${context.packager.appInfo.productFilename}.exe`);
  const iconPath = path.resolve(context.packager.projectDir, 'assets', 'icon.ico');
  const version = context.packager.appInfo.version;

  await rcedit(exePath, {
    icon: iconPath,
    'file-version': version,
    'product-version': version,
    'version-string': {
      CompanyName: 'Squeeze',
      FileDescription: 'Squeeze Local Media & Screenshot Optimizer',
      ProductName: 'Squeeze',
      OriginalFilename: 'Squeeze.exe',
    },
  });

  console.log(`Embedded Squeeze icon & metadata into ${exePath}`);
};
