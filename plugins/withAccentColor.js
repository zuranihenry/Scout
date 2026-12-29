const fs = require('fs');
const path = require('path');
const { IOSConfig, withDangerousMod, withXcodeProject } = require('expo/config-plugins');

const NAME = 'AccentColor';

function colorEntry(hex, appearances) {
  const channel = (start) => `0x${hex.slice(start, start + 2).toUpperCase()}`;
  return {
    appearances,
    color: {
      'color-space': 'srgb',
      components: { red: channel(1), green: channel(3), blue: channel(5), alpha: '1.000' },
    },
    idiom: 'universal',
  };
}

// iOS tints alerts and text cursors with the accent color of the asset catalog
module.exports = function withAccentColor(config, { light, dark }) {
  config = withDangerousMod(config, ['ios', (config) => {
    const root = IOSConfig.Paths.getSourceRoot(config.modRequest.projectRoot);
    const dir = path.join(root, 'Images.xcassets', `${NAME}.colorset`);
    const colors = [colorEntry(light), colorEntry(dark, [{ appearance: 'luminosity', value: 'dark' }])];
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'Contents.json'), JSON.stringify({ colors, info: { author: 'expo', version: 1 } }, null, 2));
    return config;
  }]);

  return withXcodeProject(config, (config) => {
    config.modResults.updateBuildProperty('ASSETCATALOG_COMPILER_GLOBAL_ACCENT_COLOR_NAME', NAME);
    return config;
  });
};
